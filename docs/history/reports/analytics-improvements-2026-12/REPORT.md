# Analytics improvements, December 2026

Status: IN PROGRESS. Workstreams 0 to 3 have a disposition; 4 and 5 are next. This file is updated after each workstream.

Base: `origin/main` was `f02f32e2` when the brief arrived. Workstream 0 was rebased onto `03818a91` and merged as #504 (`1d41b4a2`) after the owner allowed pushes to `main`. When the brief was re-issued, workstreams 2 to 5 were pinned to `1d41b4a2` and stay on their own branches; nothing further is pushed to `main` or deployed. Local data: a disposable clone of a 4,034-resource QA database (`awesome_analytics_ws`), with one resource (184759) set to `archived` locally to exercise the 410 path. Production is read only throughout.

## Ship or hold

| WS | Change | Disposition | Branch / commit |
|---|---|---|---|
| 0 | `page_type` on web vitals, `reason` on `page_not_found`, safe `detail` on `site_error` | **ready**, merged to `main` as #504 (not yet live: the last publish failed, see the end of this report) | `analytics/0-measurement` `4f1ded1d` |
| 1 | Category LCP | **hold**: no code change; the field number is a measurement error that workstream 0 fixes | none |
| 2 | Related list ranked once, on the server (crawler and page agree) | **ready** for the ranking fix; phone placement **hold** | `analytics/2-resource-next-step` `d0ba4b71` |
| 3 | Four largest categories as links under the home search field (the field itself was already on main) | **ready** | `analytics/3-home-first-screen` `772f235e` |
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

## Workstream 2: resource next step

**Disposition.** The ranking fix is **ready** (`analytics/2-resource-next-step` `d0ba4b71`). Moving the phone "More like this" rail back to the first screen is on **hold**.

**What main shows (local build of `1d41b4a2`, five resources from five categories: 190152, 190093, 190134, 190121, 190100; [first-screen-main.json](evidence/ws2/first-screen-main.json)).**
- At 1440x900 the rail sits under the title (top 503 to 551 px) and 3 next-step links are on the first screen after the Visit button on all five.
- At 390x844 no next step is on the first screen after the header Visit button on any of the five: the rail starts at 834 to 1,420 px. This is yesterday's card D (#496), which moved the phone rail after the description because Google lands phone visitors at the matched text (y≈770 to 820) and only 47% of phone viewers ever see the page top. At that landing position (the after-description Visit at 25% of the screen) all three rail links are fully visible 65 px below the Visit link on 5 of 5 ([phone-landing-position.json](evidence/ws2/phone-landing-position.json)).
- Relevance: every suggestion shares the resource's category (the pool is the category), and most share its subcategory or topic; 190100's five all share "SRT". Rail and card never repeat an item (8 of 8).

**Cause found and fixed.** The page re-sorted the related list by shared tags (`client/src/pages/ResourceDetail.tsx:714-720` on main), a second ranking the server scorer (`server/services/relatedResources.ts`) did not apply. The crawler HTML uses the server order (`server/og-middleware.ts:1895`), so on a clean local main build the crawler list and the hydrated list differed on 3 of 8 resources ([parity-main.json](evidence/ws2/parity-main.json)); in a wider API sample 12 of 119 differed in order and 4 in which three items the rail shows ([client-rerank.json](evidence/ws2/client-rerank.json)). The server now applies the same shared-tags-then-score order and the page renders it as is.

**After.** Crawler and hydrated lists agree on 8 of 8, and the order visitors see is unchanged on 8 of 8 ([parity-ws2.json](evidence/ws2/parity-ws2.json)). Build exit 0; touched-file eslint 21 errors at base and 21 at head (0 new). Resource LCP on the mobile profile, 3 runs: main 1,352 / 1,396 / 1,380 ms (median 1,380), workstream 2 1,384 / 1,404 / 1,388 ms (median 1,388), same LCP element; no regression.

