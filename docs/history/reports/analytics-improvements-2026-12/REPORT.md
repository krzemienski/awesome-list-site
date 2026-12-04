# Analytics improvements, December 2026

**Status as of 2026-12-04.** Workstream 0 (#504, `1d41b4a2`) is live: production serves `0d922208`, which contains it. Workstream 3 merged as #520 (`f1848db5`), workstream 5 as #522 (`0093039a`) and workstream 2 as #521 (`20e0b467`); none of the three is deployed yet, and all three reach production together in the next deploy, which replaces steps 2 to 4 of the deployment order below. Their field windows start from that deploy; the WS0-dependent queries (workstreams 0, 1 and 4) can start from the deploy that put `0d922208` live. The evidence lives on branch `archive/analytics-report-2026-12` at `2eb178d2`, not on `main`; the evidence links below point at that commit.

**Ship:** workstream 0 (already on `main` as #504, not yet live), then 3 (home category links), 2 (related ranking) and 5 (search ranking and category links). **Hold:** workstream 1 (no change needed; the 5.3 s category number is a mislabeled measurement that 0 corrects) and workstream 4 (the recovery the brief asks for already exists and works; nothing else reproduced). No production outcome is claimed: every result below is local, and each workstream ends with the query that will measure it after deploy.

Status: all six workstreams have a disposition. Report branch `analytics/report`.

Base: `origin/main` was `f02f32e2` when the brief arrived. Workstream 0 was rebased onto `03818a91` and merged as #504 (`1d41b4a2`) after the owner allowed pushes to `main`. When the brief was re-issued, workstreams 2 to 5 were pinned to `1d41b4a2` and stay on their own branches; nothing further is pushed to `main` or deployed. Local data: a disposable clone of a 4,034-resource QA database (`awesome_analytics_ws`), with one resource (184759) set to `archived` locally to exercise the 410 path. Production is read only throughout.

## Ship or hold

| WS | Change | Disposition | Branch / commit |
|---|---|---|---|
| 0 | `page_type` on web vitals, `reason` on `page_not_found`, safe `detail` on `site_error` | **ready**, merged to `main` as #504; not live (production serves `3edcb11a`, read 2026-12-01) | `analytics/0-measurement` `4f1ded1d` |
| 1 | Category LCP | **hold**: no code change; the field number is a measurement error that workstream 0 fixes | none |
| 2 | Related list ranked once, on the server (crawler and page agree) | **ready** for the ranking fix; phone placement **hold** | `analytics/2-resource-next-step` `d0ba4b71` |
| 3 | Four largest categories as links under the home search field (the field itself was already on main) | **ready** | `analytics/3-home-first-screen` `772f235e` |
| 4 | Error recovery + removed/missing pages | **hold**: no commit. Stale-tab recovery and removed/missing pages already work on main; no other cause reproduced | none |
| 5 | Title matches first in search; matching category links above results | **ready**, with gaps: no tag tier, and +1 to +4 ms per search | `analytics/5-search-ranking` `254a106e` |

Deployment order and dependencies are at the end of this report.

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
- [Canonical build on localhost](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws0/01-canonical-no-vendor-requests.json): consent granted, `webdriver` false, 6 pages, 372 requests, 0 to analytics vendors.
- [`site_error` api_error](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws0/04-capture-site-error-after-move.json): `{"error_type":"api_error","detail":"/api/tags network"}` with `/api/tags` aborted.
- [`site_error` javascript_error](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws0/05-capture-javascript-error.json): `{"detail":"TypeError"}` for an error thrown outside the bundle while holding an email- and token-like string; that string appeared in no outbound body.
- [Attribution, main vs workstream 0](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws1/attribution-ws0.json): land on a resource, click into a category, hide the page. Main hands LCP, INP and CLS to the tracker with the category URL and no page type; workstream 0 hands the same values with `page_type: resource`. Captured by replacing `window.umami` in the page: call capture, not network evidence.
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

**What main shows (local build of `1d41b4a2`, five resources from five categories: 190152, 190093, 190134, 190121, 190100; [first-screen-main.json](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws2/first-screen-main.json)).**
- At 1440x900 the rail sits under the title (top 503 to 551 px) and 3 next-step links are on the first screen after the Visit button on all five.
- At 390x844 no next step is on the first screen after the header Visit button on any of the five: the rail starts at 834 to 1,420 px. This is yesterday's card D (#496), which moved the phone rail after the description because Google lands phone visitors at the matched text (y≈770 to 820) and only 47% of phone viewers ever see the page top. At that landing position (the after-description Visit at 25% of the screen) all three rail links are fully visible 65 px below the Visit link on 5 of 5 ([phone-landing-position.json](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws2/phone-landing-position.json)).
- Relevance: every suggestion shares the resource's category (the pool is the category), and most share its subcategory or topic; 190100's five all share "SRT". Rail and card never repeat an item (8 of 8).

**Cause found and fixed.** The page re-sorted the related list by shared tags (`client/src/pages/ResourceDetail.tsx:714-720` on main), a second ranking the server scorer (`server/services/relatedResources.ts`) did not apply. The crawler HTML uses the server order (`server/og-middleware.ts:1895`), so on a clean local main build the crawler list and the hydrated list differed on 3 of 8 resources ([parity-main.json](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws2/parity-main.json)); in a wider API sample 12 of 119 differed in order and 4 in which three items the rail shows ([client-rerank.json](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws2/client-rerank.json)). The server now applies the same shared-tags-then-score order and the page renders it as is.

**After.** Crawler and hydrated lists agree on 8 of 8, and the order visitors see is unchanged on 8 of 8 ([parity-ws2.json](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws2/parity-ws2.json)). Build exit 0; touched-file eslint 21 errors at base and 21 at head (0 new). Resource LCP on the mobile profile, 3 runs: main 1,352 / 1,396 / 1,380 ms (median 1,380), workstream 2 1,384 / 1,404 / 1,388 ms (median 1,388), same LCP element; no regression.

**Not done or not verified.**
- First-screen next step on phones at scroll 0: not met, on purpose. Card D's 28-day readout runs from 2026-12-02; adding a top phone surface now would confound it. Revisit after that readout.
- The related limit (5) was not raised: the card is not starved (it shows the 2 items after the rail's 3 on every sampled page).
- Modified clicks and event placement: this change does not touch links or events; they were verified in card D's release QA and not re-exercised here.

**Measurement mistake, corrected.** A first "main" parity run read a server whose client files had been rebuilt under it (old server code, new page code). Those results ([INVALID file kept locally]) were discarded and re-measured on a separate clean build.

**Field query (first complete 7-day UTC window after deploy; Replit Analytics; filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`).** Unit: session. Denominator: sessions with `resource_viewed`. Numerator: those sessions with a later `resource_next_step_clicked` OR `related_resource_opened` (count each session once; report the two events' sessions and their intersection separately). Baseline: 53 top-rail sessions and 13 related-card sessions of 900; union unknown, so at most 66 of 900 (7.3%). Target: ≥12%. Also split `resource_next_step_clicked` by `placement` (`top` vs `after_description`).

## Workstream 3: home first screen

**Disposition: ready.** `analytics/3-home-first-screen` `772f235e`, from `1d41b4a2`.

**What was already there.** The labeled search field the brief asks for is already on main: `HomeSearch` (`client/src/components/home/HomePresentation.tsx:628-652`) renders `<form role="search" action="/search" method="get">` with an input named `q`, and it is in the server HTML for visitors and crawlers alike. The default home layout is `index` (`shared/onboarding-values.ts:26`). What was missing was a way into the catalog's large shelves on the first screen: on main the phone first screen goes kind chips, title, search field, stat strip, then the featured card ([main, 390x844](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/home-first-screen-5023-390x844.png)).

**Change.** `HomeTopCategories` (new file, 46 lines) lists the four largest categories as real anchors under the search field, with counts from the same `totalResourceCount` nav tree the server HTML and the full category index use (Media Tools 704, Encoding & Codecs 628, General Tools 514, Protocols & Transport 467 on the local data, which match `/api/categories`). It is hidden while a tag or kind filter is on, because filtered counts would differ. A click sends `home_category_link_clicked` (`category_slug`, `position`), documented in `docs/ANALYTICS.md`. `HomePresentation.tsx` grows by 2 lines; it was already 910 lines, over the 500-line rule, before this change (pre-existing, not fixed here).

**Evidence** (local production builds, same database: main `1d41b4a2` on :5023, workstream 3 on :5025; [positions](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/home-first-screen.txt)):
- First screen, scroll 0. At 390x844 the field sits at 346 to 394 px and the four links at 406 to 606 px; at 1440x900 the field is at 226 to 270 px and the links in one row at 282 to 326 px. All inside the viewport ([phone](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/home-first-screen-5025-390x844.png), [desktop](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/home-first-screen-5025-1440x900.png)).
- Server HTML: a Googlebot request and a visitor request to workstream 3 both carry the form (`action="/search" method="get"`, input `name="q"`) and the four `/category/…` links in that order; the hydrated page shows the same four hrefs. Main's HTML has the form and no such row.
- Submit before scripts run ([driver](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/nojs-submit.mjs), [result](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/nojs-submit.json)): JavaScript disabled through CDP, React not mounted, real click, typed `ffmpeg`, Enter. The browser's native GET landed on `/search?q=ffmpeg`. Loaded normally, that page lists FFmpeg, FFmpeg IRC channels, ffmpeg-wasm, FFmpeg Mailing Lists, ffmpeg-static ([screenshot](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/nojs-submit-destination.png)).
- Filters: `/?tags=hls` and `/?kind=libraries` show no row; `/` and an invalid `/?kind=bogus` show four.
- Mobile LCP (profile as in workstream 1, 3 runs, [main](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/lcp-home-5023.json), [ws3](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/lcp-home-5025.json)): main 1,636 / 1,632 / 1,616 ms (median 1,632, element: the "Hand-picked highlights" h2); workstream 3 1,612 / 1,628 / 1,616 ms (median 1,616, element: the page h1, since the featured block is now below the fold). No regression; document arrival matched (first byte 166 to 169 ms in all six runs).
- Build exit 0 (`tsc --noEmit` included). Touched-file eslint: `HomePresentation.tsx` 1 error at base and 1 at head, `analytics.ts` 5 and 5, `HomeTopCategories.tsx` 0. No new findings.

**The five `/` errors (read-only, brought forward from workstream 4).** Umami/Replit Analytics, which holds the 17 `site_error` events, is not reachable from here, so the five cannot be listed one by one. PostHog's consented sample for the same window has 118 pageviews and no `site_error` events (that event is not sent to PostHog), but one `$exception`: path `/`, 2026-11-30 13:14 UTC, Chrome on Android, `DOMException` "NotFoundError: Failed to execute 'removeChild' on 'Node'". That message is the browser-translation DOM failure #498 (`c741fbed`, merged 2026-12-01) addresses. Hypothesis, not established: it may be one of the five. The other four are unattributed.

**Not done or not verified.**
- `home_category_link_clicked` was captured as a tracker call, not on the network: on a build that treats localhost as the production host (the tracker is otherwise suppressed off awesome.video, `client/src/lib/analytics-suppression.ts:75,114`), a real click on the first link sent `{"category_slug":"media-tools","position":1}` and landed on "Media Tools" ([capture](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws3/calls-home-top-category.json)). Collector receipt is not verified.
- Bounce outcome: needs post-deploy field data.

**Field query (first complete 7-day UTC window after deploy; Replit Analytics; filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`).** Unit: session. Denominator: sessions whose first pageview is `/`. Numerator: those with no second pageview (the review's bounce definition). Baseline: 136 of 179 (76%). Target: ≤60%. Secondary: sessions with `home_category_link_clicked`, by `position`; and sessions whose second pageview is `/search` (baseline 22) or `/category/*`.

## Workstream 4: error recovery and removed pages

**Disposition: hold. No commit.** Every behavior the brief asks for already exists on `1d41b4a2` and was exercised; no new failure cause was demonstrated, so there is nothing to fix at its source.

**Historical evidence (read-only).**
- Server logs for the whole baseline window (`/api/admin/logs`, 44 pages, 7,875 records scanned, not truncated, 0 failed reads): 0 error-level records, and 0 warnings for `/resource/189869`. The server answered every request for that page without a 4xx or 5xx, so its 3 site errors were client-side. The `q` filter was checked with a query known to match (173 records).
- The 17 `site_error` events and their 18 type counts live in Umami/Replit Analytics, which this session cannot query, so the discrepancy is not reconciled: both figures stand. None of them carry `detail` yet; workstream 0 adds it.
- PostHog's consented sample has one exception in the window: `/`, 2026-11-30 13:14 UTC, Chrome on Android, `NotFoundError: Failed to execute 'removeChild' on 'Node'`. That is the browser-translation failure #498 fixes; #498 (`c741fbed`) is an ancestor of the live revision `3edcb11a`.
- API 4xx warnings in the window: `/api/resources/:id` 404 ×23 and 410 ×9, `/api/resources/:id/related` 404 ×19, `/api/resources` 400 ×19, plus scanner probes (`/api/.env` and similar). The resource and related lookups go through `apiRequest`, which does not report `api_error` (`client/src/lib/queryClient.ts:77-107`; only the default query function at `:131-172` does), so the removed/missing visits are not counted as site errors.

**Per error type** (local production build of `1d41b4a2`; [probe](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/page-errors.mjs) records uncaught exceptions, `console.error` and ≥400 responses while loading and scrolling; each run starts with a page that throws on purpose, and that throw was caught every time):

| Type | Historical | Local reproduction | Disposition |
|---|---|---|---|
| `chunk_load_failed` (3) | no detail recorded | Tab on build A (`1d41b4a2`) at `/category/players-clients`; the server on the same port replaced with build B (`772f235e`, whose Home chunk differs); click the logo. The old `Home-selkd4A7.js` request failed, the page reloaded **once** to `/`, loaded `Home-BconDZzZ.js` and rendered home ([run](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws4/stale-tab-recovery.json), [driver](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/stale-tab.mjs)). With every `Home-*.js` request failing, exactly one reload, then the "This page failed to load" retry card, no loop over 15 s ([run](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws4/persistent-chunk-failure.json)). | Recovery already shipped (`client/src/App.tsx:379-430`). Cause of the three November events unattributed |
| `javascript_error` (5) | 1 attributable: translator `removeChild` on `/` | Not reproduced on the four reported pages at 390 and 1440 wide ([390](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws4/page-errors-base-390x844.json), [1440](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws4/page-errors-base-1440x900.json)) | 1 evidenced external cause (browser translation), fixed by #498 and live; 4 unresolved |
| `route_crash` (3), `page_load_failed` (4), `api_error` (3) | no server errors in the window | Not reproduced on any of the four pages | Unresolved: missing per-event detail; workstream 0's `detail` will name the route and status |

Not reproduced does not mean absent: the local data is a clone and the probe does not interact beyond scrolling.

**Removed and missing pages** (production, plain GETs, no JavaScript run):

| Path | Status | robots | Recovery links in the HTML |
|---|---|---|---|
| `/resource/190633` | 410 | noindex, nofollow | `/category/encoding-codecs`, `/subcategory/next-generation-codecs-av1-vvc`, 3 related |
| `/resource/190676` | 410 | noindex, nofollow | `/category/encoding-codecs`, `/subcategory/benchmarking-performance-tools-for-codecs`, 3 related |
| `/resource/191325` | 404 | noindex, nofollow | none (missing) |
| `/tag/deployment` | 404 | noindex, nofollow | none |

On the local copy of a removed resource (184759) the page reads "No longer listed: DPlayer"; a real click on its category link lands on "Players & Clients" and on its first related link on "webrtc-externals" ([category](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws4/calls-removed-category.json), [related](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws4/calls-removed-related.json)). `/tag/deployment`: production's 1,650 tags contain `cloud-deployment` but no `deployment` or `deployments`, and the shared matcher (`normalizeTagFilter`, `shared/tagNormalize.ts:122`) only maps plural to singular, so there is no close tag to suggest; the honest 404 stays.

**Workstream 0 reason payloads** (tracker calls on a local build that treats localhost as the production host, in a browser that maps every analytics vendor host to 127.0.0.1; call capture, not network evidence, ingestion not verified):
- `/resource/184759` (removed): `{"page_path":"/resource/184759","reason":"resource_removed"}`
- `/resource/191325` (missing): `{"page_path":"/resource/191325","reason":"resource_missing"}` ([file](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws4/calls-missing.json))
- `/no-such-route`: `{"reason":"route_unknown"}`; `/tag/zzz-not-a-tag`: `{"reason":"tag_unknown"}`
- `/resource/999999999` sends nothing at all: it matches the QA sentinel pattern `/^\/resource\/9{8,}\/?$/` (`client/src/lib/analytics-suppression.ts:32`), which suppresses analytics on purpose. Use a real missing ID when checking this after deploy.
- `navigation_not_found` goes to the journey-outcome product vendors, not the Replit tracker (`client/src/lib/analytics-discovery.ts:32`), so it was not in this capture.

**Measurement mistakes, corrected.** A first stale-tab run used `ResourceDetail` as the changed chunk, but every page warms that chunk on idle (`App.tsx:133-149`), so the old tab never requested a stale file; that run was discarded. A first error probe hung because headless Chrome does not deliver input to a background tab; a run with agent-browser's `errors` command was discarded because that command did not report a deliberately thrown error.

**Field query (first complete 7-day UTC window after workstream 0 is live; Replit Analytics; filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`).** Unit: session. Numerator: distinct sessions with any `site_error`. Denominator: all filtered sessions. Target: < 0.5%. Baseline: 14 sessions; the filtered session total was not supplied (1,592 is visitors), so the baseline rate is not computable from the review. Break down by `error_type` and `detail`, and by `page_not_found.reason`.

## Workstream 5: broad search

**Disposition: ready, with two gaps.** `analytics/5-search-ranking` `254a106e`, from `1d41b4a2`.

**Cause.** `search_tsv` is title, description and URL concatenated with no weights (`shared/schema.ts:326-329`), and relevance order after an exact-title match is `ts_rank_cd` on that vector (`server/repositories/ResourceRepository.ts:621-631` at base). The prefix query also stems: `streaming:*` becomes `stream:*`, so "streamlit-WebRTC", whose title does not contain "streaming", ranked #6 for "streaming" ahead of title matches. The `/search` page had no category links; only the zero-result state named popular categories.

**Change.**
- One rank tier after the exact-title tier: every query word appears as a whole word of the title (plural "s"/"es" allowed). Description- and URL-only matches follow. The existing order inside each tier is kept and still ends on `id`.
- Up to four category, subcategory or sub-subcategory links whose name contains every query word, largest first, above the results, from one shared matcher (`shared/search-category-matches.ts`) used by the crawler render (`server/og-middleware.ts`, `server/seo-content.ts`) and the hydrated page (`client/src/components/search/SearchCategoryMatches.tsx`). The server reads the nav through the cached `loadHomeNav`, so it adds no uncached lookup; a nav failure omits the links and keeps the page.

**Before and after** (local, same database, `/api/search?q=…&limit=10`; [script](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/search-top10.py), [before](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws5/search-base.json), [after](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws5/search-ws5.json); each entry says whether the word is in the title, a tag, or neither):

| Query | Total | Body-only in top 10 | Left the top 10 | Entered |
|---|---|---|---|---|
| video | 1,670 → 1,670 | 0 → 0 | Kapwing, media-tools (tag only) | Digital Video, Canon Video Forums (title) |
| streaming | 954 → 954 | 1 → 0 | streamlit-WebRTC (body only) | Agora.io Live Streaming SDK (title, tag) |
| player | 374 → 374 | 0 → 0 | Common Media Library (tag only) | a title match |
| ffmpeg | 433 → 433 | 0 → 0 | none | none |
| encoding | 493 → 493 | 0 → 0 | mp4-wasm-encoder, Adobe Media Encoder, wasm-media-encoders (tag only) | Video Encoding - OTTVerse, ORI Encoding Guidelines: HDR Encoding, ASWF Encoding Guidelines (title) |

- Category destinations ([parity](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws5/search-parity.json)): video → 3 subcategories (Video Analytics & Benchmarking, Video Codec Specifications, Video Streaming Tutorials); streaming → Adaptive Streaming 123, Low-Latency Streaming Tools 51, Streaming Servers 46, Adaptive Streaming Standards 26; player → Players & Clients 446 and three player subcategories; ffmpeg → FFmpeg 65 and two FFmpeg tool subcategories; encoding → Encoding & Codecs 628 and three encoding subcategories. All 18 links answer 200 ([status](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws5/category-link-status.txt)). [Phone screenshot](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws5/search-streaming-390.png).
- Crawler HTML (Googlebot) and the hydrated page list the same category links and the same first 24 results, in order, for all five queries.
- Reachability: walking every page with `nextOffset` returns each of the 1,670 "video" and 954 "streaming" results exactly once on both base and this branch ([walk](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws5/pagination-walk.txt)).
- Empty state: `zzqqxxvv` still shows "No resources match this combination" with its six popular-category links.
- Build exit 0. Touched-file eslint equals base: `Search.tsx` 2/2, `og-middleware.ts` 343/343, `ResourceRepository.ts` 28/28, `seo-content.ts` 128/128; the two new files 0.
- Pre-existing size violations of the 500-line rule in touched files, not fixed here: `server/og-middleware.ts`, `server/repositories/ResourceRepository.ts`, `server/seo-content.ts`.

**Response time** ([run](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws5/timing-interleaved.txt)). `/api/search?q=…&limit=10&offset=k`, base and this branch interleaved on the same database, 11 runs per query, each with an offset neither server had seen (so every request runs the full query; the ORDER BY covers every match whatever the offset), at most 55 requests per server per ~70 s so the 100/min limiter never answered, only HTTP 200 kept (0 dropped). Medians, base → branch: video 21.4 → 24.1 ms (+2.7), streaming 16.2 → 20.0 (+3.8), player 8.2 → 10.2 (+1.9), ffmpeg 10.7 → 11.7 (+1.0), encoding 12.5 → 13.8 (+1.3). **This is a regression of 1 to 4 ms (8 to 23%), not "no regression".** The title regex runs on every matching row before the limit; it is the cost of the tier.

Measurement mistakes, corrected: three earlier timing tables were discarded. One compared a freshly started branch server with a base server that had run for hours (+11 to +18 ms, warm-up). Two reported ~2 ms for every request on both servers: those were rate-limited 429 answers, found by checking status codes, which the final protocol records.

**Gaps.**
- Tags are not part of the tier. A tag-equals-query tier was built and timed: the canonical tag comparison (`canonicalTagSql`, the SQL mirror of `normalizeTagFilter`) over the tags table added about 13 ms to every search, and the per-row `metadata.tags` check about 4 ms more; 505 of 5,279 metadata tag pairs have no `resource_tags` row, so neither store can be dropped. Resources that match only by tag (Kapwing for "video") now rank with description-only matches. Doing tags cheaply needs a precomputed canonical tag column or a cached tag-id lookup, which is a separate change.
- On a phone the four category chips take about 240 px above the result count; the first result still starts on the first screen.

**Field readout (first complete 7-day UTC window after deploy; Replit Analytics; filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`).** Search volume: count of `search_performed` events (`client/src/lib/analytics.ts:524-530`, properties `search_term`, `result_count`, `surface`) and distinct sessions with one. Cohort: sessions with a `search_performed` where `surface = 'search_page'`, `search_term` is one word and `result_count > 100` (broad search). Unit: session. Numerator: those sessions with a later pageview on `/resource/*`, `/category/*`, `/subcategory/*` or `/sub-subcategory/*` (ordered by timestamp). Denominator: the cohort. No numerical target was set. Baseline: the review reports 11 visitors and 39 searches with result counts from 1 to 1,008; the share is not in the review. PostHog's consented sample has 1 search session in the baseline window, too few to estimate it.

## Workstream 1: category LCP

**Disposition: hold. No commit.**

**Finding.** The category page is not slow in the lab, and the 5.3 s field p75 is not a category measurement.

- Mobile profile (390x844 @2x, 150 ms latency, 1.6 Mbps down, 750 Kbps up, 4x CPU, cache disabled, fresh browser context per run; [driver](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/lcp-profile.mjs)), three runs each:

| Page | Local (main `03818a91`) | Production (`3edcb11a`) |
|---|---|---|
| `/category/players-clients` (446) | 1272, 1260, 1252 → **1260 ms** | 1572, 2308, 1528 → **1572 ms** |
| `/category/media-tools` (704, largest) | 1260, 1252, 1244 → **1252 ms** | 1380, 1932, 2032 → **1932 ms** |
| `/subcategory/adaptive-streaming` (123) | 1228, 1236, 1432 → **1236 ms** | 1528, 1484, 1332 → **1484 ms** |

- Every run's LCP element is the server-rendered description paragraph. The nav and listing requests start at about 290 ms from the HTML, before the entry script, so the listing does not wait on the nav request. LCP lands about 1.0 s after the document finishes in every run; the production spread is document time to first byte (220 to 1,226 ms), not page structure. Category and subcategory HTML are 52.9 / 54.0 / 50.6 KB.
- Server cache: the listing API took 224 ms cold (first request after a server start) and 3.5 ms warm (`curl`, local). Browser runs had the browser cache disabled and the server cache warm.
- Cause of the field number, demonstrated: on main, LCP is reported on the first input or page hide, after the SPA has moved to the next route, and the event is stamped with that route's URL ([attribution-main.json](https://github.com/krzemienski/awesome-list-site/blob/2eb178d2/docs/history/reports/analytics-improvements-2026-12/evidence/ws1/attribution-main.json)). A visitor who lands on a resource page and clicks into a category files the resource page's LCP under the category. PostHog's consented sample, which carries the measured URL, shows category LCP p75 1,462 ms (11 samples) and resource 2,592 ms (81 samples), the reverse of the review's 5.3 s and 1.7 s.

**Unmet criteria.** The "within 10% of a subcategory" criterion holds locally (1,252 and 1,260 vs 1,236 ms) but not in the production medians (1,932 vs 1,484 ms), and that gap tracks document TTFB per run, not page structure. Three production runs are too few to separate server variance from a real difference.

**Field query (after workstream 0 is live).** p75 of `value` for `performance` events with `metric_name = 'lcp'` and `page_type = 'category'`, bot filter as above, with the sample count. Baseline: unknown, because the old number mixes pages. Owner target: ≤ 2,500 ms.

## Deployment order, dependencies, conflicts

Anchors read on 2026-12-01: `origin/main` = `1d41b4a2` (#504); production `/api/version` = `3edcb11a`, nine commits behind `main`, so workstream 0 is not live.

1. **Publish `main` as it is** through `.claude/skills/replit-deploy/SKILL.md`. That puts workstream 0 live. Every field query in this report depends on its `page_type`, `reason` and `detail` properties, so start the 7-day windows from this deploy.
2. **Workstream 3** (`analytics/3-home-first-screen` `772f235e`): home first screen.
3. **Workstream 2** (`analytics/2-resource-next-step` `d0ba4b71`): related list ranked once on the server. Its phone placement change stays on hold until card D's 28-day readout (from 2026-12-02).
4. **Workstream 5** (`analytics/5-search-ranking` `254a106e`): search tier and category links.

Workstreams 2, 3 and 5 each branch from `1d41b4a2`, touch disjoint files, and merge pairwise without conflicts (`git merge-tree`, all three pairs clean). They can ship in any order or together; shipping them in separate deploys keeps each field window attributable to one change. No integration worktree was needed: no acceptance check required two branches at once.

Not recommended for shipment: nothing on a branch. Workstreams 1 and 4 have no commit.

Local servers and data used: production builds on ports 5023 (base `1d41b4a2`), 5024 (`d0ba4b71`), 5025 (`772f235e`, rebuilt with `PUBLIC_SITE_URL=http://localhost:5025` for call capture), 5027 (stale-tab swaps) and 5028 (`254a106e`), all on the local clone `awesome_analytics_ws`. No production write, deploy or analytics delivery was made.
