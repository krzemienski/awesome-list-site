# Lane F (measurement): findings

Read-only. Code = `30b7b9b3b`; production `/api/version` = `68bf81287`, ready 200, and `git diff 68bf81287 30b7b9b3b -- client server shared` is empty. Probes 2027-01-01/02. No visitor or event figures were read (ClickHouse checks used `1 = 0`; admin bodies were reduced to keys and time bounds; raw bodies are in `$TMPDIR/f_*.json`).

## 1. Who receives what

Vendor codes. **P** = GA4 + Mixpanel + PostHog + Amplitude + Replit (the `track()` default). **J** = Amplitude + PostHog only. **X** = everything but GA4 (`ga:false`). **GR** = GA4 + Replit. **G** = GA4 only.

Consent (`client/src/lib/analytics.ts:739-765`, re-checked in `analytics-dispatch.ts`): `declined` sends nothing. No choice sends to Replit only. `granted` sends to every vendor the event targets. There is no replay on Accept except `page_viewed` (`releasePageView`, `analytics.ts:196`) and the effects that listen for `analytics-consent-changed` (next-step shown, public collection view, web vitals/error capture). So a landing `resource_viewed`, `category_viewed` or `search_performed` fired before Accept reaches Replit only.

Suppressed (no event at all): non-production host; `navigator.webdriver`; admin marker `localStorage['analytics-admin-session']==='1'` (admin role or owner password sign-in); paths `/qa-*`, `/resource/9{8,}`, `/sign-in?admin` (`analytics-suppression.ts:32-63,146`). `index.html` boot script sets `umami.disabled` for the same cases and for a stored decline.

QA marking: `?analytics_internal=1` or a HeadlessChrome UA adds `internal_traffic:true` on **Amplitude only**. Server counters class a request `qa` on `X-Audit-Run` or an `awesome-audit` UA (`server/ops/operationalTelemetry.ts:198`). The browser does not know either, so a QA browser that is not webdriver, admin or on a `/qa-` path is counted.

Dimensions added to every custom event by `analytics-dispatch.ts`: `page_type` (`documentTemplate`: home, category, subcategory, **subsubcategory**, resource, search, tag, journey, journeys, collection, other) and `audience`. `performance` overrides `page_type` with `performancePageType` (**sub_subcategory**; journey, journeys, collection become other; value = landing document). Replit's own page views carry neither.

Audience rule (`analytics-hygiene.ts:101-125`), in this order:
1. UA matches `/bot|crawl|spider|headless|lighthouse/i` → `likely_automation`.
2. System from UA: Android/CrOS → `likely_person`; `Windows NT` → Windows; `Macintosh` → Mac; X11/Linux → Linux; anything else → `likely_person`.
3. `system WxH` is `Windows 1280x1200`, `Mac 1366x1366` or `Linux 1280x1280` → `likely_automation`.
4. `Windows 1280x720`, `Windows 800x600`, or desktop screen width < 500 → `uncertain`.
5. Else `likely_person` (silent bots with ordinary screens stay here).

Replit stores no UA; apply the SQL in `docs/ANALYTICS.md` (~756-764), repeated in section 4.

Site errors are de-duplicated per tab session on `page|error_type|detail` (`page` only for `/resource/:id`) before any send, including GA4's legacy `error` (`analytics-dispatch.ts`, `repeatedReport`). Count sessions, not events.

Server side: Mixpanel `sign_up_completed` (`server/clerkAuth.ts:196`) and `resource_submitted` (`catalog-contributions.ts:930`), only with header `x-analytics-consent: granted`. Consent counter `POST /api/telemetry/consent` (shown/granted/declined/dismissed × phone/tablet/desktop × template) runs whatever the choice, human UA class only, into `consent_hourly`. Document counts go to `traffic_hourly`.

SDK self-sends: Amplitude `Viewed Home Page` (`lib/amplitude.ts:297`, only if init happens on `/`), PostHog `$pageview`, replay. Amplitude `autocapture:false` since `4393a424e` (live with R1, 2026-12-27 02:31Z).

## 2. Event catalog (fire sites; `c/`=components, `p/`=pages, under `client/src`)

Properties are as in the `docs/ANALYTICS.md` row unless noted in section 3.

