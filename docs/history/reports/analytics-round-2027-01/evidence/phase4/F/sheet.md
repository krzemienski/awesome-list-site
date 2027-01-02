# Lane F fix sheet: measurement and the resource page

Code read at HEAD 30b7b9b3b. Reading only: nothing below was run in this step. "Reproduced" means Phase 1 (`phase1/F/repro.md`).
Line counts: ResourceDetail.tsx 1420 and analytics.ts 1061 are already over 500. queryClient.ts 362, analytics-sdk-options.ts 403, amplitude.ts 355, ANALYTICS.md 814.

Order: severity, then people affected.

| # | Id | Severity | Verdict |
|---|---|---|---|
| 1 | B1 server sign_up_completed is not sent | High | real in code, not run |
| 2 | resource_viewed not replayed after Accept | Medium | behaviour reproduced; intent not recorded |
| 3 | F-7 view counted from placeholder | Medium | reproduced |
| 4 | B2 reads with own queryFn fail silently | Medium | reproduced |
| 5 | H4 cancelled share counted | Medium | real |
| 6 | Amplitude queue uploads after refusal | Medium | real in SDK code; needs a browser |
| 7 | F-6 api_performance 500 then 0 | Low | reproduced |
| 8 | H24 note dialog focus | Low | real on the resource page only; BookmarkButton half not real |
| 9 | ?page= moves without page_viewed | Low | behaviour reproduced; no change recommended |
| 10 | F-N1 ANALYTICS.md:426 column shift | Low (docs) | real |
| 11 | F-N2 next-step use rate in Replit | Low (docs) | reproduced (was B4) |

## Common local setup

Local server on the lane's own port against the dev database, as in repro.md. Analytics keys unset unless the step needs them. Browser init script `phase1/F/capture-init.js` (overrides `navigator.webdriver`, records and drops vendor calls, injects failures through `sessionStorage.r27fail`). No seed SQL is needed except where stated; any approved resource works.

## 1. B1: server `sign_up_completed` never gets consent

1. Real. `server/lib/mixpanelServer.ts:48` sends only with header `x-analytics-consent: granted`. The only client caller of `serverConversionHeaders()` is the resource submit (`SubmitResource.tsx:564`). The sign-up is recorded by `ensureDbUser` (`server/clerkAuth.ts:196`) on whichever request first creates the row, normally not a submit. I looked for another header source and found none.
2. Every new account. The client call is `product:false` (`analytics.ts` `trackSignUp`), so Mixpanel, PostHog and Amplitude get no sign-up at all. GA4 and Replit do. High.
3. Local: Clerk dev instance, `PUBLIC_SITE_URL=http://localhost:<port>`, consent granted, sign up `<name><REDACTED>`, code 424242. Record header presence only (never values) on `/api/*`. Wrong if the inserting request carries `x-analytics-consent`, or if a capture shows `sign_up_completed` leaving the browser for Mixpanel/PostHog/Amplitude.
4. Root cause: the server-side design lost its consent hand-off when the OIDC bridge was removed (`mixpanel.ts:262-265`, e3b9e7f7f). Smallest fix: send the event from the client to all vendors. In `trackSignUp` drop `product:false` (defaults then enable Mixpanel, PostHog, Amplitude; `analytics.ts:745-758`) and delete the `trackServerEvent` call in `clerkAuth.ts:196-198`, so a submit-first sign-up is not counted twice. The caller (`AuthConversionTracker.tsx:126`) already de-dupes per account and handles late consent.
   - Trade-off to decide: MIXPANEL.md chose server-side so ad blockers cannot undercount. The alternative keeps that only by sending the header on every `/api` request (`api-fetch.ts`, initial bundle, includes Clerk session calls) or on `/api/auth/user` (`useAuth.ts`, Lane E, and unreliable because parallel requests race). I recommend the client event.
   - `resource_submitted` keeps the server path; it works.
5. Files: `client/src/lib/analytics.ts` (over 500, initial, about net zero), `server/clerkAuth.ts` (499; **no lane owns it**), `docs/ANALYTICS.md`, `docs/MIXPANEL.md`.
   - Docs rows: ANALYTICS 179, 235-236, 466; MIXPANEL 5, 57, 112, 136.
   - Numbers: `sign_up_completed` starts appearing in Mixpanel, PostHog and Amplitude (from about zero). GA4 and Replit unchanged. `tracked_from: 'server'` stops. Do not compare sign-up funnels across the release in those three.
