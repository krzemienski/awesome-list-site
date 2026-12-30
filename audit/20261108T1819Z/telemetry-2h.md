# Telemetry 2h (read-only), awesome.video, run 20261108T1819Z

Read 2026-11-09 about 02:59Z via isolated chrome-devtools page `telemetry-2h`, signed in as the audit admin. `/api/version` returned revision `dece06ae485f5e3e381c22b577b0fa2bd80b264c`. Endpoint: `/api/admin/logs?since=2026-11-09T00:49:00Z&level=<warn|error|info>&limit=2000`, paged with `until=nextUntil` where `truncated` was true.

## Coverage

- Window asked: 00:49:00Z to now.
- Level=info (all levels): 7 pages, 12,464 unique records (12,238 info, 226 warn), failedReads 0, final page truncated false. First record 2026-11-09T00:49:00.807Z, last 2026-11-09T02:58:47.714Z. That is 2 h 9 m 47 s.
- The sink keeps info and above. Info lines are present, so a 5xx cannot hide below the sink level.
- Instances seen: `awesome-list-site.replit.app-8a78b447` (pre-publish) and `...-bfc330c2` (current, started 00:52:48Z).
- Of the 12,339 http-area records: 200 x12102, 304 x10, 204 x1, 401 x1, 404 x214, 405 x1, 410 x10. Per hour (UTC) http records: 00h 1,015; 01h 5,689; 02h 5,635.

## (a) Records with status >= 500 since 00:49:00Z

None. Count: 0. Status codes seen are 200, 204, 304, 401, 404, 405 and 410 only. Cross-check with level=warn alone (224 records, first 00:50:41Z, last 02:56:11Z, failedReads 0, not truncated): also 0 with status >= 500. No record carries `shedReason` or `clientClass`, since none is a shed 503. The only field keys in the window are status, ms, group, rid, command, recovered, queued, processed, deleted, batches, batchLimitReached, mode.

## (b) job-watchdog lines since 00:49Z

One line only:
- 2026-11-09T00:52:50.299Z, info, area job-watchdog, instance bfc330c2: "Orphan watchdog: no stuck jobs found"

Quoted-term search over all 12,464 records for "retry succeeded", "retried", "sweep failed": 0 hits. This watchdog line is the startup run of the new instance (00:52:50Z, about 26 s before the 00:53:16Z publish stamp). No later watchdog line appeared in the window; the earlier lane saw periodic ones in the previous deploy, but I did not see any periodic one here. No scheduled-backup "finished" line appeared either: only "Backup scheduler initialized (every 30 minutes)" at 00:52:50.021Z. I did not establish whether the backup logs only when it creates one.

## (c) Error-level lines since 00:49Z

None. `level=error` query: 0 records (scanned 179, failedReads 0, truncated false). The full info-level set also holds 0 error or fatal records. Non-http warn: 1 (`contributions:dead-link`, path /resource/185508, 02:32:29Z, a 404 telemetry line).

## Other things seen

- 96 info "Slow database query" lines (area ops, e.g. `{"command":"select","ms":767}`), 00:51:13Z to 02:56:27Z. Not errors.
- Startup sequence of bfc330c2 at 00:52:48 to 00:52:50Z: migrations ran, journal verified (36 recorded), "Serving on port 5000".
- Hour 02 has 185 4xx (404/410) of 5,635 requests, versus 36 in hour 01. Not examined further.

## Not exercised

- The traffic counters endpoint (`/api/admin/traffic`) for human page 5xx; only the log sink was read.
- Records before 00:49:00Z, and anything after 02:58:47Z.
- Whether the sink drops records on the instance that served before the publish (8a78b447 appears in the data; its coverage looked normal, failedReads 0).