| Event | Vendors | Fires at |
|---|---|---|
| page_viewed (GA4 page_view) | P minus Replit (Replit records its own) | `hooks/use-analytics.tsx:65,68`; `lib/analytics-start.ts:28` |
| page_engaged | G | `hooks/use-analytics.tsx:52,91` |
| performance (metric_name, value, page_type) | GR | `hooks/use-analytics.tsx:126-130` |
| api_performance | G | `lib/queryClient.ts:150,163` (default queryFn only) |
| site_error (error_type, detail) | Replit + Amplitude; GA4 `error` for trackError callers | `App.tsx:466` (chunk_load_failed), `:467` (route_crash); `c/ErrorBoundary.tsx:30` (component_crash); `p/ErrorPage.tsx:109` (page_load_failed); `hooks/use-analytics.tsx:144,152` (javascript_error, unhandled_promise_rejection); `lib/queryClient.ts:168` (api_error) |
| page_not_found (page_path, reason) | P | `p/not-found.tsx:68` |
| navigation_not_found, not_found_suggestion_clicked | J | `p/not-found.tsx:63,123` |
| logged_in (login_method + acquisition) | P | `c/auth/AuthConversionTracker.tsx:128` |
| sign_up_completed (signup_method) | GR in browser; Mixpanel server | `AuthConversionTracker.tsx:126`; `server/clerkAuth.ts:196` |
| resource_submitted | GR in browser; Mixpanel server | `p/SubmitResource.tsx:584`; `catalog-contributions.ts:930` |
| resource_viewed (resource_id, content_name, content_category) | P | `p/ResourceDetail.tsx:533` (once per resource id per mount) |
| resource_link_opened (+ G outbound_link) | P | `p/ResourceDetail.tsx:601`; `c/resource/ResourceCard.tsx:89`; `c/home/HomePresentation.tsx:357` |
| resource_card_opened | P | `c/ui/search-dialog.tsx:216`; `HomePresentation.tsx:343`; `ResourceCard.tsx:168,198` |
| resource_next_step_shown | P, but only after a grant | `c/resource/ResourceTopNextSteps.tsx:41` (≥50% visible, once) |
| resource_next_step_clicked | P | `ResourceTopNextSteps.tsx:82` (collection row); `p/ResourceDetail.tsx:659` (related), `:838` (category) |
| related_resource_opened | P | `p/ResourceDetail.tsx:649`; `p/TagLanding.tsx:75` (`surface=tag_single_result`) |
| related_category_opened | P | `c/resource/ResourceOnwardPaths.tsx:58,70` |
| listing_link_clicked (surface, destination, area) | P | `lib/listing-navigation.ts:25` ← `p/TagLanding.tsx:280`, `p/TaxonomyListing.tsx:844`, `HomePresentation.tsx:885`, `c/layout/new/AppSidebar.tsx:1274` |
| search_performed (search_term, result_count, surface) | P; Replit drops search_term | `c/ui/search-dialog.tsx:203` (search_palette); `p/Search.tsx:265` (search_page); `p/TaxonomyListing.tsx:463` (taxonomy_*). A filter or sort change counts again (deliberate intent key) |
| category_viewed | P | `p/TaxonomyListing.tsx:455` (once per level:slug per mount) |
| filter_applied / sort_changed | P | `TaxonomyListing.tsx:513/511`, `Home.tsx:770/768`, `Search.tsx:272/270`, `Journeys.tsx:98`, `Categories.tsx:76` |
| tag_interaction | P | `HomePresentation.tsx:407`, `ResourceOnwardPaths.tsx:90`, `ResourceCard.tsx:418`, `TaxonomyListing.tsx:512`, `Home.tsx:769`, `Search.tsx:271`, `TagLanding.tsx:171` |
| command_palette_opened | P | `c/layout/new/MainLayout.tsx:241,250,337` |
| search_page_requested / _rendered | J | `lib/amplitude.ts:180-182` area / `p/Search.tsx:365` (attempts from `Search.tsx:70,308`) |
| home_layout_changed | P | `c/home/use-home-layout.ts:179,198` |
| content_shared | P | `p/ResourceDetail.tsx:546` |
| resource_favorite / theme_change | G | `ResourceDetail.tsx:317` / `p/ThemeSettings.tsx:56-68` |
| resource_(un)bookmarked, resource_(un)favorited | X | `hooks/useResourceToggle.ts:216` |
| auth_prompt_shown, guest_bookmark_added/removed, bookmarks_merged | P | `useResourceToggle.ts:132-175`; `p/GuestBookmarks.tsx:57`; `c/auth/GuestBookmarkMerge.tsx:174` |
| guest_bookmark_merge_result | J | `GuestBookmarkMerge.tsx:106-109` |
| journey_started | P | `p/JourneyDetail.tsx:188`, `p/Journeys.tsx:148` |
| journey_first_step_completed / journey_returned | P | `JourneyDetail.tsx:308` / `:155` |
| journey_step_completed / _uncompleted / journey_completed | P / X / P | `JourneyDetail.tsx:309` / `:320` / `:330` |
| journey_resumed, continue_learning_cta_clicked | P | `hooks/useContinueLearning.ts:42`; `p/ContinueLearning.tsx:119-472` |
| submit_form_started | P (flow variants split Amplitude) | `p/SubmitResource.tsx:245-251` |
| submit_step_completed / submit_validation_failed / submit_form_submitted | P | `c/resource/SubmissionStart.tsx:50,62,70`; `SubmitResource.tsx:242,295,642,683` |
| submit_form_result | J | `SubmitResource.tsx:293,581,615` |
| resource_edit_* (started, ai_analysis_requested, ai_suggestions_applied, cancelled, submitted) | X | `c/ui/suggest-edit-dialog.tsx:263-529` |
| contribution_* (7) | P | `p/Contributions.tsx:307-898` |
| collection_*, library_explore_clicked, public_collection_* | P | `p/Bookmarks.tsx:340-1236`; `p/PublicCollection.tsx:52,72,81` |
| notification_*, notifications_*, digest_preview_item_opened, learning_preferences_* | P | `c/notifications/NotificationPreferencesCard.tsx:70-280`; `p/Notifications.tsx:29,37,165`; `p/Settings.tsx:216,234` |
| recommendation(s)_*, onboarding_* | P (`onboarding_completed` has its own GA4 params) | `c/ui/ai-recommendations-panel.tsx:208-651`; `p/Recommendations.tsx:66-218`; `p/Onboarding.tsx:273-352` |
| tool_tab_opened, export_started, export_downloaded, contact_message_sent, sidebar_toggled | P | `p/Advanced.tsx:59`; `c/ui/export-tools.tsx:526,714,734`; `c/contact/contact-dialog.tsx:83`; `c/ui/sidebar.tsx:209` |
| account_*, api_key_*, profile_name_updated, logged_out | P | `p/Profile.tsx:183-987`; `c/profile/AccountSecurityCard.tsx:50`; `c/profile/ApiKeysCard.tsx:132-186`; `hooks/useAuth.ts:203`; `p/AuthPages.tsx:204` |

