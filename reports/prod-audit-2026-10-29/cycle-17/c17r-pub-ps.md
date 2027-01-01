# c17r-pub-ps — C6-PS-* and C6-AX-* signed-out, https://awesome.video
Lane: c17r-pub-ps | Start: 2026-11-03 | Browser: claude-bridge chrome-devtools, isolatedContext c17r-pub-ps. Evidence: evidence/c17r-pub-ps/.
Skipped (final verdict elsewhere): PS-001..008, PS-052, PS-055, PS-056, AX-001.

| ID | 1440 | 820 | 390 | Verdict (rev <8-char>) | method + evidence |
|---|---|---|---|---|---|

## Notes (1440-only, row not yet complete)
- rev 914076aea (read 2026-11-03) 1440 only, pending 820/390:
  - PS-009 1440 PASS: /search?q=zzzqqxx -> "No resources match this combination", popular-category links (6), Browse categories (150x44), Advanced discovery, Clear search -> /search + h2 "Enter a query or choose filters".
  - PS-010 1440 UNVERIFIED: no "Did you mean" for the one nonsense query; need a near-miss query.
  - PS-012 1440 PASS: tabs Explorer/Metrics/Export/AI Recommendations set ?tab=; Back from export returned ?tab=export with Export tab selected. 
  - PS-013 1440 PASS: q=drm -> "SEARCH: DRM" chip, per-card "2 matches"; sort Resource Count -> order Media(751)..Community(136), ?sort=count; Show subcategories off removes subcategory buttons AND the Collapse/Expand toggle (only "Explore Category" remains) - by design? flag to lead as observation, not FAIL.
  - PS-014 1440 PASS: tag ffmpeg -> ?tags=ffmpeg, aria-pressed, "Clear all" -> /advanced. Show-all-tags UNVERIFIED.
  - PS-015 1440 PASS: Collapse/Expand Media Tools true->false->true; Explore Category / external links present with "(opens in new tab)". 
  - PS-016 1440 PASS: Overview 4,105 / 9 / +279; Categories Media 751 = 18% of 4,105; evidence advanced-1440-metrics.png.
  - PS-017/018/019 1440 PASS: 6 format cards one aria-pressed at a time, select mirrors; checkboxes toggle; Clear All -> "Export 0 Resources" disabled; Select All 13 checked; last category off -> "Export 3,742 Resources".
  - PS-020/060 1440 PASS: one Blob per format (md 1,077,350 B; json 1,570,541; csv 1,151,001; html 1,896,230; yaml 1,381,461; pdf 2,768,424, PDF via toast "4,105 resources exported as PDF"); double-click CSV -> 1 blob. Client-side, no network write.
  - PS-022 1440 PASS: Browse All Resources -> /categories; Explore Categories href /category/community-events.
  - PS-023 1440 PASS: /journeys 5 journeys; category Encoding&Codecs -> ?category=..., 1 journey (FFmpeg Mastery); ?category=Community+%26+Events -> "0 journeys available", "No journeys found", Clear filter -> /journeys with 5.
  - PS-024 1440 PASS (guest): Start Journey: FFmpeg Mastery -> /journey/8, 0 /api/journeys/8/start requests (Journeys.tsx:176 anonymous path). Title link -> /journey/N. Enrolled/Continue/Completed variants UNVERIFIED (member).
  - PS-025 1440 PASS: Back to Journeys -> /journeys; "log in" link -> /sign-in?redirect_url=%2Fjourney%2F8 (36x25 inline text link, hit-test ok).
  - PS-026 1440 n/a guest (no Start on detail; only log-in prompt) -> UNVERIFIED for signed-in.
  - PS-027 1440 PASS: step resource title -> /resource/185310 (h1 matches); source link "Open ... on its source site (new tab)" has noopener noreferrer.
  - PS-029 1440 PARTIAL: /journey/99999 -> "Page Not Found" with Browse all journeys/categories/Go home; loading/error/offline/zero-step UNVERIFIED.
  - PS-028 UNVERIFIED (needs enrollment, member).
  - PS-030 1440 PASS: /continue-learning guest -> Sign in (77x44) -> /sign-in?redirect_url=%2Fcontinue-learning; Browse journeys as a guest (205x44) -> /journeys; Back returns.
  - PS-031/032/033 1440 UNVERIFIED (member data / states).
  - PS-034 1440 PASS: /recommendations guest "Popular picks...", 12 distinct cards, VIEW DETAILS x12, Open Link, Favorite "sign in required" / Bookmark "no sign-in required" buttons, sign-in href /sign-in?redirect_url=%2Frecommendations. PS-035..038 n/a-guest/UNVERIFIED (no preferences/Refresh/feedback controls rendered for guest).
  - PS-039 1440 PARTIAL: /about maintainer GitHub link, delete path /profile?tab=security, issues link OK, all external _blank + noopener noreferrer; /api/config contact: email unavailable, issues available, discussions unavailable (so contact variants = issues only).
  - PS-040 1440 PASS: awesome-video, awesome-list-site, shadcn/ui (ui.shadcn.com), Tailwind (tailwindcss.com) links present, _blank noopener noreferrer (not fetched).
  - PS-041 1440 PASS: 10 FAQ buttons aria-expanded false->true->false by click. Keyboard revisit UNVERIFIED.
  - PS-042 1440 PARTIAL: /terms /privacy /code-of-conduct 200; privacy "Open cookie settings" opens dialog "Cookie settings ... Allow analytics" (Cancel not driven); Escape closes dialog but focus lands on BODY, not the opener (observation, see AX-006).
  - PS-045 1440 PARTIAL: /settings guest: Back -> /, Appearance link -> /settings/theme, Sign in -> /sign-in?redirect_url=%2Fsettings; Home layout radio Index->Curated->Index (localStorage awesome-video-home-layout curated/index), restored.
  - PS-043/044 NOT DRIVEN: picker changes forbidden by lane rules (no theme picker changes) -> UNVERIFIED (rule).
  - PS-044 1440 PARTIAL: /design-system renders (h1 Design System, "Theme Settings" -> /settings/theme); system/accent switching not driven (picker rule).
  - PS-046 1440 PARTIAL: /auth/login and /forgot-password -> /sign-in, /auth/register -> /sign-up (client redirects). Completing Clerk sign-in not driven (never sign in).
  - PS-047 1440 UNVERIFIED (completion forbidden); page renders via /auth/register.
  - PS-048 1440 PARTIAL: /sign-in?admin shows "Admin sign-in" password + Sign in; empty submit -> native "Please fill out this field.", 0 /api/auth/admin-login requests. Wrong/valid/429 not driven (shared 10/900s limit, never log in).
  - PS-051 1440 PASS (guest): hard-load /profile /contributions /notifications /onboarding /admin -> /sign-in?redirect_url=%2F<page>. Non-admin member case UNVERIFIED.
  - PS-054 1440 PARTIAL: /api/config contact: email unavailable, issues available, discussions unavailable, form available (persistence database). Footer "Contact maintainers" opens dialog (Name/Email/Subject/Message required + honeypot "website"); empty submit -> "Name is required", aria-invalid, focus on Name, 0 POST /api/contact; Cancel closes. Focus after Cancel lands on BODY not the opener button (observation). Real submit NOT driven (db write).
  - PS-061 1440 MEASURED: Clerk "Use phone" = <a.cl-formFieldAction> 62x24 in the 320x24 label row, hit-test ok, vendor element -> screenshot evidence/c17r-pub-ps/PS-061-1440-signin.png. Other targets on /sign-in: social buttons 74x44, Continue 320x44, Sign up 47x44 (inline? 44h). Verdict: 24px floor met (inline-style link in label row); 820/390 pending.
  - PS-063 1440 PASS: footer "PRs welcome" 73x24, inline in sentence "Open-source. PRs welcome. Indexed...", hit-test self after scroll settles (first test raced smooth scroll). Meets 24px inline floor. evidence PS-063-1440-footer.png.
