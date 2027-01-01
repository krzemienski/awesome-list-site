# R-POSTHOG — wave 0 (20261118T2229Z)

Read-only. Project **109428** (Default project), timezone **UTC**, app URL `https://awesome.video`, API host `https://us.i.posthog.com`. Window **last 30 days** (queries ran ~2026-11-18T22:36Z, so roughly 2026-10-19 through now). Bot filter: `$virt_is_bot` exact `false` / `NOT $virt_is_bot` (skill `filtering-bot-traffic`). Host filter `$host = awesome.video` where SQL or typed filters allowed it. Test accounts filtered on typed tools (`filterTestAccounts: true`); the project test filter only drops localhost.

**Consent bias.** PostHog is consent-gated (`docs/ANALYTICS.md`). These numbers are consented browsers only, not site volume. First-party document counts live in `traffic_hourly` (lane R-FIRST-PARTY). Do not treat 157 visitors as traffic.

**Live revision.** `GET https://awesome.video/api/version` returned `3fffa03fb611d610dcf9aeec216c8e1de6bc9f50`, commit time **2026-11-18T21:43:25Z** (`fix: close production outage… (#471)`). PostHog `annotations-list` search `deploy` and an unfiltered list both returned **count 0**. There is no in-PostHog deploy marker. "After latest deploy" below means timestamp **after 2026-11-18T21:43:25Z**.

Raw numbers: `raw/queries.json` in this directory. Every figure below was returned by `posthog:exec` on this run. Governed catalog: project has no saved metrics (`metric-list` skipped per tool instructions); measures are noncanonical.

## 1. Error groups (affected users)

Tool: `query-error-tracking-issues-list` status `active` and `all`, order `users`, `-30d`, limit 25, test accounts on and off. Both calls returned the same **2 issues**, `hasMore: false`. SQL on `$exception` (human + bot): **3 events, 2 persons, 2 sessions**, all `NOT $virt_is_bot`, first `2026-11-17T07:22:35.878Z`, last `2026-11-17T08:55:46.725Z`.

