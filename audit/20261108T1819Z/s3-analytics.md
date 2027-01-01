# S3 PostHog analytics baseline (run 20261108T1819Z)

Project 109428, awesome.video, UTC. Queried 2026-11-08 ~18:20-18:35Z. Read-only except the dashboard and 7 insights listed at the end.
Raw outputs: `e2e-evidence/20261108T1819Z/s3/raw-outputs.md`.

## Method notes that affect every number

- The project test-account filter excludes `$host` matching `localhost|127.0.0.1`. In the last 30 days, 276 of 739 `$pageview` events (145 persons) came from localhost or 127.0.0.1 ports (our audit lanes). All 463 pageviews (111 persons) on `$host = awesome.video` are `Regular` traffic, none headless or bot by user agent or `$virt_traffic_type`.
- "With" and "without" audit traffic: with = 739 pv / 255 persons; without (test filter = prod host) = 463 pv / 111 persons. Prod-host traffic contains no property that separates our own audit sessions (no `qa` property, no distinct `$virt_traffic_type`, no headless UA). Audit sessions on the prod host cannot be removed. Probable audit bursts (inference, not provable): 2026-10-29 (145 pv from 3 persons, US direct) and part of 2026-11-04.
- Identified persons in 30d: 5 (4 `role=user`, 1 `role=admin`, the admin on 2026-10-13). Client code suppresses analytics for admin sessions.
- PostHog only sees consented visitors (posthog-js loads after the consent banner is accepted). All counts understate real traffic by the non-consent share. Unquantified.
- Sample sizes are tiny (111 prod visitors in 30 days). Treat every rate below as directional.

## Q1. Top pages, entry pages, bounce rate

Queries (typed): `WebOverviewQuery` and `WebStatsTableQuery` with `breakdownBy` `Page` and `InitialPage`, `includeBounceRate`, `filterTestAccounts: true`, `date_from -30d` / `-7d`.

| Window | Visitors | Pageviews | Sessions | Avg session | Bounce |
|---|---|---|---|---|---|
| 30d | 111 | 464 | 133 | 179 s | 15.8% |
| 7d | 65 | 125 | 68 | 156 s | 7.4% |

Top pages, 30d (visitors / views / bounce): `/` 47/165/14.9%; `/subcategory/codecs` 12/22/0%; `/about` 12/20/0%; `/categories` 7/11/0%; `/sign-in` 6/15/0%; `/submit` 5/15/37.5%; `/terms` 5/6/0%; `/resource/185070` 4/5/0%; `/resource/189710` 4/4/50%; `/search` 4/4/0%.

Entry pages, 30d (visitors / views / bounce): `/` 40/282/14.9%; `/subcategory/codecs` 10/15/0%; `/about` 6/14/0%; `/terms` 5/7/0%; `/resource/185070` 4/10/0%; `/subcategory/streaming-servers` 3/25/0%; `/resource/189065` 3/5/0%; `/resource/189710` 2/2/50%; `/submit` 2/9/37.5%.

Referrers on the prod host: direct 335 pv / 64 persons; google 86 / 38; awesome.video 23 / 6; github.com 14 / 2; facebook 3 / 3.
Device split (prod pv): desktop ~363, mobile ~95, tablet 5.

Interpretation: home is 36% of visitors and entry traffic; bounce is low overall (15.8%), so the product holds attention but traffic is very small. 7d bounce 7.4% is on 68 sessions.

## Q2. Funnel: home, category/subcategory, resource detail, outbound click

Event mapping (from `client/src/lib/analytics.ts`, `origin/main`): `$pageview` with `$pathname` `/`, regex `^/(category|subcategory|sub-subcategory)/`, regex `^/resource/`; outbound = `resource_link_opened` (also fires `outbound_link`, which is GA-only, `product:false`). Client `page_viewed` duplicates `$pageview`.

Query: `FunnelsQuery`, 4 `EventsNode` steps above, `-30d`, `filterTestAccounts`, ordered, 14d window.

| Step | Persons | Conversion from start | Median time |
|---|---|---|---|
| Home | 47 | 100% | - |
| Category or subcategory | 9 | 19.15% | 18 s |
| Resource detail | 6 | 12.77% | 39 s |
| Outbound click | 4 | 8.51% | 9 s |

Interpretation: 81% of home visitors never reach a category page in the same journey. The ordered funnel undercounts people who land directly on a category or resource (entry pages show many do), so read this as home-led journeys only. GAP: no step-level funnel for direct-landing entries; add a second funnel starting at any content page.

## Q3. Search

