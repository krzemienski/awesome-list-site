# c17r-pub-pc — ux-public-core C6-PC-001..066 + C17-PC-NEW, guest (signed out), https://awesome.video
Lane: c17r-pub-pc | Rev at start: bdb94c43 (bdb94c4320359d8bbe47b684855bc90cf83f9399) | Start: 2026-11-03
Browser: plugin_claude-bridge chrome-devtools, isolatedContext c17r-pub-pc. Evidence: reports/prod-audit-2026-10-29/cycle-17/evidence/c17r-pub-pc/.
Skipped (final 3-width verdict elsewhere): C6-PC-034, 035, 036.

| ID | 1440 | 820 | 390 | Verdict (rev bdb94c43) | method + evidence |
|---|---|---|---|---|---|

## 1440 pass notes (rows move into the table once 820 and 390 are driven; rev bdb94c43)
- 028 PASS@1440: / searchbox "hls"+Enter -> /search?q=hls; blank click Search -> /search (h1 Search, focus in "Search resources").
- 029 PASS@1440: click kind chip Tools -> /?kind=tools, aria-pressed true, "INDEX · 1,978 OF 4,102"; click again -> /.
- 030 PASS@1440: /?tags=SRT&kind=tools -> "Filter by Tag" popover (Search 1,626 tags), typed hls -> 4 results, Apply hls -> tags=SRT,hls (41 entries), Escape closes; Sort combobox options Default/Name A-Z/Z-A/Most/Fewest, Z-A -> sort=name-desc, h3 order reversed; chip Remove hls -> tags=SRT; Clear -> chips 0 (kind+sort kept: Clear clears tags only).
- Shell 1440: primary nav Browse/Submit/About/Docs hit-tested (h24, elementFromPoint ok); footer links read (attrs); Ctrl+K opens palette (groups Jump to, Pages; 14 items), second Ctrl+K closes it. sw==iw 1440.
- 021/023/024 PASS@1440 (palette): Ctrl+K open/toggle-close, "ffmpeg" -> "452 matches — showing top 15", View all -> /search?q=ffmpeg (item click via DOM, cmdk is not Radix), Recent searches item re-runs query, Clear removes recents (reopen shows Jump to/Pages only).
- 006 PASS@1440: account menu = "Your account", Sign in, Theme Settings (menuitem h44); Theme Settings -> /settings/theme. NOTE: spec lists "Saved resources" in guest menu; not present at 1440 (Saved served by sidebar More navigation? no bookmarks link found in DOM on /). Re-check at 390 before verdict.
- 008-011 PASS@1440: More navigation lists Submit Resource, Learning Journeys, Advanced, Theme, Home dashboard, About; category expands (All in Media Tools -> /category/media-tools, 17 subcats, Uncategorized -> ?filter=general), nested "Expand 2 nested groups in Ads & QoE" -> /sub-subcategory/advertising hit-tested h44.
- 039/043 PASS@1440 on /sub-subcategory/advertising: Filters & view, search ?search=scte "10 of 28 resources match", views ?view=list / ?view=compact / grid radios.
- 041/042/044/045 PASS@1440 on /category/media-tools: kind select ?kind=tools (472), tag facet Subtitle -> ?tags=subtitle chip, Clear all -> "", page jump input Enter -> ?page=3, Prev/Next hrefs ?page=2/4. (Subtitle facet button off-screen until scrolled: not a defect.)
- (rev note: prod moved bdb94c43 -> 914076ae at ~1440 resource-page step; later notes are 914076ae)
- 051-059 partial@1440 /resource/190746: Back, taxonomy chips (Media Tools/Ads & QoE/Advertising), Favorite -> toast "Sign in to favorite" (no write), Suggest Edit -> toast "Sign in to suggest edits", Report broken link -> toast "Sign in to report a broken link" (guest cannot reach the note form: 058 note/cancel/submit UNVERIFIED, needs account), Add/Remove bookmark -> localStorage guest-bookmarks-v1 only (no server write; removed again, value "[]"), Share button present (clipboard/native sheet not driven), More like this + "More in Advertising" + "View all in Media Tools" links. Evidence PC-058-1440-report.png.
- 066@1440 /bookmarks empty: h1 "Nothing saved on this device", Explore resources, Sign in. Save-then-list path not driven yet.
- 063@1440 /no-such-page-xyz: h1 "Page Not Found", links Home, Browse all categories (/categories), Go home (/); no suggestion link rendered for a nonsense slug.

