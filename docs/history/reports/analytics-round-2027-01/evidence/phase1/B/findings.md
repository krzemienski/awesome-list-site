# Lane B: production state (2027-01-01, signed out, GET only)

Evidence paths are relative to this folder. Production = 68bf81287 (#618).

## 1. Version and what main has that production lacks
- `/api/version` = 68bf81287a9a27ba80a8058642c2092ff92778ad, `/api/health/ready` 200 (`version.txt`).
- `git log 68bf81287..origin/main`: only 30b7b9b3b (#620), one file `.claude/skills/replit-deploy/SKILL.md`. No runtime purpose (RELEASE.md section 2). #619 (e9088fa4f) is already in production's history.

## 2. Works (observed live)
| Change | Observation | Evidence |
|---|---|---|
| #496 phone next steps after description | 390 px: Description y=372, "Explore next" y=873 | `resource-390.png` |
| #521 one related ranking | /resource/190152: API, Googlebot HTML and hydrated page list 188375, 188270, 186357, 186411, 189036 | `related-190152.json`, `resource-190152-crawler.html` |
| #522 title matches first, category links | top results are title matches; /search?q=streaming shows 4 subcategory links, crawler and browser | `search-*.json`, `search-crawler.html`, `search-streaming.png` |
| #520 retirement (f257e4368) | home shows 4 subcategory topics + All categories | `home-1440.png` |
| #525 zod out of entry | only the `__zod_globalConfig.jitless` flag (client/src/lib/zod-jitless.ts); no zod module | `initial-js-modules-2.txt` |
| #537 410 for removed pages | /resource/186627 = 410, noindex, "No longer listed: Kaltura Community Edition" | `410-186627.headers`, `.html`, `410-search.txt` |
| #594 qualifier retry | "best hls tool" -> mode fuzzy, suggestion "hls tool", 55; "best c++ tool for beginners" -> "c++ tool" | `search-best_*.json` |
| #594/#612/#614 Back | category at scrollY 900, open card, Back: scrollY 900, focus on the used link | `back-restore.png` |
| #607 all-but-one-word title | "online video converter" -> wo-video-converter first | `search-online_video_converter.json` |
| #608 phone contact buttons | 390 px: Cancel and Submit on one row, inside viewport (not submitted) | `contact-390-open.png` |
| #609 tag names | titles ITU-R, BT.2100, P.NATS | `tag-*.html` |
| #609 micro sign order | µStreamer sorts between "TOY Audio Codec" and "Video_Codec" | `micro-sort.json` |
| #609/#614 export names and reason | Clear All: "Export 0 Resources" disabled + "Select at least one category to export."; one category file `awesome-video-community-events.md` | `export-cleared-tall.png`, `download-community.md` |
| #610 chip removal | removing Kind chip: scrollY 1348 before and after, focus on results count | `chip-before.png`, `chip-after.png` |

## 2b. Shipped code seen, behavior not exercised
- #504: `page_type` in entry chunk, `resource_removed`/`route_unknown` in not-found chunk, `tag_unknown` in TagLanding chunk. Not sent: analytics are off under webdriver and sending would write to vendors.
- #526: "Did you mean" in the not-found chunk; /tag/zzz-not-a-tag is 404. Suggestion not driven (brief forbids opening a missing tag in the browser).
- #608 About sentence without numbers: nav request aborted, numbers still rendered (page has them without that request), so the fallback state was not reached.

## 2c. Not exercised
- Live commit, admin/signed-in only: #594 admin More button, #606, admin-tab Back (#612), #615, #616, #617, #618, signed-in offline inbox note and home layout heading (#608), #614 admin items.
- #602/#604 compressed page cache (server internal, not observable). #605 consent in second tab (would start analytics). #613 recommendations stability (would start an AI request). #619 second finger (no multi-touch driver). #607/#614 offline Retry focus and other #614 navigation items (drag, sideways swipe, slow Back, tag rows per entry, fragment Back): not driven.

## 3. Initial JS: over two ceilings (measured)
Entry `index-Cjusl5Le.js` from live home HTML plus static `from`/`import` references (4 files).
| | raw | gzip | brotli |
|---|---|---|---|
| live bytes, compressed locally (gzip -9, brotli 11) | 620,549 | 203,177 | 171,276 |
| as served (Accept-Encoding) | - | 203,522 | 201,891 |
| ceiling (docs/performance-budgets.md) | 650,000 | 200,000 | 168,000 |

gzip and brotli are over even at maximum compression; raw is within. Report's Dec 4 figure was 594,323 / 194,282 / 163,721. Cause of the ~26 KB raw growth not traced. No chart, export, html2canvas or admin component module is in the closure (`shared/admin-tabs.ts` and admin API path strings are). No visitor-visible failure; it is a documented budget breach with no gate.
Evidence: `initial-js.txt`, `initial-js-served.txt`, `initial-js-modules-2.txt`.

## Notes
- The report's example removed pages changed: /resource/190633 is 200 again, /resource/190676 301s to 191461, /tag/deployment is a real tag (200). Catalog data changes, not bugs.
- Safety: Replit tracker blocked in the browser; request logs show 0 POST/PUT/PATCH/DELETE (`browser-requests.txt`, `browser-requests-2.txt`). Session r27-B closed.
- agent-browser needed to run outside the sandbox (`~/.agent-browser` not writable inside it). `gh` failed TLS in the sandbox; git log used instead. One ProofPunk T16 refusal (appending to an existing capture); wrote a new file instead.
