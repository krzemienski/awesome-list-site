# Production verify: deploy c9182d32

`/api/version` returned revision `c9182d324d21c6b294975bd49e66cc08b0b048be`. Browser: agent-browser at 390x844 with the owner session. Evidence directory: `.local/verify-evidence/rem1029/deploy-c9182d32/`, abbreviated EV below.

- **1. NEW-001/RS-38: PASS.** /admin#researcher at 390x844: 273 Review Discoveries URL links, every `getBoundingClientRect().height` = 44 (min 44, max 44), and each link wraps its text in `span.truncate`. EV: `01-researcher-discovery-links-390.png`.
- **2. LH-24: PASS, with one caveat.** /admin#linkhealth at 390x844: 27 URL links, all 44px tall. The ellipsis is real: `text-overflow: ellipsis`, and the span is clipped (e.g. scrollWidth 634 vs clientWidth 356) while the `<a>` itself does not overflow. Caveat: this page has a "Recent failures" table only. It has no section titled "Problem Links" (empty-state text appears when there are no problems), so the check covers the Recent failures links. EV: `02-linkhealth-390.png`.
- **3. NEW-002: PASS for 4 of 5, RM-02 reported as seen.**
  - Method: the CDP offline emulation (`agent-browser set offline on`) blocks page navigation, so I loaded /admin online, turned offline on (`navigator.onLine` = false), then switched to the never-loaded tab by changing the URL hash. Clicking the tab did not register. Each tab used a fresh reload.
  - Categories: PASS. Offline shows "Couldn't load categories" and "You're offline; this will load when your connection returns.", with no Retry and no "No … match"/"0 …" text. Back online the list loads (9 rows, "9 top-level domains"). EV: `03-offline-categories.png`, `03-online-categories.png`.
  - Subcategories: PASS. Same offline result. Back online it loads (24 rows, "99 second-level groupings"). EV: `03-offline-subcategories.png`, `03-online-subcategories.png`.
  - Sub-subcategories: PASS. Same offline result. Back online it loads (10 rows, "32 third-level groupings"). EV: `03-offline-sub-subcategories.png`, `03-online-sub-subcategories.png`.
  - Journeys: PASS. Same offline result. Back online the journey list loads. EV: `03-offline-journeys.png`, `03-online-journeys.png`.
  - Resources (RM-02): NOT FIXED. Offline, the tab panel shows only the loading skeleton: empty text, no "Couldn't load", no offline message, no Retry, and no "No … match"/"0 …" text. The skeleton stays up with no explanation. Back online it loads (25 rows, "Resources (25 of 3,827)"). EV: `03-offline-resources.png`, `03-online-resources.png`.
- **4. NEW-004: FAIL for hsl.**
  - hsl still suggests "dev Slack" at limit=3, and "2 SL" at limit 12, 24 and 100. It does not suggest hls or HLS.
  - The search now returns many HLS results (`total` went from 16 to 411; 86 of the first 100 titles contain "HLS"), but the first HLS-titled result is rank 11 and the first 10 are other titles.
  - The suggestion is computed from the titles on the returned page only, so it depends on the page size. hls never appears on the first page.
  - ffmpge, dahs, webtrc, gstreemer, hevcc, av11, ofbs and nginix: suggestions unchanged. Their title lists differ from the baseline only because the baseline printed 2 titles and this run requested 3 (one extra title each). kubernets is unchanged (fts mode, no suggestion).
  - srt: fts mode, no suggestion, 99 results (srt, srt-rs, OBS Studio SRT Support). str: fts mode, no suggestion, 1014 results. Neither query returns the "Streaming"/"String" prefix matches that the transposition bypass was meant to exclude, because they never enter fuzzy mode.
  - EV: `04-fuzzy-after.txt`, `04-hsl-detail.txt`.
- **5. Settings: PASS.** /settings snapshot: the card links are named "Appearance", "Account", "Security", "Bookmarks" and "Recommendations". Each card link name matches its heading. EV: `05-settings-390.png`.

## 143d0199

`/api/version` returned `143d01995c47da5cada295757fb2a947e7ea1236` (PR #155). Same method as above: load /admin online, go offline, switch to the never-loaded tab by URL hash, then back online. Evidence directory is `.local/verify-evidence/rem1029/deploy-c9182d32/`.

- **RM-02 Resources: PASS.** Offline: "Couldn't load resources" plus "You're offline; this will load when your connection returns.", no Retry button, no skeleton, no "No … match"/"0 …" text. Back online it loads (25 rows, "Resources (25 of 3,827)"). EV: `06-143d0199-offline-resources.png`, `06-143d0199-online-resources.png`.
- **Categories regression: PASS.** Offline: "Couldn't load categories" plus the offline sentence, no Retry, no skeleton. Back online it loads (9 rows, "9 top-level domains"). EV: `06-143d0199-offline-categories.png`, `06-143d0199-online-categories.png`.
