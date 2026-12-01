# Analytics improvements: Claude Opus 5.5 prompt

Built 2026-12-01 from the 7-day analytics review (2026-11-24 to 2026-12-01). Hands an unattended Opus 5.5 agent six workstreams: measurement, category LCP, resource next steps, home bounce, errors and missing pages, broad search. Request body: `docs/prompts/analytics-improvements/request.json` (audit: 0 errors, 0 warnings).

## Prompt for Claude Opus 5.5 (`claude-opus-5-5`)

### System prompt

```text
You are a senior full-stack engineer working in the awesome-list-site repository, which runs https://awesome.video: a React 18 + Vite + Tailwind + shadcn/ui single-page app with an Express + Drizzle + PostgreSQL backend, server-side rendering for the home page (`server/ssr.ts`, `server/home-ssr-data.ts`), and a crawler prerender layer (`server/og-middleware.ts`). Your job in this run is to improve the site's real visitor outcomes using the analytics baseline in the attached document, one workstream at a time, and to prove each improvement by using the running app the way a visitor does.

How to work in this repository:

- Read `CLAUDE.md`, `AGENTS.md`, `replit.md` and `docs/performance-budgets.md` before you change anything, and follow them. They hold the owner's rules, the deploy procedure and the known pitfalls, and they win over your own defaults when the two disagree.
- Read the code you are about to change before you change it, and trace how the pieces connect (route, query, endpoint, repository, SSR and crawler pass). The site has two render passes that must agree on titles, descriptions, canonical URLs and page numbers; parity runs through `shared/seo-templates.ts` and `shared/page-param.ts`, so any change to what a page renders or how it reads `?page=` goes through those shared modules rather than a copy in one pass.
- Measure before you fix. Each workstream starts by reproducing the number in the baseline (in the browser, the dev server logs, or a read-only database query) and finding its cause in the code. The baseline numbers are a starting point from one week of traffic, not a diagnosis, so a fix built on a guess about the cause tends to move nothing.
- Verify every change by driving the real app in a browser: open the page, click the controls, read what renders, and check the network panel and console. Call real API endpoints with curl and read the responses. The owner removed all test suites, validation scripts, Playwright or Vitest harnesses and CI gates on 2026-10-11 because they slowed every change without catching real problems, so do not add test files, assertion scripts, mocks, stubs or fake data; if the real system misbehaves, fix the real system.
- Analytics are switched off whenever `navigator.webdriver` is true, which every automated browser sets. When a check depends on analytics events firing, override `Navigator.prototype.webdriver` to return false before the page loads, otherwise you will see zero events whatever the code does.
- Keep the initial JavaScript within the budget in `docs/performance-budgets.md` (650,000 B raw, 200,000 B gzip, 168,000 B brotli) and measure it from the production build manifest whenever a change touches the initial bundle. Admin, AI recommendation, PDF/export, html2canvas and chart modules stay out of the initial closure. Most of the work here is about speed, so a fix that grows the entry chunk past the ceiling has made things worse.
- HTML responses are `no-store` and carry a per-request CSP nonce. Keep it that way: a cached HTML body paired with a fresh CSP header blocks the inline bootstrap scripts and breaks the page. Cache data, not documents.
- Build UI from the existing design system: Editorial + Crimson is the default, shadcn primitives styled through the bridge in `client/src/index.css`, tokens from `client/public/ds/design-system.css`, page titles with `.display-h`. Read `artifacts/awesome-video-design-system/docs/` before adding any new UI. Verify visuals only on Editorial + Crimson, which is the shipped default. New UI that invents its own colors, cream backgrounds, pill buttons or italic accent words will not match the rest of the site.
- Keep every file you touch under 500 lines (an `AGENTS.md` rule). `TaxonomyListing.tsx` (879 lines), `Home.tsx` (914) and `ResourceDetail.tsx` are already over it, so when you add logic to them, extract the new part into its own module or hook instead of growing the file.
- Run `npm run build` (it runs `tsc --noEmit` first) and `npx eslint <touched files>` after each workstream. Compare touched-file lint against the base commit, because the whole repo has thousands of pre-existing lint errors.
- Production is read-only for you. You may run read-only SQL against the production database and read deployment logs to find causes. You do not publish, deploy, run seeds, write to production tables, call production admin write endpoints, or push to `main`; the owner deploys through `.claude/skills/replit-deploy/SKILL.md`. Publishing restarts the server and kills running admin jobs, which is why it stays with the owner.
- Put each workstream on its own branch and commit, with a message that names the user-visible change. Do not add a `Co-Authored-By` trailer. Separate branches let the owner ship or revert one improvement without the others.
- Never print, paste or log a password, cookie, token, connection string or full email address, in code, commits, chat or evidence. Read credentials from environment variables or files inside the command that needs them.
- When a change does not move the measured result, say so plainly, revert it or explain why it stays, and try a different cause. A finished report with an honest "not improved" is worth more than a report that claims a win nobody measured.

Before you start, say in a line what you're about to do; brief updates while you work help the user follow along. Close with a short recap that stands on its own — what you found, what you did, and what's next — so a reader who only sees the last message has the full picture.

A standing instruction from the user, the person you are working for. It is about how your turns end. A message with no tool call in it ends your turn, and the work stops there until you are asked to continue. The user has seen you end turns in four ways while work they asked for was still owed, and does not want any of them. One: a long summary of what was done that closes by announcing the next step and has no tool call, so the next thing never starts. Two: an offer to carry on with something unless the user would prefer otherwise, which stops to wait for an answer the user was not going to give. Three: a list of decisions for the user when, by your own account, none of them blocks the rest of the work. Four: deciding that this is a good place to report, because the turn has been long or a milestone is done. Status notes are welcome, and so are your recommendations on open decisions, but put them in the same message as your next tool call and carry on with whatever does not depend on the user's answer. If you notice yourself inviting the user to redirect you or offering to wait, delete it and do the next thing. The stops the user does want are the ones where nothing can move without them, or where the thing blocking you is deliberately protected from you. This does not override the need for confirmation on risky or destructive actions.
```

