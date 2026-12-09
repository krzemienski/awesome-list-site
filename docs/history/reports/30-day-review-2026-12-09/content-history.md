# awesome-list content history, 2026-11-09 to 2026-12-09 (read-only; production at 8c214f53)

Written 2026-12-09 from GET-only reads. Raw data: `raw/adm/*.json` (emails redacted), `raw/api-resources-100-p*.body`, `gh/`. Computation files named per line.

## 1. Catalog size now and change over 30 days

| Measure | Value | Source |
|---|---|---|
| Approved (public) resources | **4,058** | `/api/admin/stats` totalPublic; `/api/categories` sum 4058; `/sitemap.xml` 4,058 `/resource/` URLs; public list pages 1-41 = 4,058 distinct ids |
| All resource rows | 4,339 = approved 4,058 + pending 20 + rejected 156 + archived 64 + withdrawn 41 | `/api/admin/stats` total; admin status lists (`raw/adm/res-*.json`) |
| Categories / subcategories / tags | 9 / 99 (table rows) / 1,650 tags | `/api/categories`; stats tableStats; `/api/tags` total |
| Sitemap | 4,750 URLs (resource 4058, tag 283, subcategory 177, category 172 incl. paged, sub-subcategory 46, journey 5, other 9) | `row09-robots-sitemap.txt` |
| Users | 186 | stats |

Approved-set size over the window, read from the audit rows of `catalog.exported` / `categories.exported` (row count at export time): 4,063 (11-08) -> 4,060 (11-10) -> 4,061 (11-13) -> QA runs raised it to 4,067-4,079 (11-14, 11-15) -> 4,066 (11-17) -> **4,058 (12-02 to now)**. Net **-5** in 30 days; flat since 12-02 (and 4,058 on 12-04 per the retro). Total rows (all statuses) 4,332 (12-03 startup log) -> 4,339 (now). Source: `part2-approved-series.txt`.

Why -5: link-health auto-archived 6 approved resources (11-09: 190012, 184967, 184957; 11-10: 186655, 185547, 185110; "Dead in 2 consecutive scans") and 1 new resource was approved (191014 FixMyVideos, created 11-10).

## 2. Audit-log changes (2,875 rows in window of 22,508 total; offsets 0-2500 read, oldest in window 11-09T00:03Z)

Resource lifecycle rows per week (Monday start); `part2-audit-weekly.txt`:

| week | created | approved | updated | pending | rejected | archived | deleted | withdrawn | edit_suggested | edit_approved | edit_rejected |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 11-09 | 325 | 167 | 52 | 44 | 44 | 6 | 53 | 2 | 86 | 41 | 43 |
| 11-16 | 30 | 9 | 8 | 1 | 3 | 0 | 4 | 2 | 6 | 3 | 3 |
| 11-23 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 11-30 | 30 | 8 | 17 | 0 | 9 | 0 | 4 | 3 | 7 | 3 | 3 |
| 12-07 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| total | 396 | 184 | 77 | 45 | 56 | 6 | 61 | 7 | 99 | 47 | 49 |

By actor type (the audit log has no actor-type column, so this is by text markers: `[QA-`, `qa-audit`, `qa_cleanup`, `link-health job`, `database.*`, `research_*`):

