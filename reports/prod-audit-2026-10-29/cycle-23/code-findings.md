# Cycle 23 code findings BUG-001..BUG-010 (production, revision 60e07dcf)

Revision at start: `60e07dcf7b238c8acefd5a627aecd453bc1339c5`. Revision at end: `60e07dcf7b238c8acefd5a627aecd453bc1339c5` (`curl -s https://awesome.video/api/version`).
Tools: chrome-devtools MCP, one call at a time, plus single curl reads. No scripts, no sign-in, no credentials, no writes. Cookie values were never printed.
Evidence dir: `.local/verify-evidence/rem1029/c23/BUG-0NN/`. Every screenshot cited below was opened and looked at.
Contexts: BUG-001 default context (owner's Clerk admin session); BUG-002 `rem1029-consent-1` (1440) and `rem1029-consent-2` (390), nothing pre-set; others `rem1029-guest` with `umami.disabled=1`, `analytics-consent=denied`.
Owner tabs (page 1 `/admin#enrichment`, page 2 GitHub) were never selected, navigated or closed. All of my pages are closed.

| Bug | Verdict | Key fact |
|---|---|---|
| BUG-001 | PASS | /admin renders "Operations dashboard"; `/api/auth/user` = `isAuthenticated:true, role:admin` before and after reload; /settings loads signed in |
| BUG-002 | PASS | Footer "Cookie settings" opens `[role=dialog]` named "Cookie settings" with `cookie-settings-denied` `aria-checked=true` at 1440 and 390; only awesome.video and i.replit.com requested |
| BUG-003 | PASS | `elementFromPoint` at the centre of "+2 more" and "Suggest an edit" returns the control, not `.resource-card__title-link`; pointer and Enter both activate |
| BUG-004 | PASS | `tag=bogus` shows chip "Tag: bogus" and facet "bogus 0"; no "Bogu" |
| BUG-005 | PASS | 1440 and 390: h1, h2, h2, h2, h2; no skipped levels |
| BUG-006 | PASS, with a caveat | category page shows chip "Unsupported sort: bogus" (below the fold, not announced); search shows a stronger alert |
| BUG-007 | PASS | all 4 `.home-resource-tags` have `role=group` plus an aria-label, at 1440 and 390 |
| BUG-008 | PASS | radios named exactly "Index" (checked) and "Curated" at 1440 and 390 |
| BUG-009 | PASS | 13 named, checked checkboxes; 6 format buttons with `aria-pressed` in group "Export format" |
| BUG-010 | PASS | no visible breadcrumb on /resource/185834 at 768; the sr-only nav is not a target; subcategory breadcrumbs at 375 are 44px |

## BUG-001 (critical): PASS
Default context, page 3 at 1440×900 (`emulate 1440x900x1`).
1. `new_page https://awesome.video/admin`. Title "Admin Dashboard — Awesome Video". `evaluate_script`: `{"hold":false,"kids":2,"h1":["H1:Operations dashboard",...],"wall":false,"auth":{"isAuthenticated":true,"role":"admin"}}`. The "administrator" sign-in wall is absent.
2. Screenshot `BUG-001/01-admin-dashboard.png`: "ADMIN CONSOLE · NICK KRZEMIENSKI", "Operations dashboard", stat tiles (4,064 resources, 28 active users, 0 pending), emails masked. No tokens or secrets visible.
3. `navigate_page reload`, then `/api/auth/user` again: `{"isAuthenticated":true,"role":"admin"}`, `h1:["Operations dashboard"]`, `wall:false`.
4. `/settings`: `h1:["Settings"]`, `signedOutWall:false`, auth admin. Screenshot `02-settings-signed-in.png` shows the nav "Admin ●" and "Nick", with Appearance, Account, Security, Bookmarks and Recommendations cards.
5. Cookie names (document.cookie, non-HttpOnly only): `__client_uat`, `__client_uat_6VYRUlpf`, `__client_uat_b7Iva0PQ`, `__client_uat_aC84n4Hd`, `analytics-consent`, `GAESA`, `clerk_active_context`, `__session`, `__session_aC84n4Hd`. HttpOnly cookies are not visible this way. No values recorded.
6. Console: no messages on /admin or /settings. Network on /admin (32 requests): all 200, including `/api/auth/user`, `/api/admin/stats`, `/api/admin/users`, `/api/admin/audit-logs`, `/api/__clerk/v1/client`.
7. Neighbour (watchlist, signed-in member page): `/bookmarks` shows `h1:["Saved, then finished."]`, no sign-in prompt.
Read only: nothing on /admin was clicked.

## BUG-002: PASS
Fresh contexts, consent unset (`localStorage analytics-consent` = null).
Desktop, `rem1029-consent-1`, 1440×900:
1. `/` loads, `hold:false`, `declineBtn:true`. Screenshot `BUG-002/01-desktop-banner.png` taken. Snapshot shows the banner: "Google Analytics, Mixpanel, PostHog, and Amplitude … only if you allow it. Decline and none of them load."
2. Before consent, `list_network_requests` (53 requests) holds only awesome.video and `i.replit.com` (`script.js`, `POST /api/send`). Nothing from posthog, mixpanel, amplitude, google-analytics, googletagmanager or umami. `i.replit.com` is the platform tracker, which the verify skill says denied consent does not stop.
3. `click` Decline (uid 1_481). `analytics-consent` = "denied", banner gone.
4. `click` footer "Cookie settings" (uid 1_465). `[role=dialog]` name "Cookie settings"; description "Analytics (…) load only if you allow them. Your current choice is selected; Cancel keeps it unchanged."; radios `cookie-settings-granted aria-checked=false`, `cookie-settings-denied aria-checked=true`; buttons Cancel, Save, Close. Screenshot `02-desktop-dialog.png` shows "Allow analytics" empty and "Decline analytics" selected.
5. After the dialog opened: still no vendor requests (39 listed in the filtered list, all awesome.video or i.replit.com).
6. Reload: consent still "denied", banner not shown, hosts `["awesome.video","i.replit.com"]`. The dialog reopened by the footer button (via evaluate click) again showed denied selected; Cancel closed it and consent stayed "denied".
7. Console: one `[error] [FrameManager] Failed to notify focus taken` (x2). This is a DevTools frame-focus message from the automation, not the site.
Mobile, `rem1029-consent-2`, 390×844 `mobile,touch`, DPR 3:
1. `w:390`, consent null, banner visible, vendor hosts `[]`. Screenshot `03-mobile-banner.png`: the banner sits at the bottom with Decline and Allow analytics.
2. `click` Decline (2_454), then `click` Cookie settings (2_438). Dialog open, name "Cookie settings", radios `granted:false`, `denied:true`, rect 358×382 at x=16. Vendor hosts `[]`, consent "denied". Screenshot `04-mobile-dialog.png` shows Decline analytics selected with Save and Cancel.

## BUG-003: PASS
`/category/encoding-codecs`, 1440×900, guest. The card for Adobe Media Encoder (`/resource/185062`) is on page 1 as the first card.
1. After an instant scroll (the smooth scroll stalls headless; a first measure below the fold returned null), `elementFromPoint` at each control's centre:
   - "Show 2 more tags" 62×44: hit `BUTTON.btn ghost resource-card__more-tags`, `hitIsSelf:true`, `hitIsTitleLink:false`.
   - "Suggest an edit: Adobe Media Encoder" 44×44: hit `BUTTON.btn…`, `hitIsSelf:true`, `hitIsTitleLink:false`.
2. Pointer click on "+2 more" (uid 3_175): label became "Show fewer tags", `aria-expanded:true`, 5 tag links, URL unchanged. Enter on the focused button: back to "Show 2 more tags", `aria-expanded:false`, 3 tags. Both activate.
3. Pointer click on "Suggest an edit" (uid 3_179): dialog "Sign in required" (guest) opened; URL unchanged. Screenshot `BUG-003/01-suggest-edit-pointer.png` shows the dialog over the page. Escape closed it. Focus then Enter (real `press_key`) reopened the same dialog; Escape closed it. Nothing was submitted.
4. Reload: same hit-test result for both controls, `hitIsTitleLink:false`. Console: no messages. Network: 4 requests, all 200 or 304.
5. Neighbour: clicking the card title (DOM click) went to `/resource/185062`, `h1:["Adobe Media Encoder"]`.
Note: focus was set with `.focus()` through evaluate_script before the real Enter key press.

## BUG-004: PASS
1. `/search?q=ffmpeg&tag=bogus`. `evaluate_script`: `hasBogu:false`, `hasBogus:true`, matches "Tag: bogus"; filter chip `Remove Tag: bogus`; facet `bogus, 0 results`. Screenshot `BUG-004/01-search-tag-bogus.png`: chip "Tag: bogus ×", "NO RESULTS / No resources match this combination", Tags list with "bogus 0" checked.
2. Reload: `hasBogu:false`, chip "Tag: bogus". Console: none. Network: `/api/resources?...search=ffmpeg&tags=bogus` 200.
3. Neighbour: `/search?q=ffmpeg&tag=ffmpeg` shows chip "Tag: FFmpeg" and 24 cards.
The page shows the exact slug rather than a separate invalid-tag message; the acceptance allows either.

## BUG-005: PASS
`/advanced`, default Explorer tab, which holds the 9 category cards (the cards link to `/category/*`).
- 1440×900: headings `h1:Advanced Features, h2:Explore More Features, h2:INDEXED, h2:EXPLORE, h2:SOURCE`; `skips:[]`. The 9 category cards' titles are `div` elements, so they add no headings. Screenshot `BUG-005/01-advanced-1440.png` looked at; snapshot `snapshot-advanced-1440.txt`.
- 390×844 touch, after reload: the same 5 headings, `skips:[]`, 9 category links, `scrollWidth` 390 (no horizontal scroll). Screenshot `02-advanced-390.png` looked at. Console: none.
- Neighbour: `?tab=export` (BUG-009) loads and its tab is selected.

## BUG-006: PASS, with a caveat
1. Baseline `/search?q=ffmpeg&sort=bogus`: control text "Invalid sort", "Unsupported sort: bogus", `[role=alert]` "INVALID FILTERS … sort must be one of: relevance, name-asc, name-desc, newest, oldest … Clear invalid filters".
2. `/category/encoding-codecs?sort=bogus`: the app rewrites the URL to `?sortBy=bogus`. A filter chip `button.search-filter-chip` reads "Unsupported sort: bogus" (aria-label "Remove Unsupported sort: bogus") with "Clear all" beside it, visible and hit-testable. It sits below the subcategory grid, at y≈944 on a 900px viewport, so the first screen (`BUG-006/01-category-sort-bogus.png`) does not show it; scrolled into view it is in `02-category-sort-chip-scrolled.png`, which I looked at. The list falls back to the default order (643 resources).
3. Reload: the chip is still present. Console: none. Network: `/api/resources?...category=encoding-codecs` 200.
Caveat: unlike search, there is no `role=alert`, no "must be one of" text and no "Invalid sort" label in a sort control. Feedback is present and exact, but weaker than search and not announced to assistive tech. I count it as the acceptance ("useful invalid-sort feedback") being met; the owner may judge it thinner than "like search does".

## BUG-007: PASS
`.home-resource-tags` on `/` (4 groups, featured items):
- 390×844: all 4 have `role="group"` and aria-label "Tags for OBS Studio", "Tags for FFmpeg Encoding Course", "Tags for Secure Reliable Transport (SRT) Protocol Specification", "Tags for AV1 Video Codec". `bad` (label without role) = 0.
- 1440×900 after reload: the same 4, `bad:0`. Two of the groups (OBS Studio, FFmpeg Encoding Course) have 0 children and no height at 1440 (they carry a label and role but no tags).
- Other aria-label-without-role elements on the page: `home-kind-strip` "Content types in this index" and `home-stat-strip` "Catalog statistics". They are not tag groups, so out of scope here, but they have the same shape.
- Screenshot `BUG-007/01-home-390.png` looked at. Console: none. Network: `/` and `/api/config` 200.

## BUG-008: PASS
`/settings` as a guest: the Home layout control renders for guests, so no admin context was needed and nothing was saved.
- 1440×900: `radiogroup "Home layout"`; radios `aria-labelledby=home-layout-index-label` name "Index" `aria-checked=true`, and `home-layout-curated-label` name "Curated" `aria-checked=false`. Snapshot `snapshot-settings-1440.txt`: `radio "Index" checked`, `radio "Curated"`. Screenshot `01-settings-1440.png` taken.
- 390×844 touch, after reload: the same names and states; snapshot `snapshot-settings-390.txt` (`radiogroup "Home layout"`, `radio "Index" checked`, `radio "Curated"`). Screenshot `02-settings-390.png` looked at: Index selected, Curated empty. Console: none.
- The radio buttons render as 16×16 circles with the labelled card beside them.

## BUG-009: PASS
`/advanced?tab=export`, 1440×900. Active tab "Export".
- 13 checkboxes, 0 unnamed, all `checked:true`: Include descriptions, Include tags, Include categories, Group by category, then the 9 category names with counts (Community & Events (135) … Standards & Industry (358)).
- 6 format controls: Markdown (`aria-pressed=true`), JSON, CSV, PDF, HTML, YAML (`aria-pressed=false`), inside `group "Export format"`. They use pressed semantics rather than radio.
- Reload: still 13 checkboxes, 0 unnamed, the same pressed states. Screenshot `BUG-009/01-export-1440.png` looked at. Console: none.
- Nothing was exported.

## BUG-010: PASS
- `/resource/185834` at 768×1024 `mobile,touch`: the only breadcrumb nav is `nav[aria-label=Breadcrumb][data-testid=page-breadcrumb].sr-only`, 1×1. Inside it: Home link 39.2×24 and "Show 2 hidden breadcrumb levels" button 24×24 (both exactly meet 24×24, though `elementFromPoint` there does not return them). That nav is not a target and no other breadcrumb renders on this page at this width. The visible related controls, the category and subcategory badges, measure 207.4×44 and 173.8×44, and `elementFromPoint` returns each. Screenshot `BUG-010/01-resource-768.png` shows a Back button and the badges, with no visible breadcrumb.
- Category breadcrumb page at 375×812 `mobile,touch`: `/subcategory/live-streaming-servers`: visible `nav.taxonomy-breadcrumbs`, Home 32×44 and "Infrastructure & Delivery" 200×44, both hit-test correctly. `/subcategory/codecs` (after reload): Home 32×44, "Encoding & Codecs" 136×44. Screenshot `02-subcategory-375.png` looked at. The "Show hidden breadcrumb levels" disclosure does not appear on these two-level pages.
- /resource/185834 at 375×812: again only the sr-only nav (Home 39.2×24); badges 44px.
- Console: none; network all 200 or 304.
Gap: I did not find a page that shows the visible ellipsis disclosure at these widths, so the 24×24 check of that disclosure is only the sr-only copy (24×24).

## Neighbouring journeys (regression watchlist)
`/bookmarks` signed in (BUG-001); card title to `/resource/185062` (BUG-003); valid tag search (BUG-004); `?tab=export` (BUG-005); `?sort=bogus` on search (BUG-006). All behaved.

## Not driven
Link-health scan, enrichment, research, GitHub sync, backups, approvals, edits and any other /admin action. The BUG-003 title click and the focus step before Enter were done by script (DOM `click()` and `.focus()`), not by pointer.

## Cleanup
Restored 1440×900, no touch emulation, on my last page before closing it. All pages I opened are closed. The owner's two tabs remain: `Admin — Awesome Video (https://awesome.video/admin#enrichment)` and the GitHub tab.