6. Live: needs a real completed sign-up. QA rules stop throwaway sign-ups at the code screen, so live proof is read-only: look for the event after the next real sign-up. Local is the proof.

## 2. `resource_viewed` is not replayed after Accept

1. Behaviour reproduced: pre-choice view reaches Replit only; after Accept the page replays `page_viewed` and `next_step_shown`, not `resource_viewed`. The effect is keyed on `resource?.id` only (`ResourceDetail.tsx:530-540`).
   - No doc or commit says the omission is intended.
   - For "replay": `page_viewed` replays on a later grant (`analytics-start.ts`, "For a grant that arrives after the page mounted"); `public_collection_viewed` does too and says so (ANALYTICS 421, ce0c18fb4); `next_step_shown` listens to `analytics-consent-changed` (efb0aaefc); `submit_form_started` re-starts after consent (ANALYTICS 431).
   - For "leave it": ANALYTICS 386 promises nothing; most events are not replayed; replaying needs care not to send Replit twice.
   - My reading: a gap, not a decision. Recommend the replay.
2. Visitors with no stored choice who land on a resource page and accept there (typical first visit from search). Consented tools show a page view with no resource view. Medium.
3. Clear storage, open `/resource/<id>`, set consent to granted and dispatch `analytics-consent-changed` (as repro.md did). Wrong if a `resource_viewed` / `select_content` leaves after the grant.
4. Smallest fix: in the select_content effect, remember which id went out without a grant; on `analytics-consent-changed` with consent granted, send it once with `replit:false`. Needs an option on `trackSelectContent`. Put it in the same effect as fix 3.
5. Files: `ResourceDetail.tsx`, `analytics.ts` (both over 500; both already in their current chunks, a few lines), `docs/ANALYTICS.md` row 386.
   - Numbers: `resource_viewed` / `select_content` rises in GA4, Mixpanel, PostHog, Amplitude. Replit unchanged. The `page_viewed` → `resource_viewed` step improves at release without any behaviour change.
6. Live, signed out: same as 3 on production.

## 3. F-7: a view is counted from the placeholder

1. Reproduced. `ResourceDetail.tsx:173-186` returns the cached list item as `placeholderData`; effects at `:517-528` (signed-in `POST /api/interactions` view) and `:531-540` (`resource_viewed`) key on `resource?.id` and fire before the server answers.
2. Every in-app open counts early; it is wrong when the read then fails, answers 404/410 (stale list) or the visitor leaves first. Signed-out: analytics. Signed-in: also a `user_interactions` view row. Failures are rare. Medium.
3. In-app click to a resource with its detail request forced to 500 (`r27fail`). Wrong if `resource_viewed` is attempted. Signed in (local admin clone): also `select count(*) from user_interactions where resource_id=<id> and interaction_type='view'` must not rise.
4. Root cause: effects cannot tell placeholder from data. Fix: `const loadedResource = resourceQuery.isPlaceholderData ? undefined : resource;` and use it in both effects. A server-seeded direct visit is real cache data, so it still counts at once.
   - Neighbour: for a combined duplicate (`:191-193` redirect) the gated id can go kept → undefined → kept and count twice. Keep a "last counted id" ref in each effect. Only a browser can show whether this already happens today.
   - `page_viewed` on the failed page stays: the visitor did see a page.
5. Files: `ResourceDetail.tsx` (over 500, its own chunk, no initial growth). Docs: ANALYTICS 386 and 567 ("once the resource has loaded from the server").
   - Numbers: `resource_viewed`, `select_content` and view interaction rows fall slightly (failed, gone and abandoned loads). Trending and recommendation inputs that read view rows fall by the same amount.
6. Live: signed out, in-app open, abort the detail request in the browser; no `resource_viewed`. Then a normal open sends exactly one. The signed-in row needs the audit member (records a view row, expected).

## 4. B2: reads with their own queryFn report nothing