| actor type | audit rows in window |
|---|---|
| QA runs | 1,449 (50%) |
| admin/other (the two QA accounts' unmarked rows plus real admin actions) | 692 |
| auth (login 472, register 73; `user.role_changed` 64 and `user.deleted` 33 carry QA addresses and are counted under QA) | 545 |
| system backup/export | 173 (117 backups, 56 `database.exported`) |
| researcher (`research_started/finished`, runs 112-115) | 8 |
| link-health | 8 (6 archived, 2 updated) |
| GitHub sync | 0 |
| enrichment | 0 |

The 396 `created` rows: 274 carry no title or note and sit on 11-13 to 11-15, made by the same two accounts that performed the QA-titled rows (inference: they match run 20261113T0041Z, whose cleanup deleted 272 resources, 60 edits, 48 collections; the audit rows themselves do not name the run). Rows created since 11-09 that still exist: **23** (`part2-created-rows.txt`): 20 pending, 2 rejected, 1 approved. Real new content from the community: 20 submissions waiting for review; nothing added by admin, researcher, enrichment or GitHub sync.

## 3. GitHub sync to krzemienski/awesome-video

- `/api/github/sync-history`: 49 entries; newest **2026-07-20T18:42Z** ("Initial awesome list export", 2,283 added); **0 in the window**. `/api/github/sync-status`: 49 items, none in window.
- `gh api repos/krzemienski/awesome-video/commits?since=2026-11-09T00:00:00Z&per_page=100`: **0 commits**. Newest commit 2026-10-25T21:09Z (merge of PR #119); repo `pushed_at` 2026-10-25T21:54Z.
- README on `master` (raw, 617,016 bytes): **2,283** link entries (all distinct URLs) against **4,058** approved on the site. **It does not match**: 1,775 approved resources (44%) are not in the README. Files: `gh/README.md`, `gh/commits-since-1109.txt` (empty), `gh/latest-5-commits.txt`, `gh/repo-meta.json`.

## 4. Researcher and enrichment jobs

- Researcher: 115 jobs total (`/api/researcher/jobs`, 20 newest read). In window: **4** (ids 112-115, all 11-13, all `[QA-qa-audit-20261113T0041Z]` prompts; turn_stopped x3, budget_stopped x1), **0 discoveries, 0 added**, $0.57 spent. Last runs that added anything: jobs 96-103 on 10-28/29 (about 190 approved in total) and job 107 on 11-03 (2 approved). Jobs 104-106, 108, 109 (10-30 to 11-06) added nothing. `turnsUsed` still exceeds `maxTurns` on jobs 108 (5 of 3), 110 (4 of 3), 115 (3 of 2).
- Enrichment: 36 jobs total, latest 2026-11-06T02:13Z (cancelled, 1 resource); **0 in window**.
- Link health: 31 scans in window (jobs 17-47, one a day). Latest 12-08: 4,092 links, 4,034 healthy, 46 broken, 12 suspect, 0 redirects, 0 timeouts (first in window, 11-09: 4,091 links, 33 broken, 15 suspect). Broken count is rising (33 -> 46).
- Backups: 117 `database.backed_up` audit rows in window; 19 listed backups, newest 2026-12-08T16:27Z.

## 5. Content-quality gaps visible now (all 4,058 public rows read, `part2-content-quality.txt`)

| Gap | Count |
|---|---|
| QA-prefixed titles public (`[QA-` or `qa-audit`) | **0** (also 0 in pending, rejected, archived, withdrawn) |
| Exact duplicate URLs | 0 (also 0 with query string kept) |
| Duplicate titles, different URLs (same project: repo vs docs vs site, arXiv pdf vs abs) | 36 groups, 72 rows (e.g. rml_rtmp 189470/190009, owncast 189221/186348, pycaption 189218/186182, arXiv 189290/189981) |
| Slug-style titles: one token with `-` `_` `.` | **525**; all-lowercase single token 587; `owner/repo` 24; title equals last URL segment 1,087 (retro said 390) |
| Truncated or junk titles | 2: `Mp` (185629, github.com/sitkevij/mpn), `Dl` (185582, github.com/schedules/dl); "back to top" 0 |
| provider / resourceFormat / skillLevel | **`unknown` on 4,058 of 4,058** rows (the three facets carry no information) |
| Rows with `metadata.tags` | 1,101 of 4,058 (27%) |
| Broken links (link-health, 12-08) | 46 broken, 12 suspect of 4,092 (ids not listed by the allowed endpoints) |
| Pending queue | 20 rows; oldest 23 days (191327 Yaptake), median 7 d, 10 older than 7 d, 7 older than 14 d, 1 older than 21 d |
| Rejected / archived / withdrawn rows kept | 156 / 64 / 41 |
| 404 noise (7 d logs) | 7,410 `/resource/*` 404s over 725 distinct paths (`/resource/null` 56, `/resource/Video.js`, `/resource/h265web.js`); `/tag/null` 27, `/tag/video.j` 14, `/tag/node.j` 8 (truncated `.js` tag links); `/tags` requested and 404 |

Open from the retro: the 9 "wrong destination or text" rows (R-CATALOG-9) have no ids on file, so they cannot be re-checked here.
