# R-FIRSTPARTY — first-party traffic, usage, health

Read-only. Production `https://awesome.video`, revision `3fffa03fb611d610dcf9aeec216c8e1de6bc9f50` (`GET /api/version`, 200, `public-ai` sibling `version.json`, fetched 2026-11-18T22:37:43Z). No production writes.

## Authentication

| Attempt | Result |
|---|---|
| Replay of cached Clerk cookies from `~/.cache/awesome-audit/r0041-admin.state.json`, `pp7b-audit-admin.state.json`, `pp-audit-admin.state.json` (awesome.video cookies only) | **401** on all three admin endpoints at 2026-11-18T22:34:49Z. Body is `{message}` only (`traffic.json` was overwritten by the 200 below; the 401 was 26 bytes). |
| Why | `__session` JWT `exp` **2026-11-17T02:46:07Z** (issued 2026-11-17T02:45:07Z, `iss` `https://awesome.video/api/__clerk`, `azp` `https://awesome.video`). Cookie `expires` says 2027; the JWT inside expired ~44 h earlier. `__cf_bm` on `.img.clerk.com` also expired. |
| Refresh | `~/.cache/awesome-audit/refresh-audit-sessions.sh` (admin half only) via `agent-browser` 0.27.0, isolated session `av-20261118T2229Z-R-FIRSTPARTY`, credentials from `audit-admin.env` (never printed). First pass stayed on `/sign-in`: the selector click and a synthetic `b.click()` never fired Clerk's React `onClick` (no request, no error text, fields filled at 38/24 chars). A second pass — fresh `/sign-in`, fill, snapshot, click the accessible Continue ref — landed on `/` with `GET /api/auth/user` → `signedIn=true role=admin`. State saved to `r2229-admin.state.json` (mode 600). |
| Reads | Three GETs at **2026-11-18T22:39:02Z** with the fresh cookie, `X-Audit-Run: 20261118T2229Z-R-FIRSTPARTY`. All **200**. |

Responses (secrets scrubbed; none contained emails or tokens): `traffic.json`, `usage.json`, `health.json`.

## FP-1 — 28-day volume is really 12 days, and humans are 40.5% of it

- **Surface:** every page document. **Severity:** P2 (denominator, not a defect). **Status:** VERIFIED.
- **Source:** `GET /api/admin/traffic?days=28` → `traffic.json`. Query is `hour >= now() - 28 days` (`server/routes/domains/admin-traffic.ts:34-47`), but `traffic_hourly` only has rows from **2026-11-07** (table shipped that day). Series spans 12 UTC days, 2026-11-07 through 2026-11-18 (today partial).
- **Totals:** 253,387 document responses.

| Class | Count | Share |
|---|---:|---:|
| human | 102,697 | 40.5% |
| bot-other | 83,971 | 33.1% |
| bot-ai | 48,443 | 19.1% |
| qa | 12,802 | 5.1% |
| bot-search | 5,474 | 2.2% |
| bots combined | 137,888 | 54.4% |