1. Reproduced (search, related, resource reads silent; default-queryFn reads report). `trackError` lives inside `getQueryFn` (`queryClient.ts:166-170`).
2. Anyone who hits a failed read of resource, related, search, tag or journey data: we do not learn of it. Medium.
3. Force 500 on `/api/resources/<id>/related` and on search (`r27fail`). Wrong if `site_error api_error` is attempted today; after the fix exactly one each. Force 500 on a listing: exactly one `page_load_failed` and no `api_error`. Force 404, 410, 401, abort, offline: none.
4. One place: `QueryCache.onError` (`queryClient.ts` `new QueryCache`), which sees every query after its retries. Move `trackError` there from `getQueryFn`.
   - URL: `apiFetch` tags a rejected fetch with the request URL, and `responseError` sets it from `res.url` on `ApiError`; fall back to `queryKey[0]` when it starts with `/api/` (covers `JourneyDetail`, which builds its own `ApiError`, so no Lane E edit). No tag and no `/api/` key means no report.
   - Skip: status 404, 410, 401; `isCancelledRequestError`; `navigator.onLine === false`.
   - No double count: skip `queryKey[0]` of `awesome-list-listing` / `awesome-list-data` and queries with `meta.errorPage` (the taxonomy search query), because `ErrorPage` already reports them. The nav read is not an ErrorPage read and should report.
   - Question for you: a 400 for a stale filter link is also expected (the page offers recovery). It is reported today for default reads; I would skip it too, but your list did not include it.
5. Files: `queryClient.ts`, `api-fetch.ts` (both initial, about 20 lines; `api-fetch.ts` is not named in any package), `TaxonomyListing.tsx` (930 lines, **no lane owns it**, one `meta` line), `docs/ANALYTICS.md` 469 and 594.
   - Numbers: `site_error api_error` (Replit, Amplitude) and GA4 `error` rise for the newly covered reads and fall for 404/410. Not comparable across the release. Per tab, per page and detail de-dupe still applies.
6. Live, signed out: abort or fulfil-500 the related request on a resource page; one `site_error` with `detail` `/api/resources/:id/related ...`.

## 5. H4: a cancelled share is counted

1. Real. `ResourceDetail.tsx:542-546` calls `trackShare` before `await navigator.share`. A failed share that falls back to the clipboard is also labelled `web_share`.
2. Anyone who opens the share sheet and closes it, mostly mobile and Safari. Medium (inflates a metric).
3. Open a resource with `navigator.share` replaced in the init script by one rejecting `new DOMException('', 'AbortError')`, consent granted, press Share. Wrong if `content_shared` is attempted.
4. Send after success: `web_share` after `share` resolves, `clipboard` after `writeText` resolves, nothing on AbortError or when both fail. Only caller of `trackShare`.
5. Files: `ResourceDetail.tsx` (no initial growth). Docs: ANALYTICS 398, MIXPANEL 67 ("completed share").
   - Numbers: `content_shared` / `share` falls; some rows move from `web_share` to `clipboard`.
6. Live, signed out: same as 3.

## 6. Amplitude: queued events can upload after Decline

1. Real by SDK code; the retry itself needs a browser. `optOutAmplitude` (`amplitude.ts:349`) calls `setOptOut(true)`, which stops new events only. `analytics-core` 2.61.0 `destination.js` keeps its queue, persists it (`AMP_unsent_…`) and retries without checking opt-out. Phase 1 saw blocked uploads resent on later loads. `clearAmplitudeStorage` can be undone by the next queue save.
2. Only when an upload has failed or been throttled and the visitor then declines. Rare. Privacy promise, so Medium.
3. Production-like build with an Amplitude key, grant, fail the Amplitude endpoint, cause an event, Decline, unblock, watch for 60 s and across a reload. Wrong if no upload happens without the fix.
4. Docs (Context7 `/amplitude/amplitude-typescript`, current docs; match to 2.48.1 not confirmed, so checked against `node_modules`): there is no queue-clear API. `transportProvider` is a documented core option, but browser `init` does not accept it (`browser-config.d.ts:326`, `HiddenOptions`); `transport` takes only a type.
   - Smallest fix: in our enrichment plugin's `setup(config)`, wrap `config.transportProvider.send` to return `null` when consent is not granted or analytics is suppressed. `destination.js:227-231` then drops that batch without retry and removes it from storage.
   - Say plainly: `setup(config)` is a supported hook, replacing the provider on it is **not** a documented API. Re-check on every SDK upgrade.
   - Alternative that is documented: `offline` mode. It only pauses uploads and keeps the queue, so it does not drop anything. Not enough.
   - A quick re-grant before the retry timer would still send the older, then-consented events.
5. Files: `analytics-sdk-options.ts` (lazy chunk), possibly one line in `amplitude.ts` to pass the check (initial, negligible). Docs: one sentence at ANALYTICS 80-86.
   - Numbers: none visible; only post-refusal uploads disappear.
