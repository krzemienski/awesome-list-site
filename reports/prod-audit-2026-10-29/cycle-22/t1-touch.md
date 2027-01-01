# C22 lane t1: real touch (layout is mine)

Method: real touch input on Android emulator Chrome 109 (Pixel 3a); coarse-pointer CSS via chrome-devtools emulation. The chrome-devtools MCP timed out on every attempt (new_page, list_pages, new_page in an isolated context), so the coarse-pointer CSS was read in desktop agent-browser launched with `--blink-settings=primaryPointerType=2` instead (`matchMedia('(pointer:coarse)')` = true at 390x844x3). `agent-browser set device "iPhone 12"` did not change pointer media (coarse false), so it was not used.
Emulator Chrome 109 < CSS floor (Chrome 111); visuals judged in devtools. The emulator was used only for touch input behaviour (taps, swipes, focus after close, open/close, scroll, hit areas); no color-mix or blend rendering seen on it (for example the consent banner text drawing over cards) is filed as a finding.
Revision: `4bf7604d3594a8722148244404b3d8e5e7f07dc2` at 14:14Z, 14:24Z, 14:31Z, 14:37Z and 14:40Z (no deploy landed during the run).
Owner session loaded from the cookie header (not printed); `/api/admin/stats` = 200. Sign out / Sign out all devices / logout were never tapped.
Touch proof: every tap logged `pointerdown:touch`, `touchstart`, `touchend`, `click:touch`, all `isTrusted:true`. Interaction was adb tap/swipe/keyevent only; eval was read-only plus recorders and the fetch wrapper.

## Write guard (C6-MB-077), proofs before any toggle (14:24Z, again 14:31Z)
- Fetch wrapper injected on /about, then in-app navigation only (pushState); no reload after injecting. It answers any non-GET to /api/bookmarks, /api/favorites, /api/collections, /api/user/preferences, /api/onboarding with a success mock, never calls the real fetch for them, and logs each call in `window.__mlog`. A second layer merged mocked ids into the list GETs so the UI could hold a flipped state.
- Proof 1: a GET through the wrapper to each of the 5 paths returned the mock body; `agent-browser network requests` listed none of them (and listed a real `/api/version` call, so the log was recording).
- Proof 2: `agent-browser network route <exact URL> --abort` on /api/favorites/190924, /api/bookmarks/190924, /api/collections, /api/user/preferences, /api/onboarding; HEAD via the original fetch: all 5 "blocked". No POST was used to test a guard.
- After every tap the network log was checked for POST/PUT/PATCH/DELETE: none reached the network (the logs showed no write requests at any step).

| ID | 390 (touch) | Verdict (rev) | method + evidence |
|---|---|---|---|
| SH-44 | All admin shell touch states work: hamburger drawer, tab strip swipe and chevrons, tab switch, dialog open/close with focus return, account menu (touch open, Escape close returns focus to trigger), page scroll, Users row-actions. Normal-motion and reduced-motion both work. | PASS (4bf7604d) | Details below. e2e-evidence/c22/touch/SH-44-*.png |
| C6-MB-077 | Profile tabs, display-name dialog, settings notification checkboxes, resource-card favorite and bookmark toggles (mocked write), bookmark dialog and collections section, New collection dialog, onboarding options and Save (mocked write). | PASS (4bf7604d) | Details below. e2e-evidence/c22/touch/C6-MB-077-*.png. Server write path not exercised (mocked in the page by design). |

## SH-44 details (/admin)
- Hamburger "Toggle sidebar" 44x44: tap opened the drawer; the X (44x44) closed it; focus returned to the Toggle sidebar button.
- Tab strip (overflow-x auto, scrollWidth 1607, clientWidth 269): swipe moved scrollLeft 0 to 287 and the left chevron appeared; chevron tap moved 287 to 152. Chevrons 44x45. Tab taps (Enrichment, Users, Approvals) set aria-selected and the hash. Tabs 44px tall.
- Vertical swipe: scrollY 0 to 296 and back.
- "New entry" dialog: opened with focus on Title; the X closed it, focus returned to the trigger. The Android soft keyboard covers Cancel (expected on Android; the X and the Back key work). Nothing saved.
- Account menu (Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out; items 215x44): opened by touch. Dismissed two ways. (1) Tap outside: menu closed, focus landed on `MAIN` (observation, not a FAIL: a pointer dismissal may leave focus where the user tapped). (2) Escape via `adb shell input keyevent 111` (14:37Z): menu closed, `document.activeElement` === the avatar trigger (`aria-haspopup=menu`), URL unchanged: PASS.
- Hover-only: `.admin-ops-users-shell .admin-ops-cell-email:hover [data-testid^="button-toggle-email-"]` and the delete-user buttons are `visibility:hidden` until hover/focus-within. On touch the "Row actions" toggle (adds `admin-ops-users-shell--tools-open`) reveals them (44x44); tapped twice, restored. Working touch path, not a FAIL.
- Reduced motion (14:37Z): `adb shell settings put global animator_duration_scale 0`, reload /admin: `matchMedia('(prefers-reduced-motion: reduce)')` = true. Drawer opened and closed by touch; focus returned to the toggle. Drawer animation `av-sidebar-drawer-in` computed duration 1e-05s (skipped), overlay and live-dot `glowSoft` 1e-05s, 1 iteration; tab switch transitions all elapsed 0; `document.getAnimations()` running = 0; tab-strip swipe still scrolls (191). Normal motion (scale 1): `prefers-reduced-motion` false, drawer slide and tab underline animate. Restored with `animator_duration_scale 1`, read back `1`.
- Observation: a toast ("Removed from favorites") that was tapped stays open while it holds focus (pointer pause) and covered the Bookmark button on /resource until focus moved; a tap elsewhere cleared it. Toast Dismiss button exists. Not a FAIL (transient, dismissible).
- Console/page errors during the run: 0 (window error listener; the emulator has no CDP console history, so unhandled rejections were not captured).