Events exist: `command_palette_opened` (open_method, surface), `search_performed` (search_term, result_count, surface: `search_palette` or `search_page`), `resource_link_opened` (surface). Query: `FunnelsQuery` open, query, result click, `-30d`, test accounts filtered.

| Step | Persons | Rate |
|---|---|---|
| Palette open | 4 | 100% |
| Search performed | 1 | 25% |
| Result click | 1 | 25% |

Prod-host volume in 30d: 17 palette opens (4 persons), 6 `search_performed` (5 persons), 0 zero-result searches. Terms on prod: `ffmpeg` x4 (result_count 451, 451, 451, 68), all `search_page` surface on 2026-11-07. All 94 zero-result rows in PostHog are localhost audit terms (`pp-f7db-...`), none from visitors.
GAPS: (1) palette opens are 4x higher than searches but there is no event for "typed, no submit" so the 75% drop cannot be diagnosed; (2) the zero-result visitor query list is empty, so "what do people look for and not find" has no data yet; (3) `search_page` searches are not in the palette funnel.

## Q4. Sign-up start, verified, first action

Instrumentation: `sign_up_completed` is sent with `product:false` (GA4 + Replit only; Mixpanel gets it server-side), so it never reaches PostHog. PostHog has no sign-up-start event either. Available proxies: `$pageview` on `/sign-up` or `/sign-in`, `logged_in`, `resource_bookmarked`, `guest_bookmark_added`, `auth_prompt_shown`.

Query: `FunnelsQuery` `$pageview` pathname in (`/sign-up`, `/sign-in`), `logged_in`, `resource_bookmarked`, `-30d`, test filtered.

| Step | Persons |
|---|---|
| Auth page view | 6 |
| `logged_in` | 2 (33%, median 14 s) |
| `resource_bookmarked` | 0 |

Related: `auth_prompt_shown` 5 events / 1 person (guest save toast/cap), `guest_bookmark_added` 1. All 11 `resource_bookmarked` events are on localhost (audit), none on prod.
GAP: "verified" and sign-up start are not measurable in PostHog. Recommend sending `sign_up_completed` to PostHog from the client (drop `product:false`, accept possible double-count with server Mixpanel only if PostHog is not fed server-side) and adding a sign-up-started event.

## Q5. Submit start to success

Query: `FunnelsQuery` `submit_form_started`, `submit_form_submitted`, `-30d`, test filtered.
Result: 1 person to 1 person (100%, 8 s). Raw prod events: 2 starts, 2 submits, `submit_step_completed` 7 (2 persons). `/submit` page: 5 visitors, 15 views, bounce 37.5%.
Interpretation: sample of one, no conclusion. `submit_validation_failed` is instrumented but has not fired. Not a GAP in instrumentation.

## Q6. Error tracking

Queries: `query-error-tracking-issues-list` (`-90d`, status all, test filter off); HogQL over `$exception` for 120 days.
Issues (all within the last 90 days; nothing since 2026-09-16):

| Issue | Occurrences | Users | Sessions | First seen | Last seen | Release |
|---|---|---|---|---|---|---|
| ChunkLoadError (Clerk UI chunk 6666 fails, `/api/__clerk/npm/@clerk/ui`) on `/sign-in`, `/resource/188114` | 5 | 2 | 2 | 2026-08-26 | 2026-09-16 | null |
| TypeError `undefined is not an object (evaluating 't.find')` on `/` | 2 | 1 | 1 | 2026-08-19 | 2026-08-19 | null |
| TypeError (same, first fingerprint) | 1 | 1 | 1 | 2026-08-19 | 2026-08-19 | null |

`$exception` events in the last 30 days: 0. `$exception_release` property does not exist.
GAP (important): remote config reports `$exception_capture_enabled_server_side = False` on recent production pageviews (59 of 120 in 7d; the rest have no value), and project setting `autocapture_exceptions_opt_in` is null. The client sets `capture_exceptions: true`, but the server-side switch overrides it, so exceptions have probably not been captured since 2026-09-16. "Zero errors" must not be read as healthy. Release/SHA tagging is also absent. The app reports its own errors only to GA4/Replit (`site_error`, `error` events are absent from PostHog).
Console errors (replay): see Q9. Dominated by Amplitude SDK network failures, not app code.

## Q7. Rageclicks

Query: HogQL over `$rageclick`, 30d (4 events, 3 persons, all `awesome.video`).

