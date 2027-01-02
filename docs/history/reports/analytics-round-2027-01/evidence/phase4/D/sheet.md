# Lane D fix sheet (HEAD 30b7b9b3b, prod 68bf81287). Reading and GETs only; no edit, build or server run.
"Local DB" = a throwaway clone (see memory local-admin-verify-recipe). Order: severity, then people affected.

## D-N1 · Medium · A member with a confirmed email can be refused for good (code only)
1. Real. Gate compares Clerk's verified addresses with `users.email`, which is written once at first sign-in and never re-synced (server/clerkAuth.ts ensureDbUser: early return of the existing row, ~l.140; comment "never re-synced").
   - Members can change email: client/src/components/profile/AccountSecurityCard.tsx:51 opens Clerk's user profile.
   - Change the primary address and remove the old one -> catalog-contributions.ts:781-796 `clerkUserHasVerifiedEmail(clerkUserId, oldEmail)` is false forever -> 403 email_unconfirmed on submit (l.905) and suggest-edit (l.1302).
   - Same if the row's email is NULL (token without the `email` claim at first sign-in): `identity && email &&` refuses always.
   - Keeping the old verified address on the account avoids it.
2. What the member sees (SubmissionHold.tsx -> EmailVerifyPanel): "Confirm your email address before you send this. Your entries are still here." + "Verify email". The panel verifies the PRIMARY address (ClerkRuntime.tsx:90-101). New primary unverified: code works, "Email confirmed, choose Submit again" -> refused again, loop. Already verified: Clerk rejects prepareVerification and its error is shown (text not run). No way out except re-adding the old address.
   Rare (needs an email change). Blocks contributions completely for whoever hits it.
3. Repro: local DB, member signed in; `update users set email='<REDACTED>' where id='<member>';` (Clerk account keeps its verified test address). Submit a resource. Wrong: 403 email_unconfirmed, panel loop.
4. Smallest fix: gate on "Clerk PRIMARY email is verified" (what the panel verifies), no dependence on the row. Add `clerkUserPrimaryEmailVerified(clerkUserId)` in server/lib/clerkAccountLink.ts; use it in refuseUnconfirmedEmail; drop `email &&`.
   Neighbors: digestService.ts:237 must keep the row match (it sends mail to users.email), so digest has the same staleness (verify panel loop on "turn on email"; lane C file). Syncing users.email from Clerk would fix both but changes a stated design and the UNIQUE(email) rules: not proposed.
   Submission limits group by row email domain (catalog-contributions.ts:909): unaffected.
5. Files: server/lib/clerkAccountLink.ts (110 lines, unowned); server/routes/domains/catalog-contributions.ts (1466 lines, OVER 500, OWNED BY LANE E: E or lead makes the 3-line edit). No initial JS.
6. Live: signed in; audit member submits/gets past the gate (use a suggestion that cleanup can delete). The stale-row case only locally.

### The 52 refused accounts (7 days, 84 POSTs; 19 of them also submitted successfully)
- Nothing shows these 52 are stale-email cases; they fit never-confirmed or QA better. Code reading cannot tell. No log line records which branch refused.
- The 19 overlap: confirmed in between (panel works) or refused after succeeding (bug). Deciding needs one ~80-request info-level log read comparing times; not run while Lane B measures. Lead's call.
- Suggested with the fix: one warn line on refusal with reason (no address).

## 2 · Medium · Repeated query value: 500, or silent empty 200 (live, reproduced)
1. Real. 2. Public API and scripted callers; our client sends none (no caller in client/ or scripts/ passes a query to /api/public/resources, /api/journeys or /api/awesome-list; static-data.ts:69 fetches the tree bare).
3. `curl '.../api/public/resources?search=a&search=b'` -> 500; `...?category=x&category=x` -> 200 total 0; `/api/journeys?category=General%20Tools` twice -> [] (once -> 1); `/api/awesome-list?category=media-tools` twice -> 0 (once -> 836).
4. Cause: genericQueryValue allows arrays (server/contracts/inference.ts:289) and handlers cast `as string` (server/api/public.ts:206-208, journeys-recommendations.ts:84; export-link-health.ts:1536 awesome-list destructure).
   Decision: 400. OpenAPI declares each as a string (endpointSchemas.ts:622-631, 824-831); listing, kinds/counts, subcategories, related already answer 400. Only /api/resources and /api/search take the first value, and say so (endpointSchemas.ts:607-609): leave them.
   One contract-layer fix: in inference.ts add `singleValueQuerySchema(keys)` = buildGenericQuerySchema().extend(each key: boundedQueryString.optional()); pass it as `guard` for public/resources (category, subcategory, search), awesome-list (category, subcategory, subSubcategory), journeys (category). Handlers unchanged. Response: 400 validation_failed, same envelope as siblings. Also rejects `category[]=x`.
5. server/contracts/inference.ts (316), server/contracts/endpointSchemas.ts (892, OVER 500). OpenAPI output unchanged. No initial JS.
6. Live, no sign-in: the four URLs -> 400; single values -> same totals as today.

