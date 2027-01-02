# Lane F: browser reproductions

Production `68bf81287`, signed out, agent-browser `r27-F` on system Chrome, 1440×900 (5200 tall for pagination). Session closed. Saved output: `captures.txt`, `search-500.png`, `related-read-500.png`, `resource-read-500.png`. The multi-tab, Back/Forward and `?page=2` full-load runs were seen in the session transcript and are not in `captures.txt`.

## Harness and blocking proof
- `capture-init.js` (page init script): `navigator.webdriver` → false; records and drops every non-own-origin fetch/XHR/beacon and every non-GET to awesome.video; injects failures on chosen GETs.
- Network layer: `--proxy http://127.0.0.1:9 --proxy-bypass awesome.video`, plus `network route --abort` for `/api/telemetry/**` and `/api/interactions`.
- `window.umami` is a recording stand-in. The real tracker `i.replit.com/script.js` showed status 0, 0 bytes. An image request to google-analytics.com failed. A mixpanel fetch was refused.
- Consent was set in storage; no banner button was clicked. UA carried `awesome-audit`, so server document counters class these GETs as `qa`.
- Proves what the app **attempts**. Not observed: Replit's own page views (stand-in) and GA wire hits (read from `dataLayer`).
- PostHog and Amplitude resend blocked uploads, so the same event id reappears; `dump.sh` drops repeats.
- Rerun: `bash replay.sh` from the repo root (needs the sandbox off for agent-browser).

## Results

### 1. B2, failed reads and `api_error`: REPRODUCED
| Read (injected 500) | queryFn | Attempted |
|---|---|---|
| `/api/journeys` | default | `site_error api_error "/api/journeys 500"` (Replit, Amplitude), GA `error`, GA `api_performance` ×2 |
| `/api/resources?…` on `/search?q=ffmpeg` | own | **nothing**; page shows "Search failed" |
| `/related` after an in-app click | own | **nothing**; both related panels say unavailable |
| `/api/resources/188909` after an in-app click | own | **nothing**; page shows "Resource temporarily unavailable" |
| `/api/awesome-list/listing` | own | no `api_error`, but `site_error page_load_failed "api 500"` |

Correction to findings.md B2: a failed listing read is still counted, as `page_load_failed` (no route in `detail`). The silent ones are search, related and resource. Full loads of a resource page did not call these reads (served data), so they were driven by clicks.

### 7. New (F-7), a failed resource load counts as a view: REPRODUCED
Steps: open `/resource/189065`, make `GET /api/resources/188909` return 500, click "VIZIO Developer Portal" under Explore next.
Seen: error panel (`resource-read-500.png`). Attempted: `resource_viewed` 188909 (Replit, Mixpanel, PostHog, GA `select_content`), `page_viewed`, no `site_error`. Same from a search-result click to `/resource/185214`.
Expected: no view, one error event.
Cause: `ResourceDetail.tsx:173-185` fills `resource` from the clicked list (`placeholderData`), so the view effect (`:530-540`) fires before the request settles; the error panel (`:747`) has no analytics call.
Effect: view counts and next-step denominators include failures, and the failure is invisible.

### 2. F-6, `api_performance` twice: REPRODUCED
GA `dataLayer`, `/api/journeys`: HTTP 500 → two events, status 500 then 0. Network failure → one, status 0. Abort → one, status 0, and correctly no `site_error`.
Cause: `queryClient.ts:150` records the status, `throwIfResNotOk` throws, `:163` records 0 again.
So status-0 counts include every HTTP error and aborted reads. GA4 only.
Scope: the abort was injected (`AbortError`). The default queryFn passes no `signal`, so a React Query cancel does not abort the fetch. An abort from page unload: NOT RUN.

### 3. B4, next-step events by consent: REPRODUCED
| | No choice | Granted |
|---|---|---|
| `resource_viewed` | Replit | Replit, Mixpanel, PostHog, Amplitude, GA |
| `resource_next_step_shown` | **none** | all five |
| `resource_next_step_clicked` | **Replit** | all five |