**Not done or not verified.**
- First-screen next step on phones at scroll 0: not met, on purpose. Card D's 28-day readout runs from 2026-12-02; adding a top phone surface now would confound it. Revisit after that readout.
- The related limit (5) was not raised: the card is not starved (it shows the 2 items after the rail's 3 on every sampled page).
- Modified clicks and event placement: this change does not touch links or events; they were verified in card D's release QA and not re-exercised here.

**Measurement mistake, corrected.** A first "main" parity run read a server whose client files had been rebuilt under it (old server code, new page code). Those results ([INVALID file kept locally]) were discarded and re-measured on a separate clean build.

**Field query (first complete 7-day UTC window after deploy; Replit Analytics; filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`).** Unit: session. Denominator: sessions with `resource_viewed`. Numerator: those sessions with a later `resource_next_step_clicked` OR `related_resource_opened` (count each session once; report the two events' sessions and their intersection separately). Baseline: 53 top-rail sessions and 13 related-card sessions of 900; union unknown, so at most 66 of 900 (7.3%). Target: ≥12%. Also split `resource_next_step_clicked` by `placement` (`top` vs `after_description`).

## Workstream 3: home first screen

**Disposition: ready.** `analytics/3-home-first-screen` `772f235e`, from `1d41b4a2`.

**What was already there.** The labeled search field the brief asks for is already on main: `HomeSearch` (`client/src/components/home/HomePresentation.tsx:628-652`) renders `<form role="search" action="/search" method="get">` with an input named `q`, and it is in the server HTML for visitors and crawlers alike. The default home layout is `index` (`shared/onboarding-values.ts:26`). What was missing was a way into the catalog's large shelves on the first screen: on main the phone first screen goes kind chips, title, search field, stat strip, then the featured card ([main, 390x844](evidence/ws3/home-first-screen-5023-390x844.png)).

**Change.** `HomeTopCategories` (new file, 46 lines) lists the four largest categories as real anchors under the search field, with counts from the same `totalResourceCount` nav tree the server HTML and the full category index use (Media Tools 704, Encoding & Codecs 628, General Tools 514, Protocols & Transport 467 on the local data, which match `/api/categories`). It is hidden while a tag or kind filter is on, because filtered counts would differ. A click sends `home_category_link_clicked` (`category_slug`, `position`), documented in `docs/ANALYTICS.md`. `HomePresentation.tsx` grows by 2 lines; it was already 910 lines, over the 500-line rule, before this change (pre-existing, not fixed here).

**Evidence** (local production builds, same database: main `1d41b4a2` on :5023, workstream 3 on :5025; [positions](evidence/ws3/home-first-screen.txt)):
- First screen, scroll 0. At 390x844 the field sits at 346 to 394 px and the four links at 406 to 606 px; at 1440x900 the field is at 226 to 270 px and the links in one row at 282 to 326 px. All inside the viewport ([phone](evidence/ws3/home-first-screen-5025-390x844.png), [desktop](evidence/ws3/home-first-screen-5025-1440x900.png)).
- Server HTML: a Googlebot request and a visitor request to workstream 3 both carry the form (`action="/search" method="get"`, input `name="q"`) and the four `/category/…` links in that order; the hydrated page shows the same four hrefs. Main's HTML has the form and no such row.
- Submit before scripts run ([driver](evidence/nojs-submit.mjs), [result](evidence/ws3/nojs-submit.json)): JavaScript disabled through CDP, React not mounted, real click, typed `ffmpeg`, Enter. The browser's native GET landed on `/search?q=ffmpeg`. Loaded normally, that page lists FFmpeg, FFmpeg IRC channels, ffmpeg-wasm, FFmpeg Mailing Lists, ffmpeg-static ([screenshot](evidence/ws3/nojs-submit-destination.png)).
- Filters: `/?tags=hls` and `/?kind=libraries` show no row; `/` and an invalid `/?kind=bogus` show four.
- Mobile LCP (profile as in workstream 1, 3 runs, [main](evidence/ws3/lcp-home-5023.json), [ws3](evidence/ws3/lcp-home-5025.json)): main 1,636 / 1,632 / 1,616 ms (median 1,632, element: the "Hand-picked highlights" h2); workstream 3 1,612 / 1,628 / 1,616 ms (median 1,616, element: the page h1, since the featured block is now below the fold). No regression; document arrival matched (first byte 166 to 169 ms in all six runs).
- Build exit 0 (`tsc --noEmit` included). Touched-file eslint: `HomePresentation.tsx` 1 error at base and 1 at head, `analytics.ts` 5 and 5, `HomeTopCategories.tsx` 0. No new findings.

**The five `/` errors (read-only, brought forward from workstream 4).** Umami/Replit Analytics, which holds the 17 `site_error` events, is not reachable from here, so the five cannot be listed one by one. PostHog's consented sample for the same window has 118 pageviews and no `site_error` events (that event is not sent to PostHog), but one `$exception`: path `/`, 2026-11-30 13:14 UTC, Chrome on Android, `DOMException` "NotFoundError: Failed to execute 'removeChild' on 'Node'". That message is the browser-translation DOM failure #498 (`c741fbed`, merged 2026-12-01) addresses. Hypothesis, not established: it may be one of the five. The other four are unattributed.

**Not done or not verified.**
- `home_category_link_clicked` was not seen leaving the browser. The tracker is suppressed on any host but awesome.video (`client/src/lib/analytics-suppression.ts:75,114`), and an attempt to load the local build under the awesome.video name failed (the browser showed an error page). Blocked locally.
- Bounce outcome: needs post-deploy field data.

**Field query (first complete 7-day UTC window after deploy; Replit Analytics; filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`).** Unit: session. Denominator: sessions whose first pageview is `/`. Numerator: those with no second pageview (the review's bounce definition). Baseline: 136 of 179 (76%). Target: ≤60%. Secondary: sessions with `home_category_link_clicked`, by `position`; and sessions whose second pageview is `/search` (baseline 22) or `/category/*`.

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
