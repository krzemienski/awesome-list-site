# Lane D (server), awesome.video, 2027-01-01/02

Production /api/version at lane start: read from D/version.body (anchor 68bf81287, #618). `/api/health/ready` 200.
`git diff 68bf81287 30b7b9b3b` touches only `.claude/skills/replit-deploy/SKILL.md` (#620 is docs-only).
e9088fa4f (#619) and 962d3ba0f (cache compression) are ancestors of 68bf81287.

## Reproduced bugs
1. `GET /api/public/resources?search=a&search=b` returns 500. Log: "Error fetching public resources" `raw.replace is not a function`.
   `server/api/public.ts:208` casts `req.query.search as string`; the guard (`endpointSchemas.ts:622-631`, `guard: genericQuerySchema`) accepts arrays.
   Related: `?category=a&category=b` returns 200 with total 0 (lines 206-207).
2. `GET /api/resources/kinds/counts?category=%00` (also `a%00b`) returns 500. Log: "Error counting resources by kind" `invalid byte sequence for encoding`.
   `endpointSchemas.ts:772` registers a query schema without `guard`, so `contracts/install.ts:506-507` drops the control-character check; handler `catalog-contributions.ts:501`.
3. Low, code plus logs: removed (410) resource pages report themselves as dead links. `client/src/pages/not-found.tsx:52` calls
   `useMissingRouteTelemetry(true)` for `removedResource` too. Logs hold `[dead-link]` rows for /resource/185037 (239), which the server answers 410.

## Log groups (7 days retained, not 14: `server/lib/logSinkStorage.ts:6`)
26,082 warn/error records, 2026-12-26T04:31Z to 2027-01-02T04:25Z (logs-warn*.jsonl). Much of it is QA probe traffic.
| group | count | first..last (UTC) | code / reading |
|---|---|---|---|
| public-cache "evicted live entries" (maxEntries 4096) | 15430 | 12-26..01-01T19:36 | publicCache.ts evictToBounds; 962d3ba0f raises to 8192 and compresses; none seen after the #618 publish (short window) |
| public-cache background refresh failed | 93 | 12-26..01-01T05:35 | publicCache.ts refreshInBackground; failed SELECTs |
| ops "Database query failed", errorClass timeout, 10-22 s | 50 | 12-26..12-31T21:21 | DB timeouts; not reproduced |
| enrichment DB operation failed (transient) | 79 | 12-26..12-31T21:34 | retries |
| enrichment takeover check failed (error) | 18 | 12-27..12-31T21:34 | |
| errors "Unexpected error" | 14 | 12-28 09:23-09:43 | malformed encodings, statuses 400/415 in fields |
| 500 GET /unsubscribe/digest/%.. | 7 | 12-28 09:23-09:29 | now 400 on production |
| 503 health | 6 | 12-26 14:01-14:02 | startup |
| 503 GET /api/github/contributions and contribution-review/preview | 6 | 12-29..12-30 | admin, about 2 s; no cause logged |
| "Request rejected" | 82 | 12-27..12-31 | malformed body probes |
| "Error rejecting resource" (error level for an expected conflict) | 9 | 12-27..12-30 | catalog-contributions.ts:1051 |
| traffic flush failed | 3 | 12-27..01-01 | retried |
| 4xx | 404 4050, 410 1341, 400 1027, 403 864, 405 635, 429 512, 409 145 | | probes, removed resources |

## Checked, no bug found
- Sitemap: 5,667 unique locs; 39 sampled URLs all 200, self-canonical, indexable, one title/description/h1, valid JSON-LD, no-store (sitemap-sample.json).
- URL shapes: case and trailing slash 301; missing pages 404 noindex; out-of-range page clamps; malformed page canonicals to page 1 (url-shapes.txt).
- robots.txt, llms.txt, security of OG path parameter (400 on bad input). No RSS/Atom feed exists (404).
- ETag revalidation gave 304 on 10 endpoints (etag.txt).
- Counts agree: nav, categories, listing, resources per category (9/9); kinds strip vs list; search paging for ndi/drm/srt (search-counts.txt).
- Related resources for 32 ids: no self-links, duplicate ids or duplicate URLs.
- Public API totals equal site search for real queries ("how to" differs by design of the minimum-query rule).

## Not checked
Cache invalidation after writes (no writes allowed; public-cache-freshness model check not run). Authenticated, admin and POST behavior.
Rate limits. Log records older than 7 days. Info-level logs.Share-collection pages with a real share id.
Prev/next: paged listings carry them as `rel` on body anchors (`server/seo-content.ts:310,322`), checked on /tag/hls?page=2; no head `<link>` tags.

## E-13: /api/admin/logs repeated nextUntil (re-walk 2027-01-02T04:35Z)
Not reproduced in production. `level=warn&since=-7d&limit=2000`: 84 requests, no repeated `nextUntil`, last response had none, cutHour 0, failedReads 0 (logs-walk-trail.json).
Last two requests: until=2026-12-26T06:59:59.999Z gave 608 records, nextUntil=04:59:59.999Z; until=04:59:59.999Z gave 162 records, no nextUntil.
Range covered: 2026-12-26T04:40:25Z to 2027-01-02T04:35:14Z, 26,120 records (logs-warn-rewalk.jsonl). In the overlap with the first fetch the (time, instance, message) sets are identical (26,008), so the group counts above stand for their stated range, 12-26T04:31:09Z to 01-02T04:25:15Z.
Code read only: `admin-logs.ts:93-117` would repeat `nextUntil` when hours H+1 and H together exceed 200 objects. Hour H is then not readable through paging, and skipping to before H loses that whole hour.

## Second pass (2027-01-02, GET/HEAD only; prod = 68bf81287)

### 1. Log paging: no stuck cursor
`level=warn&since=-7d&limit=2000`, 84 requests: no nextUntil ever equalled the until sent (cutHour 0, failedReads 0).
Last two: until=2026-12-26T06:59:59.999Z -> 608 records, nextUntil 04:59:59.999Z; until=04:59:59.999Z -> 162 records, no nextUntil.
26,120 records, 2026-12-26T04:40:25Z..2027-01-02T04:35:14Z; overlap with the first fetch identical (26,008 unique), so the 7-day totals have no gaps.
Info-level walk (83 requests) also ended cleanly. Code read only: a stuck cursor needs two adjacent hours with >200 objects.

### 2. Same two causes on other GET routes (probed once each: repeated param, %00)
Bug A, guard lets arrays through and the handler assumes a string (live):
- 500: /api/public/resources?search=a&search=b (server/api/public.ts:206-208)
- 200 but empty: /api/public/resources?category=x&category=x and ?subcategory= repeated (total 0); /api/journeys?category=General%20Tools repeated -> [] (single -> 1); /api/awesome-list?category=media-tools repeated -> 0 (single -> 836); its subcategory, subSubcategory likewise 200.
- Correct: /api/resources and /api/search take the first value; check-url, kinds/counts, listing, subcategories, sub-subcategories, recommendations, related, resources cursor -> 400.
Bug B, route query schema without the guard (live): only /api/resources/kinds/counts?category=%00 -> 500 (endpointSchemas.ts:772). The other two unguarded overrides: listing (slug=%00 404; subcategory/subSubcategory=%00 200 with 836, ignored), admin contact-submissions (401, not probed signed in).
All other public GETs: repeated x -> 200, %00 -> 400 (/api/version?x=%00 200; path %00 400).
Admin-only handlers with uncast req.query strings exist (admin-content.ts, export-link-health.ts, contact.ts, ai-jobs.ts) - code only, not probed.

### 3. Log groups
Method limit: warn records carry NO user-agent class, so people cannot be positively separated from probes. "QA window" = within +-10 min of synthetic/admin markers; "other" means unattributed, not proven human.
- 429 (512): 412 QA window, 100 other; 173 signed-in. POST /api/resources 136 + /:id/edits ~37 = submission limit (10 accounts; one 108). nav 112 + listing 89 + consent 97 + GET resources 40: 302 rows in one minute 12-30T22:50, +36 at 23:02. A normal page cannot reach 240/min reads; /api/ is Disallowed to crawlers.
- 405 (635): 265 QA, 318 other, 52 scanner. POST awesome-list/listing 137 + nav 108 in a burst 12-28T20:46-48 with /api/:token 404s (fuzzer); xmlrpc 46, _ignition 14, GET consent 37. The client sends none of these methods.
- 403 (864): 805 QA window (anonymous/non-admin /api/admin/*). 59 other, all POST /api/resources. In total 84 such 403s from 52 distinct accounts (1-6 each, all hours, 12-27..01-02) = refuseUnconfirmedEmail, 403 email_unconfirmed (catalog-contributions.ts ~776-795, clerkAccountLink.ts:93-98, added 840a689a6). No log line says why. 19 of the 52 also submitted successfully (264 successes, 37 accounts). Real users or QA: UNKNOWN; worth an aggregate check.
- 503 (12): 6 /api/health/ready 12-26T14:01-02 (startup/DB). 3 GET /api/github/contributions (~2.0 s) and 3 GET contribution-review/preview (12-30T19:29): both run under runHeavyWork("github-sync") with ONE global slot, 2 queued, 2,000 ms wait (server/ops/heavyWork.ts:32-34; export-link-health.ts:185-196; reviews.ts:95-117). The ~2 s duration matches a busy-slot timeout (inferred; cause is not logged). Admin only.
- DB timeouts: 50 (10-22 s; 49 select, 1 insert), 5 in QA windows, clusters 12-26T09/23 and 12-29T14. Records carry no query text per route; within +-1 s: 41 public-cache refresh failures, 5 enrichment failures, 1 catalog stamp check, 1 traffic flush; no visitor 5xx seen nearby. Limits: statement 8 s, query 10 s, lock 2 s (server/db/index.ts:40-60).
- Cache refresh failures (93): 44 coincide with DB failures, 5 in QA windows. catalog-tree approved-resources-by-title 36, catalog-body 21, kind-counts 16, catalog-nav sub_subcategories 13, subcategories 4, categories 2, resources 1. Background job (publicCache.ts refreshInBackground) serving the previous value; no visitor waits.

### 4. Removed resources and dead links
751 page 410s for 29 ids (top 185037 285, 185637 135, 188393 79). Today: 16 still 410, 2 301 (duplicates), 11 200 (their 410s were 12-26/27 only; restored).
No still-410 id is in the sitemap; home feed, 76 journey step ids, in-text links, related (listApprovedByIds), collections (CollectionRepository.ts:579), tree/listing are approved-only. Nothing of ours links to them (device-local bookmarks/recently viewed not checked).
Dead-link rows: 963 resource rows, 432 for ids seen 410; 920 with empty referrer; 31 referrer /category/general-tools all 12-29T06:09-13 (QA-like).
Server side (catalog-contributions.ts:618-655): POST /api/telemetry/dead-link accepts {path, referrer, ts} and only writes a warn line. An admin sees a Logs row; nothing else changes. No reason field; "resource_removed" is neither sent nor handled server-side. Client not-found.tsx:52 reports 410 pages as dead links (low: noise).

### 5. Malformed input on remaining routes (no new bug)
/go, /api/og, /export, /download, /api/export* -> 404 (do not exist). /unsubscribe 404; /unsubscribe/digest/ 301; %00 400; unknown 43-char token GET 200 confirmation page (deliberate, notifications.ts:177-215).
/collection/<unknown or %00> 404; /api/public/collections/<unknown> 404. /api/admin/export, export-json, /api/bookmarks/export 401 unauth. /og-image.png for unknown paths 200 png; repeated path or %00 400. /sitemap.xml?x=%00 200.