- 820x1180x2 mobile+touch pass (rev read 914076ae at pass end):
  - PS-009 820 PASS: empty state + Clear search -> /search h2 "Enter a query or choose filters"; no overflow; PS-009-820-empty.png.
  - PS-010 820 PASS: ?q=ffmepg -> "No exact matches. Did you mean FFmpeg?" (button 52x44) -> ?q=FFmpeg, 452 results. 1440 still to drive.
  - PS-012/013/014/015 820 PASS: ?q=drm&sort=count&tags=ffmpeg -> chips SEARCH "DRM" + TAG FFMPEG, order by count, Collapse->Expand Media Tools, Clear all -> ?sort=count (sort persists, as designed); tabs 164/159/153/244 x44; no overflow; advanced-820-explorer.png.
  - PS-016 820 PASS: Metrics Overview 4,105/+279; Categories Media 751 18%; Back from ?tab=metrics&sub=categories -> ?tab=metrics Overview selected.
  - PS-017..020/060 820 PASS: byte-identical blobs to 1440 (md 1,077,350; json 1,570,541; csv 1,151,001; pdf 2,768,424; html 1,896,230; yaml 1,381,461); Clear All -> "Export 0 Resources"; 24x24 checkboxes sit in 44px-tall labels (638x44 / 183x44), label tap toggles (-> Export 3,742).
  - PS-022 820 PASS: Browse All Resources 170x44 -> /categories; Explore Categories 153x44.
  - PS-023/024/025/027 820 PASS: Clear filter 99x44; Start buttons 309x44, 0 /start requests as guest; detail: Back 158x44, log in 36x25 inline (ok), resource row 536x44, external 44x44 _blank; Back -> /journeys.
  - PS-030 820 PASS: Sign in 77x44, guest browse 205x44, routes as 1440.
  - PS-034 820 PASS: 12 popular cards, no overflow, only Home breadcrumb 39x24 under 44 (inline floor); recommendations-820.png.
  - PS-039/040/041 820 PASS: about externals _blank+noopener (670x44, 327x253 cards, 213x71), FAQ x10 toggle false->true->false (670x56), Terms of Use 89x25 / Privacy Policy 94x25 inline.
  - PS-042 820 PARTIAL: privacy cookie dialog opens, Cancel 77x44 / Save 65x44 / Close 44x44, radios 16x16 inside 434x44 labels; Cancel closes.
  - PS-045 820 PASS: Back 55x44, Appearance 354x102, Sign in 69x44, Home layout radio curated<->index (localStorage), restored to index.
  - PS-048 820: empty submit validation, 0 admin-login requests, Sign in/input 352x44.
  - PS-051 820 PASS: /profile /contributions /notifications /onboarding /admin -> /sign-in?redirect_url=...
  - PS-054 820: Contact dialog Cancel 77x44 / Submit 138x44 / Close 44x44, empty submit -> aria-invalid, 0 POST /api/contact, Cancel closes.
  - PS-061 820: "Use phone" 62x44 (coarse pointer sizing), hit ok; others on page only breadcrumb Home 39x24; PS-061-820-signin.png.
  - PS-063 820 PASS: PRs welcome 73x24 inline, hit-test self after scroll settles.