## 3. Docs versus code

Name coverage: every `track()` name in code has a row in `docs/ANALYTICS.md`; the only unused documented name is the retired `home_category_link_clicked`. Mismatches:
1. `docs/ANALYTICS.md:426` (`listing_link_clicked`): the description sits in the GA4-name column, so the columns are shifted.
2. `page_type` is spelled two ways (section 1). The `performance` row (line 592) says `sub_subcategory`; the other events send `subsubcategory`. Confirmed in stored Replit data (distinct values only).
3. `resource_next_step_shown` row (429) says "all four" and gives a use rate clicked/shown. Code only sends it after a grant, while `clicked` reaches Replit before a choice: in Replit the ratio mixes two populations.
4. `docs/MIXPANEL.md:57,112,136` says `sign_up_completed` is sent server-side. See bug B1.
5. `docs/MIXPANEL.md` event table is older than the code: no `resource_next_step_*`, `listing_link_clicked`, `page_not_found`; `related_resource_opened` lacks `surface`; says `page_viewed` props lack `page_type`.
Property lists were not diffed one by one for every row.

## 4. Query routes and whether they answer now

| Route | How | Probe now |
|---|---|---|
| Replit Analytics (Umami, ClickHouse) | `mcp__replit__ask_question`, replId `<REDACTED>`; Agent runs `queryAppAnalytics({sql})` (workspace skill `.local/skills/project-analytics`). Tables `website_event`, `event_data`. No credential file. One SELECT, no SETTINGS/FORMAT/SHOW/DESCRIBE; do not filter website_id | **Answers.** First 2026-09-07 23:02:41, last 2027-01-02 04:21:59 UTC; 51 custom event names |
| `/api/admin/traffic?days=1..400` | `curl -H @<credential file>` | 200; days 2026-11-07 → 2027-01-02; classes human, bot-search, bot-ai, bot-other, qa; 2xx-5xx |
| `/api/admin/usage` | same | 200; 16 metrics, windows w28/w90/all, real/test |
| `/api/admin/consent?days=1..400` | same | 200; first day 2026-12-01, last 2027-01-02 |
| `/api/admin/logs?since=&until=&level=&area=&q=&limit=` | same; page with `until=nextUntil` | 200. Retention 7 days (`server/lib/logSinkStorage.ts:6`); an `until` older than that returns 400 |
| Amplitude | MCP, project <id>, org <id> | **Answers**; 108 events; project first event 2026-07-31; latest 2027-01-01. `sign_up_completed`, `journey_started`, `journey_step_completed`, `journey_completed` have never arrived |
| PostHog | docs name MCP `mcp__plugin_posthog_posthog__exec`, project <id> | **Not answered**: ToolSearch finds no such tool (x4-baseline: plugin disabled). Not re-enabled |
| GA4, Mixpanel, Search Console | no route or credential in repo or memory | not reachable |

