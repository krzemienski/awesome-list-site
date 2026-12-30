# Code paths behind Wave 0 candidate defects (read by the lead at bfd08f7a)

## #336 shed 503s on page documents
- Path: og-middleware handler → resolveRouteWithSaturationRetry (og-middleware.ts:233-265, 2 backoffs, only for "timeout exceeded when trying to connect" / "rebuild capacity is temporarily full" / 53300) → resolveRoute (:333-364; route-meta cache, ttlMs 60_000, key = path [+?page]) → getPublicCacheValue (publicCache.ts:148-221; MAX_IN_FLIGHT 64 → "rebuild capacity…") → resolveRouteUncached (:615-626) → acquireUncachedResolveSlot (:570-594; LIMIT 5 active, MAX_WAITERS 32, then instant reject "Uncached route resolution capacity is temporarily full").
- "Uncached…capacity" is NOT in isRetryableSaturationFailure, so it never retries: instant 503.
- Response (:2566-2596): Accept text/html → SPA shell with status 503 + Retry-After 1 (client then renders normally; the HTML is the same shell). Non-HTML → JSON 503. res.locals.shed=true → http "shed" warn line.
- Who got them: traffic_hourly 7d totals: human 5xx = 86 (resource 38, subcategory 25, category 15, home 4, subsub 3, other 1); every bot class 0 5xx. BUT "human" = UA matched no bot regex (operationalTelemetry.ts:225-232). human 2xx on 11-08 (partial) = 10,692 docs vs PostHog 65 visitors / 125 pv in 7d → "human" is dominated by unidentified automation. Burst shape (86 distinct routes in seconds at 07:21:32Z) = scraper. INFERENCE, not proof: per-request UA is not logged.
- Cache structure: 60 s TTL × ~2,700 route-meta keys → a crawl of all routes is ~100% cold every minute; expired evictions 4037 vs live 0 confirms entries die by TTL, not by size.
- Open question for the fix design: is the goal (a) never shed a browser-UA navigation, (b) make cold resolution cheap enough that 5+32 never fills (longer TTL / stale-while-revalidate for route-meta), or (c) accept shedding a scraper and redefine the finish line "0 5xx" as "0 5xx to real visitors"? Needs how/architect + owner-visible tradeoff.

## #337 archived resources answer 410
- Path: og-middleware.ts:1627-1647 resource route → storage.getResource(id) → `gone = resource?.status === "archived"` → found:false → :2643 statusCode = gone ? 410 : 404. Schema: shared/schema.ts:306 resources.status text (approved|pending|rejected|withdrawn|archived). No duplicate pointer column exists.
- Mapping evidence: reports/prod-ops-2026-11-06/evidence/verified-20261107/b5-dedupe-ledger.jsonl, 27 rows {pair, archived, kept}.
- Baseline (curl -s Accept text/html, signed out, at bfd08f7a): 27/27 archived = 410, 27/27 kept = 200. e2e-evidence/20261108T1819Z/b6-baseline.tsv
- Second archive set: the crawler-hit ids 190709 and 185508 answer 410 but are in neither the B5 ledger nor scripts/data/dedup-trailing-slash-*. Their archive reason is unknown → stay 410 unless audit-log evidence names a kept row (brief: never guess). Need: total archived count + each one's audit-log reason (admin GET, read-only).
- Also still to check: the resource API (/api/resources/:id) behaviour for archived ids, and the sitemap exclusion.

## D2 scheduled backup failures without a usable cause
- Path: server/jobs/backupScheduler.ts runCycle (every 30 min, startup +2 min) → scheduledBackup.ts runScheduledBackupIfDue:113-138 (pg.Client lock conn, 5 s connect timeout, advisory lock 5117/1) → backupIfDue:91-110 → createDatabaseBackup / prune.
- The failure log is logger.error("Scheduled backup failed", error, {errorClass}) (:132). logger.emit turns an Error arg into err=message, code, status, cause (logger.ts:235-243, 281-285).
- Prod (logs-detail.json): 2× "Scheduled backup failed" at 2026-11-07T11:05:17.930Z and 12:35:18.196Z, sample {"errorClass":"Error"}, each followed by "Scheduled backup check finished {status:error}". Successful backups exist (9× "Database backup finished", newest 20261108T141011Z, by the scheduler 14:10:34Z).
- Unknown: the raw record's err field. Either the Error message was empty, or S4's summary kept only one field. PROBE: GET /api/admin/logs for 2026-11-07T11:05Z (raw record) before designing a fix. Note: the brief's D2 wants one structured outcome line per stage with duration/size/stage/instance; today the success path logs "Database backup finished" with bytes/tables/rows/ms (databaseBackup.ts), and the failure path doesn't name the stage.