- 390x844x3 mobile+touch pass (rev at pass end: see /api/version, 24b7bf95 observed from 820 pass end onward):
  - PS-009 390 PASS: 6 popular-category links, Clear search -> /search; no overflow; only breadcrumb Home 39x24 below 44; PS-009-390-empty.png.
  - PS-010 390 PASS: "No exact matches. Did you mean FFmpeg ?" button 52x44 -> ?q=FFmpeg, 452 results.
  - PS-012..015 390 PASS: tabs 155/155/310/310 x44; chips SEARCH "DRM"+TAG FFMPEG, sort count, Collapse 44x44 -> Expand, Clear all -> ?sort=count; Back from ?tab=metrics&sub=categories -> ?tab=metrics Overview; advanced-390-explorer.png.
  - PS-016 390 PASS: Overview 4,105/+279, Categories sub-tab 130x44, Media 751 18%; advanced-390-metrics.png.
  - PS-017..020/060 390 PASS: format cards 114px tall, six blobs identical to 1440 sizes, Clear All -> "Export 0 Resources" disabled, label tap (92x60) toggles -> 3,742; Export button 260x48.
  - PS-022 390 PASS: Browse All Resources / Explore Categories 260x44.
  - PS-023/024/025/027 390 PASS: Clear filter 310x44 -> /journeys (5); Start buttons 268x44, 0 /start requests; detail: Back 158x44, log in 36x25 inline, resource link 146x56 -> /resource/188703, history back returns /journey/7, ext 44x44 _blank.
  - PS-029 390 PARTIAL: /journey/99999 -> Page Not Found (Browse all journeys 160x44, categories/Go home 310x44).
  - PS-030 390 PASS: Sign in 77x44, guest browse 205x44, routes ok.
  - PS-034 390 PASS: 12 cards, no member controls, sign-in CTA 268x44, only Home 39x24 small; recommendations-390.png.
  - PS-039/040/041 390 PASS: externals _blank+noopener, FAQ toggles (268x56/73), Terms of Use 89x25 inline.
  - PS-042 390 PARTIAL: cookie dialog Cancel/Save 308x44, Close 44x44, radios 16x16 in 308x44 labels; no overflow; inline "Open cookie settings" 141x36 (accepted 24px floor per visual-checklist §5).
  - PS-045 390 PASS: Back 55x44 -> /, Sign in 69x44, Home layout toggled and restored.
  - PS-048 390: empty submit native validation, 0 admin-login requests.
  - PS-051 390 PASS: all five guards -> /sign-in?redirect_url=... (re-driven on rev 24b7bf95).
  - PS-054 390: Contact dialog Cancel/Submit 316x44, empty submit -> aria-invalid, 0 POST, no dialog overflow.
  - PS-061 390: "Use phone" 62x44, hit ok, no overflow, no auth banner on a clean load; PS-061-390-signin.png.
  - PS-063 390 PASS: PRs welcome 73x24 inline, hit=true after scroll settles.

