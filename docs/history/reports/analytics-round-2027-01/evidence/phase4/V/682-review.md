# #682 review at 2799e65fd (r27-lane-e, reading only)

Read: the diff (`client/src/hooks/use-analytics.tsx`, `docs/performance-budgets.md`), `analytics.ts` `track()`, `analytics-suppression.ts`, `main.tsx`, `vite.config.ts`, `docs/ANALYTICS.md`, and `node_modules/web-vitals` 6.2.3. Nothing was built or run: every scenario below is from reading, none is reproduced.

**No blocker found.** Three narrow losses or shifts come from registering later, plus one doc gap.

## Findings

**1. Safari and Firefox: FCP and LCP can be dropped (minor).** `use-analytics.tsx:128`.
The library learns when the page was first hidden from `visibility-state` entries (Chromium only); otherwise from `document.visibilityState` at the moment of registration. Scenario: a Safari visitor opens a page, it paints, they switch apps before the chunk arrives. Registration then happens while hidden, first-hidden time is 0, and FCP and LCP are never sent for that visit (TTFB is). On main the observers were registered at hydration, so the window was shorter.

**2. Early INP can read low (minor).** `use-analytics.tsx:125-127`.
The browser buffers `event` timing entries only from 104 ms; the library asks for 40 ms but that applies to live entries. Scenario: two interactions before the chunk arrives, the second taking 80 ms and longer than the first: only the first (`first-input`) is seen. FCP, LCP, CLS and TTFB are fully buffered. The comment "entries from before the library arrives still count" is not quite true for INP.

**3. FCP, TTFB and LCP carry the URL and QA check of the later moment (minor).** `analytics.ts:741,760`.
`track()` reads `isAnalyticsSuppressed()` and `location.href` when the callback fires. Scenario (slow network): the visitor lands on `/`, follows an in-app link before the chunk arrives; FCP and TTFB are sent with the new page's URL, though `page_type` still says `home`. Same for a landing on a QA path (`/resource/999999999`) left in-app before arrival: its FCP and TTFB are no longer suppressed (still nothing from admin, automated or non-production sessions). CLS and INP already behaved this way on main.

**4. Doc gap (nit).** `docs/ANALYTICS.md:541-543` does not say the library is fetched after hydration, or that a visit that leaves first sends no vitals.

## Asked for, none found

- **Sent twice:** none. `vitalsStartedRef` is set before the import (`:123-124`), so a consent change during the fetch cannot register again.
- **Consent gate:** none. The callbacks go through `track()`, which checks consent when it sends: Decline before arrival drops them; Accept before arrival sends them to GA4, after a grant.
- **`page_type` after in-app navigation:** none. It comes from the hard load's `navigationURL` or `LANDING_PATH`, not the current route.
- **Load failure:** none. The rejection handler at `:136` swallows it; Vite's `vite:preloadError` has no listener here; a failed `import()` fires no window `error`. So no visible error and no `site_error`. Not retried until reload.
- **Back/forward cache:** no duplicate. A restore that happens before the library is registered is not measured as a restore; too narrow to matter.
- **Back in the first load:** none. `:128` is the only import of `web-vitals` in `client/src`, and no manual chunk names it. Sizes in the PR were not re-measured.
