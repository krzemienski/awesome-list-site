# Analytics — Tracking Plan, Event Taxonomy & Instrumentation

This document is the source of truth for how the app tracks usage. The
**[Tracking plan](#tracking-plan)** (next section) owns the usage questions,
funnels, naming rules, property hygiene and the **shared event catalog** for
the consent-gated tools — Google Analytics 4, Mixpanel, PostHog and Amplitude
— and the cookie-free Replit Analytics, which also receives events before a
consent choice (see [Replit Analytics](#replit-analytics)). The rest of the document covers GA4 specifics (gtag.js): where each
GA4 event is wired, the parameters each carries, first-touch acquisition, the
PII exclusion policy, and how to check tracking by hand. Mixpanel specifics (identity, server-side conversions)
live in `MIXPANEL.md`.

Measurement ID comes from the `VITE_GA_MEASUREMENT_ID` env var. If it is unset,
`initGA()` logs a warning and no tracking runs (the app still works).

Google Signals is off (`allow_google_signals: false`): it sends hits to
doubleclick.net, which `/privacy` does not name and the CSP blocks. GA4's
demographic and interest reports therefore stay empty.

## ⚠️ Deployment prerequisite — disable GA4 Enhanced Measurement page views

This app **self-tracks** `page_view` from a single source (`use-analytics`) so it
can fire exactly one enriched page view per SPA navigation. GA4 **Enhanced
Measurement** also has a **"Page changes based on browser history events"**
sub-toggle that is **ON by default** and fires its *own* automatic `page_view`
on every SPA route change. If both are active, in-app navigations are counted
**twice** (the initial hard load is fine — `send_page_view:false` suppresses the
config-time view, so only Enhanced Measurement's initial view + our manual view
would collide on SPA navs specifically).

**Before/right after publishing**, in the GA4 property Admin:
Admin → Data streams → (this web stream) → **Enhanced measurement** → gear icon →
turn **OFF "Page changes based on browser history events"**. Leave the other
Enhanced Measurement toggles (scrolls, outbound clicks, site search, etc.) as you
like — only the history-based page-view sub-toggle conflicts with our tracking.

This cannot be changed from application code — it is a GA4 property setting. Until
it is turned off, SPA `page_view` counts are inflated (~2×), **and** those
automatic page views bypass the app's URL hygiene: gtag fills their `dr` with
the raw previous URL (query string included), so a token in a landing URL can
reach GA4 through them. Every hit the app itself sends is sanitized (see
[Property hygiene](#property-hygiene-enforced-in-code)). Observed once during an earlier validation run (harness since removed; an
automatic `page_view` with the `ae` flag appeared alongside our manual one on
the one true SPA navigation); re-check in the GA4 UI.

> Title-timing note: because `SEOHead` sets `document.title` via `react-helmet`
> (deferred a tick) and detail-page titles depend on async data, the manual
> `page_view` on an SPA navigation can carry the *previous* page's `page_title`.
> This is deliberate: the event fires **synchronously** on route change so
> `page_location`/`page_path` are always correct — deferring it to catch the new
> title would risk logging the *wrong* URL during rapid back-to-back navigation.
> `page_path`/`page_location` are the reliable page dimensions; treat the manual
> event's `page_title` as best-effort (GA4's own view derives the correct title).

## Tracking plan

### One shared sender for every custom event

```
typed helper (analytics.ts: trackSearch, trackJourneyStart, …)
   └─ track(name, props, { ga?, product?, replit? })  module-private, consent-aware
        └─ dispatchAnalyticsEvent()              analytics-dispatch.ts — lazy chunk,
             ├─ sanitizeEventProps()             analytics-hygiene.ts  fetched on first event
             ├─ replitTrack   → Replit Analytics unless declined (platform-injected Umami)
             ├─ sendGaEvent   → GA4      (legacy GA name/params when the event predates the catalog)
             ├─ mpTrack       → Mixpanel
             ├─ phCapture     → PostHog
             └─ ampTrack      → Amplitude                       (these four after a grant only)
```

- **One call, every tool.** App code only calls typed helpers — in
  `client/src/lib/analytics.ts` or an area module such as
  `client/src/lib/analytics-contributions.ts`; each helper calls the shared
  `track()` (exported only for those helper modules, never imported by
  components). Components never import `mpTrack` / `phCapture` / `ampTrack` /
  `sendGaEvent` — those are the vendor halves of the dispatcher.
- **Consent per tool.** `track()` returns before doing anything when
  `analytics-consent` is `denied`, and also when it is unset and the event has
  no Replit half. GA4, Mixpanel, PostHog and Amplitude only receive events once
  it is `granted`; Replit Analytics receives them while it is unset or
  granted. The dispatcher re-checks before sending (events queued while its
  chunk loads are dropped on Decline). Each
  vendor half then applies its own gate: a pre-SDK buffer (at most 100
  events) that holds an event only while `vendorSdksAllowed()` is true (a
  grant and not suppressed) and the SDK is not ready yet, and a revoke kill
  switch that clears it (`optOutGA` / `optOutMixpanel` / `optOutPostHog` /
  `optOutAmplitude`). An Amplitude event recorded before a refusal is not
  uploaded afterwards: each queued event carries how often analytics had been
  refused in this browser when it was recorded, and the transport leaves out
  older ones, also after a new grant, a reload or a refusal in another tab
  (`analytics-sdk-options.ts`). An upload already on the wire is not recalled. The buffer also covers the gap before init starts: with
  a stored grant, `page_viewed` fires when React mounts, while `main.tsx`
  starts the SDKs only after first paint. The buffer is flushed once each SDK
  is ready. Page context (`page_path`, Mixpanel's `$current_url`) is read when
  the event fires, not at flush time.
- **Admin sessions and QA paths send nothing** (see
  [Admin sessions and QA paths](#admin-sessions-and-qa-paths)): `track()`
  returns first thing, so the dispatcher chunk is never even fetched.
- **Stays out of the entry bundle.** The dispatcher and the hygiene
  rules are a separate chunk, imported on the first event (keep
  it out of the entry closure). Once loaded, dispatch
  is synchronous, so `page_engaged` on `pagehide` still goes out.
- **Names.** Mixpanel, PostHog and Amplitude receive the catalog name. GA4
  receives the same name by default; events that predate this plan keep their
  live GA4 name via `{ ga: { name } }` (e.g. `search` ↔ `search_performed`).
  `{ ga: false }` skips GA4; `{ product: false }` marks the legacy GA4-only
  events (performance/error/engagement telemetry and the conversion whose
  product half is server-side), so their vendor coverage did not change.
- **Auto props.** Mixpanel, PostHog and Amplitude add `platform: "web"` and a
  query-free `page_path` to every event; GA4 adds its page context (below).
- **SDK-collected URLs are scrubbed too.** The vendor SDKs attach their own
  URL properties to every event, including SDK events. Mixpanel's
  `$current_url` / `$referrer` are overridden with origin + path / origin and
  `$initial_referrer` is blacklisted; PostHog's `sanitize_properties` reduces
  URL values at any nesting depth up to 3, e.g. web-vitals `navigationURL`
  (replay snapshots excepted); an Amplitude enrichment plugin registered after
  init does the same and drops raw `query` / `search` / `hash` fields. These
  SDK options live in `analytics-sdk-options.ts`, a post-consent chunk loaded
  together with each SDK, so they cost nothing in the pre-consent bundle.

### Naming rules

- **Event names:** `snake_case`, `object_action`, verb in the **past tense** —
  `collection_created`, `notification_opened`. Never present tense
  (`create_collection`) or UI wording (`click_button`).
- **Never rename a live event** — a rename starts a new event series in
  Mixpanel/Amplitude and breaks GA4 reports. Legacy GA4 names that differ from
  the catalog name stay as GA4 aliases in the catalog below.
- **Properties:** `snake_case`; IDs end in `_id` and are sent as **strings**
  (the sanitizer converts numeric `*_id` values); counts are numbers ending in
  `_count`; enums are documented in the catalog row.
- **No PII, no user-authored text.** No email, name, password, token, phone,
  free-text notes or proposed edit content. Describe content by id, type or
  length. Fire at **server-confirmed** success points (mutation `onSuccess`),
  never inside loops, and prefer an existing choke point over per-surface
  wiring.

### Property hygiene (enforced in code)

`sanitizeEventProps()` (`client/src/lib/analytics-hygiene.ts`) runs once per
event, before any vendor sees it, and the same cleaned object goes to every tool:

| Rule | Effect |
|---|---|
| PII-named keys | keys matching `email`, `password`/`passwd`, `token`, `secret`, `phone` are dropped |
| Email-shaped values | any string still containing an email address is dropped |
| URLs | absolute URLs → `origin + pathname`; relative `/path?q#h` → `/path` (also inside longer strings, e.g. `error_message`) |
| Long strings | capped at 200 characters (input scanned up to 2,000) |
| IDs | numeric `id` / `*_id` → string |
| Empty / invalid | `null`, `undefined`, `""`, `NaN`, `±Infinity` and nested objects are dropped; arrays keep up to 50 primitive items |

**GA4 page context** (`gaPageContext` in `analytics-hygiene.ts`, GA4 only) is
held to the same no-token rule. GA4 derives source / medium / campaign from the
page URL, so `page_location` keeps origin + path plus **only** the attribution
parameters (`utm_*`, `gclid`, `gbraid`, `wbraid`, `dclid`; values ≤100 chars,
never email-shaped). Every other query parameter (reset / auth tokens, search
terms, invite codes) and the fragment are dropped. `page_path` is the path
alone and `page_referrer` is origin + path. `sendGaEvent` also pins this
context with `gtag('set', …)`, so hits gtag sends on its own (enhanced
measurement) never fall back to the raw `document.location` / `document.referrer`.
When there is no `document.referrer` (SPA navigations), the dispatcher supplies
the previous sanitized `page_location` as `page_referrer`, so gtag never fills
`dr` from the raw previous URL. (GA4's own history page views are the one
exception — see the deployment prerequisite above.)

### Usage questions → funnels → events

Status: **live** = instrumented today; **planned** = to be added by the area
task named in the last column (those tasks add rows to the catalog below; the
names here are the starting proposal and may be refined there, but must follow
the naming rules).

| # | Question | Funnel / metric | Events it needs | Status / owner |
|---|---|---|---|---|
| 1 | **Activation** — do new visitors reach a first moment of value? | `page_viewed` (first session) → any value event within the session: `resource_link_opened`, `resource_bookmarked` / `guest_bookmark_added`, `journey_started` | listed | live |
| 2 | **Retention** — do activated visitors come back and get value again? | weekly cohort retention on the same value events; returning-learner path `journey_resumed` → `journey_step_completed` | value events (live) + `journey_resumed` (live) | live — continue-learning area |
| 3 | **Collection usage** — are collections created, filled and shared? | `collection_created` → `collection_resource_added` / `collection_items_moved` → `collection_published` → `collection_shared` → `public_collection_viewed` → `public_collection_resource_opened` (owner and public events join on `collection_share_id`) | the collection rows in the catalog below | live |
| 4 | **Notification engagement** — do notifications and digests bring people back? | `notification_opened` → value event; opt-ins / opt-outs via `notification_preference_changed`, `notifications_paused` / `notifications_resumed`, `notifications_unsubscribed_all`; preview interest via `digest_preview_item_opened` | `notification_opened`, `notification_marked_read`, `notifications_marked_all_read`, `notification_preference_changed`, `notifications_paused`, `notifications_resumed`, `notifications_unsubscribed_all`, `digest_preview_item_opened`, `learning_preferences_saved`, `learning_preferences_reset` | live (in-app + Settings); email opens/clicks not tracked |
| 5 | **Contribution funnel** — how many visitors who start a submission or edit finish it, and how many get approved? | `submit_form_started` → `submit_step_completed` (`sign_in_required`, `link_duplicate`, `link_saved`, `link_restored` / `details` / `category` / `review`) → `submit_form_submitted` → `resource_submitted` (server) → approval (server status) ; `resource_edit_started` (`entry_point`) → optional `resource_edit_ai_analysis_requested` → `resource_edit_ai_suggestions_applied` → `resource_edit_submitted`, exits via `resource_edit_cancelled`; follow-up on `/contributions` (`contribution_withdrawn`, `contribution_public_resource_opened`) | `submit_form_started`, `submit_step_completed`, `submit_validation_failed`, `submit_form_submitted`, `resource_submitted` (server, live), `resource_edit_*` (live), `contribution_*` (live) | edit funnel + contributions page live; `submit_*` form funnel live (`resource_submit_started` is superseded by `submit_form_started`) |
| 6 | **Recommendation quality** — are recommendations opened, and from which position? Is feedback positive? | `recommendations_viewed` (`recommendation_count`, `signed_in`, `source`) → `recommendation_opened` (`position`, `resource_id`, `recommendation_type`) → value event on that resource; quality via `recommendation_feedback_saved` (`feedback`) and `recommendation_restored`; guest upgrade via `recommendation_sign_in_clicked` | `recommendations_viewed`, `recommendations_refreshed`, `recommendations_retried`, `recommendation_opened`, `recommendation_feedback_saved`, `recommendation_restored`, `recommendation_sign_in_clicked` | live |
| 7 | **Onboarding drop-off** — where do new accounts abandon onboarding? | `onboarding_step_viewed` (`step_number`, `step_name`) → `onboarding_step_completed` → … → `onboarding_completed` (`answer_count` + choice values); exits via `onboarding_skipped` (`step_number` it was left on); hesitation via `onboarding_navigated_back` | `onboarding_step_viewed`, `onboarding_step_completed`, `onboarding_navigated_back`, `onboarding_skipped`, `onboarding_completed` | live |
| — | **Learning journeys** (existing funnel) | `journey_started` → `journey_step_completed` → `journey_completed` | listed | live |
| — | **Guest → account** (existing funnel) | `guest_bookmark_added` → `auth_prompt_shown` → `sign_up_completed` / `logged_in` → `bookmarks_merged` | listed | live |
| — | **Discovery** (existing) | `search_performed` / `category_viewed` / `filter_applied` → `resource_viewed` → `resource_link_opened` | listed | live |

| 8 | **Feature reach & account health** — which site-wide tools (palette, export, API keys, layout, shortcuts) do people actually use, and how often do accounts leave? | share of weekly active users firing each tool event; palette `open_method` mix; `export_started` → `export_downloaded`; `api_key_created` → `api_key_copied` (→ `api_key_revoked`); `account_deletion_dialog_opened` → `account_deletion_requested` (→ `account_deletion_withdrawn`) | `command_palette_opened`, `export_started`, `export_downloaded`, `api_key_created`, `api_key_copied`, `api_key_revoked`, `profile_name_updated`, `logged_out`, `account_deletion_*`, `account_security_opened`, `home_layout_changed`, `sidebar_toggled` | live |

**How the events answer these questions.** Activation (1) and the Discovery
funnel start at `page_viewed` and end at the first value event; card-level
events (`resource_card_opened`, `resource_link_opened` with a `surface`, and
`tag_interaction` with `action: 'card_click'`) show *which surface* produced
that value — palette, catalogue card, taxonomy card, home card / recent list or
the resource page itself — and `command_palette_opened` (`open_method`) sits in
front of the palette's own `search_performed` → `resource_card_opened` → `resource_viewed` path.
Retention (2) re-uses the same value events weekly, joined with the area events
that bring people back: notification and digest opens (4), journey resumes,
collection activity (3) and recommendation opens (6). Contribution (5) and
onboarding (7) remain their own funnels. Question 8 covers the rest of the
product surface: tool adoption (palette, export, API keys, home layout,
keyboard sidebar toggle) as a share of active users, and the account lifecycle
from `logged_in` / `sign_up_completed` to `logged_out` (scope) and the
deletion request funnel, so churn signals can be segmented by what each
account used before it left. Empty-state calls to action are mostly not
instrumented separately; the event that follows the click (filter, search,
journey start…) already records the outcome. The exception is the Bookmarks
empty state's Explore resources (`library_explore_clicked`), which has no
single follow-up event.

### Replit Analytics

The published site carries Replit's own analytics tracker
(`https://i.replit.com/script.js`, Umami), which the hosting platform injects
into the HTML once analytics is enabled in Publishing settings. The app never
adds the script, a website id or an env var for it, and `script-src` /
`connect-src` already allow `https://i.replit.com`.

- **Page views** are recorded by the tracker itself on every load and SPA
  navigation, independent of the consent banner (cookieless, platform-level).
  For that reason `page_viewed` is **not** forwarded as a custom event — it
  would double the count. The tracker sees SPA navigations only through
  `history.pushState`/`replaceState` and has no `popstate` listener, so on
  Back/Forward `use-analytics.tsx` re-announces the current URL with a
  same-URL, same-state `replaceState`. Without that, a traversal recorded no
  page view and later custom events carried the previous page's URL.
  Custom events also carry the URL they were fired on (captured in
  `replitTrack`, before any queueing), because on Back/Forward the page's
  tracking effect runs before `popstate`, i.e. before the tracker learns the new URL.
  That URL and the event's referrer keep only campaign parameters
  (`attributionSafeUrl`) and events carry no page title, so words typed
  in a search never reach Replit with an event. The tracker's own page views do
  carry the full address, query included; the privacy policy says so (owner decision, December 27, 2026).
- **Custom events:** every *product* event in the catalog below (the rows
  whose Tools column says "all four" or "product") also goes to Replit
  Analytics via `replitTrack` (`client/src/lib/replit-analytics.ts`) under the
  same catalog name, with the same cleaned properties minus free-form visitor
  text (`search_term`). GA4-only legacy events (`{ product: false }`) are not
  sent, except the ones marked `{ replit: true }`: `performance` (web vitals),
  `page_not_found` (path and reason), `site_error` (error type and allowlisted detail) and the client
  half of the server-side conversion `resource_submitted`. Mixpanel still gets
  that conversion from the server only (`product: false` on the client keeps it
  from double-counting there); Replit Analytics has no server feed, so it gets
  it from the browser under the same catalog name.
- **Not sent to Replit:** `page_engaged` (Replit computes visit duration from
  its own page views) and every GA4-only legacy row not listed above.
- **Consent:** the tracker is cookie-free and the events carry no identity,
  so they are sent while the visitor has not answered the banner (most never
  do — before this, under 2% of visitors produced any custom event). An
  explicit Decline stops them; events queued while the tracker script is still
  loading (max 50) are re-checked at flush and dropped on Decline. The privacy
  policy (Analytics section) describes this.
- **Shape:** Umami takes flat values only, so arrays (e.g. onboarding
  `topics`) arrive as comma-separated strings, as in GA4; event names over 50
  characters are not sent (none exist today).
- **No tracker** (dev, analytics disabled, blocked script) is a silent no-op.
  The consent banner does not list Replit Analytics among the tools it
  switches on, but says that Replit counts page views without cookies until
  the visitor chooses and that Decline stops it on this browser. The privacy
  policy (`shared/legal-policy-content.tsx`) says the same and notes that
  blocked site storage cannot hold the opt-out flag.

### Admin sessions and QA paths

Signed-in admin sessions and known QA/test paths send nothing to Replit
Analytics, GA4, Mixpanel, PostHog or Amplitude. Real visitors are tracked
exactly as before. The rules live in
`client/src/lib/analytics-suppression.ts`.

- **What is suppressed.** An admin session (below), any `/qa-*` path, the
  all-nines sentinel resource ids test runs use (`/resource/99999999`,
  `/resource/999999999`, …: `^/resource/9{8,}$`) and the owner sign-in page
  `/sign-in?admin`. `/admin` and `/bookmarks` are **not** path-blocked:
  visitors' `/bookmarks` stays tracked, and admin pages are covered by the
  session rule.
- **Non-production hosts.** Any page not served from the canonical site host
  sends nothing to any vendor, because dev launches carry the real public vendor
  keys. The host is baked at build from `PUBLIC_SITE_URL`, default
  `awesome.video` (`vite.config.ts`); localhost, 127.0.0.1 and `*.replit.dev`
  are all suppressed. Set `PUBLIC_SITE_URL` to the host visitors actually use,
  or production sends nothing.
- **Automated browsers.** `navigator.webdriver === true` suppresses every
  vendor (and Replit's Umami via `umami.disabled`) from the first page view.
  Verified true in agent-browser and the chrome-devtools MCP browser, so audit
  lanes with device emulation send nothing. Real Safari/Chrome report false.
  There is no separate E2E suite or staging target: audits run against
  production with agent-browser and the chrome-devtools MCP, and both set
  `navigator.webdriver`, so those runs send nothing to any vendor. The check
  is `isAutomatedBrowser()`, one of three terms in `isAnalyticsSuppressed()`
  (with the admin marker and the QA-path test). `track()` in
  `client/src/lib/analytics.ts` returns on it first, the vendor SDK start-ups
  gate on it through `vendorSdksAllowed()`, and the dispatcher in
  `client/src/lib/analytics-dispatch.ts` re-checks the admin marker. A run that
  needs events on the wire must use a browser that does not set the flag.
- **Internal traffic is tagged, not dropped.** A browser is internal when its
  user agent contains `HeadlessChrome`, or when it loaded any page with
  `?analytics_internal=1` (stored as `localStorage['analytics-internal']='1'`;
  `?analytics_internal=0` clears it). `isInternalTraffic()` in
  `client/src/lib/analytics-suppression.ts` decides, and the Amplitude
  enrichment plugin (`amplitudeUrlScrubPlugin`) adds the event property
  `internal_traffic: true` to every event the SDK sends, so QA runs that
  override `navigator.webdriver` can still see their events arrive. Other
  browsers send no such property. Filter it in Amplitude with
  `internal_traffic` is not `true` (exclude), or `= true` to inspect QA
  traffic. Mixpanel, PostHog and GA do not carry the marker.
- **Not site errors.** `site_error` / `error` skip window errors from another
  origin (extensions, translate tools, third-party tags, "Script error."),
  ResizeObserver notices, `AbortError` rejections and cancelled API requests,
  and every error card or route crash seen while the browser reports offline;
  `ErrorPage` reports once per visit, not once per automatic retry.
  Repeated reports of the same type and allowlisted detail (separate per numeric resource path) are counted once per tab session, keeping the last 128 signatures. Blocked storage limits this to the current document.
- **Admin marker.** `localStorage['analytics-admin-session'] = '1'` is set
  when `/api/auth/user` reports `role: "admin"` (any sign-in path, in
  `useAuth`) and right after the owner password sign-in succeeds, before its
  reload. It is cleared in `clearSignedInClientState()`, which every sign-out
  path runs (account menu, "sign out all devices", `/logout`), and when a
  non-admin account is reported on the device. An anonymous answer does not
  clear it: an expired admin session on the owner's device stays quiet.
  localStorage is read synchronously, so the marker covers events fired before
  Clerk loads or the auth check answers on every load after the first.
- **One check in the shared sender.** `track()` returns when
  `isAnalyticsSuppressed()` is true; the dispatcher re-checks the admin marker
  for events queued while its chunk loaded.
- **SDK self-sends.** PostHog (`$pageview`, replay), Amplitude
  (`Viewed Home Page`, replay) and Mixpanel (`$opt_in`, people
  `engage` on identify) send without going through `track()`. The choke point
  for them is SDK start-up: `initGA` / `initMixpanel` / `initPosthog` /
  `initAmplitude` all gate on `vendorSdksAllowed()` (a grant **and** not
  suppressed), so an admin load or a QA landing never loads any vendor SDK.
  Mid-session (a visitor who granted consent signs in as admin), each tab
  stops its own running SDKs with the existing revoke functions and skips
  identify the first time its `/api/auth/user` answer reports the admin role,
  whether or not another tab set the shared marker first (`useAuth` keeps a
  per-tab "stopped for admin" flag). If a non-admin account replaces the
  marker within a page load (a non-admin signs in on a device with an expired
  admin marker), `useAuth` starts the SDKs again and records the current page
  view; each init still checks consent and QA paths. For a visitor who
  navigates into a QA path while the SDKs run, PostHog's `before_send` and the
  Amplitude URL-scrub enrichment plugin drop every event while suppressed, and
  the Amplitude Session Replay and Guides & Surveys transports refuse every
  upload while suppressed. That transport check also stops replay uploads in
  a visitor tab as soon as another tab sets the admin marker, before that tab
  has re-asked `/api/auth/user`. Server conversion
  headers (`serverConversionHeaders`) are also withheld, so the server sends no
  Mixpanel conversion for an admin.
- **Replit page views.** The injected Umami tracker checks
  `localStorage['umami.disabled']` before every send, page views included
  ([Umami docs](https://umami.is/docs/exclude-my-own-visits)).
  `syncReplitPageviewOptOut()` is the only writer of that key. It sets it
  (plus the flag `analytics-umami-disabled-by-app`) while suppressed **or
  while the visitor has declined analytics** (localStorage `analytics-consent`
  is `denied`, or, with no stored choice, the `analytics-consent=denied` mirror
  cookie), at entry-module load, on every route change before the tracker's
  ~300 ms soft-navigation delay, and from `setAnalyticsConsent`. It removes
  both only when neither applies and the app set the key, so a decline
  survives sign-out and navigation, and Allow re-runs the sync instead of
  deleting the key. A value set by hand (no app flag beside it) is never
  changed or removed. The boot script in `client/index.html` applies the same
  rule before the tracker evaluates (set only when absent, never remove), so a
  returning decliner is covered from the first beacon. Before any choice and
  after Allow, Replit counts page views by design.
- **Residual gaps.**
  - The first page of a device that has never had the marker is, by
    definition, not yet an admin session.
  - Clerk sign-in on a device without the marker: `logged_in` (fired by
    `AuthConversionTracker` when the Clerk session appears) and the landing
    page view can go out before `/api/auth/user` reports the role; SDK
    page views may also be sent. The owner password
    path has no gap (the marker is set before its reload, and
    `/sign-in?admin` is a suppressed path). Every sign-out clears the marker,
    so this boundary recurs on each Clerk sign-in.
  - A visitor session that lands on a QA path does not start the SDKs for
    that page load. The Umami tracker never installs its SPA hook if
    `umami.disabled` was set before it evaluated, so Replit misses the rest of
    that page load's soft navigations.
  - GA4 Enhanced Measurement history page views on SPA navigation into a QA
    path from a normal page are not filtered (keep that GA4 setting off, see
    the deployment prerequisite).

### Shared event catalog

Every custom event the client emits. **Area tasks add their events here** (one
row each, same columns) in the same change that adds the typed helper. "Product"
= Mixpanel + PostHog + Amplitude + Replit Analytics, and "all four" = GA4 +
product (both include Replit Analytics; `page_viewed` excepted, see above). GA4-only legacy events are listed in the GA4
taxonomy further down and are not repeated here.

| Catalog event (product name) | GA4 name | Tools | Properties | Helper / source |
|---|---|---|---|---|
| `page_viewed` | `page_view` | all four | `page_type`, `audience`, `page_title`, `referrer_origin` (GA4: page context only). After a move inside the site it is sent once the new page has set its title (`lib/page-title.ts`), or after 5 s; a page left before that sends none. A move is a change of path: a move that changes only the query (for example `?page=2`) is not a view, Replit Analytics excepted | `trackPageView` ← `use-analytics` |
| `resource_viewed` | `select_content` | all four | `resource_id` + caller extras (GA4: `content_type`, `content_id`, extras). Sent once per visit, when the server has answered for the resource; a failed or missing resource is not a view. A visitor who grants consent while the page is open is counted then, in the consented tools; Replit Analytics is not sent a second copy | `trackSelectContent('resource', …)` |
| `resource_link_opened` | `resource_click` (+ GA4-only `outbound_link`) | all four | `resource_title`, `link_url` (origin+path), `link_domain`, `category`, `surface` (`resource_detail` \| `resource_card` \| `taxonomy_card` \| `home_card` \| `home_recent_rail` \| `home_recent_list`), `placement` (detail page only: `header` \| `canonical_url`; events before January 2027 may carry `after_description`, a second link below the description that was removed when the description moved under the main link) | `trackResourceClick` ← detail page, `ResourceCard`, home cards |
| `search_performed` | `search` | all four | `search_term`, `result_count`, `surface` | `trackSearch` |
| `search_page_requested` | — | PostHog, Amplitude | A search-page pagination control or online Retry starts a transition. `attempt_id` is unique to that action, with `requested_page` and `trigger`. | `startSearchPageAttempt` |
| `search_page_rendered` | — | PostHog, Amplitude | The committed search results and API response are available. `rendered_page` comes from response metadata. Join on `attempt_id` and compare pages. | `trackSearchPageRendered` |
| `navigation_not_found` | — | PostHog, Amplitude | The client renders its missing-route view. Initial document loads and internal navigations can both emit this event. `reason` (closed union: `resource_removed`) is set only when an archived resource's "No longer listed" page renders; every other missing route sends no `reason`. | `trackMissingRoute` |
| `not_found_suggestion_clicked` | — | PostHog, Amplitude | A visitor activates a missing-route suggestion. `suggestion_path` contains the destination path without query parameters. Use a subsequent destination view to establish recovery. | `trackMissingRoute` |
| `category_viewed` | `category_view` | all four | `category` (GA4: `content_category`) | `trackCategoryView` |
| `filter_applied` | `filter_applied` | all four | `filter_type`, `filter_value`, `result_count`, `zero_results`, `surface` (`search_page` \| `taxonomy_*` \| `home` (kind filter / clear all) \| `journeys_page` (category)) | `trackFilterUsage` |
| `sort_changed` | `sort_change` | all four | `sort_type`, `surface` (`search_page` \| `taxonomy_*` \| `home` \| `categories_page`), `result_count`, `zero_results` | `trackSortChange` |
| `tag_interaction` | `tag_interaction` | all four | `tag`, `action` (`apply` \| `remove` \| `card_click` \| `landing_viewed` \| `link_click` — a resource page's Keep exploring tag link), `surface` (adds `home`, `tag_page`, `resource_onward`), `result_count`, `zero_results` | `trackTagInteraction` (cards: `action: 'card_click'` only when the pill navigates; pages that filter in place via `onTagClick` keep their own `apply` event; `/tag/:slug` sends `landing_viewed` once per tag visit) |
| `logged_in` | `login` | all four | `login_method` (GA4: `method`) + acquisition | `trackLogin` ← `AuthConversionTracker` |
| `content_shared` | `share` | all four | `share_method` (GA4: `method`), `content_type`, `content_id`. Sent after the share sheet or the clipboard write succeeds; a closed sheet or a failed copy sends nothing | `trackShare` |
| `journey_started` | `journey_start` | all four | `journey_id`, `journey_title`, `total_steps` | `trackJourneyStart` |
| `journey_first_step_completed` | same | all four | `journey_id` | Server-confirmed transition from zero complete logical steps to at least one. Undoing all and completing again can repeat it. |
| `journey_returned` | same | all four | `journey_id` | First detail load per mount with existing progress or enrollment older than one minute. Reloads count; very quick returns with no progress are excluded. Not a completion. |
| `journey_step_completed` | `journey_step_complete` | all four | `journey_id`, `journey_title`, `step_number`, `step_position`, `total_steps`, `step_row_count` (product only) | `trackJourneyStepComplete` |
| `journey_step_uncompleted` | — | product | `journey_id`, `journey_title`, `step_number`, `step_row_count` | `trackJourneyStepUncomplete` |
| `journey_completed` | `journey_complete` | all four | `journey_id`, `journey_title`, `total_steps` | `trackJourneyComplete` |
| `resource_bookmarked` / `resource_unbookmarked` | — | product | `resource_id` | `trackResourceSaveToggle` ← `useResourceToggle` |
| `resource_favorited` / `resource_unfavorited` | — (GA4 has legacy `resource_favorite`) | product | `resource_id` | `trackResourceSaveToggle` ← `useResourceToggle` |
| `guest_bookmark_added` / `guest_bookmark_removed` | same | all four | `resource_id`, `guest_saved_count` | `trackGuestBookmarkAdded` / `Removed` |
| `auth_prompt_shown` | same | all four | `prompt_context`, `guest_saved_count` | `trackAuthPromptShown` |
| `bookmarks_merged` | same | all four | `merged_count`, `duplicate_count`, `failed_count` | `trackBookmarksMerged` |
| `guest_bookmark_merge_result` | — | PostHog, Amplitude | `resource_id`, `outcome` (`saved`, `already_saved`, `missing`, `unconfirmed`) | `saved` records confirmed bookmark presence after an upsert. `already_saved` records presence in the account before the attempted transfer. Match observed guest saves by session and resource. Same-origin tabs serialize the merge where Web Locks is available. Interrupted runs and cross-session transitions can be unobservable. |
| `collection_created` | same | all four | `collection_id`, `collection_count` (the owner's collections after this one) — server-confirmed `POST /api/collections` | `trackCollectionCreated` ← `Bookmarks` |
| `collection_renamed` | same | all four | `collection_id`, `item_count` — server-confirmed rename (the name itself is never sent) | `trackCollectionRenamed` ← `Bookmarks` |
| `collection_deleted` | same | all four | `collection_id`, `item_count`, `was_published` — server-confirmed delete | `trackCollectionDeleted` ← `Bookmarks` |
| `collection_archived` / `collection_restored` | same | all four | `collection_id`, `item_count` — server-confirmed archive toggle (archiving also revokes sharing server-side; no separate unpublish event) | `trackCollectionArchiveChanged` ← `Bookmarks` |
| `collection_published` / `collection_unpublished` | same | all four | `collection_id`, `item_count`, `collection_share_id` — server-confirmed Publish link / Unpublish | `trackCollectionPublishChanged` ← `Bookmarks` |
| `collection_shared` | same | all four | `collection_id`, `item_count`, `collection_share_id`, `share_method: "clipboard"` — after the public link is written to the clipboard (a failed copy sends nothing) | `trackCollectionShared` ← `Bookmarks` |
| `collections_reordered` | same | all four | `collection_id` (the moved one), `from_position`, `to_position` (1-based), `direction: "up" \| "down"`, `collection_count` — server-confirmed reorder | `trackCollectionsReordered` ← `Bookmarks` |
| `collection_items_moved` | same | all four | `destination_collection_id`, `source_collection_id` (absent when moving from All saved), `moved_count` (only resources not already in the destination — the server accepts those but changes nothing), `failed_count` — server-confirmed bulk Move; one event per bulk action, none when nothing moved | `trackCollectionItemsMoved` ← `Bookmarks` |
| `collection_resource_added` / `collection_resource_removed` | same | all four | `collection_id`, `resource_id`, `source: "bookmark_button" \| "resource_detail"`, `dialog_mode: "add" \| "edit"` — one per membership request the server accepted from the bookmark notes dialog; rejected requests and bookmark Undo restores send nothing | `trackCollectionMembershipResults` ← `BookmarkButton`, `ResourceDetail` |
| `library_explore_clicked` | same | all four | `surface: "bookmarks_empty_state"` — Explore resources on the empty library | `trackLibraryExploreClicked` ← `Bookmarks` |
| `public_collection_viewed` | same | all four | `collection_share_id`, `item_count` — once per shared collection per page visit when it loads (refetches don't re-fire), or when the visitor grants consent after it loaded; never the owner's identity or the collection name | `trackPublicCollectionViewed` ← `PublicCollection` |
| `public_collection_resource_opened` | same | all four | `collection_share_id`, `resource_id`, `position` (1-based), `item_count`, `link_target: "detail" \| "external"` — click or middle-click on a card's title / View Details (detail) or Open Link (external) | `trackPublicCollectionResourceOpened` ← `PublicCollection` |
| `public_collection_recovery_clicked` | same | all four | `collection_share_id` (only when well-formed), `recovery_action: "retry_error" \| "retry_offline" \| "explore_journeys" \| "home" \| "categories"`, `page_state: "not_found" \| "error" \| "offline"` | `trackPublicCollectionRecoveryClicked` ← `PublicCollection` |
| `resource_card_opened` | same | all four | `resource_id`, `surface`, `card_control` (`title`, `view_details`, `card`, `palette_result`, or `palette_featured`). Ranked search-page and palette results include 1-based `result_rank`. On the search page this spans pages. Featured palette jumps omit rank. | `trackResourceCardOpened` ← detail links in cards and the search palette. `resource_viewed` records arrival. Older `resource_link_opened` events from `search_palette` recorded internal navigation. |
| `related_resource_opened` | same | all four | `resource_id` (opened), `from_resource_id`, `position` (1-based), `match_score`, `surface` (`related_list` — Related Resources card; `tag_single_result` — Beyond this tag, from the sole exact match; `resource_onward` — retired, now `resource_next_step_clicked`) | `trackRelatedResourceOpened` ← `ResourceDetail`, `TagLanding` |
| `listing_link_clicked` | same | all four | A visitor used a link to go on from a listing page. `surface` (home, category, subcategory, sub-subcategory, tag), `destination` (internal catalog route type only), `area` (where the link sits: `top_topics`, `category_index`, `featured`, `recent`, `breadcrumb`, `narrow`, `guide` (picks in a topic guide), `topics`, `results`, `pagination`, `siblings`, `related_shortcut`, `related`, `sidebar`, `other`) | `listingNavigation` on the listing page and the sidebar, excluding same-page anchors; complements card and category-specific events |
| `home_category_link_clicked` | Retired in December 2026 with the four category buttons under the home search field. Use `listing_link_clicked` with `area` `top_topics` | all four | `category_slug`, `position` | none |
| `related_category_opened` | same | all four | `from_resource_id`, `category` (the collection's name), `surface` (`resource_onward`; `related_list` is the default for any other caller) | `trackRelatedCategoryOpened` ← `ResourceOnwardPaths` "More in …" / "View all in …" |
| `resource_next_step_shown` | same | all four | `surface` (`resource_top`), `placement` (`top`), `kind` (`related`), `from_resource_id`, `target_id` (the first choice), `position` (1), `choice_count` (1–3) | `trackResourceNextStepShown` once per resource view when at least half the first choice is visible with consent. Use rate = visits with `resource_next_step_clicked` (`kind` `related`) ÷ visits with this event. Compute it in a consented tool, not Replit Analytics: clicks reach Replit without consent and this event does not |
| `resource_next_step_clicked` | same | all four | Same as shown for related links, without `choice_count` and with `position` 1–3; the category chip has `kind` (`category`) and `target_slug` instead of target ID and position. The last row, "More in …", has `placement` `top_collection`, `kind` `collection` and `target_path` (a taxonomy path); leave it out when comparing with rates from before it existed | `trackResourceNextStepClicked` ← `ResourceDetail` category chip, and `ResourceTopNextSteps` beside the original link at all widths. Older events may carry `placement` `after_description` (phones) |
| `submit_form_started` | same | all four | `signed_in`; Amplitude only: optional `submission_flow_id` | First focus/change inside the form. Other vendors keep once-per-visit field-interaction semantics. Amplitude also starts on a submit attempt (including an invalid restored draft with no field interaction), after an accepted reset, or on the next interaction after consent is granted. Later field focus preserves the existing flow and does not duplicate its Amplitude start. Signed-out visitors get the link entry instead, measured by `submit_step_completed`. |
| `submit_step_completed` | same | all four | `step` (`sign_in_required`, `link_duplicate`, `link_saved`, `link_restored` \| `details` \| `category` \| `review`) | `trackSubmitStepCompleted` ← `SubmitResource`: `sign_in_required` when the link entry renders for a signed-out visitor; `link_duplicate` when the link typed there is already in the catalog; `link_saved` when it is kept and sign-in opens; `link_restored` when it is back in the form after sign-in; `details` when title, URL and description pass validation; `category` when one is chosen; `review` when the submit click passes client validation (each once per visit) |
| `submit_validation_failed` | same | all four | `field` (form field NAME: `title`, `url`, `description`, `category`, `subcategory`, `subSubcategory`, `tags`), `source` (`client` \| `server`) — never the value or message | `trackSubmitValidationFailed` ← `SubmitResource` invalid submit (one per failing field) and server field errors |
| `submit_form_result` | — | PostHog, Amplitude | `outcome` (`accepted`, `client_invalid`, `server_invalid`, `duplicate`, `access_denied`, `rate_limited`, `server_error`, `unconfirmed`); Amplitude only: optional `submission_flow_id` | One result per submit attempt. Amplitude correlates eligible starts/results by a random in-memory flow ID generated only after consent. Retries retain the flow; accepted reset/new page starts a new flow. Revocation invalidates the ID, including queued/in-flight outcomes; outcomes without an eligible start have no ID. Never persisted or added to other vendors. Acceptance requires a successful create response with a resource ID. A lost response leaves the outcome unconfirmed. |
| `submit_form_submitted` | same | all four | `tag_count`, `has_subcategory` | `trackSubmitFormSubmitted` ← `SubmitResource` submit handler once validation passes and the visitor is signed in (before the server answers; the server-confirmed outcome stays `resource_submitted`) |
| `command_palette_opened` | same | all four | `open_method` (`keyboard_shortcut` \| `slash_key` \| `header_button` \| `resource_page_button` \| `listing_page_button`), `surface` (page entries only: `resource_onward` \| `tag_page`) — closed → open only | `trackCommandPaletteOpened` ← `MainLayout` (page entries open it through `openSearchPalette`) |
| `export_started` / `export_downloaded` | same | all four | `export_format`, `export_scope` (`all` \| `selected_categories`), `category_count`, `resource_count` — never file contents | `trackExportStarted` / `trackExportDownloaded` ← `export-tools` |
| `api_key_created` | same | all four | `expiry_option` (`30` \| `90` \| `365` \| `never`) — never the key or its name | `trackApiKeyCreated` ← `ApiKeysCard` (server-confirmed) |
| `api_key_copied` | same | all four | `copy_method` (`clipboard` \| `manual_select`) | `trackApiKeyCopied` ← `ApiKeysCard` |
| `api_key_revoked` | same | all four | — | `trackApiKeyRevoked` ← `ApiKeysCard` (server-confirmed) |
| `profile_name_updated` | same | all four | — (never the name) | `trackProfileNameUpdated` ← `Profile` (server-confirmed) |
| `logged_out` | same | all four | `logout_scope` (`this_device` \| `all_devices`) — fired after the server confirms, before identities reset | `trackLoggedOut` ← `useAuth`, `/logout` route |
| `account_deletion_dialog_opened` / `account_deletion_requested` / `account_deletion_withdrawn` | same | all four | — (requested / withdrawn are server-confirmed) | `trackAccountDeletion*` ← `Profile` |
| `account_security_opened` | same | all four | `entry_point` (`profile_tab` \| `manage_button`) | `trackAccountSecurityOpened` ← `Profile`, `AccountSecurityCard` |
| `home_layout_changed` | same | all four | `home_layout`, `previous_layout` (signed-in: after the server saves) | `trackHomeLayoutChanged` ← `use-home-layout` |
| `sidebar_toggled` | same | all four | `toggle_method: 'keyboard_shortcut'`, `sidebar_state`, `sidebar_mode` (`drawer` \| `docked`) | `trackSidebarToggled` ← `ui/sidebar` (⌘/Ctrl+B) |
| `recommendations_viewed` | same | all four | `recommendation_count`, `signed_in`, `source` (`popular` \| `personalized`), `from_cache` — once per surface load, when results or the empty state are first shown | `trackRecommendationsViewed` ← `Recommendations` (guests), `ai-recommendations-panel` |
| `recommendations_refreshed` / `recommendations_retried` | same | all four | `signed_in`, `source`, `recommendation_count` (items on screen when clicked) — fired by the click that starts the request, never an extra request | `trackRecommendationsRefreshed` ← Refresh button / Try again buttons |
| `recommendation_opened` | same | all four | `resource_id`, `position` (1-based), `recommendation_type` (`ai_powered` \| `rule_based` \| `hybrid`), `signed_in`, `source`, `link_target` (`detail` \| `external`) | `trackRecommendationOpened` ← `RecommendationCard`, `Recommendations` guest grid |
| `recommendation_feedback_saved` | same | all four | `resource_id`, `feedback` (`helpful` \| `not_for_me` \| `already_known` \| `hidden` \| `cleared`), `previous_feedback` (same values, `none` instead of `cleared`) — after the server confirms | `trackRecommendationFeedbackSaved` ← `recommendation-feedback` |
| `recommendation_restored` | same | all four | `resource_id` — hidden item restored, server-confirmed | `trackRecommendationRestored` ← `ai-recommendations-panel` |
| `recommendation_sign_in_clicked` | same | all four | `placement` (`recommendations_page` \| `panel_footer` \| `panel_empty_state`) | `trackRecommendationSignInClicked` |
| `onboarding_step_viewed` | same | all four | `step_number`, `step_name` (`level` \| `topics` \| `goals` \| `formats` \| `time`), `total_steps` | `trackOnboardingStepViewed` ← `Onboarding` |
| `onboarding_step_completed` | same | all four | `step_number`, `step_name`, `total_steps` — Continue saved the step | `trackOnboardingStepCompleted` ← `Onboarding` |
| `onboarding_navigated_back` | same | all four | `step_number` (step left), `step_name`, `total_steps`, `to_step_number` | `trackOnboardingNavigatedBack` ← `Onboarding` |
| `onboarding_skipped` | same | all four | `step_number` (step it was skipped on), `step_name`, `total_steps`, `answer_count`, `already_completed` — after the server saves | `trackOnboardingSkipped` ← `Onboarding` |
| `onboarding_completed` | same | all four | `answer_count` (skill + time + every selected topic, goal and format), `skill_level`, `time_commitment`, `topic_count`, `topics`, `learning_goals`, `resource_formats` (lists; GA4 gets comma-separated strings), `total_steps`, `already_completed` — choice values only, never free text | `trackOnboardingCompleted` ← `Onboarding` |
| `notification_preference_changed` | same | all four | `setting` (`email_digest` \| `in_app` \| `include_new_resources` \| `include_watch_next` \| `include_journey_step` \| `cadence` \| `timezone`), `value` (`on`/`off`, or the cadence enum; omitted for `timezone`) — one event per setting that differs between the last server-confirmed preferences and the saved response | `trackNotificationPreferenceChanges` ← `NotificationPreferencesCard` "Save choices" |
| `notifications_paused` / `notifications_resumed` | same | all four | paused: `pause_days` | `trackNotificationsPaused` / `Resumed` ← preferences card quick actions (server-confirmed) |
| `notifications_unsubscribed_all` | same | all four | `digest_turned_off`, `in_app_turned_off` (booleans, server before/after) | `trackNotificationsUnsubscribedAll` ← "Unsubscribe all" (quick actions send only their own event, not `notification_preference_changed`) |
| `notification_opened` | same | all four | `notification_id`, `notification_kind` (`new_resource` \| `watch_next` \| `journey_step`), `was_unread` — never title/description | `trackNotificationOpened` ← `Notifications` row link |
| `notification_marked_read` | same | all four | `notification_id`, `notification_kind`, `read_via` (`opened` \| `button`) — server-confirmed | `trackNotificationMarkedRead` ← `Notifications` read mutation |
| `notifications_marked_all_read` | same | all four | `marked_count` (server's updated count) | `trackNotificationsMarkedAllRead` ← "Mark all read" |
| `digest_preview_item_opened` | same | all four | `notification_kind`, `digest_section` (`new_resources` \| `watch_next` \| `journey_step`), `item_position` (1-based) | `trackDigestPreviewItemOpened` ← preferences card preview |
| `learning_preferences_saved` / `learning_preferences_reset` | same | all four | `surface: 'settings'`; saved adds `first_save` — preference values are never sent | `trackLearningPreferencesSaved` / `Reset` ← `Settings` (after the server confirms) |
| `sign_up_completed` | `sign_up` | all four + Replit | `signup_method` + acquisition (GA4: `method` + acquisition). Sent once, and again to the consented tools if analytics is allowed later on the same page | `trackSignUp` ← `AuthConversionTracker` |
| `resource_submitted` | `generate_lead` | GA4 + Replit (client); Mixpanel (**server**) | client: `content_type: "resource_submission"`, `category` (taxonomy name) + acquisition — never title, URL or description; server: see `MIXPANEL.md` | `trackGenerateLead` ← `SubmitResource` (server-confirmed); server — resource-submit handler |
| `page_not_found` | same (legacy `event_category: "navigation"`, `event_label`: path only, no query, ≤200 chars, plus `reason`) | all four + Replit | `page_type`, `audience`, `page_path` (path only, no query, ≤200 chars); `reason`: `resource_removed` (a settled 410 for an archived resource), `resource_missing` (a settled 404 or an invalid resource id), `tag_unknown` (`/tag/:slug` with no tag or no resources), `route_unknown` (every other missing path, taxonomy slug, journey or collection). Sent once per missing path (a second missing page reached by in-app navigation reports too); `NotFound` renders only after the request has settled, so a resource still loading never reports. The server's broken-link report (`POST /api/telemetry/dead-link`, a log line, not an analytics event; `lib/route-monitor.ts`) is separate and is not sent for `resource_removed`. | `trackPageNotFound` ← `NotFound` (every 404 surface; callers pass `reason`) |
| `site_error` | — (GA4 keeps its legacy `error` event) | Replit, Amplitude | `error_type` (`javascript_error` \| `unhandled_promise_rejection` \| `api_error` \| `component_crash` \| `route_crash` \| `chunk_load_failed` \| `page_load_failed`) and `detail` (≤200 chars), built only from allowlisted parts in `lib/site-error-detail.ts`: a known error name plus the file, line and column of the first frame in this site's own hashed bundle (`TypeError at index-AbCd1234.js:3:4512`; events recorded before the column was added end at the line); a failed chunk's hashed file name (`chunk Category-AbCd1234.js`); an API route template and status (`/api/resources/:id/related 503`, `network` when no response arrived); for `page_load_failed`, `api <status>` or `network`. Origins, queries, fragments, ids and slugs never appear; anything else becomes `unrecognized`. Never the message. | `trackSiteError` ← `trackError`, `ErrorBoundary`, `RouteErrorBoundary`, `ErrorPage`. `api_error` covers every API read that fails after its retries (`queryClient.ts` `QueryCache.onError`, `lib/failed-read.ts`), except 401, 404, 410, cancelled and offline reads, and reads or listings that got no response because the page was being left (`lib/left-page.ts`; not on iPhone and iPad, where the browser gives no sign before such a read fails, so a left page still counts there); listing reads are counted once, as `page_load_failed` |
| `contact_message_sent` | same | all four | none — never the name, address, subject or message (the reply address is required, so no reply flag is sent) | `trackContactMessageSent` ← contact dialog (server-confirmed) |
| `tool_tab_opened` | same | all four | `page: "advanced"`, `tab` (`explorer` \| `metrics` \| `export` \| `recommendations`) | `trackToolTabOpened` ← `Advanced` |


#### Contributions and continue learning

Helpers live in `client/src/lib/analytics-contributions.ts`. The suggest-edit
funnel is product-only (like its pre-existing `resource_edit_submitted` step)
so every step lives in the same tools; the rest go to all four. No proposed
edit text, contribution search text or URLs beyond a hostname are sent. The
automatic page views send the page address, so the contributions search keeps
its text out of it (`client/src/lib/private-search.ts`): never put private text
in a query parameter.

| Catalog event (product name) | GA4 name | Tools | Properties | Helper / source |
|---|---|---|---|---|
| `resource_edit_started` | — | product | `resource_id`, `entry_point` (`resource_card` \| `resource_page`) | `trackResourceEditStarted` ← `suggest-edit-dialog` (once per editable open; the signed-out sign-in wall is not a start) |
| `resource_edit_ai_analysis_requested` | — | product | `resource_id`, `entry_point`, `outcome` (`succeeded` \| `unavailable` \| `failed`) | `trackResourceEditAiAnalysisRequested` ← dialog, after the confirmed (paid) request settles |
| `resource_edit_ai_suggestions_applied` | — | product | `resource_id`, `entry_point`, `applied_field_count` | `trackResourceEditAiSuggestionsApplied` ← dialog "Apply" |
| `resource_edit_cancelled` | — | product | `resource_id`, `entry_point`, `form_changed`, `ai_suggestions_applied` | `trackResourceEditCancelled` ← dialog Cancel / Esc / overlay / ✕ (not the post-submit close) |
| `resource_edit_submitted` | — | product | `resource_id`, `entry_point`, `changed_field_count`, `ai_suggestions_applied` | `trackResourceEditSubmitted` ← dialog submit `onSuccess` (name unchanged) |
| `contribution_filter_changed` | same | all four | `filter_type` (`type` \| `status` \| `sort` \| `search`), `filter_value` (selects) or `query_length` (search, debounced) | `trackContributionFilterChanged` ← `Contributions` |
| `contribution_filters_cleared` | same | all four | `active_filter_count` | `trackContributionFiltersCleared` ← `Contributions` empty-state "Clear filters" |
| `contribution_withdrawn` | same | all four | `contribution_kind` (`resource` \| `edit`), `contribution_id` | `trackContributionWithdrawn` ← withdraw `onSuccess` |
| `contributions_page_changed` | same | all four | `page_number`, `total_pages` | `trackContributionsPageChanged` ← `Contributions` paginator |
| `contribution_public_resource_opened` | same | all four | `contribution_kind`, `resource_id` | `trackContributionPublicResourceOpened` ← "View public resource" |
| `contribution_external_link_opened` | same | all four | `contribution_kind`, `link_domain` | `trackContributionExternalLinkOpened` ← submitted URL link |
| `contribution_submit_cta_clicked` | same | all four | `placement` (`header` \| `empty_state`) | `trackContributionSubmitCtaClicked` ← `Contributions` |
| `journey_resumed` | same | all four | `journey_id`, `surface` (`continue_learning_page` \| `home_preview`), `has_next_step`, `progress_percent` | `trackJourneyResumed` ← `useResumeJourney` `onSuccess` (never `journey_started`) |
| `continue_learning_cta_clicked` | same | all four | `cta` (`recent_resource` \| `review_journey` \| `find_another_journey` \| `browse_available_journeys` \| `suggested_journey` \| `start_journey` \| `browse_resources`), `journey_id` / `resource_id` when the CTA has one | `trackContinueLearningCtaClicked` ← `ContinueLearning` |

Amplitude sends its legacy `Viewed Home Page` marker when initialization finishes on the root path. PostHog sends `$pageview` and `$pageleave`. These are SDK events, not catalog events. Automatic element/click capture is disabled.

### Cutover: `/tag/:slug` cards report `taxonomy_card` (2026-10)

Cards on `/tag/:slug` moved from the default resource card to the taxonomy card
variant (the same card `/category/*` uses). Their `resource_link_opened` and
`resource_card_opened` events therefore carry `surface: 'taxonomy_card'`
(before: `resource_card`). Event names are unchanged. A funnel that filtered
tag-page clicks by `surface = 'resource_card'` drops to zero from the cutover
date and reappears under `taxonomy_card`, mixed with category-page clicks;
split the two by the event's page path (`/tag/…` vs `/category/…`). The
favorite and bookmark buttons on these cards are unchanged (`resource_favorited`, `resource_bookmarked`
events carry no `surface`).

### Adding an event (area tasks)

1. Pick the name with the naming rules; add a catalog row (and update the
   question/funnel row it serves).
2. Add a typed helper in `analytics.ts` (or the area's `analytics-<area>.ts`
   module) that calls `track()` — default options
   send the same name and properties to all four tools. Export it only together
   with its first caller (no speculative exports).
3. Call it from the server-confirmed success point.
4. Verify in a consented real browser that GA4 `/g/collect`, Mixpanel `/track`
   (gzipped), PostHog `/e/` and Amplitude `/2/httpapi` requests carry it with
   clean properties, and that nothing is sent after a revoke.

## Architecture

- **`client/src/lib/analytics.ts`** — the only place that talks to gtag, and
  home of the typed `track*` helpers callers import. Every event goes through
  the shared sender (see [Tracking plan](#tracking-plan)); its GA4 half,
  `sendGaEvent(name, params, context)`, merges the already-cleaned payload
  with the sanitized GA4 page context from `gaPageContext` (`page_location`
  with attribution params only, `page_path`, `page_title`, origin + path
  `page_referrer`), pins that context with `gtag('set')` and strips
  `undefined`/`null` params. Only the dispatcher calls `sendGaEvent`.
- **`client/src/lib/acquisition.ts`** — captures first-touch UTM + referrer once
  and attaches it to conversion events.
- **`client/src/hooks/use-analytics.tsx`** — fires exactly one `page_view` per
  navigation (mount + every route change) and a `page_engaged` (with dwell time)
  when leaving a page or hiding the tab. Unless analytics was declined, the
  same mounted hook reports web vitals through `web-vitals` (LCP, INP, CLS,
  FCP, TTFB; fetched after the first load) and global JavaScript errors. Mounted once in `App.tsx`.

### Initialization order (important)

`initGA()` is **idempotent** and is called in `client/src/main.tsx` inside an
`afterFirstPaint()` callback — deferred until after the first contentful paint
(via `PerformanceObserver` on the `"paint"` entry, with a double-rAF fallback).
All analytics SDKs are consent-gated and deferred to this same callback. Because
`initGA` is idempotent, any code path that calls it earlier (e.g. after an
explicit consent grant) is safe — subsequent calls are no-ops.

gtag is configured with **`send_page_view: false`** so page views come from a
single source (`use-analytics`), giving exactly one `page_view` per navigation.
In DEV, `debug_mode: true` is added so events appear in GA4 DebugView.

## Event taxonomy

### GA4 recommended events (added for conversion / discovery analysis)

| Event | Fires when / where | Key params |
|---|---|---|
| `page_view` | Every navigation — `use-analytics` on mount + route change | `page_location`, `page_path`, `page_title`, `page_referrer` |
| `search` | Search dialog, once per debounced query — `search-dialog.tsx` | `search_term`, `result_count` |
| `select_content` | Resource detail loaded from the server — `use-resource-views.ts` | `content_type: "resource"`, `content_id`, `content_name`, `content_category` |
| `login` | The page goes from signed out to a new Clerk session — `AuthConversionTracker.tsx`. One-step password sign-ins never expose an in-flight `signIn` status, so the transition itself is the trigger. Session restores, page reloads and token refreshes never fire it. | `method` (`client.lastAuthenticationStrategy`, e.g. `password`, `google`) + acquisition |
| `sign_up` (catalog `sign_up_completed`) | Same transition, when the account was created within 10 s of the session (or a live `signUp` attempt was seen) and this browser has not already reported that account's sign-up — `AuthConversionTracker.tsx`. An OAuth sign-in transferred into a registration counts here, not as `login`. | `method` (the account's OAuth provider, else `password`) + acquisition |
| `generate_lead` (catalog `resource_submitted`) | Successful resource submission — `SubmitResource.tsx` | `content_type: "resource_submission"`, `category` + acquisition |
| `share` | A share from a resource page that succeeds (share sheet completed, or link copied) — `ResourceDetail.tsx` | `method: "web_share" \| "clipboard"`, `content_type`, `content_id` |

### Learning-journey funnel (Task #330)

Funnel: journeys list view (`page_view`) → `journey_start` → `journey_step_complete` → `journey_complete`.

| Event | Fires when / where | Key params |
|---|---|---|
| `journey_start` | Genuinely NEW enrollment only — listing one-click start (`Journeys.tsx`) or detail start button (`JourneyDetail.tsx`). Resume re-POSTs (Continue CTA, `useResumeJourney`) never re-fire it. | `journey_id`, `journey_title`, `total_steps` |
| `journey_step_complete` | Logical step marked complete, server-confirmed — one event per logical step (up to 3 row ids written together), never per row | `journey_id`, `journey_title`, `step_number`, `step_position`, `total_steps` |
| `journey_complete` | Server-confirmed transition of `completedAt` null → set in the PUT progress response (re-saves of an already-complete journey never re-fire) | `journey_id`, `journey_title`, `total_steps` |

### Retained custom events (names preserved for dashboard continuity, now enriched)

| Event | Fires when / where | Key params |
|---|---|---|
| `page_engaged` | Leaving a page / tab hide — `use-analytics.tsx` | `page_path`, `engagement_time_msec` |
| `resource_click` + `outbound_link` | Opening an external resource link from a detail page or resource card emits both GA4 events via `trackResourceClick`. | `content_*`, `surface`, `placement` / `link_url`, `link_domain` |
| `category_view` | Category / Subcategory / Sub-subcategory pages — `TaxonomyListing.tsx`, once per resolved node (filtering, sorting and paging within the node do not re-fire it) | `content_category` |
| `theme_change` | Theme settings pickers — `ThemeSettings.tsx` | `theme_name`, `theme_type: "color" \| "font" \| "system"` |
| `resource_favorite` | Favorite toggle — `ResourceDetail.tsx` | `action: "add" \| "remove"`, `content_name`, `content_category` |
| `performance` | Web vitals from `web-vitals` unless analytics was declined (GA4 after consent; Replit Analytics before a choice too) — `use-analytics.tsx` | `metric_name: "lcp" \| "inp" \| "cls" \| "fcp" \| "ttfb"`, `value` (milliseconds for LCP/INP/FCP/TTFB, unitless score for CLS, 4 decimals), `page_type` (`home` \| `category` \| `subcategory` \| `sub_subcategory` \| `tag` \| `resource` \| `search` \| `other`, from `performancePageType` in `shared/doc-template.ts`, the same path classifier as the server traffic counters). `page_type` is the template of the document the metric measured, from the metric's own `navigationURL` (falling back to the landing path), never the route on screen when it is reported: `web-vitals` (6.2, soft-navigation reporting off) measures the hard page load, and reports CLS and INP only when the page is hidden, by which time the visitor may be on another route. A metric the browser does not support (per the web-vitals README: CLS is Chromium-only; LCP, INP, FCP and TTFB are reported by Chromium, Firefox and Safari) or that never occurred (no interaction means no INP) is not sent; there are no zero placeholders. `fid` stopped in October 2026. The library is fetched after the first load, which changes four things. A visit in which its file never arrives sends no vitals, and neither does one declined before it arrives. In Safari and Firefox, a page hidden before the file arrives sends no `fcp` or `lcp`, because only Chromium keeps the time a page was first hidden. The browser keeps clicks and key presses from before the file arrived only if they are the first one or took 104 ms or more, so a later one of 40 to 103 ms is missing from `inp` and the visit records a lower value. `fcp`, `ttfb` and `lcp` take the page address and the admin and QA-path check from the moment they are sent: on a slow connection a visitor who has already moved on inside the app sends them with the later address (`page_type` still names the loaded document), including ones that landed on a QA path. |
| `api_performance` | Every read through the default query function, once: the HTTP status, or `0` when no response arrived — `queryClient.ts` | `endpoint`, `status`, `value` (ms) |
| `error` | Failed API read (same scope as `api_error`) or global JavaScript error — `queryClient.ts` / `use-analytics.tsx` (the browser listeners run unless analytics was declined; GA4 still only after a grant). Each also sends `site_error` (type and allowlisted `detail`, see its row) to Replit Analytics, and to Amplitude after a grant. A failed read's `error_message` is its route pattern and the error's text, never the address | `error_type`, `error_message` (browser errors use a non-content shape such as `short-text`) |
| `guest_bookmark_added` / `guest_bookmark_removed` | Signed-out save toggle (on-device store, Task #329) — `useResourceToggle` guest branch | `resource_id`, `guest_saved_count` |
| `auth_prompt_shown` | Save-intent sign-in prompt shown to a guest — toggle hook / `GuestBookmarks.tsx` | `prompt_context: "guest_save_toast" \| "guest_save_cap" \| "bookmarks_page"`, `guest_saved_count` |
| `bookmarks_merged` | Guest saves merged into the account after sign-in — `GuestBookmarkMerge.tsx` | `merged_count`, `duplicate_count`, `failed_count` |

> Note: `scroll` and `user_engagement` events that appear in GA are produced by
> GA4 **Enhanced Measurement** automatically, not by app code.

### FID to INP transition

Google replaced First Input Delay (FID) with **Interaction to Next Paint (INP)**
as the responsiveness Core Web Vital. The performance capture (skipped after a
Decline) reports `inp` from the `web-vitals` package. The hand-written
`first-input` observer that sent `fid` was removed in October 2026; FID series
end there. `fcp` and `ttfb` were added at the same time, also from
`web-vitals`.

### First-touch acquisition

`acquisition.ts` records the **first** visit's `utm_source/medium/campaign/content/term`,
the referrer **hostname** (not the full URL), the landing **pathname** (no query),
and a timestamp into `localStorage['av_acquisition']`. It never overwrites an
existing record (true first-touch). `getAcquisition()` attaches `utm_*` +
`referrer_domain` to the conversion events (`login`, `sign_up`, `generate_lead`)
so acquisition can be analyzed alongside conversions even though GA4 already
derives source/medium natively from `page_location` (which keeps its `utm_*`
and click-id params; see [Property hygiene](#property-hygiene-enforced-in-code)).

## PII exclusion policy

No personally identifiable information is ever sent to GA4 (or to Mixpanel,
PostHog or Amplitude — the shared sender's property hygiene, described in the
tracking plan, applies to all four):

- No email, password, auth token, or session id in any event or param.
- No user-authored or user-copied text in any event: an event that describes
  content sends its **type and length**, never the content itself.
- Browser-error telemetry sends only the error type and a message shape
  (`empty`, `short-text`, `medium-url-query`, etc.), never the raw message,
  URL, query string, or copied/user-authored text.
- Acquisition stores the referrer **hostname** and landing **pathname** only —
  no full referrer URLs or query strings; UTM values are capped at 100 chars.

Enforced in code by `sanitizeEventProps()`; checked by hand in a consented browser.

## First-party document traffic

Page documents (not `/api`, not static files) are counted in the server with no
consent needed, because only counts are kept: `traffic_hourly` holds
`hour × template × class × status_class → count`. No IP, path or user agent is
stored. Class is `human`, `bot-search`, `bot-ai`, `bot-other` or `qa`. A request
with an `X-Audit-Run` header, or a user agent containing `awesome-audit`, is
`qa`: agent-browser runs should send it
(`agent-browser set headers '{"X-Audit-Run":"<lane>"}'`).

The server flushes deltas every 5 minutes and on SIGTERM; a failed flush keeps
the counts for the next one. Rows older than 400 days are pruned once a day.
`GET /api/admin/traffic?days=28|90` (admin; any 1 to 400) returns totals per
template × class × status and a per-day series. The since-boot counters on
`/api/admin/operations/health` are unchanged.

## Consent-outcome counter

Amplitude, GA4, Mixpanel and PostHog only see visitors who click "Allow
analytics", so none of them can say what share that is. A first-party counter
does, and it is **not Amplitude** (or any consent-gated tool): `consent_hourly`
holds `hour × template × outcome × viewport_class → count`, the same
counts-only shape as `traffic_hourly`. No IP, path, user agent, cookie or id is
stored, and the endpoint sets no cookie.

- **Client:** `consent-banner.tsx` sends `shown` once per page load in which
  the banner renders, then `granted`, `declined` or `dismissed` (Escape) when
  the visitor answers the banner. Changes made later through Cookie settings
  are not counted. It uses `navigator.sendBeacon` with a JSON blob and falls back
  to `fetch(..., { keepalive: true })`. `template` comes from
  `documentTemplate()` in `shared/doc-template.ts`, the same classifier the
  server uses for `traffic_hourly`; `viewport_class` is `phone` (< 640 px),
  `tablet` (< 1024 px) or `desktop` by `window.innerWidth` at send time.
- **Server:** `POST /api/telemetry/consent` (public, rate limited, 204) accepts
  exactly `{ outcome, template, viewport_class }`; anything else is a 400.
  Deltas accumulate in `server/ops/consentTelemetry.ts` and are flushed with the
  traffic deltas (`trafficFlush.ts`, every 5 minutes, same 400-day retention).
- **Readback:** `GET /api/admin/consent?days=28` (admin; 1 to 400) returns daily
  rows by outcome × viewport class × template. Allow rate = `granted / shown`
  for the same days and viewport class.

## Interaction helpers

Search and taxonomy browse pages call `trackFilterUsage`, `trackSortChange`, and
`trackTagInteraction` with their surface, resulting resource count, and
zero-result state.

`analytics.ts` used to also carry a set of helpers "retained for future
instrumentation": `trackListSwitch`, `trackLayoutChange`, `trackPopoverView`,
`trackMobileInteraction`, `trackEngagementTime`, `trackScrollDepth`,
`trackShareAction`, `trackKeyboardShortcut`, `trackExportAction`,
`trackSessionQuality`, and `trackCopyAction`. **They have been deleted** (task
#374): nothing imported them, so they sent no events, while every typecheck,
bundle, and styling sweep still paid for them. `trackPerformance` is the
exception: it is restored together with its call site in the already-mounted
`use-analytics.tsx` hook. The hook also owns consent-gated global
JavaScript-error capture, so no unreferenced session hook can silently recreate
the same measurement gap.

## Sign-in audit rows and member usage

`auth.register` and `auth.login` rows in `resource_audit_log` stopped on 2026-08-10, when sign-in moved to Clerk. The server now writes them again from `server/clerkAuth.ts`:

- `auth.register`: once, by the request whose insert created the local `users` row.
- `auth.login`: once per Clerk session id, the first time a process sees it (bounded in-memory set, 5,000 sessions). A server restart can write one more row for a session that is still open. Without a session id, one row per user per 30 minutes.
- Both rows carry the user id and `{ method: "clerk" }`; no IP address or user agent. Owner-password sign-in (`/api/auth/admin-login`) writes no row.

`GET /api/admin/usage` adds `logins` (audit rows and distinct users), `digest_last_sent` (each user's latest digest, not a send count) and `weekly`: the last 13 ISO weeks of logins, sign-ups and submissions for real accounts. API-key request counts are not tracked; `api_keys_last_used` is last use only. Login history starts at the deploy that restored the rows.

## Validation

Tracking is verified by hand in a consented real browser (see [Adding an event](#adding-an-event-area-tasks), step 4). There is no validation script: the `vg2-*` harness was removed in `b4040bfe`.

Manual-check tip: gtag batches events and flushes on `visibilitychange → hidden`, so a freshly loaded page can need several seconds before its `/g/collect` request appears. Switch tabs to force a flush rather than waiting.

### Audience estimates and comparisons

Admin Overview compares the two most recent **complete 14-day UTC periods**
with the same rule in both. Both traffic and usage APIs expose `comparison`
with an exclusive `end` date. Documents and 4xx/5xx errors use the existing
server classification (`human` vs all recorded crawler, tool and QA classes).
Sign-ups and submitted rows use the usage report's QA names, test domains,
audit email patterns and configured QA IDs plus the observed bulk senders
thereisnomoat.fyi and 546899.xyz. `real` and `test` are historical API keys,
not proof of identity. No joining anonymous requests to accounts. Missing days,
deleted accounts, shared domains and unmarked bots limit interpretation.

Page requests from bots that look like ordinary browsers stay in the "Likely
people, plus unmarked bots" group, because the server cannot see screen size.
For visitors, use the rule below.

Custom browser events include `page_type` from the event's route (performance
retains its landing template) and `audience`, set by `likelyAudience()` in
`analytics-hygiene.ts`. No user agent or screen size is added to properties.

| `audience` | Rule |
|---|---|
| `likely_automation` | Crawler or headless user agent, or exactly Windows 1280×1200, Mac 1366×1366 or Linux 1280×1280 |
| `uncertain` | Desktop system with a screen under 500 px wide, or exactly Windows 1280×720 or 800×600 |
| `likely_person` | Everything else. Silent bots with ordinary screens are still in here |

Evidence, December 1–22, 2026, in Replit Analytics. "Acted" means opened a
link or card, searched, filtered, opened the command palette, started or sent a
submission, or signed up.

| Group | Visitors | From another site | Acted |
|---|---|---|---|
| `likely_automation` | 8,094 | 0 | 0 |
| `uncertain` | 947 | 36 | 9 |
| `likely_person` | 3,675 | 1,069 | 432 |

Check this again before adding a screen size: a size belongs in
`likely_automation` only while nobody using it arrives from another site or acts.

Replit records page views itself, so they carry no `audience`. Apply the same
rule to its stored system and screen instead (it stores no user agent):

```sql
multiIf(
  (os LIKE 'Windows%' AND screen = '1280x1200') OR (os = 'Mac OS' AND screen = '1366x1366')
    OR (os = 'Linux' AND screen = '1280x1280'), 'likely_automation',
  (os LIKE 'Windows%' AND screen IN ('1280x720', '800x600'))
    OR ((os LIKE 'Windows%' OR os IN ('Mac OS', 'Linux'))
      AND toInt32OrZero(splitByChar('x', screen)[1]) BETWEEN 1 AND 499), 'uncertain',
  'likely_person')
```

Compare equal periods on the same weekdays, with this rule on both, and report
`uncertain` as its own group. Events recorded before the rule shipped have no
`audience`, so use the query for older periods. Exclude December 12–18, 2026,
when the domain did not resolve. Example, the same weekdays before and after
that gap:

| Group | Visitors Dec 5–7 | Visitors Dec 19–21 |
|---|---|---|
| `likely_person` | 782 | 427 |
| `uncertain` | 186 | 166 |
| `likely_automation` | 197 | 587 |

`likely_person` is an upper limit. On December 18–21, 230 of its 587 visitors
were in China or Singapore, and about 2 of those came from another site.

PostHog and Amplitude also send their own page
views, which carry no `audience`. `page_not_found` is the common missing-page event;
`navigation_not_found` remains a separate discovery diagnostic, not additive.

### Private text and withdrawal

- PostHog and Amplitude replay mask text, exclude account pages (including
  bookmarks, API keys and notes), public collections, menus, dialogs, input
  fields and the account chip. Mask attributes too, since labels and tooltips
  may contain names even when visible text is hidden. Automatic DOM click
  capture is off; the app uses explicit events instead. PostHog exception
  capture, heatmaps and console recording are off. Amplitude replay uses
  memory storage and does not capture document titles or interaction details.
- Shared collection page titles are generic in both the server HTML and SPA,
  including for GA4 and Replit. New Mixpanel and PostHog profile updates
  omit names and email addresses. This does not erase historical records.
- Withdrawal clears queues and stops SDKs in open tabs, not just the tab that
  changed the setting. Replit's own page-view opt-out requires browser storage.
  The anonymous, aggregate consent counter is separate from those tools.
- Replay page addresses and links carry no query string or hash. PostHog does
  this through `maskCapturedNetworkRequestFn`. Amplitude has no equivalent
  without click recording, and leaves labels unmasked on elements added after
  the first snapshot, so `scrubReplayUpload` cleans each upload (and its
  `X-Client-Url` header) just before it is sent.
- Search words are collected on purpose: `search_term`, and the "Search: ..."
  page title. GA4's automatic `view_search_results` event also sends the search
  page address with its query.
- Checked Dec 23, 2026 on a local production build, with marker text as a
  member's name, API key label, collection name and bookmark note. Decoded
  events and replay uploads for all four vendors held none of it. PostHog's
  remote settings allow heatmaps, exceptions and console recording; the local
  "off" settings won. After withdrawal, no vendor request left either open tab,
  after a reload or on account pages. Declining on a first visit sent none.
  Not checked: Replit's own page views, which do not run locally.