## H6 · Medium · Redirect detection (admin link health; code only)
(a) Real. A link that fails pass 1 and is alive on the browser recheck keeps pass-1 `finalUrl` (linkHealthService.ts:329-343 drops `v.finalUrl`), so a redirect seen only by the browser UA is not listed.
    Fix: `if (v.confirmedAlive && v.finalUrl) r.finalUrl = v.finalUrl;`. Only confirmedAlive: a 403 login wall reached by redirect must not become a rewrite target (remediation rewrites URLs).
(b) Real in code, latent: comparableUrl (linkRemediation.ts:74) is a string compare, so `HTTP://Host.com:443` counts as a redirect. Live catalog: 0 of 4267 URLs have an upper-case host or default port.
    Fix: normalise with `new URL(url).href` (try/catch) before stripping fragment and slash. Used by sameUrl/endsElsewhere and the failure-streak key (health :368,:385), both sides alike.
2. Admin only, per scan. 3. Local DB: approved resource pointing at a server that 403s the bot UA and 301s the browser UA; run a scan; wrong = healthy and not under redirects. (b) seed `https://Example.com/x`.
5. linkHealthService.ts (471), linkRemediation.ts (482). No initial JS. 6. Admin, next scan (signed in).

## 3 · Low · `%00` in category gives 500 (live, reproduced)
1. Real. 2. Anyone sending junk; no normal use.
3. `curl '.../api/resources/kinds/counts?category=%00'` -> 500.
4. That route's strict schema doubles as its guard and has no control-character check (endpointSchemas.ts:113-116, 772; install.ts:505-507). Fix with item 2's helper: `guard: singleValueQuerySchema(["category"])`; keeps 400 validation_failed for NUL and repeats, handler keeps invalid_category for blank/>200 (docs/API.md:234; an empty value moves from validation_failed to invalid_category unless the helper adds min(1): add it here).
5. Same two contract files. 6. Live, no sign-in: 400; `?category=encoding-codecs` unchanged.

## D-3 · Low · Removed-resource (410) pages are reported as dead links
1. Real (751 page 410s in 7 days; dead-link rows for those ids). 2. Admin log noise, every visitor/script-running crawler on a removed page.
3. Local DB: archive a resource, open /resource/<id> in a production build, watch for POST /api/telemetry/dead-link (dev build only logs "[route-monitor] dead link" to console).
4. client/src/pages/not-found.tsx:52 `useMissingRouteTelemetry(true)`. Fix: move below notFoundReason (l.59) and pass `notFoundReason !== "resource_removed"`. ResourceDetail.tsx:710-713 already sends that reason for 410. 404 reporting unchanged.
5. not-found.tsx (155), lazy chunk; no initial JS. 6. Live, no sign-in: a known 410 id -> no dead-link request; unknown path -> one request (that one writes a log line).

## E13 · Low · Log paging can stick at busy hours
1. Real (reproduced at function level by Lane E; not seen on production: 84 requests, never repeated). 2. Admin/operator only; no UI calls it.
3. queryLogs with an in-memory store, 120 objects in each of 4 hours: page 2 returns 0 records and the same nextUntil.
4. admin-logs.ts:111 counts the spill hour (after `until`) against MAX_OBJECTS, so the next page can be the spill hour alone. Fix: `names.length > 0` -> `i > 1 && ...` so the hour containing `until` is always taken (at most 2x MAX_OBJECTS).
5. admin-logs.ts (184). 6. Admin GET: follow nextUntil through 7 days, each differs.

## H28 · Low · Refusal after a redirect judged by the source host
1. Real. 2. Admin; a link redirecting to web.archive.org that refuses is marked dead.
3. Local DB: resource URL on a server answering 301 to https://web.archive.org/... with that host refusing (needs a blocked request/hosts entry).
4. linkChecker.ts browserVerifyLink catch calls classifyBrowserVerification(code, url) with the START url. node-fetch names the failing hop in the message ("request to <url> failed"). Fix: take that URL for the ECONNREFUSED host test. Callers: health scan, remediation :469, exportLinkGate.ts:86.
5. linkChecker.ts (899, OVER 500). 6. Admin scan; not reproducible on demand.

## H14 · Low · Streak lookup not retried
1. Real: linkHealthService.ts:357-370 two bare queries; neighbours use retryOnDatabaseDrop. 2. Admin; one dropped socket fails a whole scan.
3. Local: kill the DB connection as pass 2 ends (pg_terminate_backend); scan fails.
4. Wrap both in `retryOnDatabaseDrop(logger, 'Link scan streaks', ...)`. 5. linkHealthService.ts. 6. Admin scan completes (fault not forceable on prod).

## H17 · Low · Status write failure adds a second failed row
1. Real: syncService.ts adds the queue row then updateGithubSyncStatus (~l.878); if that throws, the catch inserts another row (~l.930). 2. Admin import history.
3. Local DB: trigger that raises on UPDATE of github_sync_queue; run a failing import; two rows.
4. Declare `queueRow` outside the try; in catch reuse it (`queueRow ?? await add...`); wrap the status update in try/log so history is still written.
5. server/github/syncService.ts (1620, OVER 500). 6. Admin, local only.