## #284 condition 3, orphan watchdog retry
- orphanJobWatchdog.ts runPeriodicSweep: one retry only when isConnectionTimeout (message match through the cause chain). A success after the retry was not logged (fixed in parked commit 0af1a909).
- Prod: 23:22:24Z failure = a 14.3 s statement timeout on an UPDATE of github_sync_queue (ops "Database query failed … errorClass timeout"), NOT a connect timeout, so no retry by design. 23:23:02Z = cause "Connection terminated due to connection timeout" → retry path. 48 sweeps per "no stuck jobs" sample; failure rate in 40 h ≈ 2 / ~2400 sweeps ≈ 0.08% (inferred from a 1/min interval × 40 h).

## /api/awesome-list/listing 404 ×75
- export-link-health.ts:1727-1747: 404 "Taxonomy node not found" when level+slug isn't in the tree. Correct for a junk slug. A defect only if the slug comes from a link on the site (renamed/removed taxonomy still linked). PROBE: raw log lines with the query string (level, slug) for those 75.

## F-OPS stale callers of /api/ops/*
- STALE. Source = the Ops watch GitHub workflow (deleted; `gh workflow list --all` shows only Copilot code review). POST run-due-jobs 503×9 and GET signals 404×10 in the 40 h window; both routes answer 404 now (curl 2026-11-08). No product change needed.

## #284 conditions 1 and 2
- c1: client/src/hooks/useAuth.ts:146-166 gates /api/auth/user on the Clerk session hint; entry-server seeds the anonymous answer. Prod at bfd08f7a (fresh isolated context, home): /api/auth/user = 0, /api/config = 1 (served from HTTP cache, transferSize 0). PASS, to be re-proven by the L1-01 row.
- c2: publicCache.ts:77-78, 119-136, 251 counts live vs expired evictions and sweeps expired entries when bounds are hit. Prod health shows evictions {live 0, expired 4037}. PASS.

## R-SIGNIN-390 Clerk card off-centre at 390
- client/src/pages/AuthPages.tsx:64-88 renders `flex justify-center py-10` > `flex w-full min-w-0 flex-col items-center` > <SignIn>. clerk-appearance.ts:287-303 sets rootBox and cardBox `maxWidth: "100%"`.
- Measured (L1-16-390-centering.json): cl-rootBox/cardBox/card at left 20, right 330, width 310, in a 0..390 container.
- HYPOTHESIS (unverified): at 390 the page column is narrower than the viewport. rootBox fills the column, but the 310 px card inside it is left-aligned rather than centred, so it lands at the column's start (20). To confirm, read computed widths of main, rootBox, cardBox and card at 390 in the browser. Then compare with /sign-up and at 768 (L1 saw 10 px left there too).

## R-CONSENT-REPLIT Umami beacons after Decline
- The Replit platform injects <script src="https://i.replit.com/script.js" data-website-id=…> into the published HTML (live HTML line 578; server/index.ts:101 comment). The app does not render it.
- client/src/lib/replit-analytics.ts:7-9 is deliberate: the tracker is cookie-free, so events flow before the visitor answers. Decline drops only the app's CUSTOM events (isDeclined → localStorage analytics-consent=denied). The platform tracker's own pageview beacons (/api/send) keep firing after Decline. That matches L1-14.
- Fix direction to research (R3): Umami's documented client-side opt-out (a localStorage disable flag, or the data-do-not-track behaviour of the tracker version Replit serves). Set it on Decline and clear it on Allow. Also check the banner copy, which names GA/Mixpanel/PostHog/Amplitude but not Replit/Umami.

## Research pass 2026-11-08T20:50Z (lead, read from origin/main 5c0d66af)

