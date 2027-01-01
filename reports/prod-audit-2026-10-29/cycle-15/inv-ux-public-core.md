| C6-PC-001 | ux-public-core | Global shell | Bootstrap identity, public config and navigation | /api/auth/user, /api/config, /api/awesome-list/nav | P2 |
| C6-PC-002 | ux-public-core | Header | Activate AWESOME.VIDEO brand | UI/client state; no direct API named | P0 |
| C6-PC-003 | ux-public-core | Header/drawer | Toggle sidebar; close by link, backdrop and Escape | UI/client state; no direct API named | P0 |
| C6-PC-004 | ux-public-core | Header search | Open palette by button, Ctrl/Cmd+K and `/` outside fields | UI/client state; no direct API named | P0 |
| C6-PC-005 | ux-public-core | Header primary nav | Use Browse, Submit, About, Docs and conditional Admin | UI/client state; no direct API named | P0 |
| C6-PC-006 | ux-public-core | Account menu, guest | Open Sign in, Theme Settings and Saved resources | UI/client state; no direct API named | P0 |
| C6-PC-007 | ux-public-core | Account menu, member | Open Profile, Bookmarks, Notifications, Settings, Theme, conditional Admin, Sign out | /api/notifications?limit=50 | P2 |
| C6-PC-008 | ux-public-core | Sidebar navigation | Use Home and More navigation links | UI/client state; no direct API named | P0 |
| C6-PC-009 | ux-public-core | Sidebar taxonomy | Expand/collapse a category and choose All in category | UI/client state; no direct API named | P0 |
| C6-PC-010 | ux-public-core | Sidebar taxonomy | Open subcategory and nested disclosure | UI/client state; no direct API named | P0 |
| C6-PC-011 | ux-public-core | Sidebar taxonomy | Choose sub-subcategory and Uncategorized links | UI/client state; no direct API named | P0 |
| C6-PC-012 | ux-public-core | Compact rail | Collapse/expand rail; use Home, category and source icons | UI/client state; no direct API named | P0 |
| C6-PC-013 | ux-public-core | Mobile drawer | Submit search and use Home/Submit/About/Admin/More links | UI/client state; no direct API named | P0 |
| C6-PC-014 | ux-public-core | Sidebar data states | Load nav; retry nav failure; render genuine empty tree | /api/awesome-list/nav | P2 |
| C6-PC-015 | ux-public-core | Breadcrumbs | Use screen-reader breadcrumb links and resource ancestor disclosure | UI/client state; no direct API named | P2 |
| C6-PC-016 | ux-public-core | Back to top | Scroll past 600px and activate Back to top | UI/client state; no direct API named | P0 |
| C6-PC-017 | ux-public-core | Footer navigation | Use footer Home and category links | UI/client state; no direct API named | P2 |
| C6-PC-018 | ux-public-core | Footer source links | Open repository, PRs welcome, docs and Issues | UI/client state; no direct API named | P0 |
| C6-PC-019 | ux-public-core | Footer policy/contact | Open About, Terms, Privacy, Conduct, Sitemap, Cookie settings and conditional contact links | /api/config | P0 |
| C6-PC-020 | ux-public-core | Analytics consent | Accept, Decline, open Privacy, dismiss with Escape, reopen settings | UI/client state; no direct API named | P0 |
| C6-PC-021 | ux-public-core | Search palette | Close via Escape, close button, Ctrl/Cmd+K and navigation | UI/client state; no direct API named | P0 |
| C6-PC-022 | ux-public-core | Empty search palette | Choose category, featured resource and page jumps | /api/categories, /api/home | P2 |
| C6-PC-023 | ux-public-core | Search palette results | Query and choose resource, category, page or View all | /api/resources?search=…&page=1&limit=24 | P0 |
| C6-PC-024 | ux-public-core | Recent searches | Select recent query and Clear recents | UI/client state; no direct API named | P0 |
| C6-PC-025 | ux-public-core | Palette states | Trigger loading, error/Retry, offline, no results, over-limit and auxiliary failures | UI/client state; no direct API named | P2 |
| C6-PC-026 | ux-public-core | `/` Home data states | Load index/curated home and recover failures | /api/home, /api/awesome-list/nav, /api/awesome-list, /api/resources/kinds/counts | P2 |
| C6-PC-027 | ux-public-core | Home layout | Switch Index/Curated via preference or `?layout=` | /api/user/preferences | P0 |
| C6-PC-028 | ux-public-core | Home search | Submit visible catalog search with blank and nonblank queries | UI/client state; no direct API named | P0 |
| C6-PC-029 | ux-public-core | Home kind strip | Toggle Tools, Libraries, Standards, Events and Protocols | /api/resources/kinds/counts | P0 |
| C6-PC-030 | ux-public-core | Home tag/sort filters | Open tag popover, search/select tags, sort, remove chips and Clear all | UI/client state; no direct API named | P0 |
| C6-PC-031 | ux-public-core | Home category index | Open category, subcategory and +N more links | UI/client state; no direct API named | P0 |
| C6-PC-032 | ux-public-core | Home resource cards | Open title/details and external Open Link | UI/client state; no direct API named | P0 |
| C6-PC-033 | ux-public-core | Home resource tags | Activate tag pill and +N more/Show fewer | UI/client state; no direct API named | P0 |
| C6-PC-034 | ux-public-core | Home rail and CTAs | Open recent/featured cards and Submit resource | UI/client state; no direct API named | P2 |
| C6-PC-035 | ux-public-core | Home account context | Use Continue setup, Not now, recommendation heading, sign-in and Browse recommendations | UI/client state; no direct API named | P0 |
| C6-PC-036 | ux-public-core | `/categories` | Change sort among A–Z, Z–A, most and fewest resources | UI/client state; no direct API named | P2 |
| C6-PC-037 | ux-public-core | `/categories` cards and states | Open category cards; retry error; render empty | UI/client state; no direct API named | P2 |
| C6-PC-038 | ux-public-core | Taxonomy navigation | Use Browse back, breadcrumbs, child tiles, siblings and parent tile | UI/client state; no direct API named | P0 |
| C6-PC-039 | ux-public-core | Taxonomy tools | Toggle Filters & view and search within collection | /api/resources | P0 |
| C6-PC-040 | ux-public-core | Taxonomy scope | Select child/Uncategorized and toggle Uncategorized tile | UI/client state; no direct API named | P0 |
| C6-PC-041 | ux-public-core | Taxonomy kind/sort | Change resource kind and Default/A–Z/Z–A sort | UI/client state; no direct API named | P0 |
| C6-PC-042 | ux-public-core | Taxonomy facets | Toggle provider, format, skill and tags in sidebar/sheet; search tags; Clear all | UI/client state; no direct API named | P0 |
| C6-PC-043 | ux-public-core | Taxonomy views/cards | Switch Grid/List/Compact and use title, details, external, tag and personal actions | UI/client state; no direct API named | P0 |
| C6-PC-044 | ux-public-core | Taxonomy active filters | Remove scope/search/facet chips; Clear all; accept fuzzy suggestion; remove invalid/unknown filters | UI/client state; no direct API named | P0 |
| C6-PC-045 | ux-public-core | Taxonomy pagination | Use Previous/Next, numbered links and typed page jump incl. Enter/blur | /api/awesome-list/listing, /api/resources | P2 |
| C6-PC-046 | ux-public-core | Taxonomy states | Exercise loading, listing/facet errors, offline, invalid filters, 404 and empty/populated results | UI/client state; no direct API named | P2 |
| C6-PC-047 | ux-public-core | `/tag/:slug` navigation | Use Back to Home and Search all resources | UI/client state; no direct API named | P0 |
| C6-PC-048 | ux-public-core | Tag related topics | Open inline related links and All related topics fragment | UI/client state; no direct API named | P0 |
| C6-PC-049 | ux-public-core | Tag resource cards | Use title/details/external, favorite, bookmark, edit and tag actions | UI/client state; no direct API named | P0 |
| C6-PC-050 | ux-public-core | Tag pagination/states | Use page links and typed jump; trigger loading, error, offline, empty and out-of-range | /api/resources?tags=…&facets=true | P2 |
| C6-PC-051 | ux-public-core | `/resource/:id` Back | Activate Back with and without in-app history | UI/client state; no direct API named | P0 |
| C6-PC-052 | ux-public-core | Resource taxonomy/tags | Open category, subcategory, sub-subcategory and tag chips | UI/client state; no direct API named | P0 |
| C6-PC-053 | ux-public-core | Resource external links | Use primary visit and Canonical URL | /api/interactions | P0 |
| C6-PC-054 | ux-public-core | Resource Favorite | Add/remove favorite and trigger failure/auth states | /api/favorites/:id | P2 |
| C6-PC-055 | ux-public-core | Resource Bookmark | Save/remove; edit notes; select collections; Undo | /api/bookmarks/:id | P0 |
| C6-PC-056 | ux-public-core | Resource Share | Share through native sheet, cancellation and clipboard fallback | UI/client state; no direct API named | P2 |
| C6-PC-057 | ux-public-core | Resource Suggest Edit | Open auth wall, then edit title/URL/description/taxonomy and submit | /api/resources/:id/edits | P0 |
| C6-PC-058 | ux-public-core | Resource Report broken link | Open report, add optional note, cancel and submit | /api/resources/:id/link-report | P2 |
| C6-PC-059 | ux-public-core | Resource discovery links | Open related resources, More like this, collection, tag and search links | /api/resources/:id/related | P2 |
| C6-PC-060 | ux-public-core | Resource metadata/admin | Inspect image failure, classifications, dates and admin Edit in Admin | UI/client state; no direct API named | P2 |
| C6-PC-061 | ux-public-core | Resource states | Exercise loading, error/Retry, offline/reconnect and malformed/missing IDs | UI/client state; no direct API named | P2 |
| C6-PC-062 | ux-public-core | Route/chunk errors | Force chunk failure, offline retry, auto-reload failure and route crash | UI/client state; no direct API named | P2 |
| C6-PC-063 | ux-public-core | 404 surface | Open suggestion, Browse categories and Go home | UI/client state; no direct API named | P0 |
| C6-PC-064 | ux-public-core | Legacy/alias routes | Follow login/register/signup/auth, explore, bare resource/category/tag/journey, favorites/account, subsubcategory, iostvos and nested category aliases | UI/client state; no direct API named | P2 |
| C6-PC-065 | ux-public-core | `/collection/:shareId` | Load shared collection, open read-only cards, retry error/offline and render empty/404 | /api/public/collections/:shareId | P2 |
| C6-PC-066 | ux-public-core | Guest `/bookmarks` | Start empty, save resources, retry failed/offline loads and upgrade to account | /api/resources/:id | P2 |
