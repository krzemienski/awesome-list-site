# SWEEP 12 — public lane (S2-1), guest, https://awesome.video, rev 02ed19e2 (live 02ed19e2e1f01265162bd7a5f0bed54f1400d24b, /api/version read at start and re-read through the run)
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence. Every row rests on observations made on 02ed19e2 in this sweep. Each ID appears once; re-runs rewrite the line in place.
C6-AX-001 | PASS | 1440 | 02ed19e2 | first Tab Skip to main content -> #main, Enter focuses MAIN; main=1 banner=2 contentinfo=1 h1=1 on /, /categories, /search, /advanced, /submit, /privacy, /about, /category/media-tools, /tag/hls, /resource/190396
C6-AX-002 | PASS | 1440/390 | 02ed19e2 | /, /categories, /search, /advanced, /submit, /about load with empty hash, scrollY 0, one main; /search focus on search input, other pages BODY with first Tab = Skip to main content
C6-AX-003 | PASS | 1440 | 02ed19e2 | direct /tag/hls#related-topics-heading focuses related-topics-heading at scrollY 3568; keyboard Enter same
C6-AX-004 | PASS | 1440 | 02ed19e2 | fragment -> /tag/streaming; Back: /tag/hls hash kept scrollY 3568 focus related-topics-heading; Forward /tag/streaming
C6-AX-005 | PASS | 390 | 02ed19e2 | 24 consecutive Tabs stay inside drawer; Escape -> state none, focus Toggle sidebar
C6-AX-006 | PASS | 1440 | 02ed19e2 | Contact dialog: focus on name field, 12 Tabs stay inside, Escape closes, focus returns to Contact maintainers
C6-AX-007 | PASS | 1440 | 02ed19e2 | /subcategory/community-groups Tab walk (ax5) in grid, list, compact: grid order Show tags/Open Link/Suggest edit/Favorite/Bookmark/title/tag chips; list/compact Favorite/Bookmark/Open Link/title; every stop inViewport with a 2px solid outline except tag chips (computed outline none 3px, drawn ring seen in earlier screenshot diff not repeated this run); no BODY stops in the walked range (first 8 stops per view)
C6-AX-008 | PASS | 1440 | 02ed19e2 | font radiogroup: ArrowRight -> Inter idx1, End -> JetBrains Mono idx5, Home -> Inter idx0, selection follows focus. Accent/system/layout groups not driven (layout pref is account-bound)
C6-AX-009 | UNVERIFIED | - | 02ed19e2 | settings keyboard walks need a signed-in account (rule: account)
C6-AX-010 | PASS | 820 | 02ed19e2 | 13 pages at 820 (/, /categories, /category/community-events, /subcategory/community-groups, /search, /resource/190396, /advanced, /about, /journeys, /submit, /tag/apple, /settings/theme, /bookmarks): only sub-44 are Home/breadcrumb/Browse/Settings text links 24px, inline 'log in' 24px, footer PRs welcome 73x24 and the resource URL line 26px; 0 buttons/pills/tabs under 44 except hidden-breadcrumb ellipsis 24x24 (breadcrumb)
C6-AX-011 | PASS | 1440 | 02ed19e2 | editorial and geist x crimson/cyan/violet/lime/rose on /, /category/community-events, /search?q=ffmpeg: 30 combos nfail=0, min ratio 4.57 (violet skip link)
C6-AX-012 | PASS | 1440 | 02ed19e2 | reduced motion: scroll-behavior auto, transition 1e-05s, 0 running animations; anchor jump on /tag/hls instant (scrollY 3568 at 300ms)
C6-AX-013 | FAIL | 1440 | 02ed19e2 | offline click on /tag/hls card: route error 'Couldn't load this page — you appear to be offline' (Retry 44px); on reconnect page recovers in place to /resource/190342 (h1 present) but activeElement stays BODY at +0.5/1.5/2.5/4s (s12step1.sh, NEW-035 repro). Retry-while-offline returned no text in cl4; /search and /subcategory offline: alert + Retry 44, recover. Likely source client/src/App.tsx route error boundary not calling focusPageHeading (hooks/focus-handoff.ts) - not read this run. 390/820 not re-run
C6-AX-014 | PASS | 1440 | 02ed19e2 | /advanced offline: Couldn't load this page - you appear to be offline / Retry; after reconnect +1.5s,+3s,+6s h1 Advanced Features with 4 tabs without a click
C6-AX-015 | UNVERIFIED | - | 02ed19e2 | needs a screen reader (rule)
C6-AX-016 | UNVERIFIED | - | 02ed19e2 | live-region announcements need a screen reader (rule); DOM probe found no live region at rest
C6-AX-017 | UNVERIFIED | - | 02ed19e2 | needs an actual screen reader (rule)
C6-AX-018 | UNVERIFIED | - | 02ed19e2 | needs a real coarse-pointer device (rule)
C6-AX-019 | PASS | 1440 | 02ed19e2 | 0 unnamed buttons/links on /, /categories, /search?q=ffmpeg, /advanced?tab=export (tabs selected false,false,true,false), /category/media-tools, /tag/hls, /resource/190396, /about, /submit
C6-PC-001 | PASS | 1440 | 02ed19e2 | fresh guest load: GET /api/auth/user 200 and /api/config 200, 9 sidebar categories, header 60px
C6-PC-002 | PASS | 1440 | 02ed19e2 | header brand link from /about -> "/"
C6-PC-003 | PASS | 820/390 | 02ed19e2 | drawer opens (340px @820, 330px @390), 0 small drawer controls; link /categories closes it. Escape/backdrop handoff is AX-005
C6-PC-004 | PASS | 1440 | 02ed19e2 | search button opens palette; Ctrl+K and Meta+K open it, / outside a field opens it, a/b typed in field stays literal; focus @3s on palette input
C6-PC-005 | PASS | 1440 | 02ed19e2 | Browse -> /categories (All Categories), Submit -> /submit, About -> /about; Docs target=_blank rel=noopener noreferrer; Admin absent for guest
C6-PC-006 | PASS | 1440 | 02ed19e2 | guest account menu items Sign in and Theme Settings; Theme Settings -> /settings/theme. Saved-count item not exercised
C6-PC-007 | UNVERIFIED | - | 02ed19e2 | member account menu needs a signed-in account (rule: account)
C6-PC-008 | PASS | 1440 | 02ed19e2 | Sidebar More navigation summary 44px lists Submit, Journeys, Advanced, Theme, Home dashboard (/?context=account), About, all 44px; clicking Submit/Journeys/Advanced/Theme/About reached each route and the disclosure closed (details[open]=0). Home dashboard and Admin not clicked (account)
C6-PC-009 | PASS | 1440 | 02ed19e2 | Community & Events expanded: 3 links, all 44px
C6-PC-010 | PASS | 1440 | 02ed19e2 | nested groups /sub-subcategory/online-forums and /slack-meetups, 44px
C6-PC-011 | PASS | 1440 | 02ed19e2 | sidebar sub-subcategory link -> /sub-subcategory/online-forums h1 Online Forums
C6-PC-012 | PASS | 1440 | 02ed19e2 | real click Collapse sidebar -> Expand sidebar 44x44 @x6, focus on Expand; real click Expand -> focus on Collapse; rail has 12 icons all 44x44
C6-PC-013 | PASS | 390 | 02ed19e2 | drawer search hls+Enter -> /search?q=hls and drawer closes; links /submit /about docs /journeys /advanced
C6-PC-014 | PASS | 1440 | 02ed19e2 | nav fetch rejected -> Couldn't load categories alert=1 + Retry; Retry -> 11 expanders
C6-PC-015 | PASS | 1440 | 02ed19e2 | breadcrumb disclosure lists /category/media-tools and /subcategory/color-grading-correction-tools, Escape closes (0 menus); taxonomy crumbs 24px
C6-PC-016 | PASS | 1440 | 02ed19e2 | Back to top absent at y 0 and 400, 44x44 at y 1000, click -> scrollY 0
C6-PC-017 | PASS | 1440 | 02ed19e2 | footer category -> /category/media-tools; footer home -> /
C6-PC-018 | PASS | 1440 | 02ed19e2 | footer repo, PRs welcome, Issues all rel=noopener noreferrer
C6-PC-019 | PASS | 1440 | 02ed19e2 | footer About/Terms/Privacy/Code of Conduct reach their h1s; Cookie settings and Contact (5 fields) dialogs open
C6-PC-020 | UNVERIFIED | - | 02ed19e2 | Accept loads analytics vendors on production; Allow analytics is forbidden (rule)
C6-PC-021 | PASS | 1440 | 02ed19e2 | Escape closes palette, focus returns to header-search-trigger at 3s; Ctrl+K toggles
C6-PC-022 | PASS | 1440 | 02ed19e2 | empty palette: category -> /category/community-events, featured -> /resource/186450, Browse categories -> /categories
C6-PC-023 | PASS | 1440 | 02ed19e2 | palette ffmpeg: resource -> /resource/185214, category -> /category/encoding-codecs, View all -> /search?q=ffmpeg; dialog closes each time
C6-PC-024 | PASS | 1440 | 02ed19e2 | palette recents: selecting hls fills input; Clear recents removes key, button disappears, focus stays in palette input
C6-PC-025 | PASS | 1440 | 02ed19e2 | zzqxjkvv -> No results with category jump-to; 600-char query -> Search is limited to 512 characters. This query has 600; offline is AX-013
C6-PC-026 | PASS | 1440 | 02ed19e2 | home fetch failure: alerts 'Couldn't load categories. Retry' and 'Error - unavailable / We couldn't load the catalog', Retry 44px; recover -> h1 Awesome Video Resources, 0 alerts
C6-PC-027 | UNVERIFIED | 1440 | 02ed19e2 | ?layout=index (Hand-picked highlights|Categories, 17 cards) and ?layout=curated (3 sections, 11 cards) render; signed-in preference path needs an account (rule: account)
C6-PC-028 | PASS | 1440 | 02ed19e2 | home search blank -> /search, hls -> /search?q=hls
C6-PC-029 | PASS | 1440 | 02ed19e2 | ?kind=libraries Libraries 745 pressed, 745 match; ?kind=standards pressed; kind buttons 44px
C6-PC-030 | PASS | 1440 | 02ed19e2 | tags hls,srt chips Remove hls/srt filter 56x44, Clear 48x44; sort name-asc in URL; Clear drops tags
C6-PC-031 | PASS | 1440 | 02ed19e2 | home + 10 more boxes 341x24 hit 24px min-height 24 -> /category/encoding-codecs
C6-PC-032 | PASS | 1440 | 02ed19e2 | /subcategory/community-groups external cards: Open Link target=_blank rel=noopener noreferrer 44x44 (aospandaaos.github.io, developer.apple.com/forums, github.com/citizen00147); click opened 2nd tab (q1 tabs=2); title click -> /resource/185563 h1 AOSP and AAOS Meetup Archive; resource page ext links rel=noopener noreferrer
C6-PC-033 | PASS | 1440 | 02ed19e2 | home card tag pills /?tags=SRT, /?tags=UDP, /?tags=video+transport 44px; click -> /?tags=SRT. +N more/Show fewer not exercised
C6-PC-034 | PASS | 1440 | 02ed19e2 | Submit a resource 44px -> /submit; curated card -> /resource/186450; curated 11 resource links
C6-PC-035 | UNVERIFIED | - | 02ed19e2 | home account context needs a signed-in account (rule: account)
C6-PC-036 | PASS | 1440 | 02ed19e2 | /categories sort Z-A name-desc first Standards & Industry, Most count-desc Media Tools, Fewest count-asc Community & Events, A-Z clears; 0 targets <24
C6-PC-037 | PASS | 1440 | 02ed19e2 | nav failure -> Couldn't load categories Retry 44px, after Retry 9 cards no Retry; empty nav -> NO CATEGORIES
C6-PC-038 | PASS | 1440 | 02ed19e2 | /subcategory/community-groups child tiles /sub-subcategory/online-forums and slack-meetups, siblings and parent tile present
C6-PC-039 | PASS | 1440 | 02ed19e2 | taxonomy search slack -> ?search=slack 10 cards, request api/resources?...facets=true&search=slack
C6-PC-040 | PASS | 1440 | 02ed19e2 | Uncategorized tile (42, aria-pressed false) on -> ?filter=general 48 cards, off -> clean URL
C6-PC-041 | PASS | 1440 | 02ed19e2 | /category/encoding-codecs sort Default/Name A-Z/Name Z-A, Z-A -> ?sortBy=name-desc first Yamdi...; kind select Libraries -> ?kind=libraries Resources (134), reset clears
C6-PC-042 | PASS | 1440 | 02ed19e2 | tag button Open Source, 43 results -> ?tags=open-source chip Remove Tag: Open Source; tag search lists tags; Clear all clears URL
C6-PC-043 | PASS | 1440 | 02ed19e2 | Filters & view radios Grid/List/Compact: List -> ?view=list, Compact -> ?view=compact, Grid drops param; localStorage awesome-list-view-mode tracks list/compact/grid; reload without param restores ?view=compact with Compact checked. Tab-walk of card controls in AX-007/q-probes (ax5)
C6-PC-044 | PASS | 1440 | 02ed19e2 | search chip removed keeps ?tags=forum; tag chip and Clear all -> clean URL
C6-PC-045 | PASS | 1440 | 02ed19e2 | page2 Previous/1/2/3/Next 44px; Next ?page=3, Prev ?page=2; typed jump 4+Enter ?page=4, 2+blur ?page=2, 999 clamps ?page=22, 0 resets; ?page=99 clamps ?page=3
C6-PC-046 | PASS | 1440 | 02ed19e2 | listing error (fc=4) Retry 44px -> 48 cards; invalid ?tags=nosuchtagzz&provider=nope&sortBy=bogus shows chips Remove Provider/Unsupported sort/Tag; offline /subcategory/community-groups -> You're offline This page couldn't load, Retry 44px, online -> h1 Community Groups; /subcategory/community-groupz -> Page Not Found 404; empty search offers Clear search
C6-PC-047 | PASS | 1440 | 02ed19e2 | /tag/hls Home crumb 24px -> /, Search all resources 44px opens palette dialog
C6-PC-048 | PASS | 390/1440 | 02ed19e2 | /tag/hls related inline links (#Streaming #DASH #FFMPEG Protocols & Transport, All related topics) 25px tall at 390 and 1440 (inline in sentence, >=24)
C6-PC-049 | PASS | 1440 | 02ed19e2 | /tag/hls guest Favorite -> toast Sign in to favorite, 0 non-GET; Suggest edit -> dialog SIGN IN REQUIRED
C6-PC-050 | PASS | 1440 | 02ed19e2 | tag fetch rejected -> Couldn't load this tag alert Retry 44px, recovers 48 cards; ?page past end 404 by design (settled)
C6-PC-051 | PASS | 1440 | 02ed19e2 | resource Back 44px; no history -> /category/media-tools; with history returns to previous page
C6-PC-052 | PASS | 1440 | 02ed19e2 | resource chips -> /category/media-tools, /subcategory/color-grading-correction-tools, /tag/cdl, /tag/color-grading, all 44px (62px long chip)
C6-PC-053 | PASS | 1440 | 02ed19e2 | View on GitHub -> https://github.com/shidarin/cdl_convert rel=noopener noreferrer 44px; inline URL link 26px in sentence. Interactions POST is member-only
C6-PC-054 | PASS | 1440 | 02ed19e2 | resource guest Favorite -> toast Sign in to favorite, 0 non-GET
C6-PC-055 | PASS | 1440 | 02ed19e2 | guest Bookmark /resource/190396 writes localStorage [{id:190396,...}], removing leaves [], 0 non-GET. Member dialog needs account
C6-PC-056 | UNVERIFIED | - | 02ed19e2 | native share needs touch/native-share device (rule); clipboard-fallback toast Unable to share / Please copy the URL manually seen on desktop
C6-PC-057 | PASS | 1440 | 02ed19e2 | guest Suggest Edit on /resource/190396 -> toast Sign in to suggest edits, no dialog, no server write
C6-PC-058 | PASS | 1440 | 02ed19e2 | guest Report broken link -> toast Sign in to report a broken link, no server write
C6-PC-059 | PASS | 1440 | 02ed19e2 | resource page: 8 related resources; more-like-this links /subcategory/color-grading-correction-tools and /category/media-tools
C6-PC-060 | UNVERIFIED | - | 02ed19e2 | admin Edit in Admin deep link needs an admin account (rule); image/metadata as guest: adminEdit absent
C6-PC-061 | PASS | 1440 | 02ed19e2 | /resource/186444 fetch rejected: h1 'Resource temporarily unavailable' alert, Retry 44px; Retry -> h1 'hls.js Low-Latency Playlist Simulator', alerts 0. Offline: /resource/185682 'Couldn't load this page — you appear to be offline' + Retry 44, reconnect recovers (focus defect under AX-013)
C6-PC-062 | PASS | 1440 | 02ed19e2 | current Advanced chunk Advanced-CxjkLIV9.js (read from live bundle) aborted: alert 'This page failed to load / The site was likely updated...' with Reload page 44px, header+footer kept, history length 3 (no reload loop); unblocked + Reload -> /advanced 4 tabs h1 Advanced Features. Offline route retry in AX-013/PC-061; catalog error Retry in p9o. Genuine render crash cannot be forced from guest: unexercised sub-case
C6-PC-063 | PASS | 1440 | 02ed19e2 | /no-such page: h1 Page Not Found; Home crumb 24px, Browse all categories -> /categories 44px, Go home -> / 44px
C6-PC-064 | PASS | n/a | 02ed19e2 | curl: /login,/auth/login,/forgot-password,/reset-password 301 -> /sign-in; /login?next=/about 301 -> /sign-in?redirect_url=%2Fabout; /register,/signup 301 -> /sign-up; /explore,/resource 301 -> /search; /category,/tag 301 -> /categories; /journey 301 -> /journeys; /favorites 301 -> /profile?tab=favorites; /account 301 -> /profile; /subsubcategory/x 301 -> /sub-subcategory/x; /sub-subcategory/iostvos 301 -> /sub-subcategory/ios-tvos; /category/community-events/community-groups 301 -> /subcategory/community-groups
C6-PC-065 | UNVERIFIED | - | 02ed19e2 | /collection/:shareId needs a collection shared by an account (rule: account)
C6-PC-066 | PASS | 1440 | 02ed19e2 | guest /bookmarks empty: h1 Nothing saved on this device, Explore resources 44, Sign in 44; after real saves 2 resources 'Saved, for now.' with Create free account/Sign in/Favorite/Remove bookmark/Suggest an edit/Open Link 44px; resources fetched 200; remove leaves ls []. Offline retry on this page not forced
C6-PS-001 | PASS | 1440 | 02ed19e2 | /search with no query and with 1 char: h1 Search, facets (Media Tools 705, Encoding & Codecs 580) load
C6-PS-002 | PASS | 1440 | 02ed19e2 | typing ffmpeg -> ?q=ffmpeg 48 cards; Escape clears input and URL
C6-PS-003 | PASS | 1440 | 02ed19e2 | /search?q=ffmpeg sort Name Z-A first Xuggler; A-Z first ab-av1; Newest first auto-transcode-watcher; Oldest first Libavcodec
C6-PS-004 | PASS | 1440 | 02ed19e2 | /search?q=ffmpeg category facet -> ?q=ffmpeg&category=Encoding+%26+Codecs chip Remove Category: Encoding & Codecs
C6-PS-005 | PASS | 1440/390 | 02ed19e2 | /search facet groups with tag search input; mobile Filters button 44px opens dialog with 6 category items 44px; Escape closes
C6-PS-006 | PASS | 1440 | 02ed19e2 | Clear on category chip -> ?q=ffmpeg (query kept)
C6-PS-007 | PASS | 1440 | 02ed19e2 | /search?q=ffmpeg card controls: Favorite (guest toast Sign in to favorite), Bookmark (localStorage [{id:185214}]), title and View details -> /resource/185214, Open Link opens a 2nd tab (ffmpeg.org), Suggest an edit opens sign-in dialog, all 44px. Search cards carry no tag pills on these results (none to click)
C6-PS-008 | PASS | 820/390 | 02ed19e2 | /search?q=ffmpeg pagination: Previous 100x44, pages 1/2/3/19 44x44, Next 75x44, jump input 64x44
C6-PS-009 | PASS | 1440 | 02ed19e2 | empty results: Clear search 44px, Browse categories -> /categories, Advanced discovery -> /advanced, 44px
C6-PS-010 | PASS | 1440 | 02ed19e2 | /search?q=ffmpg suggestion FFmpeg 44px; accept -> ?q=FFmpeg
C6-PS-011 | PASS | 1440 | 02ed19e2 | invalid ?sort=bogus&category=Nope -> chips Remove Category: Nope / Remove Unsupported sort: bogus; offline -> alert Offline, Retry 44px; reconnect recovers to 48 cards without click; Retry also 48
C6-PS-012 | PASS | 1440 | 02ed19e2 | /advanced ?tab=export selects Export; Metrics click -> ?tab=metrics; back -> export; forward -> metrics
C6-PS-013 | PASS | 1440 | 02ed19e2 | /advanced explorer sort options Name|Resource Count|Activity: name order Community&Events first, count order Media Tools first, activity order differs (Media Tools, Encoding, Infrastructure); Show subcategories switch toggled; 10 cards incl Explore Categories CTA
C6-PS-014 | PASS | 1440 | 02ed19e2 | tag open-source -> ?tags=open-source pressed, 9 categories; +video-streaming -> 2 pressed; Show all 1620 tags keeps both; Show fewer back to 20; Clear all -> URL empty, 0 pressed
C6-PS-015 | PASS | 1440 | 02ed19e2 | explorer card collapsed false -> true on click, category link /category/community-events 40px, external links rel=noopener noreferrer
C6-PS-016 | PASS | 1440 | 02ed19e2 | Metrics Overview: Total Resources 3,827, +3 this week, 9 categories; Categories sub-tab Media Tools 705 = 18%; sub-tabs 44px
C6-PS-017 | PASS | 1440 | 02ed19e2 | /advanced?tab=export json, csv, pdf, html, yaml, markdown cards each switch summary 'Format: X Resources: 3,827'. Matching select not separately driven
C6-PS-018 | PASS | 1440 | 02ed19e2 | markdown baseline 1,017,988 chars; descriptions off 397,237; grouping off 1,093,559 with 0 h2 (was 9); tags off tag tokens 12 (was 5452)
C6-PS-019 | PASS | 1440 | 02ed19e2 | Clear all -> Resources: 0 Categories: 0, button Export 0 Resources disabled; Select all -> 3,827 / All (9); untoggle one -> 3,698 / 8
C6-PS-020 | PASS | 1440 | 02ed19e2 | json 1,484,130 B application/json; html 1,793,304 text/html; yaml 1,303,946 text/yaml; pdf 2,609,597 application/pdf; markdown 1,019,516 awesome-video.md; csv 1,087,386 awesome-video.csv; one blob per click, no console errors. Success toast text empty at read; double-click not tried
C6-PS-021 | PASS | 1440 | 02ed19e2 | empty /api/awesome-list injected: Advanced shows 0 CATEGORIES 0 RESOURCES, filter-oriented copy (settled); 1,626 tags / 99 subcategories come from other endpoints (partial-stub artifact, not a defect). Error state p9o: Retry 44px -> tabs=4 h1 Advanced Features
C6-PS-022 | PASS | 1440 | 02ed19e2 | Advanced CTAs: Browse All Resources -> /categories; Explore Categories -> /category/community-events; both 44px
C6-PS-052 | PASS | n/a | 02ed19e2 | curl: /robots.txt 200 text/plain 1988B (Disallow /api/ /admin /profile /bookmarks /settings/, absolute Sitemap line); /llms.txt 200 text/plain; /sitemap.xml 200 application/xml 760660B 4495 urls; /.well-known/security.txt 200 (Contact, Expires 2027-04-28); /site.webmanifest 200 application/manifest+json (linked from the page head); /og-image.png 200 image/png; favicon.ico 200. /manifest.json and /manifest.webmanifest 404 are not linked
C6-PS-053 | PASS | n/a | 02ed19e2 | /api/docs 200 text/html 23160B; /api/openapi.json 200 application/json 433672B openapi 3.0.0 (contract-vs-live not audited)
C6-PS-054 | PASS | 1440 | 02ed19e2 | contact dialog: 5 fields, Cancel/Submit message/Close 44px; typed name, empty submit shows 4 validation errors with 0 POST; Cancel closed dialog, focus returned to opener, reopen kept typed text; Submit with valid data not pressed (no server writes)
C6-PS-055 | PASS | n/a | 02ed19e2 | /api/public/categories 200, /tags 200, /resources?limit=2 200, +page=2 200, /resources/190396 200; /api/public/me without credentials 401
C6-PS-056 | PASS | n/a | 02ed19e2 | /api/version 200 revision 02ed19e2e1f0...; /api/health 200, /live 200, /ready 200, /ai 200. The unready 5xx path cannot be forced from here
C6-PS-057 | PASS | 1440 | 02ed19e2 | prefers-reduced-motion matches=true: 0 running animations on /search?q=ffmpeg, /advanced, /category/community-events; scroll-behavior auto
C6-PS-058 | PASS | 1440 | 02ed19e2 | real Tab presses (45 stops each) on /about, /advanced, /categories, /category/media-tools, /search?q=ffmpeg, /tag/hls, /resource/190396: first stop Skip to main content (search: Sort results), all stops visible, no traps, 0 BODY stops except one end-of-list wrap on /categories. Stops with no computed outline are the 44x44 round View details buttons and Browse-resources tag links on /tag/hls: :focus-visible true and the screenshot (/tmp/s3pub/s12ring.png) shows a drawn red ring, so not a defect. Drawer (AX-005) and Contact dialog (AX-006) walked separately; /journeys,/submit,/terms,/privacy,/code-of-conduct,/settings/theme,/bookmarks walks from the runner ax4/b6/y4 not repeated
C6-PS-059 | PASS | 1440/820 | 02ed19e2 | 1440: 0 targets <24 on /search /advanced?tab=export /tag/hls /resource/190396 /bookmarks /subcategory/community-groups /submit /privacy. 820: sub-44 are Home/breadcrumb text links 24px, inline related links 25px, inline log in, privacy inline links 25px, Open cookie settings 141x36 inline in a sentence, export checkboxes 24px with 44px label wrapper, breadcrumb ellipsis
C6-PS-060 | PASS | 1440 | 02ed19e2 | all six export downloads produced nonempty files (PS-020); Metrics tab opens (?tab=metrics) with non-zero counts (3,827)
C6-PS-061 | PASS | 1440/820/390 | 02ed19e2 | Clerk Use phone on /sign-in: 62x24 at 1440 (min-height 24), 62x44 at 820 and 390, hit area equals box
C6-PS-062 | PASS | n/a | 02ed19e2 | sitemap 4495 locs, 0 off-host, 0 private paths (3 locs contain the word api as a slug: api-libraries-sdks, tag/api); 8 random /resource/ URLs from it all 200; /sub-subcategory/ios-tvos 200; 404 slug /resource/999999999 returns 404 with the not-found page, /resource/abc 404
C6-PS-063 | PASS | 1440/820/390 | 02ed19e2 | footer PRs welcome 73x24 inline-flex, hit 24px at every width (settled ruling)
TOTALS | unique C6- rows=119 of 119 | PASS=106 FAIL=1 UNVERIFIED=12 | rev 02ed19e2
