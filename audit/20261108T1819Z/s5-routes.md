# S5 routes: client routes, API endpoints, admin sections, issue #284

Run 20261108T1819Z. Source of truth: `origin/main` @ 42bf6dc0 (read with `git show` / `git archive`, never the local working tree). Read-only lane; evidence is `file:line` into that commit.

## 1. Client route table

Router: wouter `<Switch>` in `client/src/App.tsx:848-968` (`Router`, line 654 onward). Every page component is `lazyRoute(() => import(...))` (App.tsx:55-135), so each route is its own chunk, behind one shared `<Suspense>` + `RouteErrorBoundary`. Eager exceptions: `ErrorPage` (App.tsx:39), the shell (`MainLayout`), and `Home` on `/` when SSR/hydration supplies it (App.tsx:838 branch, kept outside the route Suspense). Unknown paths are decided by `KNOWN_ROUTE_PATTERNS` (App.tsx:589-610) and render `NotFound` inside the full shell.

Auth levels: `AuthGuard` (`client/src/components/auth/AuthGuard.tsx`) redirects an unauthenticated visitor to `/sign-in?redirect_url=...`. `AdminGuard` (`AdminGuard.tsx`) requires `user.role === "admin"`. Both are lazy chunks.

| Path | Component (client/src/pages/...) | Auth | Lazy | App.tsx line |
|---|---|---|---|---|
| `/` | `Home.tsx` (also `LazyHomeRoute`) | public | yes (SSR'd, hydrated) | 849 |
| `/sign-in/*?` | `AuthPages.tsx` `SignInPage` | public (Clerk UI, `StaleSessionGate`) | yes | 852 |
| `/sign-up/*?` | `AuthPages.tsx` `SignUpPage` | public | yes | 853 |
| `/logout` | `AuthPages.tsx` `Logout` | public | yes | 854 |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/login`, `/auth/register`, `/signup` | redirect to `/sign-in` or `/sign-up` (`LegacyAuthRedirect`, keeps a safe `?next=` as `redirect_url`) | public | n/a | 856-862 |
| `/explore`, `/resource` | redirect to `/search` (discoveryRedirect keeps params) | public | n/a | 863-868 |
| `/category/:slug` | `Category.tsx` | public | yes | 878 |
| `/category/:slug/:subSlug` | redirect to `/subcategory/:subSlug` if the slug exists, else `not-found.tsx` | public | yes | 869-877 |
| `/category`, `/subcategory`, `/sub-subcategory`, `/tag` | redirect to `/categories` | public | n/a | 879-900 |
| `/tag/:slug` | `TagLanding.tsx` | public | yes | 882 |
| `/categories` | `Categories.tsx` | public | yes | 883 |
| `/subcategory/:slug` | `Subcategory.tsx` | public | yes | 902 |
| `/sub-subcategory/:slug` | `SubSubcategory.tsx` | public | yes | 905 |
| `/subsubcategory/:slug` | redirect to `/sub-subcategory/:slug` | public | n/a | 906 |
| `/recommendations` | `Recommendations.tsx` | public (guest "Popular picks"; signed-in personalisation) | yes | 903 |
| `/search` | `Search.tsx` | public | yes | 904 |
| `/resource/:id` | `ResourceDetail.tsx` (`resourceComponent`, SSR-aware) | public (member actions gate on click) | yes | 909 |
| `/about`, `/terms`, `/privacy`, `/code-of-conduct` | `About.tsx`, `Terms.tsx`, `Privacy.tsx`, `CodeOfConduct.tsx` | public | yes | 910-913 |
| `/advanced` | `Advanced.tsx` | public | yes | 914 |
| `/submit` | `SubmitResource.tsx` | public page; the POST needs a member session | yes | 915 |
| `/journeys` | `Journeys.tsx` | public | yes | 916 |
| `/journey/:id` | `JourneyDetail.tsx` | public (start/progress need member) | yes | 917 |
| `/journey` | redirect to `/journeys` | public | n/a | 919 |
| `/continue-learning` | `ContinueLearning.tsx` | public page; data needs member | yes | 918 |
| `/collection/:shareId` | `PublicCollection.tsx` | public (shared link) | yes | 922 |
| `/bookmarks` | `BookmarksGate.tsx` then `Bookmarks.tsx` (member) or `GuestBookmarks.tsx` (guest, device storage) | public gate, member library | yes | 927 |
| `/profile` | `Profile.tsx` | member (`AuthGuard`) | yes | 925 |
| `/contributions` | `Contributions.tsx` | member | yes | 926 |
| `/notifications` | `Notifications.tsx` | member | yes | 928-932 |
| `/onboarding` | `Onboarding.tsx` | member | yes | 960-964 |
| `/favorites` | redirect to `/profile?tab=favorites` | member (after redirect) | n/a | 935 |
| `/account` | redirect to `/profile` | member | n/a | 938 |
| `/settings` | `Settings.tsx` | public (theme/prefs; account parts need member) | yes | 959 |
| `/settings/theme` | `ThemeSettings.tsx` | public | yes | 957 |
| `/design-system` | `DesignSystemShowcase.tsx` | public | yes | 958 |
| `/admin` | `AdminDashboard.tsx` inside `AdminGuard` | admin | yes (also the guard) | 941-947 |
| `/admin/:section` | same, tab chosen by `useRoute("/admin/:section")` | admin | yes | 950-956 |
| `*` (no match) | `not-found.tsx` (sends `POST /api/telemetry/dead-link` in production, `route-monitor.ts:53`) | public | yes | 965-967 |

Server-only document routes (non-API, `server/routes/non-api.ts:687-702` and `server/api/notifications.ts:175,189`): `/.well-known/security.txt`, `/security.txt`, `/sitemap.xml`, `/og-image.png|svg`, `GET|POST /unsubscribe/digest/:token`.


Counts: 211 route registrations found in the server tree (114 GET, 62 POST, 19 DELETE, 13 PATCH, 10 PUT, 3 ALL), extracted from `app.<verb>(` calls; `ALL` rows are the 405 guards in `operations.ts:178,189`. Auth column is derived from the middleware list at the registration (`isAuthenticated` = signed-in member via Clerk cookie or owner password cookie; `isAdmin` = `req.dbUser.role === "admin"`, `routes.ts:111-127`). "Writes DB" is yes for every non-GET handler (they all reach a repository or `db.insert/update/delete`); GET rows say `no` unless noted. The root-level middleware also writes: every document request is counted in memory and flushed to `traffic_hourly` (`server/ops/trafficFlush.ts:24`), and any signed-in request can insert the user row and an `auth.login` audit row (`server/clerkAuth.ts:73-95,167`).

Mounting order (server/routes.ts): `/api` malformed-URI guard (250), notification routes before the backstop limiter (261), `apiBackstopLimiter` (293), then the domain registrars (296-400). `server/api/public.ts` is the API-key public API; `server/version-route.ts` serves `/api/version`.

## 2. API endpoint table

| Method | Path | Auth | file:line | Writes DB | Hit on page load without a click |
|---|---|---|---|---|---|
| GET | `/.well-known/security.txt` | public | server/routes/non-api.ts:687 | no |  |
| GET | `/api/admin/audit-logs` | admin | routes/domains/admin-content.ts:445 | no |  |
| GET | `/api/admin/categories` | admin | routes/domains/admin-content.ts:1409 | no |  |
| POST | `/api/admin/categories` | admin | routes/domains/admin-content.ts:1436 | yes |  |
| DELETE | `/api/admin/categories/:id` | admin | routes/domains/admin-content.ts:1514 | yes |  |
| PATCH | `/api/admin/categories/:id` | admin | routes/domains/admin-content.ts:1472 | yes |  |
| POST | `/api/admin/check-links` | admin | routes/domains/export-link-health.ts:1135 | yes |  |
| GET | `/api/admin/contact-submissions` | admin | routes/domains/contact.ts:231 | no |  |
| GET | `/api/admin/database-backups` | admin | routes/domains/export-link-health.ts:1033 | no |  |
| POST | `/api/admin/database-backups` | admin | routes/domains/export-link-health.ts:1056 | yes |  |
| GET | `/api/admin/digests/health` | admin | server/api/notifications.ts:198 | no |  |
| POST | `/api/admin/enrichment/backfill-suggestions` | admin | routes/domains/ai-jobs.ts:253 | yes |  |
| GET | `/api/admin/enrichment/coverage` | admin | routes/domains/export-link-health.ts:1378 | no |  |
| POST | `/api/admin/export` | admin | routes/domains/export-link-health.ts:649 | yes |  |
| GET | `/api/admin/export-csv` | admin | routes/domains/export-link-health.ts:696 | no |  |
| GET | `/api/admin/export-json` | admin | routes/domains/export-link-health.ts:826 | no |  |
| GET | `/api/admin/export-opml` | admin | routes/domains/export-link-health.ts:737 | no |  |
| POST | `/api/admin/import-github` | admin | routes/domains/export-link-health.ts:1302 | yes |  |
| GET | `/api/admin/journeys` | admin | routes/domains/journeys-recommendations.ts:339 | no |  |
| PUT | `/api/admin/journeys/:id` | admin | routes/domains/journeys-recommendations.ts:368 | yes |  |
| GET | `/api/admin/journeys/:id/steps` | admin | routes/domains/journeys-recommendations.ts:394 | no |  |
| POST | `/api/admin/journeys/:id/steps` | admin | routes/domains/journeys-recommendations.ts:413 | yes |  |
| POST | `/api/admin/journeys/:id/steps/reorder` | admin | routes/domains/journeys-recommendations.ts:547 | yes |  |
| DELETE | `/api/admin/journeys/:journeyId/steps/:stepId` | admin | routes/domains/journeys-recommendations.ts:513 | yes |  |
| PATCH | `/api/admin/journeys/:journeyId/steps/:stepId` | admin | routes/domains/journeys-recommendations.ts:461 | yes |  |
| GET | `/api/admin/link-health/broken-links` | admin | routes/domains/export-link-health.ts:1237 | no |  |
| GET | `/api/admin/link-health/history` | admin | routes/domains/export-link-health.ts:1225 | no |  |
| DELETE | `/api/admin/link-health/jobs/:id` | admin | routes/domains/export-link-health.ts:1202 | yes |  |
| GET | `/api/admin/link-health/remediation` | admin | routes/domains/link-remediation.ts:72 | no |  |
| POST | `/api/admin/link-health/remediation/apply` | admin | routes/domains/link-remediation.ts:80 | yes |  |
| POST | `/api/admin/link-health/resources/:id/ignore` | admin | routes/domains/link-remediation.ts:92 | yes |  |
| POST | `/api/admin/link-health/run` | admin | routes/domains/export-link-health.ts:1185 | yes |  |
| GET | `/api/admin/link-health/status` | admin | routes/domains/export-link-health.ts:1173 | no |  |
| GET | `/api/admin/link-reports` | admin | routes/domains/link-reports.ts:103 | no |  |
| PATCH | `/api/admin/link-reports/:resourceId/:reporter` | admin | routes/domains/link-reports.ts:136 | yes |  |
| GET | `/api/admin/logs` | admin | routes/domains/admin-logs.ts:161 | no |  |
| POST | `/api/admin/maintenance/backfill-approved-at` | admin | routes/domains/export-link-health.ts:1410 | yes |  |
| POST | `/api/admin/maintenance/canonicalize-tags` | admin | routes/domains/export-link-health.ts:1450 | yes |  |
| GET | `/api/admin/operations/health` | admin | routes/domains/operations.ts:85 | no |  |
| GET | `/api/admin/pending-resources` | admin | routes/domains/admin-content.ts:523 | no |  |
| GET | `/api/admin/qa-rows` | admin | routes/domains/qa-cleanup.ts:165 | no |  |
| DELETE | `/api/admin/qa-rows/:table/:id` | admin | routes/domains/qa-cleanup.ts:209 | yes |  |
| GET | `/api/admin/resource-edits` | admin | routes/domains/admin-content.ts:1189 | no |  |
| POST | `/api/admin/resource-edits/:id/approve` | admin | routes/domains/admin-content.ts:1222 | yes |  |
| POST | `/api/admin/resource-edits/:id/reject` | admin | routes/domains/admin-content.ts:1282 | yes |  |
| GET | `/api/admin/resource-edits/recent` | admin | routes/domains/admin-content.ts:1212 | no |  |
| GET | `/api/admin/resources` | admin | routes/domains/admin-content.ts:1027 | no |  |
| POST | `/api/admin/resources` | admin | routes/domains/admin-content.ts:1099 | yes |  |
| DELETE | `/api/admin/resources/:id` | admin | routes/domains/admin-content.ts:889 | yes |  |
| PUT | `/api/admin/resources/:id` | admin | routes/domains/admin-content.ts:650 | yes |  |
| POST | `/api/admin/resources/:id(\\d+)/approve` | admin | routes/domains/admin-content.ts:537 | yes |  |
| PATCH | `/api/admin/resources/:id(\\d+)/featured` | admin + validateBody(featuredBodySchema) | routes/domains/admin-content.ts:844 | yes |  |
| PATCH | `/api/admin/resources/:id(\\d+)/kind` | admin + validateBody(kindBodySchema) | routes/domains/admin-content.ts:802 | yes |  |
| POST | `/api/admin/resources/:id(\\d+)/reject` | admin | routes/domains/admin-content.ts:572 | yes |  |
| POST | `/api/admin/resources/:id(\\d+)/unapprove` | admin | routes/domains/admin-content.ts:616 | yes |  |
| POST | `/api/admin/resources/bulk/approve` | admin | routes/domains/admin-content.ts:922 | yes |  |
| POST | `/api/admin/resources/bulk/delete` | admin | routes/domains/admin-content.ts:984 | yes |  |
| POST | `/api/admin/resources/bulk/reject` | admin | routes/domains/admin-content.ts:954 | yes |  |
| POST | `/api/admin/seed-database` | admin | routes/domains/export-link-health.ts:1254 | yes |  |
| GET | `/api/admin/stats` | admin | routes/domains/admin-content.ts:171 | no | on /admin (useAdmin) |
| GET | `/api/admin/sub-subcategories` | admin | routes/domains/admin-content.ts:1748 | no |  |
| POST | `/api/admin/sub-subcategories` | admin | routes/domains/admin-content.ts:1768 | yes |  |
| DELETE | `/api/admin/sub-subcategories/:id` | admin | routes/domains/admin-content.ts:1873 | yes |  |
| PATCH | `/api/admin/sub-subcategories/:id` | admin | routes/domains/admin-content.ts:1824 | yes |  |
| GET | `/api/admin/subcategories` | admin | routes/domains/admin-content.ts:1558 | no |  |
| POST | `/api/admin/subcategories` | admin | routes/domains/admin-content.ts:1581 | yes |  |
| DELETE | `/api/admin/subcategories/:id` | admin | routes/domains/admin-content.ts:1704 | yes |  |
| PATCH | `/api/admin/subcategories/:id` | admin | routes/domains/admin-content.ts:1639 | yes |  |
| GET | `/api/admin/traffic` | admin | routes/domains/admin-traffic.ts:27 | no |  |
| GET | `/api/admin/usage` | admin | routes/domains/admin-usage.ts:200 | no |  |
| GET | `/api/admin/users` | admin | routes/domains/admin-content.ts:200 | no |  |
| DELETE | `/api/admin/users/:id` | admin | routes/domains/admin-content.ts:376 | yes |  |
| POST | `/api/admin/users/:id/link-clerk` | admin | routes/domains/admin-content.ts:421 | yes |  |
| PATCH | `/api/admin/users/:id/name` | admin | routes/domains/admin-content.ts:298 | yes |  |
| PUT | `/api/admin/users/:id/role` | admin | routes/domains/admin-content.ts:335 | yes |  |
| GET | `/api/admin/users/export` | admin | routes/domains/admin-content.ts:242 | no |  |
| POST | `/api/admin/validate` | admin | routes/domains/export-link-health.ts:1083 | yes |  |
| GET | `/api/admin/validation-status` | admin | routes/domains/export-link-health.ts:1153 | no |  |
| POST | `/api/auth/admin-login` | public + adminLoginLimiter | routes/domains/auth-user.ts:163 | yes |  |
| POST | `/api/auth/admin-logout` | public | routes/domains/auth-user.ts:182 | yes |  |
| POST | `/api/auth/logout-all` | member | routes/domains/auth-user.ts:127 | yes |  |
| GET | `/api/auth/me` | public | routes/domains/auth-user.ts:110 | no |  |
| GET | `/api/auth/status` | public | routes/domains/auth-user.ts:191 | no |  |
| GET | `/api/auth/user` | public | routes/domains/auth-user.ts:92 | no (the global clerkUserContext may insert a user row / auth.login audit row, clerkAuth.ts:73-95,167) | only with a session hint (useAuth.ts:152-155); always on /admin* |
| GET | `/api/awesome-list` | public + resourceReadLimiter | routes/domains/export-link-health.ts:1528 | no |  |
| GET | `/api/awesome-list/listing` | public + resourceReadLimiter | routes/domains/export-link-health.ts:1727 | no |  |
| GET | `/api/awesome-list/nav` | public + resourceReadLimiter | routes/domains/export-link-health.ts:1706 | no | yes, nav tree (static-data.ts:223) |
| GET | `/api/bookmarks` | member | routes/domains/user-features.ts:222 | no |  |
| DELETE | `/api/bookmarks/:resourceId` | member | routes/domains/user-features.ts:208 | yes |  |
| POST | `/api/bookmarks/:resourceId` | member | routes/domains/user-features.ts:161 | yes |  |
| PATCH | `/api/bookmarks/:resourceId/state` | member | routes/domains/user-features.ts:471 | yes |  |
| POST | `/api/bookmarks/bulk` | member | routes/domains/user-features.ts:490 | yes |  |
| GET | `/api/categories` | public | routes/domains/catalog-contributions.ts:1306 | no |  |
| POST | `/api/claude/analyze` | admin + aiLimiter | routes/domains/admin-content.ts:1322 | yes |  |
| GET | `/api/collections` | member | routes/domains/user-features.ts:307 | no |  |
| POST | `/api/collections` | member | routes/domains/user-features.ts:327 | yes |  |
| DELETE | `/api/collections/:collectionId` | member | routes/domains/user-features.ts:377 | yes |  |
| PATCH | `/api/collections/:collectionId` | member | routes/domains/user-features.ts:358 | yes |  |
| DELETE | `/api/collections/:collectionId/items/:resourceId` | member | routes/domains/user-features.ts:419 | yes |  |
| POST | `/api/collections/:collectionId/items/:resourceId` | member | routes/domains/user-features.ts:390 | yes |  |
| DELETE | `/api/collections/:collectionId/publish` | member | routes/domains/user-features.ts:458 | yes |  |
| POST | `/api/collections/:collectionId/publish` | member | routes/domains/user-features.ts:445 | yes |  |
| PUT | `/api/collections/reorder` | member | routes/domains/user-features.ts:342 | yes |  |
| GET | `/api/config` | public | routes/domains/contact.ts:169 | no | yes, every page view (MainLayout.tsx:111 useContactConfig(true)) |
| POST | `/api/contact` | public + contactAvailable, contactSameOrigin, contactLimiter, validateBody(contactSubmissionSchema) | routes/domains/contact.ts:192 | yes |  |
| GET | `/api/digests/preview` | member | server/api/notifications.ts:122 | no |  |
| GET | `/api/docs` | public | routes/domains/operations.ts:211 | no |  |
| GET | `/api/enrichment/jobs` | admin | routes/domains/ai-jobs.ts:133 | no |  |
| DELETE | `/api/enrichment/jobs/:id` | admin | routes/domains/ai-jobs.ts:213 | yes |  |
| GET | `/api/enrichment/jobs/:id` | admin | routes/domains/ai-jobs.ts:162 | no |  |
| GET | `/api/enrichment/jobs/:id/events` | admin | routes/domains/ai-jobs.ts:196 | no |  |
| POST | `/api/enrichment/start` | admin | routes/domains/ai-jobs.ts:76 | yes |  |
| GET | `/api/favorites` | member | routes/domains/user-features.ts:149 | no |  |
| DELETE | `/api/favorites/:resourceId` | member | routes/domains/user-features.ts:135 | yes |  |
| POST | `/api/favorites/:resourceId` | member | routes/domains/user-features.ts:114 | yes |  |
| GET | `/api/github/awesome-lists` | admin | routes/domains/export-link-health.ts:1905 | no |  |
| POST | `/api/github/configure` | admin | routes/domains/export-link-health.ts:184 | yes |  |
| POST | `/api/github/export` | admin | routes/domains/export-link-health.ts:295 | yes |  |
| POST | `/api/github/import` | admin | routes/domains/export-link-health.ts:212 | yes |  |
| POST | `/api/github/process-queue` | admin | routes/domains/export-link-health.ts:628 | yes |  |
| GET | `/api/github/search` | admin | routes/domains/export-link-health.ts:1922 | no |  |
| GET | `/api/github/sync-history` | admin | routes/domains/export-link-health.ts:520 | no |  |
| GET | `/api/github/sync-status` | admin | routes/domains/export-link-health.ts:432 | no |  |
| GET | `/api/github/sync-status/:id` | admin | routes/domains/export-link-health.ts:502 | no |  |
| GET | `/api/health` | public | routes/domains/operations.ts:68 | no | only as an offline-recovery probe (App.tsx:260) |
| GET | `/api/health/ai` | public | routes/domains/operations.ts:115 | no |  |
| GET | `/api/health/live` | public | routes/domains/operations.ts:72 | no |  |
| GET | `/api/health/ready` | public | routes/domains/operations.ts:76 | no |  |
| GET | `/api/home` | public + limiter | routes/domains/home-feed.ts:49 | no | SSR-dehydrated on Home; client fetch only when the search palette opens (search-dialog.tsx:165) |
| POST | `/api/interactions` | member | routes/domains/journeys-recommendations.ts:960 | yes | signed-in /resource/:id on mount, interactionType=view (ResourceDetail.tsx:462-470) |
| GET | `/api/journeys` | public | routes/domains/journeys-recommendations.ts:81 | no |  |
| GET | `/api/journeys/:id` | public | routes/domains/journeys-recommendations.ts:178 | no |  |
| GET | `/api/journeys/:id/progress` | member | routes/domains/journeys-recommendations.ts:311 | no |  |
| PUT | `/api/journeys/:id/progress` | member | routes/domains/journeys-recommendations.ts:250 | yes |  |
| POST | `/api/journeys/:id/start` | member | routes/domains/journeys-recommendations.ts:226 | yes |  |
| GET | `/api/link-health/summary` | public | routes/domains/link-remediation.ts:62 | no |  |
| GET | `/api/notification-preferences` | member | server/api/notifications.ts:65 | no |  |
| PATCH | `/api/notification-preferences` | member | server/api/notifications.ts:116 | yes |  |
| PUT | `/api/notification-preferences` | member | server/api/notifications.ts:111 | yes |  |
| GET | `/api/notifications` | member | server/api/notifications.ts:131 | no |  |
| PATCH | `/api/notifications/:id/read` | member | server/api/notifications.ts:148 | yes |  |
| POST | `/api/notifications/read-all` | member | server/api/notifications.ts:166 | yes |  |
| GET | `/api/openapi.json` | public | routes/domains/operations.ts:206 | no |  |
| GET | `/api/public/categories` | public (optional API key) + publicApiRateLimiter | server/api/public.ts:374 | no |  |
| GET | `/api/public/collections/:shareId` | public | routes/domains/user-features.ts:510 | no |  |
| GET | `/api/public/me` | API key + publicApiRateLimiter | server/api/public.ts:453 | no |  |
| GET | `/api/public/resources` | public (optional API key) + publicApiRateLimiter | server/api/public.ts:182 | no |  |
| GET | `/api/public/resources/:id` | public (optional API key) + publicApiRateLimiter | server/api/public.ts:299 | no |  |
| GET | `/api/public/tags` | public (optional API key) + publicApiRateLimiter | server/api/public.ts:427 | no |  |
| GET | `/api/recommendations` | public | routes/domains/journeys-recommendations.ts:672 | no |  |
| POST | `/api/recommendations` | member + aiLimiter | routes/domains/journeys-recommendations.ts:727 | yes |  |
| POST | `/api/recommendations/:resourceId/feedback` | member | routes/domains/journeys-recommendations.ts:916 | yes |  |
| PUT | `/api/recommendations/:resourceId/feedback` | member | routes/domains/journeys-recommendations.ts:878 | yes |  |
| GET | `/api/recommendations/feedback` | member | routes/domains/journeys-recommendations.ts:855 | no |  |
| POST | `/api/recommendations/feedback` | member | routes/domains/journeys-recommendations.ts:793 | yes |  |
| GET | `/api/recommendations/init` | public | routes/domains/journeys-recommendations.ts:644 | no |  |
| GET | `/api/researcher/brief` | admin | routes/domains/ai-jobs.ts:540 | no |  |
| GET | `/api/researcher/config` | admin | routes/domains/ai-jobs.ts:510 | no |  |
| GET | `/api/researcher/discoveries` | admin | routes/domains/ai-jobs.ts:621 | no |  |
| POST | `/api/researcher/discoveries/:id/approve` | admin | routes/domains/ai-jobs.ts:657 | yes |  |
| POST | `/api/researcher/discoveries/:id/reject` | admin | routes/domains/ai-jobs.ts:681 | yes |  |
| POST | `/api/researcher/discoveries/approve-all` | admin | routes/domains/ai-jobs.ts:637 | yes |  |
| GET | `/api/researcher/jobs` | admin | routes/domains/ai-jobs.ts:551 | no |  |
| DELETE | `/api/researcher/jobs/:id` | admin | routes/domains/ai-jobs.ts:604 | yes |  |
| GET | `/api/researcher/jobs/:id` | admin | routes/domains/ai-jobs.ts:576 | no |  |
| GET | `/api/researcher/jobs/:id/events` | admin | routes/domains/ai-jobs.ts:587 | no |  |
| POST | `/api/researcher/start` | admin | routes/domains/ai-jobs.ts:340 | yes |  |
| GET | `/api/resource/:id(\\d+)` | public + resourceReadLimiter | routes/domains/catalog-contributions.ts:719 | no |  |
| GET | `/api/resources` | public + resourceReadLimiter | routes/domains/catalog-contributions.ts:198 | no |  |
| POST | `/api/resources` | member + submissionLimiter | routes/domains/catalog-contributions.ts:949 | yes |  |
| ALL | `/api/resources/:id` | public | routes/domains/operations.ts:189 | no (405 guard) |  |
| GET | `/api/resources/:id(\\d+)` | public + resourceReadLimiter | routes/domains/catalog-contributions.ts:718 | no |  |
| PUT | `/api/resources/:id/approve` | admin | routes/domains/catalog-contributions.ts:972 | yes |  |
| POST | `/api/resources/:id/edits` | member | routes/domains/catalog-contributions.ts:1037 | yes |  |
| GET | `/api/resources/:id/link-report` | member | routes/domains/link-reports.ts:55 | no |  |
| POST | `/api/resources/:id/link-report` | member | routes/domains/link-reports.ts:65 | yes |  |
| PUT | `/api/resources/:id/reject` | admin | routes/domains/catalog-contributions.ts:1008 | yes |  |
| GET | `/api/resources/:id/related` | public + resourceReadLimiter | routes/domains/catalog-contributions.ts:721 | no |  |
| GET | `/api/resources/check-url` | public + resourceReadLimiter | routes/domains/catalog-contributions.ts:646 | no |  |
| GET | `/api/resources/kinds/counts` | public | routes/domains/catalog-contributions.ts:489 | no |  |
| GET | `/api/resources/pending` | admin | routes/domains/catalog-contributions.ts:953 | no |  |
| GET | `/api/search` | public + resourceReadLimiter | routes/domains/catalog-contributions.ts:548 | no |  |
| GET | `/api/sub-subcategories` | public | routes/domains/catalog-contributions.ts:1399 | no |  |
| GET | `/api/subcategories` | public | routes/domains/catalog-contributions.ts:1356 | no |  |
| POST | `/api/submit` | member + submissionLimiter | routes/domains/catalog-contributions.ts:950 | yes |  |
| GET | `/api/tags` | public | routes/domains/catalog-contributions.ts:1334 | no |  |
| POST | `/api/telemetry/dead-link` | public | routes/domains/catalog-contributions.ts:607 | no (log line only) | on any 404 page in production (route-monitor.ts:53) |
| GET | `/api/user/api-keys` | member | routes/domains/user-features.ts:588 | no |  |
| POST | `/api/user/api-keys` | member | routes/domains/user-features.ts:532 | yes |  |
| DELETE | `/api/user/api-keys/:id` | member | routes/domains/user-features.ts:600 | yes |  |
| GET | `/api/user/continue-learning` | member | routes/domains/user-features.ts:1397 | no |  |
| GET | `/api/user/contributions` | member | routes/domains/user-features.ts:1123 | no |  |
| POST | `/api/user/contributions/:kind(resource|edit)/:id/withdraw` | member | routes/domains/user-features.ts:1352 | yes |  |
| DELETE | `/api/user/deletion-request` | member | routes/domains/user-features.ts:691 | yes |  |
| POST | `/api/user/deletion-request` | member | routes/domains/user-features.ts:666 | yes |  |
| GET | `/api/user/journeys` | member | routes/domains/user-features.ts:1362 | no |  |
| DELETE | `/api/user/preferences` | member | routes/domains/user-features.ts:1071 | yes |  |
| GET | `/api/user/preferences` | member | routes/domains/user-features.ts:885 | no |  |
| PUT | `/api/user/preferences` | member | routes/domains/user-features.ts:912 | yes |  |
| PATCH | `/api/user/profile` | member | routes/domains/user-features.ts:616 | yes |  |
| GET | `/api/user/progress` | member | routes/domains/user-features.ts:723 | no |  |
| GET | `/api/user/submissions` | member | routes/domains/user-features.ts:1219 | no |  |
| DELETE | `/api/user/submissions/:id` | member | routes/domains/user-features.ts:1357 | yes |  |
| GET | `/api/version` | public | server/version-route.ts:51 | no |  |
| GET | `/og-image.png` | public | server/routes/non-api.ts:702 | no |  |
| GET | `/og-image.svg` | public | server/routes/non-api.ts:701 | no |  |
| GET | `/security.txt` | public | server/routes/non-api.ts:689 | no |  |
| GET | `/sitemap.xml` | public | server/routes/non-api.ts:700 | no |  |
| GET | `/unsubscribe/digest/:token` | public (signed token in URL) | server/api/notifications.ts:175 | no |  |
| POST | `/unsubscribe/digest/:token` | public (signed token in URL) | server/api/notifications.ts:189 | yes |  |
| GET | `["/og-image.png", "/og-image.svg"]` | public | server/routes/non-api.ts:694 | no |  |

## 3. Admin sections

`client/src/pages/AdminDashboard.tsx`. Tab ids and aliases are shared with the SSR middleware in `shared/admin-tabs.ts:1-22` (`ADMIN_TAB_IDS` has 18 ids; aliases `link-health`, `sub-subcategories`, `sub-subcats`, `github-sync`). Deep links: `/admin/<id>`, `/admin#<id>`, `/admin?tab=<id>`; an unknown section renders a 404 inside the dashboard (`unknownSection`, AdminDashboard.tsx:102,248).

Strip tabs (`CANONICAL_TABS`, AdminDashboard.tsx:42-52, 15 entries) and the panel each renders (TabsContent, lines 495-579):

| Tab id | Label | Panel component |
|---|---|---|
| overview | Overview | `AdminStats` + `AdminOverview` (GET `/api/admin/stats`, `/api/health/ai`) |
| approvals | Approvals | `PendingResources` |
| edits | Edits | `PendingEdits` |
| enrichment | Enrichment | `BatchEnrichmentPanel` |
| researcher | Researcher | `ResearcherTab` |
| export | Export | `ExportTab` |
| database | Database | `DatabaseTab` (database backups card) |
| resources | Resources | `ResourceManager` |
| categories | Categories | `CategoryManager` |
| subcategories | Subcategories | `SubcategoryManager`, or `SubSubcategoryManager` when `subsubcategories` is active |
| users | Users | `UsersTab` |
| github | GitHub | `GitHubSyncPanel` |
| linkhealth | Link Health | `LinkHealthDashboard` (also `LinkRemediationPanel`) |
| audit | Audit | `AuditTab` |
| research | Research | `ResearchWorkspace` |

Settings-menu-only sections (no strip tab): `journeys` (`JourneyStepsManager`), `digests` (`DigestQueueHealth`), `subsubcategories` (`SubSubcategoryManager`, highlights Subcategories). Admin API with no tab of its own: `/api/admin/traffic`, `/api/admin/usage`, `/api/admin/logs`, `/api/admin/operations/health`, `/api/admin/qa-rows`, `/api/admin/contact-submissions`.

## 4. Issue #284: anonymous page-view calls to `/api/config` and `/api/auth/user`

Issue #284 text: "every anonymous page view re-fetches `/api/config` and `/api/auth/user` (B12)"; done-when: "a fresh anonymous page view makes no `/api/auth/user` request without a Clerk session hint".

`/api/auth/user`
- The gate already exists on origin/main. `fetchAuthUser` (`client/src/hooks/useAuth.ts:152-159`) returns `SIGNED_OUT` without a request unless one of: path is `/admin*` (line 152), `hasClerkSessionHint()` (`client/src/lib/clerk-bridge.tsx:140-149`: non-zero `__client_uat` cookie, any `__session` cookie, or a `__clerk_` query param), `hasOwnerSessionHint()` (`av_admin_hint` cookie), or `isAdminAnalyticsSession()` (the `analytics-admin-session` marker). Condition at line 154.
- The query is `useQuery(['/api/auth/user'], fetchAuthUser, staleTime 5 min, retryOnMount false)` at `useAuth.ts:165-180`. Every `useAuth()` consumer shares it; the root consumer is `Router` (`App.tsx:671-678`).
- SSR seeds it as signed-out and does not dehydrate it: `client/src/entry-server.tsx:40,47`.
- Callers that do not go through that gate (all event-driven, none on an anonymous load): `useAuth.ts:109` (after sign-out, `signOutAndVerify`), `useAuth.ts:128` (`requestAuthUser`, reached only past the gate), `client/src/lib/queryClient.ts:223` (`sessionStillValid`, after a 401 on a protected key; `handleUnauthorized` returns early for the auth key at line 258), `client/src/components/auth/StaleSessionGate.tsx:24` (only on `/sign-in` and `/sign-up`, `AuthPages.tsx:77,117`).
- Verdict: an anonymous document load with no cookies should make zero `/api/auth/user` requests. Not exercised here (read-only lane, no network); a browser lane should confirm with the network panel on `/`, a category page and a resource page.

`/api/config`
- Single hook: `useContactConfig(enabled)` at `client/src/lib/contact.ts:59-69` (`queryKey ["/api/config"]`, `staleTime: Infinity`, `enabled && typeof window !== "undefined"`). It is NOT gated on a session hint, so it fires once per document load for every visitor, signed in or not.
- Always-on call site: `client/src/components/layout/new/MainLayout.tsx:111` `useContactConfig(true)`; `MainLayout` wraps every route (App.tsx:799 for unknown paths, App.tsx:810 for known ones), so this single call is the anonymous-page-view request. React Query de-duplicates the other call sites within a page.
- Other call sites, same key, same request: `client/src/pages/TaxonomyListing.tsx:182` (true), `client/src/pages/About.tsx:54` (true), `client/src/components/legal/LegalPolicyPage.tsx:14` (true), `client/src/components/admin/GitHubSyncPanel.tsx:88` (true, admin only). Variant-gated (enabled only for contact variants b/e or palette): `components/contact/contact-footer.tsx:54`, `contact-dialog.tsx:67`, `contact-palette-item.tsx:16`. `.replit` sets `VITE_CONTACT_VARIANT = "b"`, so the footer and dialog are enabled in production.
- Server handler: `server/routes/domains/contact.ts:169` (no auth, no DB read; returns process config, contract at `server/contracts/endpointSchemas.ts:693`).
- Verdict: #284's done-when does not cover `/api/config`, but B12 names it. To stop the per-view request the fix is in `MainLayout.tsx:111` (enable it only when the contact UI or a consumer page needs it), or inline the config into the SSR payload; `docs-url.ts:10` notes "/api/config is client-only, so the server-rendered shell has no repo URL yet", which is why it is fetched.

Other requests an anonymous page view makes without a click (for the audit lanes): `GET /api/awesome-list/nav` (`client/src/lib/static-data.ts:223`, nav tree, all routes), the page's own data (`/api/home` is SSR-dehydrated on Home, `/api/resources`, `/api/categories` etc. on listing pages), `POST /api/telemetry/dead-link` on a 404 page in production, and `GET /api/health` only as an offline probe (`App.tsx:260`). A signed-in `/resource/:id` additionally `POST /api/interactions` with `interactionType: "view"` (`ResourceDetail.tsx:462-470`), a DB write on page load; and any signed-in request can write the `auth.login` audit row once per session.

## 5. Harness-adjacent server code found while mapping

`server/routes/domains/qa-cleanup.ts` (251 lines; `GET /api/admin/qa-rows`, `DELETE /api/admin/qa-rows/:table/:id`; registered at `server/routes.ts:71,343`) has exactly one consumer: `scripts/prod-check/checks/tier2.ts:72,254` and `scripts/prod-check/lib/browser.ts:21`. It deletes rows titled `[QA-...]`. It is harness code inside `server/`; see removal-manifest.md section 6.