## Table rows (1440 cells driven on bdb94c43; 820/390 cells on 914076ae unless noted)
| C6-PC-003 | n/a (Toggle sidebar not rendered; persistent sidebar + "Collapse sidebar" serve it) | PASS | UNVERIFIED (390 drawer opens 335x844 and closes via search submit; Escape/backdrop/link not driven) | PARTIAL (rev 914076ae) | 820: real click Toggle sidebar (44x44) -> dialog 340x1180; real Escape closes + focus returns to toggle; backdrop div.av-sidebar-drawer-overlay click closes; drawer About link (h44, elementFromPoint ok) -> /about and drawer closed. |
| C6-PC-004 | PARTIAL (Ctrl+K opens, 2nd Ctrl+K closes; header button not clicked) | PASS ("/" real key, input focused, 640x897) | PASS ("/" real key, input focused, fits 350x641) | PARTIAL (button click not driven) | Ctrl/Cmd+K is keyboard-only so not applicable at touch widths. |
| C6-PC-006 | PASS | UNVERIFIED (not driven) | PASS | PARTIAL (rev 914076ae) | Menu "Your account": Sign in, Theme Settings (-> /settings/theme), h44 at 1440/390. "Saved resources, N on this device" appears only after a guest save (client/src/components/layout/new/AppHeader.tsx:151 `!user && guestSavedCount > 0`), verified at 390: after bookmarking 190746 the item appears and routes to /bookmarks. Not a bug. |
| C6-PC-008 | PASS (More navigation: Submit Resource, Learning Journeys, Advanced, Theme, Home dashboard, About) | UNVERIFIED (links listed in drawer, not clicked) | UNVERIFIED (links listed h44, not clicked) | PARTIAL | /advanced and /journeys not opened this lane. |
| C6-PC-009 | PASS (expand Media Tools -> "All in Media Tools" /category/media-tools + 17 subcats) | UNVERIFIED | UNVERIFIED | PARTIAL | |
| C6-PC-010 | PASS ("Expand 2 nested groups in Ads & QoE" aria-expanded true, h44) | UNVERIFIED | UNVERIFIED | PARTIAL | |
| C6-PC-011 | PASS (sub-subcategory link /sub-subcategory/advertising h44 hit-tested, lands h1 Advertising; Uncategorized link href /category/media-tools?filter=general) | UNVERIFIED | UNVERIFIED | PARTIAL | Uncategorized link not clicked. |
| C6-PC-013 | n/a (mobile drawer only) | UNVERIFIED (drawer lists Home/Browse/Submit/About, submit not driven) | PASS | PARTIAL (820 submit) | 390: drawer 335x844, searchbox type "dash"+Enter -> /search?q=dash and drawer closes; Home/Browse/Submit/About/Learning Journeys/Advanced/Theme all h44; no Admin link for guest. |
| C6-PC-021 | PASS (Ctrl+K toggle close, Escape close) | PASS (Escape closes; selecting a result closes and navigates) | UNVERIFIED (Escape only) | PARTIAL | close button measured 44x44 at 820. |
| C6-PC-023 | PASS ("ffmpeg" -> "452 matches — showing top 15", View all -> /search?q=ffmpeg) | PASS ("hls" -> "413 matches", row h52, first result -> /resource/185515) | UNVERIFIED (palette opens/fits only) | PARTIAL | |
| C6-PC-024 | PASS (recent "ffmpeg" re-runs query; Clear empties recents) | UNVERIFIED | UNVERIFIED | PARTIAL | After Clear the dialog briefly showed a "Resources" group with empty input; reopened it was clean (Jump to/Pages only). Transient, not filed. |
| C6-PC-028 | PASS (Enter -> /search?q=hls; blank Search -> /search, focus in field) | UNVERIFIED (box 402x44 measured, submit not driven) | UNVERIFIED (box 236x48 measured, submit not driven) | PARTIAL | |
| C6-PC-029 | PASS (chip -> ?kind=tools aria-pressed, 1,978 of 4,102; click again clears) | UNVERIFIED (chips 44px, pressed state read from URL load) | UNVERIFIED (chips 44px) | PARTIAL | |
| C6-PC-030 | PASS | PASS (popover 320x463 inside viewport, Search tags, Apply hls -> tags=SRT,hls, sort Z-A -> sort=name-desc, Remove hls chip, Clear -> chips 0; all targets 44) | UNVERIFIED (not driven) | PARTIAL | 1440: also Escape closes popover; Clear removes tags only, keeps kind+sort. |
| C6-PC-039 | PASS (Filters & view toggle, search ?search=scte "10 of 28 resources match" on /sub-subcategory/advertising) | UNVERIFIED | UNVERIFIED | PARTIAL | |
| C6-PC-041 | PASS (kind select ?kind=tools, 472; sort combobox present) | UNVERIFIED | UNVERIFIED | PARTIAL | default/A-Z/Z-A sort not clicked on taxonomy page. |
| C6-PC-042 | PASS (tag facet "Subtitle, 21" -> ?tags=subtitle + chip; Clear all -> no params; hit-test ok once scrolled into view) | UNVERIFIED | UNVERIFIED | PARTIAL | provider/format/skill facets not present on this category (tags only). |
| C6-PC-043 | PASS (Grid/List/Compact radios -> ?view=list / ?view=compact / grid) | UNVERIFIED | UNVERIFIED | PARTIAL | |
| C6-PC-044 | PASS (chip remove + Clear all) | UNVERIFIED | UNVERIFIED | PARTIAL | fuzzy suggestion / invalid filter not driven. |
| C6-PC-045 | PASS (page input Enter -> ?page=3; Previous ?page=2 / Next ?page=4; 32 pages) | UNVERIFIED | UNVERIFIED | PARTIAL | |
| C6-PC-054 | PASS (guest Favorite -> toast "Sign in to favorite", no request) | UNVERIFIED | UNVERIFIED (button present h44) | PARTIAL | |
| C6-PC-055 | PASS (guest Add bookmark -> localStorage guest-bookmarks-v1 only, no network write; remove restores "[]") | UNVERIFIED | PASS (save, menu "Saved resources, 1", /bookmarks lists it) | PARTIAL | Server bookmark path (notes/collections/Undo) needs an account: UNVERIFIED. |
| C6-PC-057 | PASS (guest Suggest Edit -> auth wall toast "Sign in to suggest edits") | UNVERIFIED | UNVERIFIED | PARTIAL | edit form needs account. |
| C6-PC-058 | PARTIAL (guest click -> toast "Sign in to report a broken link"; note/cancel/submit form not reachable as guest) | UNVERIFIED | UNVERIFIED | PARTIAL | Screenshot PC-058-1440-report.png. Spec lists optional note/cancel/submit: guest sees sign-in wall only, confirm intended. |
| C6-PC-063 | PASS (/no-such-page-xyz: h1 "Page Not Found", Home, Browse all categories /categories, Go home /) | UNVERIFIED | UNVERIFIED | PARTIAL | No "suggestion" link for a nonsense slug; near-miss slug not tried. |
| C6-PC-066 | PASS (empty: h1 "Nothing saved on this device", Explore resources, Sign in) | UNVERIFIED | PASS (saved list: h1 "Saved, for now.", "1 resource is saved in this browser only", Create free account, card actions h44, sw==iw 390) | PARTIAL | Failed/offline load and upgrade-to-account not driven. NOTE: once at 390, menu click -> /bookmarks hung evaluate_script 120s and localStorage was then empty; two reruns (menu route and full load) did not reproduce. Treated as page-context stall, not filed. |

## Run end (lane stopped early to stay inside budget)
Revisions read during run: bdb94c43 (start, 1440 pass) -> 914076ae (820 pass, most 390) -> 24b7bf95 (at table write). Rows above are PARTIAL: no row has all three cells final.
No FAILs found. Observations only: (a) 058 guest sees sign-in toast, not the note form; (b) 066 one 120s evaluate_script stall at 390 /bookmarks, not reproduced in two reruns.
Not driven at all: 001 002 005 007(member only) 012 014 015 016 017 018 019 020 022 025 026 027 031 032 033 037 038 040 046 047 048 049 050 051 052 053 056 059 060 061 062 064 065 C17-PC-NEW. Skipped (done elsewhere): 034 035 036.
Evidence: snapshots + PC-058-1440-report.png under evidence/c17r-pub-pc/. Guest localStorage bookmark (id 190746) was added and removed in my isolated context only; no production writes.
