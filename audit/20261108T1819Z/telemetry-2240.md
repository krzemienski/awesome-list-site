# Telemetry 2240 (read-only), awesome.video, run 20261108T1819Z

Read at about 2026-11-08T22:42Z via the isolated chrome-devtools page `telemetry-2240`, signed in as the audit admin.
`/api/version` returned revision `ff4d51bf5a8336703c317ec874ee542e032ed601`.

## (a) 5xx since 2026-11-08T22:31:00Z

Count: 0 server 5xx.

`/api/admin/logs?since=2026-11-08T22:31:00Z&level=warn&limit=2000` returned 12 records (scanned 42 objects, failedReads 0, truncated false, instances 4244b573 and 725589c7). None has an error level or a status of 500 or more.
- 404: `/resource/187302` (22:31:30), `/resource/187484` (22:32:44), `/resource/187459` (22:34:49), `/resource/187059` (22:35:03), `/resource/187008` (22:35:17), `/resource/187078` (22:37:19), `/resource/187070` (22:40:42), `/api/session/properties` x2 (22:37:27 and 22:37:29), `/.well-known/traffic-advice` (22:40:13), `/api/stats` (22:41:45).
- 405: `GET /api/admin/resources/191004` (22:41:57).

The log sink is at level warn and above, so any 5xx would have been logged at least at warn.

## (b) 5xx by hour since 2026-11-07T22:00Z

Caveat: `/api/admin/traffic` has no hourly output. It returns totals per template x class x statusClass plus a per-day count per class. Its `days=1`, `days=2` and `days=3` outputs are identical, so the table starts on 2026-11-07, the first day it has data.

Human page 5xx from the traffic counters (cumulative, 2026-11-07 to now): 109.
- By template: category 38, resource 38, subcategory 25, home 4, subsubcategory 3, other 1.
- Other classes have 0 5xx: bot-ai, bot-other, bot-search, qa.

Per-hour 5xx, taken from the log records (warn and above, deduplicated by time, message and rid):

| Hour (UTC) | 5xx | What they were |
|---|---|---|
| 2026-11-07T22 | 295 | 290 page `GET` shed 503s (burst at 22:16:45-47, og-middleware warn, no class field) plus 5 `POST /api/ops/run-due-jobs` 503 (22:32 to 22:59) |
| 2026-11-07T23 | 6 | `/api/ops/run-due-jobs` and `/api/ops/signals` 503 (23:07, 23:11, 23:25) |
| 2026-11-08T07 | 86 | page `GET` shed 503s at 07:21:32-40, 1 to 5 ms (no class field) |
| 2026-11-08T20 | 23 | `GET /category/encoding-codecs` shed 503 at 20:13:03, reason `route-gate`, class human, about 5.5 s each |
| all other hours, 2026-11-08T00 to 21 and T22 | 0 | only 4xx and warn lines |

Also in this window: one error-level non-HTTP line, `research` job 110 failed at 2026-11-08T19:41:37Z ("Reached maximum number of turns (3)").

Hourly 5xx by client class is not available. Only the 20:13 burst carries `class`, and it is human (23 of 23). The class field is absent from the other shed lines.

Log hits are 404 or 410 in every other hour. Peak 4xx hours were 2026-11-08T09, T10 and T11 (935, 3179 and 2229 x 404).

## (c) job-watchdog and scheduled backup, since 2026-11-08T14:00Z

- job-watchdog: 5 lines, all info "Orphan watchdog: no stuck jobs found" (18:50:42, 20:11:21, 20:23:20, 21:42:34, 22:34:01). No retry WARN, no failure.
- Scheduled backup: 1 line, 14:10:34.911Z info "Scheduled backup check finished", `{"status":"created","id":"20261108T141011Z-3c460567"}`. No failure line.

Both queries were paged back to the 14:00Z boundary (4 pages, not truncated at the end).

## Not exercised

- An hourly per-class 5xx table. The endpoint does not offer one.
- The meaning of "Scheduled backup outcome". The only matching message found is "Scheduled backup check finished".