December report (`docs/history/reports/analytics-improvements-2026-12/REPORT.md`) did **not** query Replit Analytics; its baseline came in the prompt and it calls Umami unreachable. Its scripts and JSON are on `archive/analytics-report-2026-12` (`2eb178d2`), run 3 on `archive/analytics-report-run3`; no analytics SQL there. The 12-07 readout came from Replit Analytics with filters unrecorded. The reusable SQL is `.local/audit/20261227T020638Z/x4-baseline.md`.

## 5. Queries

Common filter `F` (Replit; paste into each WHERE):
```sql
hostname = 'awesome.video'
AND NOT (toDate(created_at) BETWEEN '2026-12-12' AND '2026-12-18')
AND multiIf(
  (os LIKE 'Windows%' AND screen='1280x1200') OR (os='Mac OS' AND screen='1366x1366') OR (os='Linux' AND screen='1280x1280'), 'likely_automation',
  (os LIKE 'Windows%' AND screen IN ('1280x720','800x600')) OR ((os LIKE 'Windows%' OR os IN ('Mac OS','Linux')) AND toInt32OrZero(splitByChar('x',screen)[1]) BETWEEN 1 AND 499), 'uncertain',
  'likely_person') = 'likely_person'
```
Use `visit_id` for sessions (`session_id` rotates monthly). Also exclude this repo's QA windows (run reports list them; Dec 27-30 has real events from audit lanes). Guard/ClickHouse accepted the shapes of Q1-Q3 with `1 = 0`; the `F` clause and the other queries below were not executed.

