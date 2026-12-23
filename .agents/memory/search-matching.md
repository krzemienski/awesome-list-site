---
name: Search matching
description: How to tell a real content gap from a failed match, and pitfalls in checking search
---
Separate the two before touching search: count the term in title, description, URL and tags of every live resource. Only a low count is a content gap.

**Why:** most "zero result" video searches were spelling misses ("st2110", "compressor"), while most recorded zero-result terms were not video subjects at all.

**How to apply:**
- Fix a miss in the shared vocabulary, never in one surface: server results, crawler HTML, the search page and quick search must agree.
- Category names differ between the development and production databases (the RTMP/RTSP/HTTP one has slashes only in production). Use the production name.
- Search terms are in Replit Analytics page URLs, not in the event data. Quick-search terms are not recorded unless the visitor continues to the search page.
- An idle `agent-browser` session resets to a blank page between long steps; reopen the page in each step.
- Postgres turns a lone small word ("for", "the", "s") into an empty query that matches nothing, and drops it from phrases ("over the top" becomes "top"). After any change to how search conditions are combined, try "hls and dash", "players for rtsp", "over the top" and "s3".
