# S4 production telemetry (partial, lead anchors 2026-11-08T18:22:20Z)
- awesome.video /api/version = 42bf6dc0208e298a8d049a6259a1340e27f29ef5 (== origin/main HEAD), /api/health {"status":"ok"} 200, ip 34.111.179.208 (Replit).
- evidence: e2e-evidence/20261108T1819Z/s4/anchors.txt
- cf.awesome.video: OUT OF SCOPE (owner 2026-11-08T18:24:38Z: "dont wworry ever about cf.awesome.video"). Not checked, not deployed, not in finish lines.
- PostHog: MCP authenticated; active project 109428 "Default project", app_urls=[https://awesome.video], api_host us.i.posthog.com; key served in awesome.video JS bundle == project api_token (verified 2026-11-08T18:24:38Z). Autocapture on, web vitals on, console log capture on, replay on (30d), autocapture_exceptions_opt_in=null (exception autocapture OFF at project level — S3 to confirm $exception events), capture_dead_clicks=false (dead-click data absent → gap).

## Run notes (S4, read 2026-11-08T18:38Z to 18:50Z, signed in once as the audit admin, GET only)
Evidence dir: e2e-evidence/20261108T1819Z/s4/ (emails redacted, no cookies/tokens). Sign-in via Clerk UI, calls via fetch in the page.

### Logs window
- GET /api/admin/logs?since=-7d&limit=2000, paged with nextUntil, 52 pages, 9301 objects, 0 failedReads, 99,068 records.
- Actual reach: 2026-11-07T02:45:30Z to 2026-11-08T18:38:22Z = about 40 h, not 7 days (log sink started 2026-11-07 ~02:45Z). One instance (awesome-list-site.replit.app-fa2072eb). 14 "Serving on port 5000" boots in the window (restarts).
- Levels: info 87,237, warn 11,522, error 309. http records 87,659.
- evidence: logs-aggregate.json, logs-detail.json, lifecycle-lines.json

### Errors by route
- 5xx (all 503, 392 lines incl. 86 `shed`): GET /category/* (~151), /subcategory/* (~130), /sub-subcategory/*, /tag/*, /resource/:id (5), /journey/:n (4), GET / (4), /about (2), POST /api/ops/run-due-jobs (9), GET /api/ops/signals (3). Top: /category/media-tools 30, players-clients 21, standards-industry 16.
- 4xx top: GET /api/awesome-list/listing 404 x75 (+400 x2 seen), /api/admin/logs 401 x52 and 400 x18 (earlier probes), /api/resources 400 x28, /resource/190709 410 x25, /resource/185508 410 x24, /api/resources/{190709,185508,99999999,1}[/related] 404 (many), /.well-known/traffic-advice 404 x25, HEAD /:token 404 x24, /resource/null 404 x19, wp-login/.git/.env scanners 404. Many are earlier audit probes (nosuchshare, no-such-cat, 99999999).
- evidence: logs-aggregate.json (errs, s5)

### Slow requests
- All HTTP (n=87,659): p50 62 ms, p95 371 ms, p99 685 ms.
- Top 10 (>=1.5 s): POST /api/admin/import-github 12,341 / 10,686 / 9,740 ms; POST /api/admin/database-backups 9,060 / 8,950 / 8,745 / 8,713 / 8,595 / 8,346 ms (admin-heavy, expected); POST /api/recommendations 8,597 ms (2026-11-07T09:48Z). 76 requests >=1.5 s in total.
- DB "Slow database query" lines: 1,854; p95 1,499 ms, max 8,399 ms. Runtime telemetry: select slow 835 of 193,847.
- evidence: logs-aggregate.json (slowTop, overall), small-endpoints.json (telemetry)

### Pool
- GET /api/admin/operations/health: databasePool max 8, total 6, idle 6, active 0, waiting 0. readiness ready, lastProbe 152 ms, acquireTimeout 750 ms, queryTimeout 500 ms. heavyWork active 0 queued 0 peakQueued 0.
- Log lines matching pool/saturation/acquire: none by that name. Closest: 2026-11-07T23:22:24Z `Database query failed` update timeout 14,300 ms, and watchdog cause "Connection terminated due to connection timeout" (23:23:02Z). The 503 bursts below came from route-resolution capacity ("Uncached route resolution capacity is temporarily full"), not pool exhaustion.
- evidence: small-endpoints.json, watchdog-backup-bursts.json

### Watchdog (#284)
- 14 boots each logged `Orphan watchdog: no stuck jobs found` (info).
- Two WARN lines, no later success line: 2026-11-07T23:22:24Z `Orphan watchdog periodic sweep failed (non-fatal)` (update github_sync_queue, DB timeout 14.3 s) and 23:23:02Z (select enrichment_jobs, "Connection terminated due to connection timeout"). No periodic success log exists to match (code only logs success when rows flipped, server/jobs/orphanJobWatchdog.ts:249), so a WARN-then-retry-success cannot be proven from logs. No error-level escalation (needs consecutive failures). Both fall inside the 23:06 to 23:56 restart cluster (boots at 23:06:21, 23:20:45, 23:20:57, 23:43:45, 23:56:28).
- evidence: watchdog-backup-bursts.json, lifecycle-lines.json

### Cache
- publicCache: 1675 entries, 18.4 MB of 48 MB, generation 3, inFlight 0. Evictions live 0, expired 4,037. Invalidations: resource-mutation 2, others 0. 222 "Public cache cleared" info lines (reason resource-mutation) in the window.
- Namespaces: route-meta hits 5,007 / misses 10,832 / rebuildFailures 68 (hit rate 31%); catalog-nav 933/485; catalog-body 244/472; catalog-tree 13,441/790. route-meta rebuildFailures 68 is the cache-side trace of the 503 bursts.
- evidence: small-endpoints.json

### Backups (#281)
- GET /api/admin/database-backups: storageConfigured true, inFlight false, 13 backups. Newest 20261108T141011Z-3c460567 (created 14:10:11Z, 22.5 s, 6.13 MB, 112,858 rows, 43 tables), age about 4.5 h at 18:38Z. Newest scheduled (createdBy null) is that one; the other 12 are manual.
- Scheduler (every 30 min, resets on each restart): `Scheduled backup failed` ERROR at 2026-11-07T11:05:17Z and 12:35:18Z (errorClass Error, no detail), `status:locked` at 03:02Z and 23:22Z, `status:created` once (11-08 14:10Z). So the last 2 scheduled failures were on 11-07, and only one scheduled backup succeeded in 40 h.
- evidence: small-endpoints.json, lifecycle-lines.json, watchdog-backup-bursts.json

### Traffic counters
- GET /api/admin/traffic?days=7: data exists only since 2026-11-07 (2 UTC days). Page-document views (human / bot-ai / bot-search / bot-other / qa): 2026-11-07 137 / 36 / 2 / 34 / 124; 2026-11-08 (partial) 10,692 / 3,139 / 288 / 5,372 / 140. Human share 2026-11-08 is 55%.
- Human 5xx documents: 86 (category 15, subcategory 25, resource 38, home 4, subsubcategory 3, other 1). Human 4xx 177 (resource 79, other 97, tag 1). bot-ai resource 4xx 704.
- evidence: small-endpoints.json

### Umami
- GAP: Umami is the Replit platform-injected tracker (client/src/lib/analytics-dispatch.ts:11, analytics-suppression.ts:17-23); the app has no Umami stats endpoint and no credential in scope. Not queried.

### DB counts
- GET /api/admin/stats: resources 4,323 total = approved/public 4,063 + pending 0 + rejected 155 + 105 other (archived or unclassified; stats does not break these out, status field not exposed). pendingApprovals 0, pendingEdits 0, users 146, journeys 5. Tables 42, total rows 112,978, migrations 35/35 applied. Newest resource write 2026-11-08T12:11:54Z. resource_audit_log 19,479 rows (last write 18:38Z).
- evidence: small-endpoints.json

### QA rows
- GET /api/admin/qa-rows (prefix "[QA-"): resources 0, resource_edits 0, bookmark_collections 0, user_bookmarks 0, resource_audit_log 500 (cap; all deletable:false; 183 deleted, 179 created, 27 updated, 2 qa_cleanup...). No live QA rows. Titles starting "qa-audit": none in the QA list (that endpoint matches only "[QA-"); dead-link telemetry paths /qa-audit-N-r-misc-N appear 7x in logs as 404 probes.
- Orphan indicators: stats exposes none; watchdog reported no stuck jobs at last boot.
- evidence: small-endpoints.json

### #284 anonymous fetch counts
- Signed out, isolated context s4-anon, 1280 wide, hard reload of / then +4 s: /api/config x1 (200), /api/auth/user x0. After clicking sidebar "Encoding & Codecs": SPA navigation, no new /api/config (cumulative still 1), /api/auth/user 0; one /api/awesome-list/listing?level=category&slug=encoding-codecs&page=1 (200).
- evidence: anon-network.txt, anon-home-snapshot.txt

### Defect signals
1. Human-visible 503s on server-rendered docs: two bursts, 2026-11-07T22:16:43-47Z (291 lines; /category/*, /subcategory/*, /tag/*, /resource/:id, GET /) and 2026-11-08T07:21:32-40Z (86 `shed`). Cause log: `bounded dependency failure for /category/media-tools Uncached route resolution capacity is temporarily full` (og-middleware). Both follow a cache clear / cold cache (route-meta rebuildFailures 68). 86 human 5xx in traffic_hourly matches the 07:21 burst. A crawler or a few concurrent visitors on a cold cache gets a 503 instead of a page.
2. Scheduled backups: 2 ERROR lines (11-07 11:05Z, 12:35Z) with no error detail logged; only 1 scheduled success in 40 h; 14 restarts reset the 30-min timer so the schedule rarely fires.
3. Orphan watchdog sweep timed out twice at 23:22-23:23Z on 11-07 (14.3 s update timeout); 14 boots in 40 h means frequent restarts (23:06 to 23:56 had five).
4. POST /api/ops/run-due-jobs 503 x9 and GET /api/ops/signals 503 x3 (31-33 ms, 11-07T09:51Z to 23:25Z).
5. Digest cycle error 2026-11-07T03:01:31Z: `delete from digest_unsubscribe_tokens ... expires_at < now()` failed (retried next hour, later cycles ok).
6. GET /api/awesome-list/listing returned 404 x75 (2026-11-07T21:22Z onward) and 400 x2 (11-08 09:13Z, 10:40Z); /resource/190709 and /resource/185508 return 410 x49 (deleted QA rows, expected). Worth S5 checking which listing params produce the 404.
7. bot-ai resource 4xx 704 in 2 days (AI crawlers requesting removed resource ids).
8. Log retention is 40 h of data, so the "7 day" views in #283 cannot be validated yet.