### 4. B5, two `page_type` spellings: REPRODUCED, not a bug
On `/sub-subcategory/smart-tvs`: `performance` → `sub_subcategory`; `page_viewed`, `category_viewed` → `subsubcategory`.
Deliberate: `performancePageType` maps it explicitly (`shared/doc-template.ts:48`, #504 `1d41b4a2a`), `docs/ANALYTICS.md:592` documents it, and `:730-731` says performance "retains its landing template". Queries must handle both. Downgrade findings.md B5 to a query note.

### 5. Consent, tabs, history, pagination
| Check | Grade | Seen |
|---|---|---|
| Resource → resource by click, Back, Forward | NOT REPRODUCED (no fault) | one `resource_viewed` and one `page_viewed` each, new id, title and path; nothing from the previous page |
| Listing → resource → Back | NOT REPRODUCED | `page_viewed` and `category_viewed` once on return |
| Grant in a second tab | as designed, with one gap | first tab replays `page_viewed` and next-step shown, **not** `resource_viewed` |
| Dec‍line in a second tab, then click | NOT REPRODUCED | nothing attempted after the dec‍line |
| Re-grant in a second tab | NOT REPRODUCED for SDKs | `page_viewed` replayed for the current page. A `replit(disabled)` row came from my simulation (the second tab did not clear `umami.disabled`), so Replit here is NOT RUN |
| In-app move to `?page=2`, Back, Forward | REPRODUCED | **no** `page_viewed` to GA, Mixpanel (or PostHog/Amplitude); a full load of `?page=2` counts one |
| Doubled `page_viewed` | NOT REPRODUCED | |
| Accept / Decline / Escape banner clicks | NOT RUN | Accept posts to the counter |

`resource_viewed` gap: a visitor who accepts after the page loads is in `page_viewed` and `resource_next_step_shown` but not `resource_viewed` for that page. In consented tools, shown can exceed viewed. I found no document saying this is intended.

`?page=`: `use-analytics.tsx` keys on wouter's path only. The live tracker tag has no `data-exclude-search`, so Replit probably records these moves (not observed); compare page views across tools with care. Not documented either way.

### 6. B1, Mixpanel `sign_up_completed`: NOT RUN (needs a new account)
Local steps, for Lane E's server on a throwaway database with a Clerk **development** instance:
1. Build and start with `PUBLIC_SITE_URL=http://localhost:<port>` (otherwise localhost is suppressed and no header is ever sent, which proves nothing). Leave `VITE_MIXPANEL_TOKEN`, `MIXPANEL_TOKEN` and the other analytics keys unset so nothing can be sent.
2. In the browser, before load: override `navigator.webdriver` to false and set `localStorage['analytics-consent']='granted'`.
3. Add this init script, which records header presence only (never print request headers; they carry the session):
```js
window.__hdr = [];
const f = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const u = new URL(input instanceof Request ? input.url : input, location.href);
  if (u.pathname.startsWith('/api/'))
    window.__hdr.push([init.method || 'GET', u.pathname, new Headers(init.headers).has('x-analytics-consent')]);
  return f(input, init);
};
```
4. Sign up as `<REDACTED>`, code `424242`. Read `window.__hdr` (keep it across the redirect with `sessionStorage` if the page reloads) and the server log.
5. Bug confirmed if the log shows `New account provisioned from Clerk sign-up` and every `/api/` request up to then is `false`.
6. Control: submit one resource in the local app; that `POST` should be `true`.

## B3 query text: phone readout on clean days
Use the original card D funnel (`[Amplitude] Page Viewed` was still sent before R1), run **twice** and add the step counts. Add the internal-traffic exclusion.
```json
{"kind":"funnel","name":"D readout, clean days A",
 "steps":[
  {"event":"[Amplitude] Page Viewed","where":[
    {"property":"[Amplitude] Page Domain","op":"is","values":["awesome.video"]},
    {"property":"[Amplitude] Page Path","op":"has prefix","values":["/resource/"]},
    {"property":"[Amplitude] Previous Page Type","op":"is not","values":["internal"]},
    {"property":"internal_traffic","op":"is not","values":["true"]}]},
  {"event":"resource_next_step_clicked","group_by":[{"property":"placement"}]}],
 "conversion_window":{"value":30,"unit":"minute"},
 "date_range":{"start":1796169600,"end":1797033599},
 "segments":[{"label":"Phone visitors","where":[
   {"property":"city","scope":"user","op":"is not","values":["<owner city>"]},
   {"property":"device_type","scope":"user","op":"is","values":["Android","Apple iPhone"]}]}]}
```
Window B: `"date_range":{"start":1797638400,"end":1798338659}` (12-19 00:00Z to 12-27 02:30:59Z). Guardrail: same funnel, step 2 `resource_link_opened` with `surface` = `resource_detail`.
Caveats: about 18 days instead of 28, so ≥60 landers may not be reached (then report the Wilson interval, no verdict); a person in both windows counts twice; the baseline was 28 days. Not executed (Phase 2).
