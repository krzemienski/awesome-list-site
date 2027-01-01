# Baseline, run 20261108T1819Z (prod SHA bfd08f7a from 18:51Z; earlier rows on 42bf6dc0)
| Metric | Value | Source |
|---|---|---|
| Visitors 30d / 7d (PostHog, test-filtered) | 111 / 65; pageviews 464 / 125; bounce 15.8% / 7.4% | s3-analytics.md Q1 (query-web-overview) |
| Home → category → resource → outbound funnel (30d) | 47 → 9 → 6 → 4 (19% home→category) | s3 Q2 |
| Mobile /resource INP p75 / LCP p75 | 344 ms / 2.3 s | s3 Q8 (query-web-vitals) |
| Home CLS p75 desktop / mobile | 0.116 / 0.121 | s3 Q8 |
| $exception events since 2026-09-16 | 0 (server-side capture off) | s3 Q6 |
| Rageclicks /sign-up Clerk password field | 3 in 2 sessions | s3 Q7 |
| HTTP requests in log window (40 h, 11-07 02:45Z → 11-08) | 87,659; p50 62 ms, p95 371, p99 685 | s4 logs-aggregate.json |
| Page-document 5xx by class (7d traffic_hourly) | human 86 (resource 38, subcat 25, cat 15, home 4, subsub 3, other 1); all bot classes 0 | s4 small-endpoints.json /api/admin/traffic?days=7 |
| Page documents by class (7d) | human 2xx 10,538; bot-other 5,362; bot-ai 2,421 (4xx 722); bot-search 274; qa 216 | same |
| Shed 503 bursts | 11-07 22:16Z (~291 lines), 11-08 07:21Z (86) | s4 watchdog-backup-bursts.json |
| route-meta cache | hit rate 31%, 68 rebuild failures; evictions live 0 / expired 4037; 1675 entries | s4 /api/admin/operations/health |
| Pool | max 8; active 0 / waiting 0 at sample; no saturation lines | s4 health + logs |
| Watchdog sweep failures (40 h) | 2 (23:22Z statement timeout, 23:23Z connect timeout); ≈0.08% of ~2,400 sweeps (inferred) | s4 + research/codepaths.md |
| Scheduled backups (40 h) | 2 failed (11-07 11:05Z, 12:35Z, errorClass Error only); newest 20261108T141011Z | s4 logs-detail.json |
| /api/awesome-list/listing 404 | 75 | s4 logs-aggregate.json errs |
| Removed /api/ops/* calls | POST run-due-jobs 503 ×9, GET signals 404 ×10 (source = deleted Ops watch workflow) | s4 + gh workflow list |
| Archived duplicate (B5) URLs | 27/27 answer 410; their kept rows 27/27 answer 200 | e2e-evidence/20261108T1819Z/b6-baseline.tsv |
| Anonymous home load (#284 c1) | /api/auth/user 0, /api/config 1 (from HTTP cache) | chrome-devtools isolated context rem-anon-1, 18:52Z, bfd08f7a |
| Live QA rows | 0 in resource tables; 500 audit-log matches (append-only) | s4 /api/admin/qa-rows |
| Resources | 4,323 total, 4,063 approved, 0 pending, 155 rejected, 105 other (archived/withdrawn) | s4 /api/admin/stats |
