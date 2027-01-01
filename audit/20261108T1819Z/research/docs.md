# R3 versioned docs (context7, 2026-11-08)
Pins from package.json: pg 8.20.0, express ^4.21.2, drizzle-orm ^0.45.4, drizzle-kit ^0.31.11, @tanstack/react-query ^5.60.5, @clerk/react ^6.14.1, @clerk/express ^2.1.55, posthog-js ^1.409.4, vite ^7.3.7.

## pg / pg-pool (/brianc/node-postgres)
- `pool.connect()` with the pool full: the request is queued in `_pendingQueue`. With `connectionTimeoutMillis` set, a waiter that is not served in time gets `Error('timeout exceeded when trying to connect')` (pg-pool index.js connect()).
- A NEW client that fails to connect within `connectionTimeoutMillis` gets `Error('Connection terminated due to connection timeout', { cause })` (newClient()).
- Consequence for us: the two strings orphanJobWatchdog.isConnectionTimeout and og-middleware.isRetryableSaturationFailure match are the documented ones. The watchdog's 23:22Z failure (statement timeout on an UPDATE) is neither, so not retrying it is correct by design.
- `pool.waitingCount` = requests queued for a client (docs/apis/pool.mdx). It is the right field to log for saturation.
- Pool sizing guide: "if your app is starved for db connections, you probably want to … make [queries] execute faster, or cache". It argues for reducing cold work (route-meta TTL) over raising `max`.

## Express 4.21 (/expressjs/express/4_21_2)
- `res.redirect(301, '/new-route')` is the documented permanent redirect. The codebase already uses it in og-middleware.ts:2485 and :2513.

## Drizzle 0.45.4 (/drizzle-team/drizzle-orm/0.45.4)
- Self-referencing FK: `.references((): AnyPgColumn => table.id)`.
- Repo practice: hand-written SQL migrations in migrations/NNNN_*.sql, applied by the boot migrator (server/index.ts:586 runMigrations). The replit-deploy skill says a shared/schema.ts change makes publish_app refuse, so the owner reviews the schema diff in the Publishing pane. A new column therefore costs an owner click on every environment.
- Design input for #337: `resources.metadata` (jsonb, default {}) already exists (schema.ts:318). Storing `metadata.duplicateOf` needs no migration and no owner schema review, but gives up the FK integrity check. Decide in the #337 design.

## Umami tracker (/websites/umami_is)
- Per-visitor opt-out: `localStorage.setItem('umami.disabled', 1)` stops the tracker for that site; `localStorage.removeItem('umami.disabled')` re-enables it (docs.umami.is/docs/exclude-my-own-visits). Error tracking respects the same flag (docs/error-tracking#privacy).
- `data-do-not-track` only reacts to the deprecated browser DNT signal, and the platform injects the script tag, so we can't set it. Rejected.
- Fix direction for R-CONSENT-REPLIT: on Decline set `umami.disabled=1`; on Allow remove it. Unverified until checked in a browser: that Replit's i.replit.com/script.js build honours the flag. Probe it before building: set the flag in a fresh context, reload, and count /api/send beacons.