## Coarse-pointer CSS (agent-browser desktop, `--blink-settings=primaryPointerType=2`, 390x844x3; matchMedia pointer:coarse true)
- `.app-canonical-header .nav-link`: computed `min-height` 44px under coarse at 390 (links 0x0 there: desktop nav hidden). At 1280 still coarse: Browse 46x44, Submit 44x44, About 37x44, Docs 45x44. Fine-pointer baseline at 1280: min-height 24px, links 24px tall. So the rule works. Toggle sidebar button 44x44.
- The loaded public stylesheets contain exactly 1 coarse/hover-none rule (that one). `grep -rnE "pointer: ?coarse|hover: ?none" client/src` found the others in lazily loaded admin/taxonomy CSS and one JS file; I read each, none gates function on coarse alone:
  - styles/shell/header.css:35 nav-link min-height 44px (above).
  - styles/pages/taxonomy.css:429 `(hover:none)`: the resource-card reveal tray is shown (opacity 1, pointer-events auto), so hover-only content is reachable on touch.
  - styles/pages/admin-ops-users.css:114 `(hover:none),(pointer:coarse),(max-width:64rem)`: search-clear X 44x44.
  - styles/pages/admin-catalog-taxonomy.css:319 same query: delete-reason shown, search-clear 44x44.
  - components/admin/queues-review.css:310 `(hover:none),(pointer:coarse)`: `.queue-review-reason-toggle` min-height 44px.
  - lib/clerk-appearance.ts:421 `(pointer:coarse),(max-width:1024px)`: footer link min-height 44px (24px otherwise).
  All are target-size or reveal-on-touch rules.

## C6-MB-077 details
- /profile: tabs Overview/Favorites/Bookmarks/Submissions/Security wrap to two rows, 44px tall; taps switched aria-selected. Bookmarks list remove buttons 44x44, always visible; not tapped on real rows.
- "Edit display name" 44x44: opened, X closed it, focus returned to the trigger; Save not tapped.
- /settings: notification checkbox "New resources" is a 16px box in a 272x52 label hit area; tapped true to false to true, read back true (restored); no preference request seen. Other preference rows 272x48 hit areas; action buttons 44px.
- Resource /resource/190924 (libgav1; not in the owner's favorites or bookmarks), touch (14:31-14:34Z):
  - Favorite (115x44): tap -> UI flipped to "Remove from favorites"/aria-pressed true, toast "Added to favorites", `__mlog` `POST /api/favorites/190924`, network log no write. Tap again -> "Add to favorites", `DELETE /api/favorites/190924` mocked, no write.
  - Bookmark (128x44): tap opens the "Add Bookmark" dialog (notes textarea, "Add to collections (optional)" section; this account has no collections, text says create them from My Library; the Close X and Save buttons are 44px; the soft keyboard covers the footer until hidden with the Back key). "Save without notes" -> `POST /api/bookmarks/190924 {}` mocked, button "Remove bookmark", pressed true, no network write. Tap again -> `DELETE /api/bookmarks/190924` mocked, button back to "Add bookmark".
  - Close X of the dialog: closes it, focus returns to the Add bookmark button.
- /bookmarks (in-app): "New collection" (158x44) opens "Create a collection" (focus on the name input); Cancel (312x44) closed it, focus returned to "New collection"; no write.
- /onboarding (in-app, step "What fits your schedule?"): radio rows 280x48; tapped "A little most days" (aria-checked flipped), restored "Whenever time allows" (original); "Save preferences" (313x44) -> `PUT /api/user/preferences {...}` mocked in the page, no network write.
- Real read-back (14:37Z, original fetch): favorites [185551, 186357]; bookmarks 12; 190924 not in bookmarks. Unchanged from the start.
- Slips (no data impact): one tap landed on the external "Open on chromium.googlesource.com" link and opened a new tab (closed with Back); one tap opened the "Suggest Edit" dialog because the Chrome toolbar had re-expanded and shifted my tap offset (closed with its X, nothing submitted); one tap on the Bookmark button hit a toast instead.

## FAILs
None.

## Caveats (stated, not hidden)
- C6-MB-077 write paths were answered by an in-page mock by design; real server handling of bookmark/favorite/collection/preference writes is not covered by this lane (production data was not touched).
- The coarse-pointer CSS was read in desktop Chrome with a blink pointer setting, not in the chrome-devtools MCP (it never connected). The emulator reports `pointer:coarse` false, so on-device coarse CSS branches themselves were not observed there.
- Collection "add to" list is empty for this account, so add-to-collection selection was not exercised (only the section and the create dialog).