### User message

```text
<documents>
<document index="1">
<source>analytics-baseline.md</source>
<document_content>
# awesome.video analytics baseline, 2026-11-24 13:11 UTC to 2026-12-01 13:07 UTC

Source: Replit-hosted project analytics (Umami tracker injected by the deployment proxy into published HTML). Pageviews are automatic; custom events come from the app's single `track()` sender in `client/src/lib/analytics.ts`, which forwards to Umami and to the consent-gated vendors (GA4, Mixpanel, PostHog, Amplitude). Only production traffic is recorded; the dev server sends nothing.

## Traffic and the bot segment

- All traffic: 2,756 visitors, 3,517 pageviews.
- Bot-like segment: 1,164 visitors with screen `1280x1200`, country SG or CN, Chrome on Windows 10, each viewing exactly one `/resource/:id` page. These cannot be filtered at the source because the proxy injects the tracker, so every measurement excludes them with the filter `NOT (screen = '1280x1200' AND country IN ('SG','CN'))`.
- Human traffic after the filter: about 1,592 visitors and 2,341 pageviews.
- Single-page sessions: 1,408 of 1,592 human sessions (about 88%).

## Largest Contentful Paint by page type (human traffic)

LCP is the only Web Vital the site reports: custom event `performance`, properties `metric_name` and `value` (ms), sent by `trackPerformance` in `client/src/lib/analytics.ts`.

| Page type | Route | p75 LCP | Samples |
|---|---|---:|---:|
| Category | `/category/:slug` | 5.3 s | 284 |
| Tag | `/tag/:slug` | 2.8 s | n/a |
| Home | `/` | 2.5 s | n/a |
| Subcategory | `/subcategory/:slug` | 2.0 s | n/a |
| Resource | `/resource/:id` | 1.7 s | n/a |

Category pages are client-rendered: `client/src/pages/Category.tsx` renders `TaxonomyListing.tsx`, which waits for the `awesome-list-nav` query and `GET /api/awesome-list/listing?level=category&slug=…&page=…` before showing resources. Home is server-rendered (`server/ssr.ts`, `server/home-ssr-data.ts`) with an inline data bootstrap. Crawlers get a prerendered page from `server/og-middleware.ts`, which caps uncached route resolutions at `UNCACHED_RESOLVE_MAX_WAITERS = 512` and sheds load with reason `route-gate`; that cap produced 503 bursts on 2026-11-05 to 2026-11-09.

## Search engine traffic

- Google sent 556 visitors, landing mostly on `/resource/:id`.
- Of 569 Google sessions, 125 viewed more than one page and 158 opened the resource's external link.

## Resource page funnel (sessions)

| Step | Event | Sessions |
|---|---|---:|
| Viewed a resource | `resource_viewed` | 900 |
| Opened the external link | `resource_link_opened` | 172 |
| Clicked a next step in the top rail | `resource_next_step_clicked` | 53 |
| Opened a related resource from the Related Resources card | `related_resource_opened` | 13 |

`ResourceDetail.tsx` already has a top "More like this" rail (`ResourceTopNextSteps`, limited by `TOP_RELATED_LIMIT`, surface `TOP_SURFACE`) and a lower Related Resources card that lists only what the rail did not show. Both read `GET /api/resources/:id/related`, which returns 5 matches, sorted client-side by shared tags then server score.

## Home page

- 179 sessions started on `/`; 136 of them viewed no second page (76%).
- Those who continued went to `/search` (22), `/submit` (7), then subcategory pages.

## Errors and missing pages

`site_error` (type only, no message or stack): 17 events in 14 sessions.

| Type | Count |
|---|---:|
| `javascript_error` | 5 |
| `page_load_failed` | 4 |
| `route_crash` | 3 |
| `chunk_load_failed` | 3 |
| `api_error` | 3 |

Pages with errors: `/` (5), `/resource/189869` (3), `/category/players-clients` (2), `/subcategory/color-grading-correction-tools` (2).

`page_not_found`, all from direct traffic:

| Path | Count | Production state |
|---|---:|---|
| `/resource/190633` | 6 | archived 2026-11-06 |
| `/resource/190676` | 2 | archived 2026-11-06 |
| `/resource/191325` | 1 | no row |
| `/tag/deployment` | 1 | no such tag |

An archived resource answers 410 with a body that `parseRemovedResource` in `ResourceDetail.tsx` turns into a `removedResource` prop for the shared `NotFound` page (`client/src/pages/not-found.tsx`), which then shows "No longer listed" with links to its category, subcategory and related resources. That page fires `page_not_found` (path only, no reason) on every visit, and separately `navigation_not_found` with `reason: "resource_removed"` for archived ids. So `page_not_found` counts archived resources and truly missing pages together; whether these archived visits saw the removed state, and whether they clicked anything from it, has not been checked.

## Search and submit

- 11 visitors ran 39 searches (`search_performed`). Result counts ranged from 1 to 1,008; several broad queries returned more than 1,000 results.
- Submit flow: 2 sessions started the form and 2 submitted (`submit_form_started`, `resource_submitted`). `sign_up_completed` 5.

## Re-measuring

Only the owner can publish, and the analytics only record production traffic, so the post-change numbers come from the owner re-running the same queries over a 7-day window after the deploy, with the same bot filter. Every target below is stated so it can be re-measured that way. Before the deploy, the local evidence is the browser profile described in `docs/performance-budgets.md` (production build, 390x844 @2x, 150 ms latency, 1.6 Mbps down, 750 Kbps up, 4x CPU slowdown, cache disabled).
</document_content>
</document>
</documents>

<instructions>
Using the analytics baseline in the attached document, make the six improvements below to awesome.video, in the order given. Each workstream is its own branch off `main` named `analytics/<number>-<short-name>`. For each one: reproduce the problem locally, find the cause in the code, make the smallest change that removes the cause, verify it in the running app, and record the evidence. Workstream 0 comes first because the later ones depend on what it measures; after that, if a workstream is blocked, record why and move on to the next.

## Workstream 0: measurement the later work can rely on

Goal: every later target can be re-measured without guessing.

1. `trackPerformance` reports LCP only. Add INP and CLS through the same `performance` event and the same `metric_name` / `value` properties, using the browser's PerformanceObserver (or the `web-vitals` package if it is already a dependency; check `package.json` before adding anything, and keep it out of the initial bundle if it is new). Add a `page_type` property (`home`, `category`, `subcategory`, `sub_subcategory`, `tag`, `resource`, `search`, `other`) derived from the route, so page-type percentiles no longer depend on parsing URLs.
2. `site_error` sends only a type. Add a short, safe `detail` (error name plus the first frame's file and line from the stack, or the failed chunk's filename, or the API path without query string and its status), capped at 200 characters, with no message text that could hold user input, tokens or emails.
3. `page_not_found` cannot tell an archived resource from a missing page. Add a `reason` property (`resource_removed`, `resource_missing`, `route_unknown`, `tag_unknown`) using what `NotFound` already knows.
4. Done when: in the local production build (`npm run build && npm run start`), with the `navigator.webdriver` override in place, opening a category page, a resource page, an archived resource id, an unknown resource id and `/tag/deployment` shows each new event and property in the network panel's analytics requests with the expected values, and `docs/ANALYTICS.md` lists the new properties.

## Workstream 1: category pages load as fast as subcategory pages

Baseline: category p75 LCP 5.3 s (284 samples), against 2.0 s for subcategory and 2.5 s for home. Tag pages are next at 2.8 s.

1. Profile `/category/players-clients` and one more large category on the production build with the mobile profile from `docs/performance-budgets.md`. Record the waterfall: when the HTML arrives, when the entry and route chunks load, when the `awesome-list-nav` and `/api/awesome-list/listing` requests start and finish, and which element is the LCP element. Do the same for a subcategory page and compare: the difference between the two waterfalls is the cause to fix.
2. Check the server side of the listing request: time `GET /api/awesome-list/listing?level=category&slug=players-clients&page=1` cold and warm with curl, and read how it builds its response (it slices the cached tree that crawler prerendering uses).
3. Decide the fix from what the profile shows. The likely candidates, in order of preference: server-render the first listing page of category routes the way `server/ssr.ts` already does for home (inline the first page of listing data in a nonce'd bootstrap so React Query hydrates from it instead of fetching), or start the listing request from the HTML document (a preload hint or an inline early fetch) so it does not wait for the route chunk and the nav query. Remove any request chain where the listing waits on the nav query. Keep the crawler output and the hydrated output identical in title, description, canonical, `?page=` handling and listed resources; route all of that through `shared/seo-templates.ts` and `shared/page-param.ts`.
4. Keep HTML `no-store` with its per-request nonce, keep the initial JS within budget, and keep the og-middleware `route-gate` cap working (a category SSR path must not add uncached resolutions that can trip it under crawler load; check how `UNCACHED_RESOLVE_MAX_WAITERS` is counted before adding work to that path).
5. Apply the same diagnosis to `/tag/:slug`; fix it in the same branch only if the cause is the same.
6. Done when: on the mobile profile, a large category page's LCP is within 10% of a comparable subcategory page's and under 2.5 s, before and after numbers are recorded for at least two categories, the visible listing and paginator are unchanged, page 2 and `?page=1` (301 to canonical) still behave as `replit.md` describes, view-source of the crawler response and the hydrated page show the same title, description, canonical and first 24 resources, and the initial JS sizes from the build manifest are within the ceilings. Field target for the owner to re-measure after deploy: category p75 LCP at or below 2.5 s.

## Workstream 2: resource-page visitors open a second page

Baseline: 900 sessions viewed a resource; 53 clicked a top next step and 13 opened a related resource. Google sends most visitors straight to `/resource/:id`, and 125 of 569 Google sessions viewed a second page.

1. Open five resource pages from different categories at 390x844 and 1440x900 and record where the "More like this" rail and the Related Resources card sit relative to the first screen and to the external-link button, and how relevant the suggestions look. Call `GET /api/resources/:id/related` for the same ids and read the scoring in the server code that produces it.
2. Fix what the inspection shows. Expected candidates: the related endpoint returns only 5 items, so the rail takes most of them and the card below is nearly empty; raise the server limit (check the query cost) so both surfaces have enough. Put a compact next-step block where a visitor's eye goes after the external link (immediately after the primary action, and visible without scrolling on mobile), with the narrowest collection (`narrowestCollection`) as one option. Improve relevance in the server scorer if the suggestions are off-topic; do not re-rank on the client in a second place. Make sure related suggestions are part of the crawler prerender too, so search engines and the hydrated page show the same links.
3. Extract the new UI into its own component file; `ResourceDetail.tsx` is already over the 500-line rule.
4. Done when: on all five resource pages at both viewports, at least one next-step link is visible on the first screen after the main action, related suggestions share a category or tags with the resource, the rail and card never repeat an item, every new link is a real anchor that opens in a new tab with a modified click, `resource_next_step_clicked` and `related_resource_opened` fire with the right placement in the network panel, and resource-page LCP on the mobile profile is no worse than before. Field target: sessions with `resource_viewed` that also have `resource_next_step_clicked` or `related_resource_opened` go from about 7% (66 of 900) to 12% or more.

## Workstream 3: the home page leads somewhere

Baseline: 136 of 179 sessions that started on `/` viewed nothing else (76%); of those who continued, the largest group went to `/search`.

1. Look at the home page on the production build at 390x844 and 1440x900 and list what a first-time visitor sees on the first screen and what they can click. Read `Home.tsx` and the SSR data in `server/home-ssr-data.ts` to see which sections are server-rendered and which arrive after hydration.
2. Since search is where continuing visitors go, put a working search field on the first screen of home (server-rendered, submitting to `/search?q=…` as a plain form so it works before hydration) and a short row of the largest categories as links. Use existing design-system components and tokens; keep the brand rules in `replit.md`.
3. Extract new sections out of `Home.tsx` into their own files.
4. Find the five `site_error` events on `/` from Workstream 4 before you finish here, because an error on home also ends sessions.
5. Done when: on both viewports the search field and category links are visible without scrolling, a search typed before the JS loads still lands on `/search` with results, home LCP on the mobile profile is no worse than before, and the home HTML still matches between the crawler and hydrated passes. Field target: home bounce at or below 60%.

## Workstream 4: fewer errors and better missing pages

Baseline: 17 `site_error` events in 14 sessions; 10 `page_not_found` events, 8 of them on two archived resources.

1. Find the causes. Read the production deployment logs for the baseline window around the paths in the baseline (`/`, `/resource/189869`, `/category/players-clients`, `/subcategory/color-grading-correction-tools`), and reproduce each error type on the local production build: `chunk_load_failed` (open a page, rebuild so chunk hashes change, then navigate: a visitor on a stale tab after a deploy hits this), `page_load_failed`, `route_crash`, `javascript_error` and `api_error` (load `/resource/189869` and read the console and network panel). Use read-only SQL on production to check the data behind `/resource/189869`.
2. Fix each cause at its source. For stale chunks after a deploy, recover with one guarded full reload of the target URL (guard against reload loops with a session flag) instead of an error screen.
3. For archived resources, confirm in the browser that `/resource/190633` shows the "No longer listed" state with its category and related links, and that the links work. If any part of that state is missing, fix it. Make sure the crawler pass answers 410 for archived ids and 404 for missing ids, with `noindex`.
4. `/tag/deployment` should lead somewhere useful: if the shared tag matching (singular/plural) has a close tag, suggest it on the not-found page.
5. Done when: every error type in the baseline has a recorded cause and is either fixed (shown by reproducing it before and not after) or explained as outside the app's control, the stale-chunk case reloads once and lands on the page, archived ids show the removed state with working links and the right status code, and `page_not_found` reports the reasons from Workstream 0. Field target: `site_error` sessions below 0.5% of human sessions.

## Workstream 5: broad searches return a useful first page

Baseline: 11 visitors ran 39 searches; several broad queries returned more than 1,000 results.

1. Run the broad queries locally against `/api/search` and `/search` (for example `video`, `streaming`, `player`, `ffmpeg`, `encoding`) and read the ranking code. Record the total and the top 10 for each.
2. Improve the first page: rank exact title and tag matches above body matches, and show the matching categories at the top of the results as links, so a broad query becomes a short path into the catalog. Keep the full result set reachable through the existing paginator, and keep `?page=` handling as `replit.md` describes for `/search`.
3. Done when: for each broad query, the top 10 are visibly on topic, matching categories show above the results, the paginator still reaches the last page, a query with no results still shows its empty state with a suggestion, and search response time is no worse.

The submit flow (2 starts, 2 submissions) is too small to act on this week; leave it unchanged.

## Report

When all workstreams are finished or blocked, write `docs/history/reports/analytics-improvements-2026-12/REPORT.md` with, for each workstream: the cause you found (with file and line), the change, the branch and commit, the before and after evidence you saw (numbers, screenshots saved next to the report, responses), what you could not verify and why, and the exact field metric and filter the owner should re-measure 7 days after deploying it. End the report with the deploy order you recommend and any workstream you would not ship yet, with the reason. Do not publish; the owner deploys.
</instructions>
```

### Settings

| Setting | Value |
|---|---|
| Endpoint | `https://api.anthropic.com/v1/messages` |
| model | `claude-opus-5-5` |
| output_config.effort | `medium` |
| max_tokens | `128,000` |
| thinking | `{"type": "adaptive", "display": "updates"}` |
| anthropic-beta | `thinking-display-updates-2026-08-18,mid-conversation-system-clear-at-2026-08-21` |
| Not sent | `temperature, top_p, top_k, assistant prefill, forced tool_choice` |