**Q1 LCP p75 by page_type** (landing document):
```sql
SELECT pt.string_value AS page_type, quantile(0.75)(v.number_value) AS p75_ms, count() AS samples
FROM event_data v
JOIN event_data m ON m.event_id=v.event_id AND m.data_key='metric_name'
JOIN event_data pt ON pt.event_id=v.event_id AND pt.data_key='page_type'
JOIN website_event e ON e.event_id=v.event_id
WHERE v.event_name='performance' AND v.data_key='value' AND m.string_value='lcp' AND F
GROUP BY pt.string_value
```
**Q2 resource sessions that go on.** Counting events: `resource_next_step_clicked` (kind related, category, collection), `related_resource_opened` with surface `related_list` (not `tag_single_result`), `related_category_opened` (area `resource_onward`). The December definition used only the first two and no `top_collection` rows when comparing with older rates. `listing_link_clicked`, tag taps and outbound opens do not count.
```sql
WITH v AS (SELECT visit_id,
  countIf(event_name='resource_viewed') AS seen_n, minIf(created_at, event_name='resource_viewed') AS seen_at,
  countIf(act) AS acts, maxIf(created_at, act) AS last_act
 FROM (SELECT visit_id, created_at, event_name,
   event_name IN ('resource_next_step_clicked','related_resource_opened','related_category_opened')
   AND event_id NOT IN (SELECT event_id FROM event_data WHERE data_key='surface' AND string_value='tag_single_result') AS act
   FROM website_event WHERE F)
 GROUP BY visit_id)
SELECT countIf(seen_n>0) AS resource_visits, countIf(seen_n>0 AND acts>0 AND last_act>=seen_at) AS went_on FROM v
```
**Home sessions with no second page view:**
```sql
WITH v AS (SELECT visit_id, argMinIf(url_path,created_at,event_type=1) AS first_path,
  countIf(event_type=1) AS pages, uniqExactIf(url_path,event_type=1) AS paths
 FROM website_event WHERE F GROUP BY visit_id)
SELECT countIf(first_path='/') AS home_visits, countIf(first_path='/' AND pages=1) AS one_view,
  countIf(first_path='/' AND paths=1) AS one_path FROM v
```
**Q3 site errors** (rate denominator = all visits with `F`):
```sql
SELECT t.string_value AS error_type, d.string_value AS detail, uniqExact(e.visit_id) AS visits
FROM event_data t JOIN website_event e ON e.event_id=t.event_id
LEFT JOIN event_data d ON d.event_id=t.event_id AND d.data_key='detail'
WHERE t.event_name='site_error' AND t.data_key='error_type' AND F
GROUP BY t.string_value, d.string_value
```
**page_not_found by reason:**
```sql
SELECT d.string_value AS reason, count() AS events, uniqExact(e.visit_id) AS visits
FROM event_data d JOIN website_event e ON e.event_id=d.event_id
WHERE d.event_name='page_not_found' AND d.data_key='reason' AND F GROUP BY reason
```
**Sources and landing pages:**
```sql
WITH v AS (SELECT visit_id, argMinIf(url_path,created_at,event_type=1) AS landing,
  argMinIf(referrer_domain,created_at,event_type=1) AS ref, argMinIf(utm_source,created_at,event_type=1) AS utm
 FROM website_event WHERE F GROUP BY visit_id)
SELECT ref, utm, landing, count() AS visits FROM v GROUP BY ref, utm, landing ORDER BY visits DESC LIMIT 100
```
**Search use:**
```sql
SELECT s.string_value AS surface, count() AS searches, uniqExact(e.visit_id) AS visits,
  countIf(n.number_value=0) AS zero_results
FROM event_data s JOIN website_event e ON e.event_id=s.event_id
JOIN event_data n ON n.event_id=s.event_id AND n.data_key='result_count'
WHERE s.event_name='search_performed' AND s.data_key='surface' AND F GROUP BY surface
```
Replit has no search words (dropped by design). Before 2026-12-30 do not compare search counts across releases #522/#594/#607 without noting ranking changed.

**Consent rate:** `GET /api/admin/consent?days=N`, granted ÷ shown by day × viewport_class.

**Category p75 "by page_type"**: Q1 returns it; filter `page_type='category'` (December target ≤2500 ms).

**28-day phone placement readout** (card D, `.local/audit/amplitude/20261130T2201Z/cards/D.md` and `queries/cards.md`):
- Held: any phone layout change to resource pages (`docs/prompts/analytics-followup-2026-12-07-prompt.md:194`).
- Window: 2026-12-02 00:00Z to 2026-12-29 23:59:59Z. Baseline Nov 2-29: 3/72 phone landers.
- Rule: keep at ≥10% with ≥60 eligible phone landers; revise at ≤4%; between, report Wilson interval, no verdict. Guardrail: phone `resource_link_opened` rate not more than 5 points below the first full post-#495 week.
- As written: Amplitude funnel `[Amplitude] Page Viewed` (path `/resource/`, previous page type not internal) → `resource_next_step_clicked` within 30 min; users Android/iPhone, city not <owner city>.
- **The written query is broken after R1**: `[Amplitude] Page Viewed` stops at 2026-12-26 08:33Z (autocapture off, `4393a424e`). Use `page_viewed` (`page_path` prefix `/resource/`, first of the session, `referrer_origin` not `https://awesome.video`), or end the window at 2026-12-27 02:31Z. `Previous Page Type` is not on current `page_viewed`.
- Confounds inside the window: domain outage 12-12..12-18; R1 2026-12-27 02:31Z (`c4a81490`) moved choices beside the main link at all widths, ended `after_description`, went from one to three choices (`efb0aaefc`, `0fa1b068f`) and changed the audience tagging; `#582` (12-28) added the collection row; `#520/#521/#522` (12-04) changed home links, related ranking and search; `#497` (12-01) compact phone consent banner. The 12-09 "right after Visit on phones" commits are not in main. Clean part: 12-02..12-11 and 12-19..12-27 02:31Z. `fb919ddd6` (01-01) is after the window.