## E16 · Low · Import silently skips valid lines
1. Real (Lane E reproduced the parser). Reach today: 0 (4267 of 4267 parse; our export encodes parentheses). Bites hand edits / merged PRs.
3. parseAwesomeList on `[T](https://en.wikipedia.org/wiki/Codec_(video)) - d`, `[C](url) (C++) - d`, `[D [beta]](url) - d`: all dropped.
4. parser.ts:180,192. Fix: allow one level of nested [] in titles and () in URLs, and an optional "(...)" before the separator; also count unmatched `- [`/`* [` lines into warnings so nothing is silent. Callers: syncService.ts:581 (import and preview), cli/parse-list.ts has its own function.
5. parser.ts (369), possibly syncService.ts for the warning. 6. Admin dry run, local.

## Rejected
- H29 related list repeats a destination: code gap is real (relatedResources.ts:115 ignores host case, fragment, utm) but a GET of the live tree found 0 pairs among 4267 resources that differ only that way (0 duplicate destinations at all). No live list can repeat one. No change.

## Second unit

### D-N2 · Low · The 50 database timeouts (10-22 s): background reads, no code fault reproduced
Attribution by records within 1.5 s on the same instance (query text is only in the public-cache failure records):
- 35: background refresh of `catalog-tree` alone: `select <all columns> from resources where status='approved' order by lower(title), ...` (the whole catalog).
- 7: one moment with catalog-body (approved resources ordered by coalesce(approved_at, created_at)), catalog-nav (categories by name), catalog-taxonomy (kind counts CASE), the catalog stamp check and the traffic flush (includes the 1 insert).
- 6: enrichment job database operations (2 of them with a tree refresh). 1: body/nav/taxonomy refresh. 1: nothing nearby.
- No visitor route: all background; the cache served the previous value.
- Indexes (shared/schema.ts:339-352): status and (status, category) exist; none on lower(title). A sort of ~4.3k rows is not a 10 s cost, so a missing index is not the explanation.
- `query_timeout` is 10,000 ms (server/db/index.ts:40-60), yet records run to 22,507 ms. A client timer that fires late means the process was blocked or paused. Inference: the deployment is `autoscale` (.replit:10) and refreshInBackground (publicCache.ts:265-298) reads several MB after the response has gone, when CPU may be throttled. A dead pooled socket (the cause db/index.ts describes) gives ~10 s, not 22 s. Not provable from logs or locally.
- 34 of 50 are one instance on 12-26/27; 1 since 12-29T14 (962d3ba0f, 12-31, changed the cache; too few samples to credit it).
- Proposal: no change now. To settle it: record event-loop lag beside "Database query failed".

### D-N3 · Low · One admin action makes other admin screens fail (code traced; local run not yet done)
1. Real in code. server/ops/heavyWork.ts:32-34: ONE active slot per instance for all labels, 2 queued, 2,000 ms wait.
   Holders: contribution preview, contributions preview, reconcile, decide, the scheduled contribution review (contributionReviews.ts:176; also started by POST /api/jobs/contribution-review), catalog export, database export, backup (manual and scheduled), catalog validation, automatic/manual seed, link-scan catalog read.
   reviewQueue() is GitHub network work and holds the slot throughout; linkHealthService.ts:252-255 already records that doing so "made every GitHub sync, export and backup 503".
2. Admin only. Seen: 3 preview 503s within 6 s on 12-30T19:29 (each 2.0-2.5 s) and 3 contributions 503s. What held the slot is not logged.
   Messages: preview says busy, retry; export/backup routes answer 503.
3. Repro (local, after go): open Admin > review inbox with ?review=<key> (or click "preview" in GitHub sync), and within its run press Export or Backup. Wrong: 503 after 2 s although nothing is broken.
4. Smallest fix: give "github-sync" its own slot in heavyWork.ts (network-bound; the memory bound the slot protects stays for export, backup, validation, seed). Review operations still serialise with each other, which decide/reconcile need.
5. server/ops/heavyWork.ts (unowned). No initial JS. 6. Admin: start a preview, then an export; export succeeds.

### Refused accounts: counts (info-level log read, 83 requests at under 1/s; `logs-submitted.jsonl`)
- 84 refusals, 52 accounts; 264 successful submissions, 37 accounts (two high-volume accounts, 125 and 104, none of them refused).
- 19 refused accounts also succeeded: ALL refusals came BEFORE the first success, none after. Gap from last refusal to first success 20-514 s (median ~50 s). The confirm-email panel works; no sign of D-N1 among them.
- 33 accounts never succeeded in the window.
- QA windows (heuristic: within 10 min of a submission by the two high-volume accounts or of a 401/403 on /api/admin; 13% of the week): 19 of 84 refusals; accounts: 8 wholly inside, 8 partly, 36 wholly outside. Outside a window is not proof of a real person.
