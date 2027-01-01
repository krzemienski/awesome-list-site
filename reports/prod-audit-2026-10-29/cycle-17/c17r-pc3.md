# c17r-pc3 — ux-public-core, guest (signed out), https://awesome.video
Lane: c17r-pc3 | Rev: ed141243 | Browser: agent-browser sessions c17r-pc3-1440/-820/-390 | Evidence: e2e-evidence/c17/c17r-pc3/
Status: FINAL (budget). 0 FAIL. Only 1440 driven so far for most rows; 820/390 cells are UNVERIFIED until a later update (except the structural sweep noted below).

## 1440 notes (driven, partial)
- C17-PC-NEW /resource/190896 "simple-whep-server (Meetecho)" (newest approved): renders h1, chips Infrastructure & Delivery (207x44) and RTMPRTSPHTTP Protocol Servers (222x44) hit=true; "View on GitHub" 155x44 target=_blank rel=noopener noreferrer, real click opened github.com/meetecho/simple-whep-server (tab closed); Canonical URL link same rel. Back -> history target. Share: navigator.share present but no visible feedback with it; with clipboard stubbed read-only fallback "Link copied" and clip=https://awesome.video/resource/190896. sw 1434 vs iw 1440 (scrollbar gutter, no h-overflow).
- C6-PC-051/052/053/056 at 1440: Back click -> /category/infrastructure-delivery; chips hit=true; external link OK; Share see above.
- C6-PC-037 /categories: 9 cards 389x150 hit=true; click -> /category/community-events.
- C6-PC-038/040: /subcategory/rtmprtsphttp-protocol-servers breadcrumb+sidebar present; category page Uncategorized tile toggles ?filter=general (aria-pressed, 111 resources) and second click clears it.
- C6-PC-047..050 /tag/srt: Browse, Search all resources 44px hit=true; related chips (#Video Streaming 118x25) navigate /tag/video-streaming; Suggest an edit -> "Sign in required" dialog; pager Next/page 2 -> ?page=2 (6 cards). Note: first page-2 click needed ~3.5s settle, then worked. ?page=99, ?page=abc, unknown tag -> Page Not Found.
- C6-PC-061: /resource/999999999 and /resource/abc -> Page Not Found with Home/Search/Browse.
- C6-PC-064 aliases: /login,/register,/signup,/auth/login,/auth/register,/forgot-password -> sign-in/up; /explore,/resource -> /search (q kept); /category,/tag,/subcategory,/sub-subcategory -> /categories; /journey -> /journeys; /favorites,/account -> sign-in redirect; /subsubcategory/ffmpeg -> /sub-subcategory/ffmpeg; /category/encoding-codecs/encoding-tools -> /subcategory/encoding-tools; unknown nested -> 404. /subsubcategory (bare), /iostvos, /auth -> Page Not Found (no alias: observation).
- C6-PC-065 /collection/zzzzzz -> Page Not Found (404 path only; populated shared collection UNVERIFIED, no public shareId).
- C6-PC-014 (1440): nav aborted before first nav. Home still renders (nav tree not needed). On /category/media-tools sidebar shows "CATEGORIES · 0", alert "Couldn't load categories." + Retry button. Retry via real Enter: command hung (tool), see below.
- Hover-reveal observation (hit-test, not FAIL): on tag/category cards View details/Open Link/Suggest edit are in `.resource-card__reveal` (opacity 0, pointer-events none at rest, taxonomy.css:391-411); revealed on hover/focus-within; `@media (hover:none)` shows them. Real click on Open Link opened mediamtx.net. elementFromPoint returns title link at rest -> by design; touch-only UNVERIFIED (touch).
- 820/390 structural sweep (sw==iw-6 scrollbar, no overflow; /resource/190896 and /categories all targets >=24 and hittable; tag/category reveal tray as above).

## Rows
| ID | 1440 | 820 | 390 | Verdict (rev ed141243) | method |
|---|---|---|---|---|---|
| C17-PC-NEW | PASS | PASS | PASS | PASS | 820/390: View on GitHub 155x44 target=_blank (real click opened github.com/meetecho/simple-whep-server), chip -> /category/infrastructure-delivery, Back -> category. 390 external-tab open via selector click not confirmed (tool); 1440/820 confirmed. |
| C6-PC-037 | PASS | PASS | PASS | PARTIAL | card click -> /category/media-tools at 820; 390 selector click missed (headless no-scroll), 390 cards measured 44px+ hit=true. Error/empty UNVERIFIED. |
| C6-PC-038 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL | 1440 notes |
| C6-PC-040 | PASS | PASS | PASS | PASS | Uncategorized tile -> ?filter=general, aria-pressed, 111 resources, at all 3 widths; toggle off at 1440. |
| C6-PC-047..050 | PASS | UNVERIFIED (page 2) | PASS | PARTIAL | page 2 via snapshot-ref click -> ?page=2 at 1440 (after ~3.5s settle) and 390. At 820 the ref click stayed on /tag/srt after 3.5s and was not re-driven: UNVERIFIED, possibly settle latency like the first 1440 miss, not confirmed. Offline/error UNVERIFIED. Card tray controls hover-reveal (taxonomy.css:391); touch UNVERIFIED (touch). |
| C6-PC-051/052/053/056 | PASS | PASS | PASS | PARTIAL | Back, chip, external link driven at 820/390; Share fallback only at 1440 (UNVERIFIED 820/390); native share sheet/cancel UNVERIFIED. |
| C6-PC-061 | PASS (404/malformed) | PASS (404/malformed) | PASS (404/malformed) | PARTIAL | /resource/abc -> Page Not Found at all widths; loading/error/offline UNVERIFIED. |
| C6-PC-064 | PASS | PASS | PASS | PASS | /login, /subsubcategory/ffmpeg re-driven at 820/390; full alias list at 1440. |
| C6-PC-065 | PASS (404) | UNVERIFIED | UNVERIFIED | PARTIAL | populated collection UNVERIFIED (no shareId) |
| C6-PC-014 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL | client handling PASS (server path simulated), 1440 only. Fresh session c17r-pc3-1440b: route /api/awesome-list/nav* aborted before first nav of /category/media-tools -> sidebar 'CATEGORIES · 0', 'Couldn't load categories.' + Retry; focused Retry, unrouted, real Enter -> sidebar tree and h1 back, no alert. Focus after recovery: document.body (Retry unmounted; no focus target) - observation. Genuine empty tree UNVERIFIED. The first session hung on this step (tool), re-driven. |
| C6-PC-025 | UNVERIFIED | UNVERIFIED | UNVERIFIED | PARTIAL | 1440 only: /api/resources* aborted before nav, Ctrl+K, typed ffmpeg -> 'Search failed. Please try again.' + Try again; focused it, unrouted, Enter -> results (FFmpeg, Encoding & Codecs...) rendered. Client handling PASS (server path simulated) at 1440; focus after retry lands on dialog DIV, not input (observation). Loading, offline, over-limit PASS in c17r-pc2. |
| C6-PC-026 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Home issues no /api/home, kinds/counts or awesome-list fetch on load (only auth/user + config in network log), so aborting them exercised nothing; Home rendered normally. Failure UI for these not reachable by URL abort. |
Not driven (budget): C6-PC-046, 059, 060, 062; all 820/390 interaction cells (only hit-test sweep).

## Lead rulings (2026-11-03, rev ed141243)
- C6-PC-047..050 page-2 at 820: PASS. Lead re-drive: the page-2 link sits at y=9575, 44px, hit-test returns the link itself; keyboard focus + Enter -> /tag/srt?page=2. The failed ref click is the known agent-browser no-scroll artefact (memory agent-browser-no-scroll: headless never scrolls, below-fold clicks miss silently).
- C6-PC-014 / C6-PC-025 focus after retry: real bugs, filed as ledger PC-014/025, fix PR #194.
- Bare /subsubcategory, /iostvos, /auth -> 404: not routes in App.tsx (only /auth/login, /auth/register, /subsubcategory/:slug exist); inventory over-specified, no bug.
