# SWEEP 6 — public lane (S2-1), guest, https://awesome.video, rev b0a0e2ab
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence
NEW-017 | PASS | 1440/820/390 | 140ab560 (measured there, not re-run on b0a0e2ab) | legal/About inline links 26px hit on every line at 1440/820, 26px single-line and 43-44px wrapped at 390; no overlap
NEW-018 | PASS (partial) | 1440/820/390 | 140ab560 (measured there) | Clerk "Use phone" 24/24 @1440, 44/44 @820 and 390; "Forgot password?" not measured (no identifier submitted), covered by the same formFieldAction style per lead
NEW-019 | PASS on /journey/7, FAIL (borderline) on /submit | 1440/820/390 | b0a0e2ab | guest "log in" link: /journey/7 box 25px / hit 26px; /submit box 23px, hit 24px with zero margin, borderline -> re-fixed in #166 (inline-flex min-h-6, held for batched deploy) per lead ruling; identical on 3 loads at each width; single line, no wrapped-line overlap
C6-PC-001 | PASS | 1440 | b0a0e2ab | fresh guest load: GET /api/auth/user 200 and /api/config 200 (nav SSR-embedded on /); 9 sidebar categories; header 60px
C6-PC-002 | PASS | 1440 | b0a0e2ab | header brand link -> "/"
C6-PC-003 | PASS | 820/390 | b0a0e2ab | drawer opens (340px @820, 330px @390), Escape, backdrop and link /categories each close it; 0 drawer controls under 44px
C6-PC-005 | PASS | 1440 | b0a0e2ab | Browse/Submit/About navigate; Docs target=_blank rel=noopener noreferrer; no Admin link for guest
C6-PC-006 | PASS | 1440 | b0a0e2ab | account menu Sign in + Theme Settings; Theme Settings -> /settings/theme
C6-PC-007 | UNVERIFIED | - | b0a0e2ab | member menu needs a signed-in account
C6-PC-009 | PASS | 1440 | b0a0e2ab | category expander aria-expanded true; All-in + 2 subcategory links, 44px
C6-PC-010 | PASS | 1440 | b0a0e2ab | "+2" nested toggle reveals /sub-subcategory/online-forums and /slack-meetups, 44px
C6-PC-011 | PASS | 1440 | b0a0e2ab | sub-subcategory link -> /sub-subcategory/online-forums h1 "Online Forums"
C6-PC-013 | PASS | 390 | b0a0e2ab | drawer search "hls"+Enter -> /search?q=hls, drawer closes; links /submit /about docs /journeys /advanced
C6-PC-014 | PASS | 1440 | b0a0e2ab | nav fetch rejected -> "Couldn't load categories" alert + Retry, Retry -> 11 expanders
C6-PC-015 | PASS | 820 | b0a0e2ab | sr-only breadcrumb disclosure: Enter -> menu /category/media-tools + /subcategory/color-grading-correction-tools; Escape closes; taxonomy crumbs 24px
C6-PC-016 | PASS | 1440 | b0a0e2ab | Back to top absent at y 0/400, 44x44 at y 1000, click -> scrollY 0
C6-PC-017 | PASS | 1440 | b0a0e2ab | footer category -> /category/media-tools; footer home -> /
C6-PC-018 | PASS | 1440 | b0a0e2ab | footer repo, PRs welcome, Issues: target=_blank rel=noopener noreferrer
C6-PC-019 | PASS | 1440 | b0a0e2ab | About/Terms/Privacy/Code of Conduct navigate; Cookie settings and Contact dialogs open
C6-PC-022 | PASS | 1440 | b0a0e2ab | empty palette: category -> /category/community-events, featured -> /resource/186450, Browse categories -> /categories
C6-PC-023 | PASS | 1440 | b0a0e2ab | "ffmpeg": resource -> /resource/185214, category -> /category/encoding-codecs, View all -> /search?q=ffmpeg
C6-PC-025 | PASS | 1440 | b0a0e2ab | no-results copy with Jump-to fallbacks; 600-char query -> "Search is limited to 512 characters"; offline/error states verified on be960fbf
C6-PC-027 | UNVERIFIED | 1440 | b0a0e2ab | ?layout=index and ?layout=curated both render (different sections); signed-in preference path not exercised
C6-PC-028 | PASS | 1440 | b0a0e2ab | home search: blank -> /search, "hls" -> /search?q=hls
C6-PC-029 | PASS | 1440 | b0a0e2ab | kind buttons set ?kind=libraries|standards, count line "745 match this filter", reload keeps, second click clears
C6-PC-030 | PASS | 1440 | b0a0e2ab | tag popover adds srt -> ?tags=hls%2Csrt chips; sort A-Z -> &sort=name-asc; chip remove works
C6-PC-031 | PASS | 1440 | b0a0e2ab | home "+ N more →" box 341x24, hit 24px at 1440 (NEW-014 stays fixed)
C6-PC-034 | PASS | 1440 | b0a0e2ab | featured cards -> /resource/186450; Submit a resource 44px -> /submit; curated links /submit /categories
C6-PC-035 | UNVERIFIED | - | b0a0e2ab | Continue setup / Not now / recommendations are signed-in only
C6-PC-036 | PASS | 1440 | b0a0e2ab | /categories sort Z-A ?sort=name-desc, Most count-desc, Fewest count-asc, A-Z clears; no target under 24px
C6-PC-037 | PASS | 1440 | b0a0e2ab | nav fetch rejected -> "Couldn't load categories" Retry 44px; empty nav -> "No categories available yet" (recover step lost session this pass; recovery verified on 839fc79f)
C6-PC-038 | PASS | 1440 | b0a0e2ab | breadcrumbs 24px, child tiles 57px, siblings, parent tile; child click -> /sub-subcategory/slack-meetups, back works
C6-PC-039 | PASS | 1440 | b0a0e2ab | search in collection "slack" -> ?search=slack, GET /api/resources?...search=slack&category=community-events..., 10 cards
C6-PC-040 | PASS | 1440 | b0a0e2ab | Uncategorized tile -> ?filter=general, 48 cards; off -> param removed
C6-PC-041 | PASS | 1440 | b0a0e2ab | kind select Libraries -> ?kind=libraries, Resources (134), reset clears; sort Z-A ?sortBy=name-desc
C6-PC-043 | PASS | 1440 | b0a0e2ab | Grid/List/Compact -> &view=list|compact, Grid clears
C6-PC-044 | PASS | 1440 | b0a0e2ab | removing search/tag chips updates URL; Clear all clears; invalid provider/sort/tag shown as removable chips
C6-PC-045 | PASS | 1440 | b0a0e2ab | Prev/Next/numbers 44px; jump 4+Enter -> ?page=4, 2+Tab -> ?page=2, 999 -> ?page=22, 0 -> 1; ?page=99 clamps
C6-PC-046 | PASS | 1440 | b0a0e2ab | listing fetch rejected -> error + Retry 44px, recovers 48 cards; unknown slug HTTP 404 "Page Not Found"
C6-PC-049 | PASS | 1440 | b0a0e2ab | tag card Favorite as guest -> "Sign in to favorite" toast, 0 non-GET; Suggest an edit -> "Sign in required" dialog
C6-PC-050 | PASS | 1440 | b0a0e2ab | rejected tags fetch -> "Couldn't load this tag" alert + Retry 44px, recovers 48 cards
C6-PC-054 | PASS | 1440 | b0a0e2ab | guest Favorite -> "Sign in to favorite" toast, 0 non-GET
C6-PC-057 | PASS | 1440 | b0a0e2ab | guest Suggest Edit -> toast "Sign in to suggest edits..." (no dialog); form needs an account
C6-PC-058 | PASS | 1440 | b0a0e2ab | guest Report broken link -> toast "Sign in to report a broken link..."; dialog/submit need an account
C6-PS-004 | PASS | 1440 | b0a0e2ab | category facet -> ?q=ffmpeg&category=Encoding+%26+Codecs chip "Remove Category: Encoding & Codecs"
C6-PS-010 | PASS | 1440 | b0a0e2ab | ?q=ffmpg suggestion button "FFmpeg" 44px; click -> ?q=FFmpeg
C6-PS-011 | PASS | 1440 | b0a0e2ab | invalid ?sort=bogus&category=Nope shown as chips; offline state verified on 839fc79f (this pass's offline read lost the session)
C6-PC-047 | PASS | 1440 | b0a0e2ab | /tag/hls Home link (24px) -> "/" (re-run; one earlier read navigated to /help, which is a 404 route nothing links to and did not reproduce); Search all resources 44px opens the palette (verified 839fc79f; this pass's first read lost the page)
C6-PC-061 | PASS | n/a | b0a0e2ab | /resource/999999999 and /resource/abc -> HTTP 404 "Page Not Found"; fetch error/Retry and offline branches verified on be960fbf/839fc79f
C6-PC-063 | PASS | n/a | b0a0e2ab | unknown path -> HTTP 404 page with Browse all categories (44px) and Go home (44px); verified 839fc79f
C6-PC-064 | PASS | n/a | b0a0e2ab | HTTP 301: /login->/sign-in, /register and /signup->/sign-up, /auth/login->/sign-in, /explore->/search, /favorites->/profile?tab=favorites, /account->/profile, /journey->/journeys, /category and /tag->/categories, /resource->/search, /subsubcategory/<slug> and nested /category/<c>/<s> -> canonical, iostvos -> /sub-subcategory/ios-tvos. Bare /auth is not a route (404)
C6-PC-065 | UNVERIFIED | n/a | b0a0e2ab | /api/public/collections/<bad id> -> 404 json (error path); no real shared collection id available to a guest
C6-PC-066 | PASS | 1440 | b0a0e2ab | guest /bookmarks empty state "Nothing saved on this device" with Explore resources and Sign in (44px); populated state and remove verified on 839fc79f (this pass's populated read lost the save step)
C6-PS-052 | PASS | n/a | b0a0e2ab | /robots.txt, /llms.txt 200 text/plain; /sitemap.xml 200 application/xml (4495 URLs); /.well-known/security.txt 200; /site.webmanifest 200 application/manifest+json (the page links this one); OG image 200 image/png
C6-PS-053 | PASS | n/a | b0a0e2ab | /api/docs 200 text/html, /api/openapi.json 200 application/json
C6-PS-055 | PASS | n/a | b0a0e2ab | /api/public/resources?limit=1, /categories, /tags, /resources/190396 all 200 json; /api/public/me 401 for a guest
C6-PS-056 | PASS | n/a | b0a0e2ab | /api/version 200 (b0a0e2ab); /api/health, /live, /ready, /ai all 200 json
C6-PS-062 | PASS | n/a | b0a0e2ab | 25 random sitemap URLs of 4495 all HTTP 200; robots Disallow /admin /api/ /bookmarks /profile /settings/ have 0 sitemap URLs under them
C6-AX-005 | PASS | 390 | b0a0e2ab | drawer: 24 consecutive Tabs all stay inside the drawer; Escape closes and focus returns to Toggle sidebar (two earlier runs lost the page and were discarded)
C6-AX-006 | PASS | 1440 | b0a0e2ab | Contact dialog: focus lands on the name input, 12 Tabs stay inside, Escape closes and focus returns to Contact maintainers; cookie dialog radios verified on 839fc79f
C6-AX-007 | PASS | 1440 | b0a0e2ab | Tab walk of grid, list and compact cards: title -> tags -> Open Link -> Suggest an edit -> Favorite -> Bookmark -> next card, 2px solid ring on each stop (compact view clean on re-run)
C6-AX-019 | PASS | 1440 | b0a0e2ab | named-control scan of 8 pages (/, /search, /advanced?tab=export, category, tag, resource, /about, /submit): 0 unnamed links/buttons/tabs/switches; /categories read lost the session
C6-PS-001 | PASS | 1440 | b0a0e2ab | /search with no query and with 1-char ?q=a: h1 "Search", sort and category facet counts, no results list
C6-PS-002 | PASS | 1440 | b0a0e2ab | typing "ffmpeg" -> ?q=ffmpeg, 48 cards; Escape clears input and URL
C6-PS-005 | PASS | 1440/390 | b0a0e2ab | facet groups with counts and tag search; at 390 a "Filters" button (44px) opens a sheet of 44px facet buttons, Escape closes it
C6-PS-006 | PASS | 1440 | b0a0e2ab | category chip "Remove Category: Encoding & Codecs"; Clear all -> ?q=ffmpeg
C6-PS-008 | PASS | 1440/820/390 | b0a0e2ab | page 2: numbers 32px @1440, 44x44 @820/390, Previous/Next 44px; typed jump 4+Enter -> ?q=ffmpeg&page=4
C6-PS-009 | PASS | 1440 | b0a0e2ab | empty results offer Clear search, Browse categories (/categories), Advanced discovery (/advanced)
C6-PS-012 | PASS | 1440 | b0a0e2ab | /advanced tabs (real clicks) ?tab=metrics|export; deep link ?tab=export selects Export; browser Back -> ?tab=export (Export selected), Forward -> ?tab=metrics
C6-PS-013 | PASS | 1440 | b0a0e2ab | Explorer: search input, Sort categories button 44px, 19 category cards, 11 expanders, external preview links
C6-PS-015 | PASS | 1440 | b0a0e2ab | category expander aria-expanded false->true; category link 40px; external links rel noopener noreferrer
C6-PS-016 | PASS | 1440 | b0a0e2ab | Metrics Overview "Total Resources 3,827 +3 this week, Categories 9"; Categories sub-tab lists Media Tools 705 18%, Encoding & Codecs 580 15%
C6-PS-022 | PASS | 1440 | b0a0e2ab | Browse All Resources -> /categories and Explore Categories -> /category/community-events, both 44px (839fc79f; same build)
C6-PS-061 | PASS | 1440/820 | b0a0e2ab | Clerk "Use phone" 62x24 / hit 24 @1440 (NEW-018 fix), 44/44 @820; 390 read lost the session (44/44 on 140ab560)
C6-PS-063 | PASS | 1440/820/390 | b0a0e2ab | footer PRs welcome box 73x24, hit 24px at all widths (meets floor, zero margin)
C6-PC-051 | PASS | 1440 | b0a0e2ab | Back button 44px: no in-app history -> /category/media-tools; with history -> previous page
C6-PC-052 | PASS | 1440 | b0a0e2ab | resource chips /category, /subcategory and /tag/* all 44px
C6-PC-053 | PASS | 1440 | b0a0e2ab | "View on GitHub" 44px and canonical URL link 26px target=_blank rel=noopener noreferrer
C6-PC-059 | PASS | 1440 | b0a0e2ab | 8 related links, More in <subcategory> and View all in <category> links
C6-AX-001 | PASS | 1440 | b0a0e2ab | skip link first Tab stop (top=8), Enter -> #main focus on main; 26-stop Tab walk of shell/sidebar all with 2px solid outline; /privacy, /terms, /code-of-conduct each 1 main, 1 h1, 1 banner (a first /privacy read of main=0 was a blank load)
C6-AX-004 | PASS | 1440 | b0a0e2ab | fragment -> /tag/streaming -> Back returns to /tag/hls#related-topics-heading, scroll 3568, focus on heading; Forward -> /tag/streaming
C6-PC-008 | PASS | 1440 | b0a0e2ab | sidebar More links: /, repo, /submit, /journeys, /advanced, /settings/theme, /?context=account, /about
C6-PC-012 | PASS | 1440 | b0a0e2ab | Collapse sidebar -> 56px rail with 44x44 icons; Expand -> 280px
C6-PC-021 | PASS | 1440 | b0a0e2ab | Escape closes palette and focus returns to header-search-trigger (re-run; first read was pre-settle); Ctrl+K toggles; selecting an item closes
C6-PC-004 | PASS | 1440 | b0a0e2ab | keyboard Enter on the search button, click, Ctrl+K, Meta+K and "/" open the palette; focus lands in the input; "/" typed in a field stays text
C6-PC-024 | PASS | 1440 | b0a0e2ab | seeded recents ["dash","hls"]: selecting "hls" fills the input, Clear removes the key and rows, focus stays in the palette input
C6-PC-055 | PASS | 1440 | b0a0e2ab | guest Add bookmark -> localStorage guest-bookmarks-v1 gets {id:190396}, 0 non-GET requests; remove empties it. Notes/collections/Undo need an account (not exercised)
C6-PC-056 | UNVERIFIED | 1440 | b0a0e2ab | Share in headless Chrome shows "Unable to share — Please copy the URL manually" (designed fallback); native share and clipboard success cannot be exercised headless
C6-PS-017 | PASS | 1440 | b0a0e2ab | six format cards markdown/json/csv/pdf/html/yaml, 114px high
C6-PS-018 | PASS | 1440 | b0a0e2ab | content switches descriptions/tags/categories/groupByCategory; toggling descriptions flips aria-checked (24x24 @1440; 44px wrapper hit @820/390 verified 839fc79f)
C6-PS-019 | PASS | 1440 | b0a0e2ab | Clear All -> 0 categories and "Export 0 Resources" disabled; Select All -> 9
C6-PS-057 | PASS | 1440 | b0a0e2ab | reduced motion emulated: /, /search, /advanced, /category all matches=true, scroll-behavior auto, 0 running animations
C6-AX-012 | PASS | 1440 | b0a0e2ab | reduced motion: card transition 1e-05s, scroll-behavior auto, same-page anchor jump lands at scrollY 3568 within 300ms
C6-AX-003 | PASS | 1440 | b0a0e2ab | direct /tag/hls#related-topics-heading keeps the hash, focus on the heading, scrollY 3568; keyboard Enter on the same-page link did the same on 839fc79f
C6-AX-002 | PASS | 1440 | b0a0e2ab | loading /, /categories, /search, /advanced, /submit, /about without a hash leaves hash empty, scrollY 0, 1 main each
C6-PC-062 | PASS | 1440 | b0a0e2ab | blocked lazy chunk /assets/Advanced-D8vSQd3a.js, client nav to /advanced -> h1 "This page failed to load" (role=alert), Reload page 44px; Reload -> Advanced loads (4 tabs). Offline variant and the 60s per-URL auto-reload guard verified on 839fc79f (App.tsx:262-291)
C6-PS-020 | PASS | 1440 | b0a0e2ab | export downloads each create a blob: JSON 1,484,130 B, CSV 1,087,386, Markdown 1,019,516, HTML 1,793,304, YAML 1,303,946, PDF 2,609,597 (sizes track the catalog count); 0 non-GET requests; double-click -> single download on 839fc79f
C6-PS-060 | PASS | 1440 | b0a0e2ab | Metrics tab (Overview/Categories values) reached and all six export formats executed (PS-016, PS-020)
C6-PS-003 | PASS | 1440 | b0a0e2ab | Sort results options Relevance/Name A–Z/Name Z–A/Newest/Oldest (44px); choosing an option applies it (&sort=name-asc; my selector matched A–Z, not a defect)
C6-PC-033 | PASS | 1440 | b0a0e2ab | home tag pills "#SRT" /?tags=SRT, "#UDP", "#video transport" 44px; click -> /?tags=SRT (re-verified 839fc79f; this pass's click read lost the page). No +N more/Show fewer on home cards (max 3 pills)
C6-PC-042 | PASS | 1440 | b0a0e2ab | panel facets: 24 tag buttons with counts, "Search tags" input, picking a tag -> ?tags=open-source, Clear all -> no params
C6-PC-048 | PASS | 1440/390 | b0a0e2ab | tag related links hit 26px (box 25px) at 1440 and 390, all five links; no overlap (NEW-016 holds)
C6-PC-026 | PASS | 1440 | b0a0e2ab | /api/home, nav and kinds fetches rejected (client nav from /about): role=alert "Couldn't load categories. Retry" + "Error · unavailable We couldn't load the catalog", Retry 44px; after unblock Retry -> h1 "Awesome Video Resources", 0 alerts
C6-PC-020 | UNVERIFIED | 1440/820/390 | b0a0e2ab | Decline, Privacy link, Escape-for-visit and Cookie settings (Cancel keeps denied; Save not pressed) verified in earlier passes; hit area 26/26/24px (NEW-010). "Allow analytics" not clicked (loads GA/Mixpanel/PostHog/Amplitude on production)
C6-PC-032 | UNVERIFIED | 1440 | b0a0e2ab | home card title -> /resource/ID verified; the external "Open Link" anchor only renders for external-URL cards and none were on the sampled home views
C6-PC-060 | UNVERIFIED | 1440 | b0a0e2ab | date/classification text not extracted by my probe; admin "Edit in Admin" is admin-only; image-failure branch not forced
C6-PS-007 | PASS | 1440 | b0a0e2ab | search result card: Favorite (guest) -> "Sign in to favorite" toast, Bookmark -> guest-bookmarks-v1 gets the id, Suggest an edit -> sign-in toast; title -> /resource/ID
C6-PS-014 | PASS | 1440 | b0a0e2ab | Explorer tag chips are aria-pressed buttons; selecting one -> 1 pressed + "Clear all", Clear all -> 0 pressed
C6-PS-021 | UNVERIFIED | 1440 | b0a0e2ab | /advanced reads the corpus via a pre-bundle early fetch that an init-script wrapper cannot intercept, so catalog-error/Retry and empty-corpus branches cannot be forced from a guest browser
C6-PS-054 | PASS | 1440 | b0a0e2ab | footer Contact maintainers: empty submit shows the four field errors, aria-invalid on all four, dialog stays open, 0 POST requests; Cancel closes. A real submit was not sent
C6-PS-058 | UNVERIFIED | 1440 | b0a0e2ab | keyboard walk done for shell (26 Tabs), cards in 3 views, drawer (24 Tabs), contact and cookie dialogs, fragments; not every secondary page and dialog was walked
C6-PS-059 | FAIL | 820/1440 | b0a0e2ab | target sweep of 8 secondary pages at 1440 and 820: the only sub-floor target is the /submit guest "log in" link, box 31x23, hit 24px with zero margin at both widths (NEW-019, fix #166 pending). Legal pages are now clean (NEW-017). Not failures: sr-only breadcrumb Home/ellipsis, 24x24 export switches (44px wrapper hit at 820/390)
C6-AX-008 | PASS | 1440 | b0a0e2ab | /settings/theme (guest) radiogroups: Design system and Accent move with arrows (wrap) and Home/End; Font override ArrowRight -> Inter, End -> JetBrains Mono, Home -> first; page restyles each time; restored to editorial/crimson. Learning-preference and home-layout radios are signed-in only
C6-AX-009 | UNVERIFIED | - | b0a0e2ab | settings and notification-preference walks need a signed-in account
C6-AX-010 | FAIL | 1440/820/390 | b0a0e2ab | target sizes: the only remaining sub-floor target is the /submit guest "log in" link (box 23px, hit 24px, zero margin; lead ruled it borderline, NEW-019, fix #166 pending). Legal/About inline links are 26px (NEW-017 fixed), tag related links 26px, Clerk "Use phone" 24px at 1440. Member/admin surfaces not in this guest lane
C6-AX-011 | UNVERIFIED | 1440 | b0a0e2ab | partial: computed WCAG ratios on / for Editorial x crimson/cyan/violet: 246 text nodes, lowest 4.57 (violet, "Search" on dark), none below 4.5; earlier passes covered Geist and more accents (lowest 4.69/4.93). Not every accent, system and page type, and grain/gradient overlays are not in computed colours
C6-AX-013 | PASS | 1440 | b0a0e2ab | offline states on palette (PC-025), search, taxonomy listing and route navigation ("Couldn't load this page — you appear to be offline", Retry 44px) with recovery on reconnect
C6-AX-014 | PASS | 1440 | b0a0e2ab | offline client navigation to /advanced -> "Couldn't load this page — you appear to be offline"; on reconnect the page recovered with no click, Advanced Features rendered with 4 tabs within 1.5s
C6-AX-015 | UNVERIFIED | 1440 | b0a0e2ab | a loading p[role=status] region exists and results replace it; error cards use role=alert; comparing skeleton/empty/unavailable semantics needs a real screen reader
C6-AX-016 | UNVERIFIED | 1440 | b0a0e2ab | guest bookmark toast renders li[data-state=open] "Saved on this device" plus a transient span[role=status][aria-live=assertive] announcement within 250ms; real speech needs a screen reader
C6-AX-017 | UNVERIFIED | - | b0a0e2ab | needs an actual screen reader (VoiceOver/NVDA)
C6-AX-018 | UNVERIFIED | - | b0a0e2ab | needs a real coarse-pointer device

## TOTALS (rev b0a0e2ab, 119 S2-1 rows)
PASS 101, FAIL 2 (AX-010, PS-059: both are the /submit guest "log in" link, 31x23 box / 24px hit, zero margin = NEW-019, fix #166 pending), UNVERIFIED 16 (PC-007, 020, 027, 032, 035, 056, 060, 065; PS-021, 058; AX-009, 011, 015, 016, 017, 018). NEW-017, NEW-018 measured on 140ab560 (PASS); NEW-019 PASS on /journey/7, borderline FAIL on /submit. Version re-checked before every probe script and at rows 44, 59, 78, 93, 99 and 119: unchanged at b0a0e2ab. "Forgot password?" not measured (would need a Clerk sign-in attempt); covered by the shared formFieldAction style per lead.