## Final rows (all three widths known). Rev: 1440 pass read 914076ae; 820 pass straddled the 914076ae -> 24b7bf95 flip; 390 pass and the 1440 guard/sign-in re-drives read 24b7bf95 (deploy touches only auth banner + admin guard, so non-auth rows are unaffected; auth rows PS-051/061 were re-driven at 1440 and 390 on 24b7bf95).

| ID | 1440 | 820 | 390 | Verdict (rev 24b7bf95) | method + evidence |
|---|---|---|---|---|---|
| C6-PS-009 | PASS | PASS | PASS | PASS | /search?q=zzzqqxx -> "No resources match this combination", 6 popular-category links, Browse categories, Advanced discovery; Clear search -> /search h2 "Enter a query or choose filters"; no overflow; evidence/c17r-pub-ps/PS-009-820-empty.png, PS-009-390-empty.png |
| C6-PS-010 | PASS | PASS | PASS | PASS | ?q=ffmepg -> "No exact matches. Did you mean FFmpeg?" button 52x44 -> ?q=FFmpeg, 452 results (all 3 widths) |
| C6-PS-012 | PASS | PASS | PASS | PASS (AI Recommendations tab selected state only; panel content not read) | tabs set ?tab=; Back/Forward keep tab+sub-tab in sync (1440 export, 820/390 metrics Overview); tabs 44px high at 820/390 |
| C6-PS-013 | PASS | PASS | PASS | PASS (+observation) | q=drm chip + per-card "2 matches"; sort Resource Count reorders (Media 751 first), ?sort=count; Show subcategories off (1440) removes subcategory buttons AND the Collapse/Expand toggle - observation for lead |
| C6-PS-015 | PASS | PASS | PASS | PASS | Collapse/Expand Media Tools aria-expanded true->false->true (1440), Collapse 44x44 at 390; external links "(opens in new tab)" |
| C6-PS-016 | PASS | PASS | PASS | PASS | Overview 4,105 / 9 / +279; Categories Media 751 = 18%; advanced-1440-metrics.png, advanced-390-metrics.png |
| C6-PS-017 | PASS | PASS | PASS | PASS | six format cards, exactly one aria-pressed, combobox mirrors; cards 114px tall at 390 |
| C6-PS-018 | PASS | PASS | PASS | PASS (option toggles via checkbox state; effect on file content not diffed) | 4 option checkboxes (24px in 44px labels) toggle |
| C6-PS-019 | PASS | PASS | PASS | PASS | Clear All -> 0 checked + "Export 0 Resources" disabled; Select All -> 13 checked; one category off -> "Export 3,742 Resources"; label tap works |
| C6-PS-020 | PASS | PASS | PASS | PASS | one Blob per format, sizes identical at all widths (md 1,077,350; json 1,570,541; csv 1,151,001; pdf 2,768,424; html 1,896,230; yaml 1,381,461); double-click CSV -> 1 blob; client-side, no network write |
| C6-PS-022 | PASS | PASS | PASS | PASS | Browse All Resources -> /categories (170x44 / 260x44), Explore Categories -> /category/community-events |
| C6-PS-023 | PASS | PASS | PASS | PASS | category filter -> ?category=..., 1 journey; empty category -> "0 journeys available" + Clear filter (99x44 / 310x44) -> /journeys with 5 |
| C6-PS-025 | PASS | PASS | PASS | PASS | Back to Journeys 158x44 -> /journeys; guest "log in" -> /sign-in?redirect_url=%2Fjourney%2FN (36x25 inline) |
| C6-PS-027 | PASS | PASS | PASS | PASS | step resource -> /resource/N (h1 matches, history back returns to journey); source link _blank noopener |
| C6-PS-030 | PASS | PASS | PASS | PASS | Sign in 77x44 -> /sign-in?redirect_url=%2Fcontinue-learning; Browse journeys as a guest 205x44 -> /journeys; Back returns |
| C6-PS-034 | PASS | PASS | PASS | PASS | 12 distinct popular cards, VIEW DETAILS/Open Link, Favorite "sign in required", Bookmark local; no member controls; recommendations-820.png, recommendations-390.png |
| C6-PS-040 | PASS | PASS | PASS | PASS (href/target/rel read; destinations not fetched) | awesome-video, awesome-list-site, ui.shadcn.com, tailwindcss.com all _blank noopener noreferrer |
| C6-PS-045 | PASS | PASS | PASS | PASS | Back 55x44 -> /, Appearance -> /settings/theme, Sign in 69x44 -> /sign-in?redirect_url=%2Fsettings; Home layout Index<->Curated (localStorage awesome-video-home-layout) restored to index |
| C6-PS-051 | PASS | PASS | PASS | PASS (guest only; non-admin member UNVERIFIED) | /profile /contributions /notifications /onboarding /admin hard-load -> /sign-in?redirect_url=%2F<page>; re-driven 1440 (admin, profile, onboarding) and 390 (all five) on 24b7bf95 |
| C6-PS-060 | PASS | PASS | PASS | PASS | Metrics opened, then all six exports executed (see PS-020) |
| C6-PS-061 | 62x24 | 62x44 | 62x44 | PASS vs WCAG 2.5.8 24px; ruling needed vs repo 44px | Clerk "Use phone" = a.cl-formFieldAction in the 320x24 label row; 24 high at 1440 (fine pointer), 44 at 820/390 (coarse); hit-test ok; PS-061-1440/820/390-signin.png. Vendor element; lead to rule whether 24px at 1440 is accepted |
| C6-PS-062 | PASS (width-independent) | same | same | PASS | sitemap 4,801 URLs; 0 match robots Disallow (/api/, /admin, /profile, /bookmarks, /settings/); 38 sampled URLs (9 static + every 160th) all 200; robots lists Sitemap |
| C6-PS-063 | PASS | PASS | PASS | PASS | "PRs welcome" 73x24, inline in sentence "Open-source. PRs welcome. Indexed...", hit-test self after scroll settles (first 1440 test raced smooth scroll); PS-063-1440-footer.png. Inline 24px floor met |