| Page | Element | Events | Persons | Viewport | Session |
|---|---|---|---|---|---|
| `/about` | `button.btn` text "Save" | 1 | 1 | 1440 | 01a1a384-668e-7d1b-aef8-0599f50fecc0 (2026-11-03) |
| `/sign-up` | Clerk password input (`cl-formFieldInput__password`) | 2 | 1 | 1708 | 01a185be-5657-78c2-a27b-94feafe32d2b (2026-10-29) |
| `/sign-up` | Clerk password input | 1 | 1 | 440 (mobile) | 01a16c29-a1a3-744d-8bf9-0a4d1b035db1 (2026-10-24) |

GAP: `capture_dead_clicks` is false and `$dead_click` is absent. No dead-click data exists. 3 of 4 rageclicks are the password field on sign-up, a sign-up friction signal. The `/about` "Save" button is probably the consent or preferences dialog button (unverified; selector shows only the class chain).

## Q8. Web vitals, p75, prod host, 30d

Query: HogQL on `$web_vitals`, `quantileIf(0.75)` over `$web_vitals_LCP_value`, `_INP_value`, `_CLS_value`, grouped by `$viewport_width` class.

| Viewport | LCP p75 (n) | INP p75 (n) | CLS p75 (n) |
|---|---|---|---|
| Mobile <768 | 2045 ms (56) | 186 ms (56) | 0.081 (50) |
| Tablet 768-1279 | 688 ms (33) | 56 ms (31) | 0.078 (34) |
| Desktop >=1280 | 868 ms (96) | 88 ms (53) | 0.145 (60) |

By page (n>=5 events; thresholds good: LCP <2500, INP <200, CLS <0.1):
- `/resource/:id` mobile: LCP 2327 ms (20), INP 344 ms (21, poor-ish, >200), CLS 0.032.
- `/resource/:id` desktop: LCP 1150, INP 202 (10), CLS 0.236 (7, needs improvement).
- `/resource/:id` tablet: LCP 2072 (3).
- `/` desktop CLS 0.116 (28), mobile 0.121 (23), tablet 0.077. LCP 648-832 ms, INP 56 ms.
- `/subcategory/:slug` desktop LCP 1344, CLS 0.088; mobile LCP 958.
- `/about` desktop CLS 0.222 (5); `/sign-in` desktop CLS 0.245 (4); `/tag/m3u8` mobile LCP 7320 ms (2 events).

