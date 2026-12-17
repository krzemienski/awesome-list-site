---
name: Quiet-hours latency alerts
description: Why production p95 alerts fire at night and what the public cache does about it
---
Production p95 latency alerts (around 3.5 s) during quiet hours come from a cold database, not from load. Traffic drops to about one homepage probe every 90 s. The production Postgres terminates idle connections (57P01 "administrator command") about 80–90 s after the last query. So a request that finds the 60 s public-cache TTL expired rebuilds nav, feed and counts on a cold connection (2–10 s), capped by the 3.5 s homepage SSR deadline.

**Why:** observed in deployment logs on 2026-12-17. Under real load (more than 1,000 requests per 10 min) p95 is about 250 ms.

**How to apply:** the public cache serves an expired same-generation entry for up to 10 min while one background load replaces it. Keep request paths off blocking cache rebuilds. Don't "fix" this alert by raising pool size or DB timeouts.