6. Live, signed out: repeat 3 on production.

## 7. F-6: a failed response is recorded twice in api_performance

1. Reproduced: HTTP 500 gives 500 then 0. `queryClient.ts:150` records, then `throwIfResNotOk` throws into the catch, which records 0 at `:163`. The same happens when `res.json()` fails after a 200.
2. GA4 only (consented), every failed default read. Low.
3. Force 500 on `/api/journeys`. Wrong if two `api_performance` calls appear.
4. Record 0 only when no response arrived and the request was not cancelled (a `responded` flag). Only caller of `trackApiPerformance`.
5. File: `queryClient.ts` (initial, about 2 lines). Docs: ANALYTICS 593.
   - Numbers: `status=0` rows fall to real network failures; average `value` per endpoint shifts slightly.
6. Live, signed out: force a 500 and check one call.

## 8. H24: note dialog focus after a failed save

1. Split.
   - Resource page: real. `ResourceDetail.tsx:399` sets `emptiedNoteRef` on the attempt; if the save fails and the user presses Cancel, focus goes to Bookmark although the note and its Edit button remain (`:1016-1019`).
   - `BookmarkButton.tsx`: not real. Its handler reads `notes` (`~:297`), which `onSuccess` sets to `""` from the server answer in the same batch that closes the dialog, so a saved empty note does move focus to the bookmark button; a failed save leaves `notes` and focus returns to the pen. Cancel during a pending save is covered by the dialog's `handoffFocusOnUnmount` (`ui/dialog.tsx`). Only a browser can rule out timing.
2. Keyboard member whose save fails. Low.
3. Signed in: bookmark with a note, Edit, clear it, fail `POST /api/bookmarks/<id>`, Save, Cancel. Wrong if focus is on Edit.
4. Add `emptiedNoteRef.current = false;` to the page's `onErrorRevert` (`:392`).
5. File: `ResourceDetail.tsx`. No docs, no numbers.
6. Live: audit member, create and remove one bookmark (clean up).

## 9. `?page=` moves send no page_viewed

1. Behaviour reproduced: in-app page moves, Back and Forward send none (GA4, Mixpanel, PostHog, Amplitude); a full load of `?page=2` sends one. Replit's own tracker likely records the moves (no `data-exclude-search` on its tag).
   - No doc or commit decides it.
   - For "intended": one view per **path** is built on purpose (`use-analytics.tsx` returns when the path is unchanged; `claimPageView(pathname)`, 91c2acf5b); `page_path` carries no query, so page 2 would be indistinguishable; pagination has its own events (`listing_link_clicked` area `pagination`, `search_page_requested` / `search_page_rendered`).
   - Against: ANALYTICS 20-23 says one view "per SPA navigation", MIXPANEL 49 "Every SPA navigation"; full loads of `?page=2` do count; Replit differs from the other four.
2. Anyone paging in-app. Low.
3. Open a category, press page 2; no `page_viewed` leaves.
4. Recommend no code change; write the rule down. Counting them would also fire for filter and search typing unless limited to `page`, and would step up every page-view series.
5. Docs: ANALYTICS 385, MIXPANEL 49 ("a change of path; query-only moves are not views, Replit Analytics excepted"). Numbers: none.
6. None.

## 10. F-N1: ANALYTICS.md:426 is shifted a column (new)
`listing_link_clicked` has its description in the "GA4 name" column. Put `same` there and move the sentence to Properties. Docs only.

## 11. F-N2: next-step use rate is invalid in Replit (was B4)
`resource_next_step_shown` needs a grant (`ResourceTopNextSteps.tsx:39`), clicks reach Replit without one, so ANALYTICS 429's use rate can exceed the truth there. Docs only: "compute in a consented tool, not Replit". Changing the gate would step up Replit's `shown` count.

## Build notes
- Fixes 2, 3, 5, 8 share `ResourceDetail.tsx`; 4 and 7 share `queryClient.ts`: one builder, in that grouping.
- Outside Lane F: `server/clerkAuth.ts` (fix 1), `TaxonomyListing.tsx` and `api-fetch.ts` (fix 4). I found no lane that owns the first two.
- Release note for Phase 2: record the release time; sign-ups (3 tools), `resource_viewed`, `content_shared`, `site_error api_error`, `api_performance` are not comparable across it.