Interpretation: mobile resource detail is the weak spot (INP 344 ms, LCP 2.3 s). Home CLS above 0.1 on desktop and mobile despite the recent CLS fixes (#232, #233), but note data predates or straddles those deploys. Counts are small; resource-detail cells have n of 3 to 21.

## Q9. Ten production sessions with the most console errors

Query: `session_replay_events` grouped by session, `max(console_error_count)`, prod first URL, 30d. Messages from `log_entries` (`log_source = session_replay`, level error) for those 10 sessions. 109 prod replay sessions exist; 9 (8.3%) have no `$pageview` event (analytics undercount).

| # | Session | Errors | Pages | Device / referrer |
|---|---|---|---|---|
| 1 | 01a138a5-f8c4-77b1-8582-8474b9c7f781 | 155 | /, /resource/189773, /subcategory/..., /category/general-tools (6+ pages, 37 clicks) | iOS Safari, google (2026-10-14) |
| 2 | 01a18fc9-100b-707f-9fe7-e524875af477 | 85 | /subcategory/test-content-sample-streams, 3 resources | Android Chrome, direct, CN (10-31) |
| 3 | 01a17081-3014-7b49-866e-c4c209d4bd13 | 27 | /resource/185070, /settings/theme, /sign-in, / | Android Chrome, google, TR (10-25) |
| 4 | 01a15d2f-182c-72ab-966d-cb6bf239b33a | 20 | / | Mac Chrome, google.com.hk (10-21) |
| 5 | 01a19ca7-730a-73d4-9f6e-aca677b7b451 | 12 | /tag/m3u8 | Android Chrome, google, IN (11-02) |
| 6-10 | 01a17032-e836-728f-be1c-1b931d5af6a8, 01a14690-abd3-765f-8e36-36164e646af3, 01a160a3-fbd9-780b-ba77-91b89cafcaf1, 01a19014-0819-7ee7-a4f4-572a9060243a, 01a18040-b408-7d3f-90bc-c99456606b57 | 6 each | `/?fbclid=...` only | Facebook referrals, iOS/Android/Windows |

What went wrong: every message in these sessions is an `Amplitude Logger [Error]` (retry-exceeded 37, Load failed 32, Failed to fetch 29, plus config/decide/remote-settings fetch failures). None are app-code errors. Cause is Amplitude requests failing (blockers, network, or a host-level block), concentrated in mobile and Facebook-referred sessions. No Replay Vision run (not cheap, and the evidence is already conclusive). Sessions with >27 errors from `127.0.0.1` are audit and were excluded.

## Q10. Daily pageviews and unique visitors, 30d

Query: HogQL `$pageview` by day with three exclusions (all, minus localhost, prod host minus bot UA).

| Day | PV all | UV all | PV prod | UV prod |
|---|---|---|---|---|
| 10-11 | 8 | 8 | 0 | 0 |
| 10-12 | 53 | 13 | 18 | 1 |
| 10-13 | 31 | 7 | 30 | 6 |
| 10-14 | 12 | 2 | 12 | 2 |
| 10-15 | 3 | 2 | 3 | 2 |
| 10-16 | 18 | 4 | 18 | 4 |
| 10-17 | 5 | 3 | 5 | 3 |
| 10-18 | 1 | 1 | 1 | 1 |
| 10-20 | 4 | 3 | 4 | 3 |
| 10-21 | 30 | 4 | 30 | 4 |
| 10-22 | 9 | 2 | 9 | 2 |
| 10-24 | 22 | 3 | 22 | 3 |
| 10-25 | 4 | 1 | 4 | 1 |
| 10-26 | 6 | 3 | 6 | 3 |
| 10-27 | 19 | 6 | 19 | 6 |
| 10-28 | 2 | 2 | 2 | 2 |
| 10-29 | 146 | 6 | 145 | 5 |
| 10-30 | 2 | 2 | 2 | 2 |
| 10-31 | 8 | 2 | 8 | 2 |
| 11-01 | 5 | 3 | 5 | 3 |
| 11-02 | 3 | 3 | 3 | 3 |
| 11-03 | 13 | 9 | 13 | 9 |
| 11-04 | 265 | 137 | 46 | 22 |
| 11-05 | 28 | 19 | 16 | 11 |
| 11-06 | 9 | 3 | 9 | 3 |
| 11-07 | 31 | 13 | 31 | 13 |
| 11-08 | 2 | 2 | 2 | 2 |

Anomalies: 2026-10-29 spike is 145 pv from 5 persons (3 persons, 139 pv, US direct), most likely an audit or crawler-like session burst, not demand. 2026-11-04 shows 265 pv / 137 uv overall but only 46 / 22 on the prod host; 219 pv came from audit localhost ports. Deploy days: 11-07 has 31 pv / 13 uv (normal), 11-08 has 2 / 2 (partial day, last event 15:49Z). No deploy-day anomaly in prod traffic or errors; daily replay console errors were 3 (11-07) and 6 (11-08). Baseline prod traffic is 2-30 pv and 1-9 visitors on a typical day.

## Improvement candidates (ranked by users affected x traffic)

1. Home to browse drop-off. Evidence: 47 home visitors, 19.15% reach a category page, 8.5% an outbound click (30d). Home is 36% of visitors. Suspected cause: home does not route to categories strongly, or visitors satisfy themselves on-page. Measure: home to category conversion, baseline 19.15%; also home bounce 14.9%.
2. Mobile resource-detail performance. Evidence: `/resource/:id` mobile LCP p75 2327 ms, INP p75 344 ms (n 20/21); mobile overall LCP 2045 ms. Mobile is about 20% of prod pageviews. Suspected cause: heavy client work or large above-fold content on detail page. Measure: mobile resource INP p75, baseline 344 ms; LCP baseline 2327 ms.
3. Home CLS above 0.1. Evidence: home CLS p75 desktop 0.116 (n=28), mobile 0.121 (n=23); desktop overall 0.145. Home is the top entry. Suspected cause: late-loading sections despite #232/#233; verify post-deploy. Measure: home CLS p75, baseline 0.116 desktop / 0.121 mobile.
4. Search engagement. Evidence: 17 prod palette opens by 4 people, 6 searches; funnel 4 to 1 to 1; palette to query 25%. Suspected cause: low discoverability or empty-state palette. Measure: palette open to `search_performed`, baseline 25% (n=4); add an event for typed-no-submit first.
5. Sign-up friction. Evidence: 3 of 4 rageclicks on the Clerk password field (`/sign-up`, 2 sessions incl. mobile 440 px); auth page to login 33% (6 to 2); no sign-up completion event in PostHog. Suspected cause: password rule feedback unclear. Measure: sign-up page to `sign_up_completed` once sent to PostHog; rageclicks on `/sign-up`, baseline 3 per 30d.
6. Observability coverage. Evidence: server-side exception capture off, 0 `$exception` in 52 days, no dead-click data, 8.3% of prod replay sessions lack `$pageview`. Suspected cause: remote config switch off, consent gating, blockers. Measure: `$exception` event count and prod replay sessions with `$pageview` share, baseline 91.7%.
7. Amplitude request failures. Evidence: all top-10 console-error sessions (155 to 6 errors) are Amplitude SDK failures, concentrated on mobile and Facebook referrals. Suspected cause: blocked vendor domain or CSP, not the app. Measure: replay `console_error_count` per prod session, baseline: 10 sessions averaging 44 errors; target 0 non-app errors.
8. Outbound click rate on resource pages. Evidence: 6 resource-detail persons to 4 outbound (66.7% of those who reach detail). Prod `resource_link_opened` 31 events / 23 persons. Suspected cause: fine already; main loss is upstream. Measure: resource view to outbound click, baseline 66.7% (n=6); low priority.

## Defect signals

- Server-side exception capture disabled (config): `$exception_capture_enabled_server_side = False` on prod pageviews, 0 exceptions since 2026-09-16. Count 0; users unknown. Evidence page: any, e.g. session 01a0a8ad-5af7-7bc4-af58-5e8b8ebbaf48 was the last captured exception.
- ChunkLoadError loading Clerk UI chunk 6666 (`/api/__clerk/npm/@clerk/ui@1.30.8` and `@1.33.0`): 5 occurrences, 2 users, `/sign-in` and `/resource/188114`, last 2026-09-16, sessions 01a0405f-6c91-7a60-a7f1-0018910e5133 and 01a0a8ad-5af7-7bc4-af58-5e8b8ebbaf48. Suggests the Clerk proxy path failed to serve a chunk. No recurrence in 30d.
- TypeError `t.find` on `/` (2026-08-19, 1 user, 3 events): session 01a01a24-e3fa-7430-8026-9b5be81cd04d. Old, not recurring in 30d.
- Rageclick on Clerk password input at `/sign-up`: 3 events, 2 persons, sessions 01a185be-5657-78c2-a27b-94feafe32d2b (desktop 1708) and 01a16c29-a1a3-744d-8bf9-0a4d1b035db1 (mobile 440).
- Rageclick on `/about` "Save" button: 1 event, 1 person, session 01a1a384-668e-7d1b-aef8-0599f50fecc0.
- Poor INP on mobile `/resource/:id`: p75 344 ms, 21 events, 26 persons seen in the page cell. No single session id; representative: iOS/Android resource sessions listed in Q9 (01a17081-3014-7b49-866e-c4c209d4bd13 visited `/resource/185070`).
- Amplitude fetch failures flood replay console: 155 errors in session 01a138a5-f8c4-77b1-8582-8474b9c7f781 (iOS Safari, 11 pageviews). Vendor-side, not an app bug, but it hides real console errors.
- Analytics undercount: 9 of 109 prod replay sessions without `$pageview` (for example 01a14690-abd3-765f-8e36-36164e646af3, Facebook referral, `/?fbclid=...`).

## Gaps summary

- No exception data after 2026-09-16 (server-side capture off); no release/SHA on exceptions.
- No dead-click data (`capture_dead_clicks` false).
- `sign_up_completed` and sign-up start absent from PostHog; "verified" step unmeasurable.
- No typed-no-submit search event; zero-result visitor queries: none occurred.
- Prod-host audit traffic cannot be separated by any property.
- Consent gating: unquantified invisible traffic.

## Dashboard and insights

Dashboard: https://us.posthog.com/project/109428/dashboard/2322078 ("awesome.video · production health", id 2322078, newly created, none existed).
Tile layout and `dashboard-insights-run` were not executed, so rendering of the tiles is UNVERIFIED; each insight was created with the dashboard id and each underlying query was run successfully beforehand (except the two trend charts and the SQL vitals tile, whose saved forms I did not re-run).

Insights added (all on that dashboard):
1. Daily pageviews and visitors (prod host, 30d): https://us.posthog.com/project/109428/insights/RJxhR4x1
2. Browse funnel: home to category to resource to outbound click: https://us.posthog.com/project/109428/insights/HYxjz9pL
3. Top pages with bounce rate (30d): https://us.posthog.com/project/109428/insights/8PeLR2fI
4. Web vitals p75 by viewport class (prod, 30d): https://us.posthog.com/project/109428/insights/vWkUtcU2
5. Errors and frustration: exceptions and rageclicks (prod): https://us.posthog.com/project/109428/insights/hJ1dHJ1R
6. Search funnel: palette open to query to result click: https://us.posthog.com/project/109428/insights/m88Pk1v2
7. Submit funnel: start to success: https://us.posthog.com/project/109428/insights/4KO1Y040

No sign-up funnel insight was saved because its middle and last steps are proxies (Q4 gap).
