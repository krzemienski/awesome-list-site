# Analytics improvements, December 2026

Status: IN PROGRESS. Workstreams 2 to 5 are not started yet. This file is updated after each workstream.

Base: `origin/main` was `f02f32e2` when the brief arrived; branches are rebased onto `03818a91` (main after the owner allowed pushes to `main`). Local data: a disposable clone of a 4,034-resource QA database (`awesome_analytics_ws`), with one resource (184759) set to `archived` locally to exercise the 410 path. Production is read only throughout.

## Ship or hold

| WS | Change | Disposition | Branch / commit |
|---|---|---|---|
| 0 | `page_type` on web vitals, `reason` on `page_not_found`, safe `detail` on `site_error` | **ready** (in review, PR #504) | `analytics/0-measurement` `0ed504f9` |
| 1 | Category LCP | **hold**: no code change; the field number is a measurement error that workstream 0 fixes | none |
| 2 | Resource next step | not started | |
| 3 | Home search + categories | not started | |
| 4 | Error recovery + removed/missing pages | not started | |
| 5 | Broad search ranking | not started | |

Deploy order so far: ship workstream 0 first. It changes what every later field query measures.

## Workstream 0: measurement the later work can rely on

**Disposition: ready.** PR https://github.com/krzemienski/awesome-list-site/pull/504, head `0ed504f9`.

**Cause.** `trackPerformance` already sent LCP, INP, CLS, FCP and TTFB from `web-vitals` 6.2.3 (`client/src/hooks/use-analytics.tsx:100-104` on main), but the event had no page type. The Replit tracker stamps each event with the URL on screen when the event is sent (`client/src/lib/replit-analytics.ts:106-118`, `pageUrl: location.href` in `client/src/lib/analytics.ts`). `site_error` sent only its type (`analytics.ts` `trackSiteError`), and `page_not_found` sent only the path (`analytics.ts` `trackPageNotFound`).

**Change.**
- `performance` gains `page_type`, taken from the metric's own `navigationURL` (the web-vitals README says to use it "rather than assuming the current URL is the page URL"), through `performancePageType` in `shared/doc-template.ts`, the same classifier the server traffic counters use.
- `page_not_found` gains `reason` (`resource_removed`, `resource_missing`, `tag_unknown`, `route_unknown`). `NotFound` renders only after the request settles, so a loading resource never reports.
- `site_error` gains `detail` (at most 200 characters) from `client/src/lib/site-error-detail.ts`, an allowlist: known error name plus the first frame in this site's hashed bundle, a failed chunk's file name, or an API route template plus status. The builder runs in the lazy dispatch chunk.
- `docs/ANALYTICS.md` lists the properties, units, attribution and when each is sent.

**Evidence** (local production build; every vendor host mapped to 127.0.0.1, so payloads were observed and never delivered; ingestion not verified):
- Build exit 0, `tsc --noEmit` 0, touched-file eslint 54 errors at base and 54 at head (0 new).
- [Canonical build on localhost](evidence/ws0/01-canonical-no-vendor-requests.json): consent granted, `webdriver` false, 6 pages, 372 requests, 0 to analytics vendors.
- [`site_error` api_error](evidence/ws0/04-capture-site-error-after-move.json): `{"error_type":"api_error","detail":"/api/tags network"}` with `/api/tags` aborted.
- [`site_error` javascript_error](evidence/ws0/05-capture-javascript-error.json): `{"detail":"TypeError"}` for an error thrown outside the bundle while holding an email- and token-like string; that string appeared in no outbound body.
- [Attribution, main vs workstream 0](evidence/ws1/attribution-ws0.json): land on a resource, click into a category, hide the page. Main hands LCP, INP and CLS to the tracker with the category URL and no page type; workstream 0 hands the same values with `page_type: resource`. Captured by replacing `window.umami` in the page: call capture, not network evidence.
- Initial JS closure (entry plus static imports, from the build manifest): main 669,295 B raw / 215,048 gzip / 181,416 brotli; workstream 0 670,069 / 215,355 / 181,685 (+774 B raw).

**Unmet criteria.**
- `performance` and `page_not_found` reach only GA4 (measurement id is a Replit secret) and Umami (injected by the Replit proxy). Neither transport exists locally, so `page_type` and `reason` were not seen on the wire. Blocked locally; check in Replit Analytics after deploy.
- `route_crash`, `component_crash` and `chunk_load_failed` details were not exercised.
- Pre-existing, not this change: main is already over every initial JS ceiling (650,000 / 200,000 / 168,000).

**Field query (first complete 7-day UTC window after deploy, Replit Analytics / Umami, filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`):**
- Coverage: count of `performance` events by `metric_name` and `page_type`; share with `page_type` present (expect 100% of events after the deploy). Supported population: CLS from Chromium only; LCP, INP, FCP, TTFB from Chromium, Firefox, Safari (web-vitals README).
- `page_not_found` count by `reason`.
- `site_error` count by `error_type` and `detail`.

## Workstream 1: category LCP

**Disposition: hold. No commit.**

**Finding.** The category page is not slow in the lab, and the 5.3 s field p75 is not a category measurement.

- Mobile profile (390x844 @2x, 150 ms latency, 1.6 Mbps down, 750 Kbps up, 4x CPU, cache disabled, fresh browser context per run; [driver](evidence/lcp-profile.mjs)), three runs each:

| Page | Local (main `03818a91`) | Production (`3edcb11a`) |
|---|---|---|
| `/category/players-clients` (446) | 1272, 1260, 1252 → **1260 ms** | 1572, 2308, 1528 → **1572 ms** |
| `/category/media-tools` (704, largest) | 1260, 1252, 1244 → **1252 ms** | 1380, 1932, 2032 → **1932 ms** |
| `/subcategory/adaptive-streaming` (123) | 1228, 1236, 1432 → **1236 ms** | 1528, 1484, 1332 → **1484 ms** |

- Every run's LCP element is the server-rendered description paragraph. The nav and listing requests start at about 290 ms from the HTML, before the entry script, so the listing does not wait on the nav request. LCP lands about 1.0 s after the document finishes in every run; the production spread is document time to first byte (220 to 1,226 ms), not page structure. Category and subcategory HTML are 52.9 / 54.0 / 50.6 KB.
- Server cache: the listing API took 224 ms cold (first request after a server start) and 3.5 ms warm (`curl`, local). Browser runs had the browser cache disabled and the server cache warm.
- Cause of the field number, demonstrated: on main, LCP is reported on the first input or page hide, after the SPA has moved to the next route, and the event is stamped with that route's URL ([attribution-main.json](evidence/ws1/attribution-main.json)). A visitor who lands on a resource page and clicks into a category files the resource page's LCP under the category. PostHog's consented sample, which carries the measured URL, shows category LCP p75 1,462 ms (11 samples) and resource 2,592 ms (81 samples), the reverse of the review's 5.3 s and 1.7 s.

**Unmet criteria.** The "within 10% of a subcategory" criterion holds locally (1,252 and 1,260 vs 1,236 ms) but not in the production medians (1,932 vs 1,484 ms), and that gap tracks document TTFB per run, not page structure. Three production runs are too few to separate server variance from a real difference.

**Field query (after workstream 0 is live).** p75 of `value` for `performance` events with `metric_name = 'lcp'` and `page_type = 'category'`, bot filter as above, with the sample count. Baseline: unknown, because the old number mixes pages. Owner target: ≤ 2,500 ms.