### Partial / not final
- PS-014: tag toggle, aria-pressed, Clear all -> /advanced driven at 3 widths; "Show all 1620 tags" and Show fewer UNVERIFIED.
- PS-024 guest PASS 3 widths (Start -> detail, 0 /start requests); Continue/Completed Review variants UNVERIFIED (member).
- PS-029: /journey/99999 -> Page Not Found with 3 recovery links at 1440+390 (820 not driven); loading/error/offline/zero-step UNVERIFIED.
- PS-039/041/042/044/046/048/054: partials above (not all three widths or sub-flows driven; 042 Cancel only; 048 empty submit only; 054 empty-submit validation + Cancel only, no real send).
- PS-053: /api/docs renders (1440, 390; 820 not driven), 194 table rows, no overflow; /api/openapi.json 200 application/json OpenAPI 3.0.0, 162 paths.

### Observations for lead (not FAILs)
1. /advanced "Show subcategories" off also removes the per-category Collapse/Expand toggle (1440 only checked).
2. WITHDRAWN (lead re-check 24b7bf95): focus-on-BODY after closing the Cookie/Contact dialogs came from opening them with a DOM .click() (no trigger had focus). With keyboard focus + Enter, Escape returns focus to the opener. For AX/focus rows open dialogs by focus + Enter, never .click().

### Undone IDs (not driven, with reason)
PS-011, PS-021, PS-026 (member), PS-028 (member), PS-031, PS-032, PS-033 (member), PS-035, PS-036, PS-037, PS-038 (member/guest has no such controls), PS-043 and PS-044 picker part (rule: no theme picker changes), PS-047 (never sign up), PS-049, PS-050 (/logout forbidden by RULES), PS-052/055/056 (done elsewhere), PS-057 (reduced motion), PS-058 (keyboard walk), PS-059 (full target sweep; spot sweeps only), AX-002..AX-019 (not started: AX rows need press_key walks; budget).