- **Status mix:** 2xx 238,566 (94.2%), 3xx 4,611 (1.8%), **4xx 9,983 (3.94%)**, **5xx 227 (0.090%)**. Combined 4xx+5xx = 4.03%.
- **Weighting PostHog:** a PostHog page-view count covers the consenting, non-webdriver slice of the *human* 102,697, not the 253,387. Bots are 1.34× humans. QA traffic is large on 11-13 (3,615), 11-14 (4,735) and 11-15 (3,526) and ~0 on 11-09, 11-11, 11-16, 11-17 — audit days, not visitors.
- **Caveat:** counts only. `traffic_hourly` is `hour × template × class × status_class → count`; no IP, path, user agent or user. Flush is every 5 minutes plus SIGTERM, so the current hour can be up to ~5 min short (`docs/ANALYTICS.md:607-621`). The `series` is day × class only — it cannot place a 5xx in a template or an hour (PR #433 review thread, sourcery-ai, 2026-11-16).

### Per template

| Template | Total | Human | Bot | QA | 4xx | 5xx | 4xx+5xx share |
|---|---:|---:|---:|---:|---:|---:|---:|
| resource | 154,366 | 73,302 | 79,469 | 1,595 | 7,467 | 95 | 4.9% |
| tag | 40,523 | 9,209 | 31,044 | 270 | 112 | 3 | 0.3% |
| other | 18,976 | 6,003 | 5,707 | 7,266 | 2,219 | 1 | 11.7% |
| home | 18,040 | 5,562 | 11,144 | 1,334 | 0 | 5 | 0.03% |
| subcategory | 8,342 | 3,840 | 4,027 | 475 | 37 | 69 | 1.3% |
| category | 7,455 | 3,216 | 3,599 | 640 | 64 | 49 | 1.5% |
| subsubcategory | 3,112 | 813 | 2,083 | 216 | 18 | 5 | 0.7% |
| search | 1,427 | 224 | 444 | 759 | 0 | 0 | 0% |
| journey | 555 | 200 | 236 | 119 | 19 | 0 | 3.4% |
| journeys | 435 | 289 | 110 | 36 | 0 | 0 | 0% |
| collection | 156 | 39 | 25 | 92 | 47 | 0 | 30.1% |

`resource` is 60.9% of all documents and holds 74.8% of the 4xx (7,467/9,983). `collection`'s 30.1% is 47 of 156 and is mostly QA (92/156), so it is not a visitor-facing error rate. `other` carries 7,266 QA hits — audit probes of non-catalog paths.

### Daily (human / bot / qa)

| Day | Human | Bot | QA | Total |
|---|---:|---:|---:|---:|
| 11-07 | 137 | 72 | 124 | 333 |
| 11-08 | 12,919 | 10,243 | 140 | 23,302 |
| 11-09 | 11,123 | 9,220 | 0 | 20,343 |
| 11-10 | 6,616 | 9,739 | 305 | 16,660 |
| 11-11 | 6,466 | 9,455 | 0 | 15,921 |
| 11-12 | 8,902 | 13,761 | 24 | 22,687 |
| 11-13 | 8,338 | 22,234 | 3,615 | 34,187 |
| 11-14 | 8,541 | 17,702 | 4,735 | 30,978 |
| 11-15 | 9,107 | 10,069 | 3,526 | 22,702 |
| 11-16 | 8,931 | 14,913 | 0 | 23,844 |
| 11-17 | 13,899 | 12,310 | 0 | 26,209 |
| 11-18 | 7,718 | 8,170 | 333 | 16,221 |

Human traffic is ~6.5k–13.9k/day after the partial first day. 11-18 is partial (read at 22:39Z).

## FP-2 — Real member activity is small next to document volume

- **Surface:** accounts. **Severity:** P3 (context). **Status:** VERIFIED.
- **Source:** `GET /api/admin/usage` → `usage.json`, `generatedAt` 2026-11-18T22:39:02.862Z. `testDefinition` is `heuristic`. Server note (verbatim): submissions count every status; deleted accounts cascade, so all-time counts are a floor; logins count `auth.login` audit rows (one per Clerk session) and start at the deploy that restored them; API-key request counts are not tracked; `digest_last_sent` is each user's latest digest, not a send count.

**13-week series** (ISO week; the endpoint returns 13, not 4):

| Week | Logins | Sign-ups | Submissions |
|---|---:|---:|---:|
| 2026-W35 | 0 | 2 | 2 |
| W36 | 0 | 3 | 0 |
| W37 | 0 | 1 | 1 |
| W38 | 0 | 2 | 1 |
| W39 | 0 | 2 | 1 |
| W40 | 0 | 3 | 3 |
| W41 | 0 | 4 | 5 |
| W42 | 0 | 5 | 2 |
| W43 | 0 | 5 | 2 |
| W44 | 0 | 5 | 5 |
| W45 | 4 | 5 | 4 |
| W46 | 8 | 6 | 4 |
| W47 | 3 | 2 | 1 |

Logins are 0 before W45 because the counter starts at the deploy that restored `auth.login` rows, not because nobody signed in. Last four complete-ish weeks (W44–W47): 15 logins, 18 sign-ups, 14 submissions.

**Real vs test, rows/users:**

| Metric | w28 real | w28 test | all real |
|---|---|---|---|
| logins | 15 / 12 | 464 / 16 | 20 / 17 |
| submissions | 15 / 15 | 14 / 2 | 36 / 32 |
| interactions | 40 / 7 | 224 / 4 | 68 / 15 |
| favorites | 2 / 2 | 3 / 2 | 2 / 2 |
| bookmarks | 0 / 0 | 5 / 3 | 0 / 0 |
| journey enrolments | 0 / 0 | 6 / 2 | 3 / 3 |

Test logins (464 in 28 days, 16 users) dwarf real logins (15). Do not read a login or interaction funnel from PostHog without this split.

**Sign-ups by month** (real / test): 2025-11 1/1, 2026-05 4/0, 06 6/0, 07 9/76, 08 4/4, 09 11/2, 10 19/0, 11 13/16. November is the first month since July where test sign-ups exceed real ones.

## FP-3 — This instance is ready; its telemetry is since boot, not 28 days

- **Surface:** operations. **Severity:** P3. **Status:** VERIFIED for the serving instance that answered; one instance only.
- **Source:** `GET /api/admin/operations/health` → `health.json`, 2026-11-18T22:39:03Z.

| Check | Value |
|---|---|
| status | `ready` |
| last readiness probe | ready, 148 ms, checkedAt 2026-11-18T22:39:03.004Z |
| migrations | ready, completedAt 2026-11-18T21:58:07.156Z (this process booted ~41 min before the read) |
| pool | max 8, total 8, idle 8, active 0, waiting 0; since boot peakActive 8, peakWaiting 7, errors 0 |
| public cache | 306 entries, 14,315,802 bytes of 50,331,648; inFlight 0; rejectedRebuilds 0 on every namespace; one catalog-stamp invalidation |
| heavy work | active 0, queued 0, peakQueued 0 |
| query errors since boot | 0 across select 3,469, update 6, insert 15, delete 5, begin 6, commit 1, rollback 5 |
| slow queries | 13 (8 select, 2 update, 1 insert, 1 begin, 1 delete); worst update 2,700 ms, delete 2,398 ms, begin 1,901 ms |
| endpoint counters | 1,130 requests, **0 errors**, 0 slow, over 65 keys (DOC 570, GET 550, POST 10) |

Public probes at 22:37:42Z agree at the coarse level: `/api/health` `{status:ok}`, `/api/health/ready` `{status:ready}` 200, `/api/health/ai` `{status:healthy}` (`public-health.json`, `public-ready.json`, `public-ai.json`). The admin payload adds pool, cache and telemetry; the public ones do not.

These counters reset at boot (21:58Z) and describe one Autoscale instance. They cannot confirm the 28-day 5xx figure; `traffic.json` is the one that does.

## FP-4 — Umami / Replit Analytics: injected, no dashboard session

- **Surface:** analytics. **Severity:** P3. **Status:** UNVERIFIED for event counts; VERIFIED for presence.
- **What was checked:** `GET https://awesome.video/` at 22:37:42Z returned 200 HTML with exactly one analytics script, `https://i.replit.com/script.js`, and a `data-website-id` attribute. No other analytics script tag.
- **Code:** the platform injects the Umami tracker and records page views itself; the app only forwards custom events to `window.umami.track()` (`client/src/lib/replit-analytics.ts:1-5`). Decline and audit suppression set `localStorage['umami.disabled']`, and this module is the only writer (`client/src/lib/analytics-suppression.ts:18-27`). The consent banner does not list Replit Analytics as a vendor it can switch on (`client/src/lib/analytics.ts:43-48`).
- **Not read:** there is no authenticated Umami or Replit Analytics dashboard route in the cached sessions or the app. No account was created and no setting was changed. Custom-event totals are therefore **UNVERIFIED** here; page-view volume should be weighted from FP-1, not from Umami.

## How to weight PostHog

Use `traffic.json` as the denominator and PostHog as the consented-human subset.

- Human documents: ~8.6k/day over 11-08..11-17 (86,842 / 10), against 253,387 total documents in the same window.
- `resource` is the page that matters: 73,302 human hits, but also 7,467 of the 9,983 four-hundreds.
- Exclude `qa` (12,802, clustered on audit days) and the three bot classes (137,888) before comparing a PostHog funnel to "traffic".
- Do not join PostHog spikes to a template's hour: the admin endpoint has no template × hour series.
- Treat the newest hour as provisional (5-minute flush).
- Member funnels: 15 real logins and 15 real submissions in 28 days, against 464 test logins. A PostHog login count above that is test traffic or a definition mismatch.
- Since-boot `/api/admin/operations/health` telemetry (1,130 requests, 0 errors, booted 21:58Z) is a liveness check, not a traffic source.
)
</tool_call>{}

run(command=rm -f docs/history/audit/runs/20261118T2229Z/lanes/R-FIRSTPARTY/summary.json && ls -l docs/history/audit/runs/20261118T2229Z/lanes/R-FIRSTPARTY, description=Drop scratch summary and list lane artifacts)