## 6. Measurement bugs (most severe first)

All "read in code only" unless marked.

**B1. Mixpanel `sign_up_completed` never fires.** `trackSignUp` has `product:false` (`analytics.ts:313-322`), so the browser sends it to GA4 and Replit only. The server half needs `x-analytics-consent: granted` (`mixpanelServer.ts:47,123`), but `serverConversionHeaders()` is attached only to the resource submit (`SubmitResource.tsx:564`), and `api-fetch.ts` adds no header. The row is created by `ensureDbUser` on whatever API request comes first (`clerkAuth.ts:481,196`). Likely since `e3b9e7f7` (2026-08-12) removed the Replit-OIDC hand-off. Repro: consented new sign-up, watch the first signed-in API request in DevTools: no consent header; Mixpanel Live View shows no `sign_up_completed`. Affects: owner's Mixpanel sign-up numbers. PostHog and Amplitude also get no sign-up event (by the `product:false` choice).

**B2. `api_error` and `api_performance` miss most API reads.** (Reproduced; see repro.md. Failed listing reads are still counted as `page_load_failed`.) Both are called only inside the default `getQueryFn` (`lib/queryClient.ts:132-175`). Queries with their own `queryFn` (resource `ResourceDetail.tsx:175`, related `:257`, search `Search.tsx:248`, listings `TaxonomyListing.tsx`, journeys `JourneyDetail.tsx:118`, tag `TagLanding.tsx:109`) never send them. Repro: block `/api/resources/*/related` in DevTools on a resource page; expect `api_error`, see none. So "api_error is rare" is not evidence that the API is healthy.

**B3. Card D query broken by autocapture off** (section 5). Reproduced in metadata: last `[Amplitude] Page Viewed` 2026-12-26.

**B4. Next-step use rate invalid in Replit** (`ResourceTopNextSteps.tsx:38` requires `granted`; clicks do not). Use Amplitude for the ratio, or Q2 in Replit.

**B5 (query note, not a bug: deliberate, see repro.md). `page_type` spelled two ways** (`shared/doc-template.ts`, `analytics-dispatch.ts`). Reproduced: Replit distinct values show `sub_subcategory` on performance and `subsubcategory` on category_viewed and site_error. A single-spelling filter drops events.

### The four site_error classes with no known cause
The December report leaves javascript_error (mostly), route_crash, page_load_failed and api_error unattributed. Since #504 `detail` exists; Phase 2 should read it with Q3 first.

| Class | Fires at | What `detail` holds | How to reproduce or attribute |
|---|---|---|---|
| javascript_error | `use-analytics.tsx:140-148` | `<Name> at index-HASH.js:L:C`, `in browser extension/third-party script`, or `unrecognized` | Rebuild the release SHA of that hash with sourcemaps and map L:C |
| route_crash | `App.tsx:467` | same shape | same |
| page_load_failed | `ErrorPage.tsx:109` | only `api <status>` or `network`: **no route**, so it cannot be attributed from analytics (`site-error-detail.ts`, case `page`) | Correlate time with `/api/admin/logs` (7 days only); repro by blocking a page's data request |
| api_error | `queryClient.ts:168` | `/api/<template> <status or network>` | Only default-queryFn reads (B2) |

Not bugs (checked): TaxonomyListing search tracking is guarded against placeholder data (`:459`); `page_viewed` once-per-visit logic is deliberate; GA4 double page views is a GA4 property setting (owner's switch, outside code); `?analytics_internal=1` tagging only Amplitude is documented behaviour.

## 7. Not checked
- No browser run, so no event was observed on the wire in this lane; bugs B1, B2, B4 are code reading.
- PostHog, GA4, Mixpanel, Search Console: not reachable (above).
- Per-row property diff for the whole catalog; GA4 legacy names outside the helpers read.
- SQL other than the Q1-Q3 shapes was not executed, and `F` was not executed.
- Whether any `site_error` detail already names a cause: that reads figures (Phase 2).
