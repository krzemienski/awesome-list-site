| C6-PS-001 | ux-public-secondary | `/search` initial state | Load with no query or sub-2-char query | UI/client state; no direct API named | P2 |
| C6-PS-002 | ux-public-secondary | Search input | Type, pause, press Escape, press pristine `/` | UI/client state; no direct API named | P1 |
| C6-PS-003 | ux-public-secondary | Search sort | Change each relevance/date/title sort option | UI/client state; no direct API named | P1 |
| C6-PS-004 | ux-public-secondary | Search taxonomy facets | Select category, subcategory and sub-subcategory | UI/client state; no direct API named | P1 |
| C6-PS-005 | ux-public-secondary | Search other facets/sheet | Toggle provider, format, skill and tags; search tags; open/close mobile Filters | UI/client state; no direct API named | P1 |
| C6-PS-006 | ux-public-secondary | Active filters | Remove individual chips and Clear all incl. unsupported sort | UI/client state; no direct API named | P1 |
| C6-PS-007 | ux-public-secondary | Search result cards | Open title, View Details, Open Link, favorite/bookmark/edit and tag pills | UI/client state; no direct API named | P1 |
| C6-PS-008 | ux-public-secondary | Search pagination | Use Previous/Next, numbers and typed jump | UI/client state; no direct API named | P2 |
| C6-PS-009 | ux-public-secondary | Empty results recovery | Use Clear filters/search, Browse categories, Advanced and popular category links | UI/client state; no direct API named | P2 |
| C6-PS-010 | ux-public-secondary | Fuzzy suggestion | Accept Did you mean suggestion | UI/client state; no direct API named | P1 |
| C6-PS-011 | ux-public-secondary | Search states | Exercise loading, offline Retry/reconnect, server error, invalid filters and over-limit query | UI/client state; no direct API named | P2 |
| C6-PS-012 | ux-public-secondary | `/advanced` tabs | Switch Explorer, Metrics, Export and AI Recommendations; navigate Back/Forward | UI/client state; no direct API named | P1 |
| C6-PS-013 | ux-public-secondary | Explorer controls | Search, sort by name/count/activity, toggle Show subcategories | UI/client state; no direct API named | P1 |
| C6-PS-014 | ux-public-secondary | Explorer tags | Toggle tags, Show all/fewer and Clear all | UI/client state; no direct API named | P1 |
| C6-PS-015 | ux-public-secondary | Explorer cards | Collapse/expand category, open category and external preview links | UI/client state; no direct API named | P1 |
| C6-PS-016 | ux-public-secondary | Metrics | Switch Overview/Categories and inspect values | UI/client state; no direct API named | P1 |
| C6-PS-017 | ux-public-secondary | Export format selection | Choose six showcase format cards and matching select | UI/client state; no direct API named | P1 |
| C6-PS-018 | ux-public-secondary | Export content options | Toggle descriptions, tags, categories and grouping | UI/client state; no direct API named | P1 |
| C6-PS-019 | ux-public-secondary | Export categories | Select All, Clear All and toggle individual categories | UI/client state; no direct API named | P1 |
| C6-PS-020 | ux-public-secondary | Export downloads | Download each format and repeat/double-click | UI/client state; no direct API named | P2 |
| C6-PS-021 | ux-public-secondary | Advanced states | Exercise loading, catalog error/Retry, offline and empty corpus | UI/client state; no direct API named | P2 |
| C6-PS-022 | ux-public-secondary | Advanced CTA | Use Browse All Resources and Explore Categories | UI/client state; no direct API named | P2 |
| C6-PS-023 | ux-public-secondary | `/journeys` filter | Filter category and Clear filter on empty | UI/client state; no direct API named | P2 |
| C6-PS-024 | ux-public-secondary | Journey cards | Open title and Start/Continue/Completed Review | /api/journeys/:id/start | P1 |
| C6-PS-025 | ux-public-secondary | Journey detail access | Use Back to Journeys and guest login link | UI/client state; no direct API named | P1 |
| C6-PS-026 | ux-public-secondary | Journey detail enrollment | Start from detail page | /api/journeys/:id/start | P2 |
| C6-PS-027 | ux-public-secondary | Journey resources | Open internal resource and external source | UI/client state; no direct API named | P1 |
| C6-PS-028 | ux-public-secondary | Journey progress | Mark complete, undo, complete all, and toggle offline/rapidly | /api/journeys/:id/progress | P2 |
| C6-PS-029 | ux-public-secondary | Journey states | Exercise loading, error/Retry, offline, missing journey and zero-step content | UI/client state; no direct API named | P2 |
| C6-PS-030 | ux-public-secondary | `/continue-learning` guest | Use Sign in and Browse journeys as guest | UI/client state; no direct API named | P1 |
| C6-PS-031 | ux-public-secondary | Continue active journeys | Resume next step; handle unavailable journey | /api/journeys/:id/start | P1 |
| C6-PS-032 | ux-public-secondary | Continue other sections | Open recent resource, completed review and suggested journey | /api/user/continue-learning | P1 |
| C6-PS-033 | ux-public-secondary | Continue states | Render no history, loading, error/Retry and offline | UI/client state; no direct API named | P2 |
| C6-PS-034 | ux-public-secondary | Guest `/recommendations` | Open popular resource cards and sign-in CTA | /api/recommendations?limit=12 | P2 |
| C6-PS-035 | ux-public-secondary | Recommendation preferences | Edit learning preferences and Refresh | UI/client state; no direct API named | P1 |
| C6-PS-036 | ux-public-secondary | Recommendation cards | Expand Why this and View resource | UI/client state; no direct API named | P1 |
| C6-PS-037 | ux-public-secondary | Recommendation feedback | Toggle Helpful, Not for me, Already know and Hide; Undo/Restore | /api/recommendations/:id/feedback, /api/recommendations/feedback | P1 |
| C6-PS-038 | ux-public-secondary | Recommendation states | Trigger initial loading, error, offline pause, stale cache, empty and feedback-sync failure | UI/client state; no direct API named | P2 |
| C6-PS-039 | ux-public-secondary | `/about` maintainer/contact | Open maintainer GitHub, deletion path and configured contact | /api/config | P1 |
| C6-PS-040 | ux-public-secondary | About sources/credits | Open awesome-video, awesome-list-site, shadcn/ui and Tailwind links | UI/client state; no direct API named | P1 |
| C6-PS-041 | ux-public-secondary | About FAQ | Toggle each FAQ and revisit with keyboard | UI/client state; no direct API named | P1 |
| C6-PS-042 | ux-public-secondary | `/terms`, `/privacy`, `/code-of-conduct` | Follow legal body links and Open cookie settings | UI/client state; no direct API named | P1 |
| C6-PS-043 | ux-public-secondary | `/settings/theme` | Select each design system, accent and font; retry account save | /api/user/preferences | P2 |
| C6-PS-044 | ux-public-secondary | `/design-system` | Switch systems/accents and return to Theme Settings | UI/client state; no direct API named | P1 |
| C6-PS-045 | ux-public-secondary | `/settings` signed out | Use Back, Appearance and sign-in prompt; change Home layout | UI/client state; no direct API named | P1 |
| C6-PS-046 | ux-public-secondary | `/sign-in` and auth aliases | Complete Clerk sign-in and follow legacy login/forgot/reset/auth routes | UI/client state; no direct API named | P1 |
| C6-PS-047 | ux-public-secondary | `/sign-up` | Complete Clerk sign-up | UI/client state; no direct API named | P1 |
| C6-PS-048 | ux-public-secondary | `/sign-in?admin` | Submit empty, wrong, valid and rate-limited admin password | /api/auth/admin-login | P2 |
| C6-PS-049 | ux-public-secondary | Auth unavailable/stale session | Load Clerk offline/timeout, Retry while offline, reconnect | UI/client state; no direct API named | P2 |
| C6-PS-050 | ux-public-secondary | `/logout` and sign-out failure | Load logout and force verification failure | UI/client state; no direct API named | P2 |
| C6-PS-051 | ux-public-secondary | Protected-page guards | Hard-load profile/contributions/notifications/onboarding/admin as guest and non-admin | UI/client state; no direct API named | P2 |
| C6-PS-052 | ux-public-secondary | Public machine/document surfaces | Fetch `/robots.txt`, `/llms.txt`, `/sitemap.xml`, OG images, security.txt and manifest | UI/client state; no direct API named | P1 |
| C6-PS-053 | ux-public-secondary | Developer docs | Open `/api/docs` and `/api/openapi.json` | UI/client state; no direct API named | P1 |
| C6-PS-054 | ux-public-secondary | Optional contact variants | Open contact from palette/footer, validate fields, cancel and submit; use email/issues/discussions | /api/config, /api/contact | P2 |
| C6-PS-055 | ux-public-secondary | Public read API | Call `/api/public/resources`, `/api/public/resources/:id`, `/api/public/categories`, `/api/public/tags`, `/api/public/me` | UI/client state; no direct API named | P1 |
| C6-PS-056 | ux-public-secondary | General health/version | Read `/api/version`, `/api/health`, `/api/health/live`, `/api/health/ready`, `/api/health/ai` | UI/client state; no direct API named | P1 |
| C6-PS-057 | ux-public-secondary | **C5-UNVERIFIED: Reduced motion** | Re-drive all secondary pages with reduced motion | UI/client state; no direct API named | P2 |
| C6-PS-058 | ux-public-secondary | **C5-UNVERIFIED: Full keyboard walk** | Tab and activate through every secondary page and dialog | UI/client state; no direct API named | P1 |
| C6-PS-059 | ux-public-secondary | **C5-UNVERIFIED: Target sweeps at 820 and 1440 for every page** | Measure every visible interactive element on secondary pages | UI/client state; no direct API named | P1 |
| C6-PS-060 | ux-public-secondary | **C5-UNVERIFIED: `/advanced` Metrics and Export downloads** | Open Metrics then execute all export downloads | UI/client state; no direct API named | P1 |
| C6-PS-061 | ux-public-secondary | **C5-UNVERIFIED: PS-14 re-measure** | Re-measure Clerk Use phone on `/sign-in` | UI/client state; no direct API named | P1 |
| C6-PS-062 | ux-public-secondary | **C5-UNVERIFIED: Sitemap and robots sample** | Compare sitemap URLs and robots rules with live pages | UI/client state; no direct API named | P1 |
| C6-PS-063 | ux-public-secondary | **C5-UNVERIFIED: Footer `PRs welcome` link (73×24, inline)** | Measure and rule on the inline link | UI/client state; no direct API named | P1 |