| Rank | Issue | Users | Occ | Sessions | First / last seen (UTC) | Top frame | After 3fffa03f? | Sev | Status |
|---|---|---:|---:|---:|---|---|---|---|---|
| 1 (tie) | [Error — Script error.](https://us.posthog.com/project/109428/error-tracking/01a1e862-df8a-7123-af24-d8d5b615ee8c) `01a1e862-df8a-7123-af24-d8d5b615ee8c` | 1 | 2 | 1 | 2026-11-17 07:22:35.878 / .880 | **none** — synthetic, `handled: false`, fingerprint `940187ce…` | No (before deploy) | P3 | UNVERIFIED cause |
| 1 (tie) | [DOMException — NotFoundError: The object can not be found here.](https://us.posthog.com/project/109428/error-tracking/01a1e8b8-31d1-7bc0-819e-7f18412f838e) `01a1e8b8-31d1-7bc0-819e-7f18412f838e` | 1 | 1 | 1 | 2026-11-17 08:55:46.725 only | `removeChild` in `/assets/index-B7Nx5cP4.js` line 9 (mangled `ry`/`Tr`). Sourcemap missing: `Could not find sourcemap for source url: https://awesome.video/assets/index-B7Nx5cP4.js` | No | P2 | UNVERIFIED root (unsymbolicated) |

Ranking is a tie at 1 user. Occurrences put Script error first; DOMException is the only one with an in-app frame, so it is the one worth a browser look.

**Script error.** `query-error-tracking-issue` + `query-error-tracking-issue-events` (include stacktrace, `onlyAppFrames: false`). Chrome 156 / Android / Mobile, path `/resource/184763`, referrer `https://www.google.com.hk`, `$lib` `web` 1.438.21. Mechanism `synthetic: true`. Classic cross-origin script error with an empty stack — not a symbolicated app throw. Two events 2 ms apart, same session. Suspected surface: resource page, third-party or browser-stripped script. Severity **P3** (1 user, no frames, not after the latest deploy).

**DOMException.** Chrome iOS 158 / iOS 27.2.1 / Mobile, path `/category/community-events`, referrer `https://www.google.com`, unhandled. Top resolved name `removeChild`; every other frame is the same minified bundle, unresolved. Suspected surface: React DOM remove during category render (iOS Chrome). Severity **P2** because it is an unhandled in-app exception on a public category route, still n=1 and pre-deploy. Status stays UNVERIFIED until a sourcemap or a replay shows the node.

No other fingerprints in 30 days. Nothing first-seen after `2026-11-18T21:43:25Z`.

## 2. `$exception` / `site_error` by `error_type`

| Source | Query | Result |
|---|---|---|
| `$exception` | execute-sql count, 30d, host not required (exceptions are on awesome.video URLs in the samples) | 3 events / 2 users. Types from issue events: `Error` "Script error." ×2; `DOMException` "NotFoundError…" ×1. No `$exception` property named `error_type` (`read-data-schema` event_properties). |
| `site_error` | execute-sql `event = 'site_error' OR ILIKE '%error%'` excluding `$exception` | **ABSENT.** Taxonomy warning: `Event 'site_error' was not found`. Event `error` also absent. |
| Why | `git show origin/main:client/src/lib/analytics.ts` (`trackError` / `trackSiteError`; local HEAD `afe007fd` was 4 commits behind and was not used) | `track('error', …, { product: false })` and `track('site_error', { error_type }, { ga: false, product: false, replit: true })`. On `origin/main`, `product: false` skips Mixpanel, PostHog, and Amplitude. Replit Analytics gets `site_error` only. This lane cannot see `error_type`. |

`$csp_violation`: listed by `read-data-schema` events as **not seen in the last 30 days**. No CSP clusters, no blocked-URL table. Data-quality caveat, not a clean CSP.

## 3. Web vitals (human, host awesome.video, 30d)

Typed `query-web-vitals` (p75 bands, path cleaning, `$virt_is_bot=false`) returns band membership **without sample size**, and it splits `/resource/:id` into individual paths. Percentiles below are from execute-sql `quantile(0.75/0.95)` on `$web_vitals_*_value`, pathname digits replaced with `:id`, `NOT $virt_is_bot`, `$host = awesome.video`. Low-n rows are noise (web-vitals skill: p75 needs volume; gate used here is n≥10 before calling a band real).

Templates with any LCP n≥5:

| Route template | LCP n | LCP p75 / p95 ms | INP n | INP p75 / p95 ms | CLS n | CLS p75 / p95 | Band call |
|---|---:|---|---:|---|---:|---|---|
| `/` | 143 | 658 / 1748 | 84 | 56 / 119 | 118 | 0.047 / 0.281 | LCP+INP good. CLS p75 good; **p95 poor** (>0.25) |
| `/resource/:id` | 48 | **2429 / 5088** | 60 | 192 / **591** | 41 | 0.003 / 0.258 | LCP p75 needs-improvement (≤2500 good, >4000 poor). INP p75 good, **p95 poor**. CLS p75 good, p95 just poor |
| `/subcategory/codecs` | 14 | 568 / 1735 | 8 | 58 / 64 | 8 | 0.099 / 0.331 | LCP+INP good. CLS p95 poor, n=8 |
| `/category/encoding-codecs` | 11 | 462 / 850 | 4 | 78 / 112 | 3 | 0.086 / 0.116 | Good. INP/CLS n too small |
| `/about` | 8 | 515 / 665 | 1 | 40 | 6 | **0.183** / 0.318 | CLS p75 needs-improvement, n=6 — do not treat as site-wide |
| `/sign-in` | 6 | 492 / 551 | 3 | 52 | 6 | **0.273** / 0.395 | CLS p75 **poor**, n=6 only |
| `/terms` | 5 | 468 / 647 | 2 | 40 | 3 | ~0 | Good, thin |
| `/categories` | 5 | 2153 / 2507 | 3 | 60 | 4 | 0.050 / 0.170 | LCP p75 good-side of 2500, n=5 |

Typed tool also parked single-URL pages in **poor LCP** (`/category/community-events` 5476, `/resource/185834` 5556, `/resource/188101` 6297, `/tag/m3u8` 7320) and **poor INP** (`/resource/184952` 1824, `/resource/190002` 920, `/resource/185369` 872). SQL shows those templates at **n=1**. Status: observed, **not** a route-level regression.

Device split of `/` **plus** `/resource/:id` only (same SQL, grouped by whitelisted `$device_type`):

| Device | LCP n | LCP p75 / p95 | INP n | INP p75 | CLS n | CLS p75 |
|---|---:|---|---:|---:|---:|---:|
| Desktop | 139 | 658 / 1420 | 99 | 56 | 118 | 0.056 |
| Mobile | 50 | 2343 / 4955 | 44 | **246** (needs improvement) | 40 | 0.000 |
| Tablet | 2 | 1718 | 1 | 288 | 1 | ~0 |

Mobile LCP p75 stays under 2500 on this pooled pair; the poor tail is p95. Mobile INP p75 crosses 200 ms. Suspected surface: resource pages on mobile. Severity **P2** for `/resource/:id` LCP p95 and INP p95 (real samples, not n=1), **P3** for `/sign-in` CLS until n grows. Status: measured, not a confirmed regression vs the prior deploy (no annotation, no before-arm in this lane).

## 4. Rage / dead clicks

| Signal | Evidence | Result |
|---|---|---|
| `$rageclick` | execute-sql group by sanitized path + `$el_text`, human, 30d | **4 clicks, 3 users, 3 sessions.** `/sign-up` element text null ×3 (2 users, 2 sessions). `/about` element text `Save` ×1. |
| `$dead_click` | `read-data-schema` events + `project-get` | **ABSENT.** `capture_dead_clicks: false`. Not "zero dead clicks" — capture is off. |
| Heatmaps | `heatmaps_opt_in: true` but no heatmap query tool was called with a saved heatmap id; click text above is the autocapture/rage signal the assignment asked for | No coordinate heatmap exported |

Rage sessions (still in retention, `query-session-recordings-list`, `-30d`):

- `/about` Save — [replay 01a1a384-668e-7d1b-aef8-0599f50fecc0](https://us.posthog.com/project/109428/replay/01a1a384-668e-7d1b-aef8-0599f50fecc0) — 2026-11-03T22:25:34Z, 25s, 4 clicks, 0 console errors. TTL ~15d.
- `/sign-up` — [01a185be-5657-78c2-a27b-94feafe32d2b](https://us.posthog.com/project/109428/replay/01a185be-5657-78c2-a27b-94feafe32d2b) — 2026-10-29T03:40:06Z, 381s, 28 clicks, 35 keypresses, 0 console errors.
- `/sign-up` — [01a16c29-a1a3-744d-8bf9-0a4d1b035db1](https://us.posthog.com/project/109428/replay/01a16c29-a1a3-744d-8bf9-0a4d1b035db1) — 2026-10-24T04:27:10Z, 106s, 40 clicks, 53 keypresses.

All three are **before** the 2026-11-18 deploy. Severity **P3**. Suspected surfaces: sign-up (unlabeled target) and About "Save". Status UNVERIFIED (replays not watched; this lane did not run Replay Vision).

## 5. Funnels Q1–Q8 (`docs/ANALYTICS.md` rows)

Tool: `query-funnel`, `-30d`, human `$virt_is_bot=false`, host `awesome.video`, `filterTestAccounts: true`, ordered steps. Persons, not sessions. "No data" means the step event is absent from project taxonomy (`execute-sql` taxonomy warnings), not a 0% conversion of a populated step.

| Q | Definition used | Persons | Conversion | Largest drop | Status |
|---|---|---|---|---|---|
| 1 Activation | `page_viewed` → any of `resource_link_opened` / `resource_bookmarked` / `guest_bookmark_added` / `journey_started` (1h) | 161 → **34** | **21.12%** (median 8s) | **Step 2, 78.88%** (127 people) | Measured. `resource_bookmarked` and `journey_started` are absent from taxonomy, so the value step is effectively link-open + the 1 guest bookmark |
| 2 Retention path | `journey_resumed` → `journey_step_completed` (7d) | — | — | — | **ABSENT.** Both names not in taxonomy |
| 3 Collections | created → filled → published → shared → public viewed → public resource opened (14d) | — | — | — | **ABSENT.** No collection events in the 30d count |
| 4 Notifications | `notification_opened` → value event (1d) | — | — | — | **ABSENT.** `notification_opened` not in taxonomy. Email opens are documented as untracked |
| 5 Submit | `submit_form_started` → `submit_step_completed` → `submit_form_submitted` → `resource_submitted` (1d) | 1 → 1 → 1 → **0** | 0% at the end | **Step 4, 100%** | n=1. `resource_submitted` is **not a PostHog event** (taxonomy warning). The client steps did complete for that one person in 8s median. Edit funnel `resource_edit_started` → `resource_edit_submitted`: **no data** (`resource_edit_submitted` absent; `resource_edit_started` not in the 30d fired list) |
| 6 Recommendations | `recommendations_viewed` → `recommendation_opened` → `resource_link_opened` | — | — | — | **ABSENT** |
| 7 Onboarding | `onboarding_step_viewed` → `onboarding_step_completed` → `onboarding_completed` | — | — | — | **ABSENT** |
| 8 Feature reach | See adoption. Export funnel `export_started` → `export_downloaded`: **no data** (both names absent) | — | — | — | Partial: only palette is live in PostHog |

**Discovery** (ANALYTICS.md extra row, not Q1–Q8): `search_performed` OR `category_viewed` OR `filter_applied` → `resource_viewed` → `resource_link_opened` (1h). **38 → 13 → 7** persons. 34.21% reach a resource view, **18.42%** open a link. **Largest drop is step 2: 65.79%** (25 of 38 never `resource_viewed` inside the hour). Step 3 drops another 6 people. This is the worst *populated* step in the lane. Severity **P2** as a product-analytics gap (consent-biased, 38 people), status measured not diagnosed.

**Guest → account:** `guest_bookmark_added` → `auth_prompt_shown` → `logged_in`. **1 → 1 → 0.** Drop at login. `sign_up_completed` and `bookmarks_merged` absent. n=1, **P3**.

Among populated funnels, the largest drop-off is **Q1 step 2 (127 people, 78.88%)**. Discovery's 65.79% is the largest drop on a narrower start. Q5's 100% is one person and a missing server event, not a real last-step failure.

## 6. Replays for top errors

Both exception sessions exist (`query-session-recordings-list`, `date_from: -30d`).

| Issue | Session | Replay | Duration | Clicks | Console errors | Start URL | Note |
|---|---|---|---:|---:|---:|---|---|
| DOMException removeChild | `01a1e8b8-0007-707e-b5f9-5a63e1addbcc` | [open](https://us.posthog.com/project/109428/replay/01a1e8b8-0007-707e-b5f9-5a63e1addbcc) | 23s | 6 | **2** | `https://awesome.video/resource/184763` (exception URL was `/category/community-events`) | 2026-11-17T08:55:37Z. Short. TTL ~29d |
| Script error | `01a1e862-ce13-716c-8b75-5e864281347d` | [open](https://us.posthog.com/project/109428/replay/01a1e862-ce13-716c-8b75-5e864281347d) | 344s | 26 | 0 | `https://awesome.video/resource/184763` | 2026-11-17T07:22:36Z. Active only 59s of 344. TTL ~29d |

DOMException replay is the one to watch (console_error_count 2). Script-error replay has no console errors in the recording metadata even though `$exception` fired — consistent with a synthetic/cross-origin error the recorder did not log.

## 7. Feature adoption (Q8, consented humans)

30d event×user counts (execute-sql, host + not bot). Weekly: last 7d persons on `page_viewed` OR `command_palette_opened` = **41**; palette users = **1** event / **1** user (~2% of that 41). Not a strict WAU (page_viewed-only would be slightly lower); labeled as such.

| Event | 30d events | 30d users | Of 161 `page_viewed` persons |
|---|---:|---:|---|
| `command_palette_opened` | 19 | 6 | 3.7% |
| `search_performed` | 23 | 8 | 5.0% |
| `category_viewed` | 155 | 30 | 18.6% |
| `filter_applied` | 6 | 3 | 1.9% |
| `resource_card_opened` | 22 | 10 | 6.2% |
| `resource_viewed` | 54 | 28 | 17.4% |
| `resource_link_opened` | 49 | 33 | 20.5% |
| `submit_form_started` | 2 | 1 | <1% |
| `logged_in` | 5 | 2 | 1.2% |
| `logged_out` | 1 | 1 | <1% |
| `guest_bookmark_added` | 1 | 1 | <1% |
| export / api_key_* / onboarding_* / recommendations_* / notification_* / journey_* / collection_* | 0 | 0 | **Not in PostHog taxonomy this window** |

`$autocapture` 474 events / 90 users sits under the catalog events (SDK, not a product event). Severity for "unused features": **P3** data-quality (instrumentation dark), not proof the UI is unused — consent plus `product: false` routes hide them.

## 8. Web analytics context (not a finding by itself)

`query-web-overview` `-30d`, test accounts on, host awesome.video: **157 visitors, 683 views, 247 sessions, mean duration 126s, bounce 16.6%.** `query-web-stats` InitialChannelType: Direct 75 visitors / 510 views, Organic Search 75 / 147, Organic Social 5 / 5, Referral 4 / 21. DeviceType: Desktop 83 / 477, Mobile 74 / 197, Tablet 2 / 9. `$pageview` traffic-type split: **Regular only** (683 / 157 / 247). No bot pageviews in PostHog — expected, because bots rarely run posthog-js (`filtering-bot-traffic`). Bot volume belongs in first-party `traffic_hourly`.

## 9. Caveats (do not invent past these)

1. Consent-gated. 157 PostHog visitors ≠ document traffic.
2. `site_error` / `error` / `error_type` are not in PostHog. GA-only `track('error')` and Replit-only `site_error`.
3. `$csp_violation` and `$dead_click` capture produced **no events in 30d**. Dead click is disabled in project settings.
4. No deploy annotations. After-deploy judgment uses `/api/version` SHA time only. Both exceptions are from 2026-11-17, before `3fffa03f` (2026-11-18T21:43:25Z).
5. Sourcemaps for `index-B7Nx5cP4.js` are not in PostHog. DOMException frames stay minified.
6. Many ANALYTICS.md "live" events have **zero PostHog rows** in 30 days. Funnel names were checked against `git show origin/main:docs/ANALYTICS.md` (same Q1–Q8 table as the file read earlier; `docs/ANALYTICS.md` has no diff vs `origin/main`). Absence is recorded, not a 0% funnel.
7. Web-vital poor bands on n=1 paths are not route defects.
8. No writes, no scouts, no alerts, no notebooks. Links are project URLs only.

## Finding index

| ID | Surface | Sev | Status | One line |
|---|---|---|---|---|
| PH-1 | `/category/community-events` iOS Chrome | P2 | UNVERIFIED | Unhandled `removeChild` DOMException, 1 user, sourcemap missing, replay exists |
| PH-2 | `/resource/184763` Android Chrome | P3 | UNVERIFIED | Synthetic "Script error.", empty stack, 1 user, replay has 0 console errors |
| PH-3 | `/resource/:id` mobile | P2 | measured | LCP p75 2429 / p95 5088 (n=48); INP p95 591 (n=60); mobile INP p75 246 on `/`+resource pool |
| PH-4 | `/` CLS tail | P3 | measured | CLS p75 0.047 good, p95 0.281 poor (n=118) |
| PH-5 | `/sign-in` | P3 | thin-n | CLS p75 0.273 poor, n=6 |
| PH-6 | Discovery funnel | P2 | measured | 38→13→7; 65.79% never view a resource within 1h |
| PH-7 | Q1 activation | P3 | measured | 161→34 (21%), mostly because value events other than `resource_link_opened` are not in PostHog |
| PH-8 | Sign-up rageclick | P3 | UNVERIFIED | 3 clicks / 2 users, no element text; replays linked; pre-deploy |
| PH-9 | error_type / CSP / dead click | P3 | ABSENT | `site_error` not sent to PostHog; CSP quiet; dead clicks not captured |
| PH-10 | Q2–Q4, Q6–Q8, collections, journeys | P3 | ABSENT | Catalog events not in the 30d taxonomy — do not score them as 0% conversion |
