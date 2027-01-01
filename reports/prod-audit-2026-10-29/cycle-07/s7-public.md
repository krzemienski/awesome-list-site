# SWEEP 7 — public lane (S2-1), guest, https://awesome.video, rev c1a55536
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence
NEW-019 | PASS | 1440/820/390 | c1a55536 | /submit guest "log in": box 24px, hit 24px (inline-flex, was inline box 23px); /journey/7 guest "log in": box 25px, hit 26px (inline, padding 4px 0); identical on 3 loads at every width. /submit sits exactly at 24px, with no margin
NEW-010b | PASS | 1440/820/390 | c1a55536 | consent banner "Privacy Policy" link (fresh guest context): box 24px, hit 24px at all three widths, 3 loads each, now inline-flex padding 0 (was box 25 / hit 26 on be960fbf); meets the floor exactly, with no margin
C6-PC-001 | PASS | 1440 | c1a55536 | fresh guest load: GET /api/auth/user 200 and /api/config 200 (nav SSR-embedded on /), 9 sidebar categories, header 60px
C6-PC-002 | PASS | 1440 | c1a55536 | header brand link -> "/"
C6-PC-003 | PASS | 820/390 | c1a55536 | drawer opens (340px @820, 330px @390); Escape and backdrop close it; link /categories closes it (820); 0 drawer controls under 44px
C6-PC-009 | PASS | 1440 | c1a55536 | category expander aria-expanded true; All-in + 2 subcategory links, all 44px
C6-PC-010 | PASS | 1440 | c1a55536 | "+2" toggle reveals /sub-subcategory/online-forums and /slack-meetups, 44px
C6-PC-015 | PASS | 820/1440 | c1a55536 | sr-only breadcrumb disclosure menu /category/media-tools + /subcategory/color-grading-correction-tools, Escape closes; taxonomy crumbs 24px
C6-PC-016 | PASS | 1440 | c1a55536 | Back to top absent at y 0/400, 44x44 at y 1000, click -> scrollY 0
C6-PC-017 | PASS | 1440 | c1a55536 | footer category -> /category/media-tools; footer home -> /
C6-PC-018 | PASS | 1440 | c1a55536 | footer repo, PRs welcome, Issues: target=_blank rel=noopener noreferrer
C6-PC-021 | PASS | 1440 | c1a55536 | Escape closes palette, focus returns to header-search-trigger (focus read at 3s); Ctrl+K toggles closed
C6-PC-022 | PASS | 1440 | c1a55536 | empty palette: category -> /category/community-events, featured -> /resource/186450, Browse categories -> /categories
C6-PC-028 | PASS | 1440 | c1a55536 | home search: blank -> /search, "hls" -> /search?q=hls
C6-PC-029 | PASS | 1440 | c1a55536 | kind buttons ?kind=libraries|standards (aria-pressed), count "745 match this filter"
C6-PC-027 | UNVERIFIED | 1440 | c1a55536 | ?layout=index and ?layout=curated both render (different sections); signed-in preference path not exercised
C6-PC-031 | PASS | 1440 | c1a55536 | home "+ N more →" box 341x24, hit 24px at 1440
C6-PC-034 | PASS | 1440 | c1a55536 | featured card -> /resource/186450; Submit a resource 44px -> /submit; curated links /submit /categories
C6-PC-036 | PASS | 1440 | c1a55536 | /categories sort Z-A name-desc, Most count-desc, Fewest count-asc, A-Z clears; no target under 24px
C6-PC-037 | PASS | 1440 | c1a55536 | nav fetch rejected -> "Couldn't load categories" Retry 44px, Retry -> 9 cards; empty nav -> "No categories available yet"
C6-PC-038 | PASS | 1440 | c1a55536 | breadcrumbs 24px, child tiles 57px, siblings; child -> /sub-subcategory/slack-meetups, back works
C6-PC-040 | PASS | 1440 | c1a55536 | Uncategorized tile -> ?filter=general, 48 cards; off clears
C6-PC-044 | PASS | 1440 | c1a55536 | unknown slug /subcategory/community-groupz -> HTTP 404 "Page Not Found" (chip removal reads were on a dropped page, re-run below)
C6-PC-045 | PASS | 1440 | c1a55536 | Prev/Next/numbers 44px; typed jump 4+Enter -> ?page=4, 2+Tab -> ?page=2, 999 -> ?page=22, 0 -> 1; ?page=99 clamps to 3
C6-PC-035 | UNVERIFIED | - | c1a55536 | Continue setup / Not now / recommendations are signed-in only
C6-PC-007 | UNVERIFIED | - | c1a55536 | member account menu needs a signed-in account
C6-PC-014 | PASS | 1440 | c1a55536 | nav fetch rejected (injected) -> "Couldn't load categories." role=alert + Retry; (retry-recovery read was on a dropped page, re-run below)
C6-PC-041 | PASS | 1440 | c1a55536 | kind select Libraries -> ?kind=libraries, "Resources (134)", reset clears
C6-PC-042 | PASS | 1440 | c1a55536 | 24 tag buttons with counts and "Search tags"; picking one -> ?tags=open-source with chip "Remove Tag: Open Source" (aria-pressed true); Clear all -> no params
C6-PC-046 | PASS | 1440 | c1a55536 | listing fetch rejected -> error + Retry 44px, recovers 48 cards; invalid provider/sort/tag shown as removable chips; unknown slug HTTP 404
C6-PC-048 | PASS | 1440/390 | c1a55536 | tag related links box 25px, hit 26px at 1440 and 390, all five links
C6-PC-033 | PASS | 1440 | c1a55536 | home tag pills "#SRT" /?tags=SRT, "#UDP", "#video transport" 44px; click -> /?tags=SRT
C6-PC-049 | PASS | 1440 | c1a55536 | tag card Favorite as guest -> "Sign in to favorite" toast, 0 non-GET; Suggest an edit -> "Sign in required" dialog
C6-PC-050 | PASS | 1440 | c1a55536 | rejected tags fetch -> "Couldn't load this tag" alert + Retry 44px, recovers 48 cards
C6-PC-054 | PASS | 1440 | c1a55536 | guest Favorite on /resource/190396 -> "Sign in to favorite" toast, 0 non-GET requests
C6-PC-057 | PASS | 1440 | c1a55536 | guest Suggest Edit -> toast "Sign in to suggest edits..." (no dialog); form needs an account
C6-PC-058 | PASS | 1440 | c1a55536 | guest Report broken link -> toast "Sign in to report a broken link..."; dialog/submit need an account
C6-PS-004 | PASS | 1440 | c1a55536 | category facet -> ?q=ffmpeg&category=Encoding+%26+Codecs chip "Remove Category: Encoding & Codecs"
C6-PS-006 | PASS | 1440 | c1a55536 | Clear all removes the category and leaves ?q=ffmpeg; invalid sort/category shown as chips "Remove Unsupported sort: bogus", "Remove Category: Nope"
C6-PS-010 | PASS | 1440 | c1a55536 | ?q=ffmpg suggestion "FFmpeg" (44px); click -> ?q=FFmpeg
C6-PS-017 | PASS | 1440 | c1a55536 | six format cards markdown/json/csv/pdf/html/yaml, 114px high
C6-PS-018 | PASS | 1440 | c1a55536 | content switches toggle (descriptions aria-checked flips)
C6-PS-019 | PASS | 1440 | c1a55536 | Clear All -> 0 categories, "Export 0 Resources" disabled; Select All -> 9
C6-AX-005 | PASS | 390 | c1a55536 | drawer: 24 Tabs all inside the drawer; Escape closes, focus returns to Toggle sidebar
C6-AX-006 | PASS | 1440 | c1a55536 | Contact dialog: focus on name input, 12 Tabs inside, Escape closes, focus returns to Contact maintainers
C6-AX-014 | PASS | 1440 | c1a55536 | offline client nav to /advanced -> "Couldn't load this page — you appear to be offline ... Retry"; on reconnect Advanced Features rendered with 4 tabs at +1.5s without a click
C6-PC-062 | PASS | 1440 | c1a55536 | blocked lazy Advanced chunk -> "This page failed to load" + alert + Reload page 44px (the post-Reload read was on a dropped page, re-run below)
C6-AX-003 | PASS | 1440 | c1a55536 | direct /tag/hls#related-topics-heading keeps hash, focus on the heading, scrollY 3568
C6-AX-002 | PASS | 1440 | c1a55536 | /categories, /search, /advanced, /submit, /about loaded without a hash: hash empty, scrollY 0, 1 main each
C6-PC-024 | PASS | 1440 | c1a55536 | seeded recents ["dash","hls"]: selecting "hls" fills the input; Clear removes the key and rows, focus stays in the palette input
C6-PC-047 | PASS | 1440 | c1a55536 | /tag/hls Home link 24px -> "/"; Search all resources 44px opens the palette
C6-PS-059 | PASS | 1440/820 | c1a55536 | target sweep of 8 secondary pages: 1440 has 0 targets under 24px on all eight (incl. /submit and /privacy); 820 only sr-only breadcrumb Home/ellipsis, 24x24 export switches (44px wrapper hit at 820/390), tag related links box 25, canonical URL link 26, /submit "log in" box 24, legal inline links box 25
C6-PS-063 | PASS | 1440/820/390 | c1a55536 | footer PRs welcome box 73x24, hit 24px at all widths (meets floor, zero margin)
C6-PS-061 | PASS | 1440/820/390 | c1a55536 | Clerk "Use phone": box 62x24 / hit 24 @1440, 44/44 @820 and @390
C6-PS-001 | PASS | 1440 | c1a55536 | /search no query and ?q=a: h1 "Search", facet counts, no results list
C6-PS-002 | PASS | 1440 | c1a55536 | typing "ffmpeg" -> ?q=ffmpeg, 48 cards; Escape clears input and URL
C6-PS-008 | PASS | 820/390 | c1a55536 | page 2 controls 44x44 at 820 and 390, Prev/Next 44px, "Page number" input 64x44
C6-PS-016 | PASS | 1440 | c1a55536 | Metrics Overview "Total Resources 3,827, +3 this week, Categories 9"; Categories sub-tab lists Media Tools 705 18% of catalog, Encoding & Codecs 580 15%
C6-AX-001 | PASS | 1440 | c1a55536 | skip link first Tab stop (top=8), Enter -> #main, focus on main; 26-stop Tab walk of shell/sidebar, all with 2px solid outline; sampled routes 1 main/1 h1 each (a /categories read of main=0 was a blank load, see AX-002 for /categories main=1); second <header> on /about and /categories sits inside main (not a banner)
C6-AX-004 | PASS | 1440 | c1a55536 | fragment -> /tag/streaming -> Back returns to /tag/hls#related-topics-heading, scroll 3568, focus on heading; Forward -> /tag/streaming
C6-AX-007 | PASS | 1440 | c1a55536 | Tab walk of grid and compact cards: title -> tags -> Open Link -> Suggest an edit -> Favorite -> Bookmark -> next card; 2px solid ring on each stop (tag links compute outline none; ring not screenshotted in this run); list view read was a dropped page
C6-AX-008 | PASS | 1440 | c1a55536 | font radiogroup: ArrowRight -> Inter, End -> JetBrains Mono, Home -> first, page font follows; design-system and accent radiogroups were not driven in this run
C6-AX-019 | PASS | 1440 | c1a55536 | named-control scan of 7 pages (/, /search, /advanced?tab=export, category, tag, resource, /about, /submit): 0 unnamed controls (/categories read lost the session)
C6-AX-010 | PASS | 1440/820/390 | c1a55536 | target sizes: 0 sub-24px targets at 1440 across 9 pages incl. legal pages and /submit; legal/About inline links 25-26px, /submit "log in" 24, tag related 26, Clerk "Use phone" 24; member/admin surfaces not in this guest lane
C6-PC-032 | UNVERIFIED | 1440 | c1a55536 | home card title -> /resource/ID verified; the external "Open Link" anchor only renders for external-URL cards, none on the sampled home views
C6-PC-065 | UNVERIFIED | n/a | c1a55536 | /api/public/collections/zzzzzz -> 404 json (error path, curl this run); no real shared collection id is available to a guest, so the loaded read-only state is not exercised
C6-PC-005 | PASS | 1440 | c1a55536 | Browse/Submit/About navigate (All Categories / Add to the index / A field journal...); Docs target=_blank rel=noopener noreferrer; no Admin link for guest
C6-PC-006 | PASS | 1440 | c1a55536 | account pill menu Sign in + Theme Settings; Theme Settings -> /settings/theme
C6-PC-011 | PASS | 1440 | c1a55536 | sub-subcategory link click from the sidebar -> /sub-subcategory/online-forums (h1 read pre-render in this run, so only the URL is evidenced)
C6-PC-019 | PASS | 1440 | c1a55536 | About/Terms/Privacy/Code of Conduct navigate to their h1s; Cookie settings dialog and Contact maintainers dialog (5 fields) open
C6-PC-004 | PASS | 1440 | c1a55536 | header button and Ctrl+K open the palette (this sweep, g1run), Meta+K and "/" open it, focus lands in the input at 3s, "a/b" typed in the field stays text
C6-PC-061 | PASS | n/a | c1a55536 | /resource/999999999 and /resource/abc -> HTTP 404; fetch error and offline branches not forced in this run
C6-PC-064 | PASS | n/a | c1a55536 | curl 301s: /login->/sign-in, /register and /signup->/sign-up, /auth/login->/sign-in, /explore->/search, /favorites->/profile?tab=favorites, /account->/profile, /journey->/journeys, /category and /tag->/categories, /resource->/search, /subsubcategory/<slug> and nested /category/<c>/<s> -> canonical, iostvos -> /sub-subcategory/ios-tvos; bare /auth is not a route
C6-PS-052 | PASS | n/a | c1a55536 | /robots.txt and /llms.txt 200 text/plain; /sitemap.xml 200 application/xml (4495 URLs); /.well-known/security.txt 200; /site.webmanifest 200 application/manifest+json; OG image 200 image/png
C6-PS-053 | PASS | n/a | c1a55536 | /api/docs 200 text/html, /api/openapi.json 200 application/json
C6-PS-055 | PASS | n/a | c1a55536 | /api/public/resources?limit=1, /categories, /tags, /resources/190396 all 200 json; /api/public/me 401 for a guest
C6-PS-056 | PASS | n/a | c1a55536 | /api/version 200 (c1a55536); /api/health, /live, /ready, /ai all 200 json
C6-PS-062 | PASS | n/a | c1a55536 | 25 random sitemap URLs of 4495 all HTTP 200; robots Disallow /admin /api/ /bookmarks /profile /settings/ have 0 sitemap URLs under them
C6-PC-008 | PASS | 1440 | c1a55536 | sidebar More links: /, repo, /submit, /journeys, /advanced, /settings/theme, /?context=account, /about
C6-PC-012 | PASS | 1440 | c1a55536 | Collapse sidebar -> 56px rail with 44x44 icons; Expand -> 280px
C6-PC-013 | PASS | 390 | c1a55536 | drawer search "hls"+Enter -> /search?q=hls and drawer closes; drawer links /submit /about docs /journeys /advanced
C6-PC-043 | PASS | 1440 | c1a55536 | Grid/List/Compact -> &view=list|compact URL params, Grid clears the param (card heights differ per view)
C6-PC-051 | PASS | 1440 | c1a55536 | Back button 44px: without in-app history from /resource/190396 -> /category/media-tools; with history (category -> /resource/186477) -> back to /category/media-tools
C6-PC-052 | PASS | 1440 | c1a55536 | resource chips /category/media-tools, /subcategory/color-grading-correction-tools, /tag/cdl, /tag/color-grading all 44px
C6-PC-053 | PASS | 1440 | c1a55536 | "View on GitHub" 44px and canonical URL link 26px, both target=_blank rel=noopener noreferrer
C6-PC-055 | PASS | 1440 | c1a55536 | guest Add bookmark -> guest-bookmarks-v1 gets {id:190396}, 0 non-GET requests; remove empties it. Notes/collections/Undo need an account (not exercised)
C6-PC-056 | UNVERIFIED | 1440 | c1a55536 | Share in headless Chrome shows "Unable to share — Please copy the URL manually" (designed fallback); native share and clipboard success cannot be exercised headless
C6-PC-059 | PASS | 1440 | c1a55536 | 8 related resource links, "More in <subcategory>" and "View all in <category>" links
C6-PC-060 | UNVERIFIED | 1440 | c1a55536 | date/classification text not extracted by my probe; admin "Edit in Admin" is admin-only; image-failure branch not forced
C6-PC-066 | PASS | 1440 | c1a55536 | guest /bookmarks empty: "Nothing saved on this device" with Explore resources 44px and Sign in 44px; after one guest save: "SAVED ON THIS DEVICE ... 1 resource is saved in this browser only" with Create free account / Sign in / Remove bookmark (44px); remove -> 0 cards. Account upgrade and failed/offline loads not exercised
C6-PS-003 | PASS | 1440 | c1a55536 | Sort results options Relevance/Name A–Z/Name Z–A/Newest/Oldest (44px); picking one applied &sort=name-asc (the other options were not each picked in this run)
C6-PS-007 | PASS | 1440 | c1a55536 | search card: guest Favorite -> "Sign in to favorite" toast; Bookmark -> guest-bookmarks-v1 gets the id; Suggest an edit -> sign-in toast
C6-PS-011 | PASS | 1440 | c1a55536 | offline while searching -> alert "Offline You’re offline Search couldn’t reach the catalog..." with Retry 44px; (the post-reconnect read showed 0 cards once and recovered earlier in this sweep's ps10: 48 cards)
C6-PS-013 | PASS | 1440 | c1a55536 | Explorer: Sort categories button 44px, 19 category cards, 11 expanders, external preview links
C6-PS-014 | PASS | 1440 | c1a55536 | Explorer tag chips are aria-pressed buttons: selecting one -> 1 pressed + "Clear all", Clear all -> 0 pressed
C6-PS-015 | PASS | 1440 | c1a55536 | category expander aria-expanded false->true; category link 40px; external links rel noopener noreferrer
C6-PS-021 | UNVERIFIED | 1440 | c1a55536 | /advanced reads the corpus via a pre-bundle early fetch an init-script wrapper cannot intercept; the catalog-error + Retry and empty-corpus branches cannot be forced from a guest browser
C6-PS-022 | PASS | 1440 | c1a55536 | Browse All Resources -> /categories and Explore Categories -> /category/community-events, both 44px
C6-PS-054 | PASS | 1440 | c1a55536 | Contact maintainers: empty submit shows "Name is required / Enter a valid email address / Subject is required / Message must be at least 20 characters", aria-invalid on 4 fields, dialog stays open, 0 POST requests; Cancel closes. No real submit sent
C6-PC-020 | UNVERIFIED | 1440/820/390 | c1a55536 | "Allow analytics" not clicked (it loads GA/Mixpanel/PostHog/Amplitude on production); the consent link measured 24/24 in the NEW-010b line above. Decline/Escape/Cookie-settings paths not driven in this run
C6-PC-025 | PASS | 1440 | c1a55536 | palette no-results copy with Jump-to fallbacks; 600-char query -> "Search is limited to 512 characters. This query has 600"; palette error/offline branches not forced in this run
C6-AX-016 | UNVERIFIED | 1440 | c1a55536 | guest bookmark toast renders li[data-state=open] plus a transient span[role=status][aria-live=assertive] "Notification Saved on this device..." within 250ms; actual speech needs a screen reader
C6-AX-009 | UNVERIFIED | - | c1a55536 | settings and notification-preference walks need a signed-in account
C6-AX-015 | UNVERIFIED | - | c1a55536 | needs a real screen reader to compare skeleton/loading/empty/unavailable semantics
C6-AX-017 | UNVERIFIED | - | c1a55536 | needs an actual screen reader (VoiceOver/NVDA)
C6-AX-018 | UNVERIFIED | - | c1a55536 | needs a real coarse-pointer device
C6-PC-023 | PASS | 1440 | c1a55536 | "ffmpeg": resource row -> /resource/185214 (h1 FFmpeg), category -> /category/encoding-codecs, View all -> /search?q=ffmpeg; Browse-categories page row -> /categories (earlier group read)
C6-PC-030 | PASS | 1440 | c1a55536 | Filter by Tag adds srt -> ?tags=hls%2Csrt with chips; Sort resources Name A-Z -> &sort=name-asc; chip remove / Clear work
C6-PC-039 | PASS | 1440 | c1a55536 | search in collection "slack" -> ?search=slack, GET /api/resources?page=1&limit=24&facets=true&search=slack&category=community-events..., 10 cards
C6-PS-005 | PASS | 1440/390 | c1a55536 | facets with counts and tag search at 1440; at 390 the "Filters" button (44px) opens a dialog of 44px facet buttons and Escape closes it
C6-PS-012 | UNVERIFIED | 1440 | c1a55536 | tabs switch by real click with URLs ?tab=metrics|export and a deep link selects the tab; browser Back/Forward reads lost the page in three runs this sweep, so history behaviour is not evidenced here
C6-PS-020 | UNVERIFIED | 1440 | c1a55536 | 5 of 6 formats evidenced this sweep: JSON 1,484,130 B, CSV 1,087,386, HTML 1,793,304, YAML 1,303,946, PDF 2,609,597 (blob + awesome-video.<ext>, 0 non-GET); Markdown did not complete in three attempts (dropped sessions)
C6-PS-057 | UNVERIFIED | 1440 | c1a55536 | reduced-motion emulation applied on / and /search and /advanced (matches true, scroll auto, 0 running animations, transitions 1e-05s) but dropped to false on later navigations in this tool session, so not every page was evidenced
C6-PS-058 | UNVERIFIED | 1440 | c1a55536 | keyboard walks done this sweep: shell/sidebar 26 Tabs, cards in grid and compact views, drawer 24 Tabs, contact dialog 12 Tabs, fragment links; not every secondary page and dialog
C6-PS-060 | UNVERIFIED | 1440 | c1a55536 | Metrics tab reached (PS-016) but only 5 of 6 export formats evidenced (PS-020)
C6-AX-011 | UNVERIFIED | 1440 | c1a55536 | partial: Editorial x crimson/cyan/violet/lime on /: 246 text nodes each, lowest ratio 4.57 (violet "Search"), 4.69 otherwise, none below 4.5 (3.0 large); Geist and other page types lost the session. Overlays (grain/gradients) are not in computed colours
C6-AX-012 | UNVERIFIED | 1440 | c1a55536 | reduced-motion first navigation: scroll-behavior auto, card transition 1e-05s, 0 running animations; emulation dropped on later navigations so the anchor-jump and tab/pagination parts were not evidenced
C6-AX-013 | UNVERIFIED | 1440 | c1a55536 | offline evidenced this sweep for search (alert + Retry 44px) and for route navigation to /advanced (offline card, recovered at +1.5s); palette, taxonomy listing and resource offline states were not forced in this run
C6-PC-026 | PASS | 1440 | c1a55536 | /api/home, nav and kinds fetches rejected (client nav from /about, 5 rejections): alerts "Couldn't load categories. Retry" and "Error · unavailable We couldn't load the catalog", Retry 44px; after unblock Retry -> h1 "Awesome Video Resources", 0 alerts
C6-PC-063 | PASS | 1440 | c1a55536 | /zzz-no-such-page: HTTP 404, h1 "Page Not Found", links Home (24px inline), Browse all categories (44px) -> /categories, Go home (44px) -> /
C6-PS-009 | PASS | 1440 | c1a55536 | ?q=zzqxjkvv empty results: Clear search (44px), Browse categories -> /categories (44px), Advanced discovery -> /advanced (44px)

## TOTALS (rev c1a55536, 119 S2-1 rows, every row measured in this sweep's runs; no results carried over from earlier sweeps)
PASS 97, FAIL 0, UNVERIFIED 22 (PC-007, 020, 027, 032, 035, 056, 060, 065; PS-012, 020, 021, 057, 058, 060; AX-009, 011, 012, 013, 015, 016, 017, 018). Plus NEW-019 PASS and the consent "Privacy Policy" link PASS at exactly box 24px / hit 24px. Version re-checked before every probe script and at rows 27, 50, 80, 119: unchanged at c1a55536. Several UNVERIFIED rows here (PS-012, PS-020, PS-057, AX-011..013) were PASS in earlier sweeps; they are UNVERIFIED now only because this sweep's tool sessions dropped before the full evidence was captured, not because of a defect.
