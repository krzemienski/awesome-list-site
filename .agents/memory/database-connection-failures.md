---
name: Database connection failures
description: How to tell the four kinds of database connection failure apart in production logs, and how public reads must handle a drop
---
Name the kind before changing anything; each has a different fix.

- **Idle drop (code 57P01, steady hourly rate, little traffic):** the database ends connections about 80–90 s after the last query. Harmless when nothing was running.
- **Full pool ("timeout exceeded when trying to connect", with slow queries on many public addresses):** queries hold every connection. Find the heavy query; see `tag-query-load.md`.
- **Frozen server (connect or read timeouts on one background job's progress writes):** Autoscale paused the server between requests; see `autoscale-background-work.md`.
- **Failed heavy job start ("capacity is temporarily full"):** the app's own limit, not the database.

**Why:** all of them read as "database connection failed", and raising the pool size or timeouts hides a full pool and helps none of the others.

**How to apply:** public reads go through `publicRead` and background steps through `retryOnDatabaseDrop`. They repeat only a fast disconnect, never a timeout or a full pool, because repeating those adds load. A repeated write must be safe if the first COMMIT landed. To check, end connections with `pg_terminate_backend` in development while using the app. Drops that hit between queries prove nothing: use uncached addresses.
Before testing an enrichment job, request the AI router once: when its tunnel is down (error 530), every item fails and looks like a database fault.