### R-RESEARCH-TURNCAP: root cause CONFIRMED by code + docs
- Docs (context7 /websites/code_claude_en_agent-sdk, agent-loop + streaming-vs-single-mode): a single-shot `query()` yields a `result` with subtype `error_max_turns` and THEN throws "Reached maximum number of turns". Pinned SDK ^0.3.310.
- runAgentQuery.ts:796 sets `terminalSdkError = msg.is_error === true`; the error_max_* result carries is_error true. The catch's native-cap branch (`!terminalSdkError && (isNativeCapSubtype…)`) is therefore skipped → error emitted + rethrown → researchService.ts errorStatusOf → 'failed' (budget escapes only via isBudgetCapStop's message regex).
- Status column research_jobs.status is text (schema.ts ~1904), so a new value needs no schema diff.
- CHOSEN: `terminalSdkError = msg.is_error === true && !isNativeCapSubtype(msg.subtype)`; add TURN_STOPPED_STATUS "turn_stopped" beside BUDGET_STOPPED_STATUS, map it in finalStatusOf/errorStatusOf, show "stopped at turn cap" wherever budget_stopped is labelled; include it wherever 'budget_stopped' counts as finished (researchService.ts:1754). Investigate "Turns 4 of 3" (num_turns vs cap display) in the same lane.
- REJECTED: map turn cap to 'completed' (hides that the cap cut the run short); rename budget_stopped to a generic cap_stopped (breaks existing rows and UI filters).

### R-AUTHLOGIN-DUP: cause CONFIRMED by code + L5 evidence
- clerkAuth.ts:79-97: dedupe is the per-process Map `seenSessions`. Autoscale runs more than one instance; L5 rows 30171/30172 are 18 s apart, one Clerk session, second written on the next /admin load (other instance). Second possible path: sessionId absent on one request → key `user:<id>` differs from `sess_…`.
- CHOSEN: store sessionId in the audit row details and insert only WHERE NOT EXISTS a prior auth.login row for (performed_by, details->>'sessionId'); keep the Map as a fast-path cache. No schema diff (no publish click). resource_audit_log ≈19.5k rows.
- REJECTED: partial unique index on (details->>'sessionId') WHERE action='auth.login' (schema diff → owner Publishing-pane click for audit noise; a cross-instance race inside one request burst is the only gap it closes).

### R-SIGNIN-390: cause from CSS (verify in browser in the lane)
- layout.css:47-66: page-content-wrap pads start 20px under 640px and pads end max(pad-x, back-to-top-lane − free). At 390 free space = 0, so end ≈ the lane width; measured card at 20..330 → 20 left vs 60 right. The card fills an asymmetric column; it is centred in the column, not the viewport.
- CHOSEN (pending lane check that the back-to-top control does not render/overlap on /sign-in,/sign-up): auth pages opt out of the back-to-top lane reservation (same mechanism as data-admin), giving symmetric gutters.
- REJECTED: negative margin / translate on the Clerk card (fights the layout); changing the global phone gutter (moves every page).

### B16 commit 0af1a909 review (lead)
- Diff is small and correct: WARN with pool state on retry success; SweepRetryFailedError marks retried=true; `catch (err: any)` → `catch (err)`.
- Must drop reports/remediation-2026-11-08/PROGRESS.md from the PR (run artefact, not product). Cherry-pick only server/jobs/orphanJobWatchdog.ts onto current main.

### H-10 dead-link telemetry double POST (code read 2026-11-08T21:25Z, not yet reproduced on the current SHA)
- client/src/lib/route-monitor.ts:6-16 dedupes with a useRef, which belongs to one NotFound instance. A second NotFound instance for the same path reports again.
- NotFound is mounted from several places: App.tsx:802, :876 (conditional on nav), :966, and from inside pages (ResourceDetail.tsx:648, TagLanding.tsx:132/164, JourneyDetail.tsx:435, PublicCollection.tsx:117).
- HYPOTHESIS: on /resource/<missing>, an App-level NotFound (for example App.tsx:876 while nav resolves) unmounts and ResourceDetail's NotFound mounts. That gives two instances and two POSTs about 0.76 s apart.
- To confirm, capture briefs/prove-batch4.md B8 on the current SHA and note the initiator stack for each POST.
- Fix direction if confirmed: dedupe per path at module scope (a Set of path + visit), not per instance. Rejected alternative: server-side dedupe, because the duplicate costs a request and the server can't tell two visits apart.
