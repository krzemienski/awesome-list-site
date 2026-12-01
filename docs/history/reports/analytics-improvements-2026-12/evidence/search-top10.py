"""One-off measurement for WS5. Not part of the repo.

Usage: python3 search-top10.py <origin> <query>...
For each query: one warm-up GET /api/search?q=<query>&limit=10, then five
timed GETs (median reported), the true total, and the ordered top ten with
why each matched: the query word in the title, in a tag, or only elsewhere
(description or URL).
"""
import json
import re
import statistics
import subprocess
import sys
import urllib.parse

origin, queries = sys.argv[1], sys.argv[2:]


def get(url):
    out = subprocess.run(
        ["curl", "-s", "-w", "\n%{time_total}", url], capture_output=True, text=True
    ).stdout
    body, seconds = out.rsplit("\n", 1)
    return json.loads(body), float(seconds) * 1000


def tags_of(resource):
    meta = resource.get("metadata") or {}
    tags = meta.get("tags") if isinstance(meta.get("tags"), list) else []
    return [str(t) for t in tags] + [str(t) for t in resource.get("tags") or [] if isinstance(t, str)]


report = []
for q in queries:
    url = f"{origin}/api/search?" + urllib.parse.urlencode({"q": q, "limit": 10})
    get(url)
    timings = []
    for _ in range(5):
        data, ms = get(url)
        timings.append(round(ms, 1))
    word = re.compile(rf"\b{re.escape(q)}", re.I)
    top = []
    for r in data["results"]:
        tags = tags_of(r)
        why = []
        if word.search(r.get("title") or ""):
            why.append("title")
        if any(word.search(t) for t in tags):
            why.append("tag")
        if not why:
            why.append("body-only")
        top.append({"id": r["id"], "title": (r.get("title") or "")[:70], "category": r.get("category"), "why": why})
    report.append({
        "query": q,
        "total": data["total"],
        "timingsMs": timings,
        "medianMs": statistics.median(timings),
        "top10": top,
        "bodyOnlyInTop10": sum(1 for t in top if t["why"] == ["body-only"]),
    })
print(json.dumps({"origin": origin, "report": report}, indent=1))
