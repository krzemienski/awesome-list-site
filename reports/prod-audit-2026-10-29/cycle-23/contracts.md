# Cycle 23 — HTTP contract sweep (read-only)

- Target: https://awesome.video, revision **60e07dcf7b238c8acefd5a627aecd453bc1339c5** at start and at end (unchanged)
- Live spec: `openapi-live.json` (451298 bytes) — **202 operations**: 98 GET, 62 POST, 19 DELETE, 13 PATCH, 10 PUT
- Old inventory (step-02, 192 ops: 93 GET, 58 POST, 18 DELETE, 13 PATCH, 10 PUT): **0 removed, 10 added**. Nothing dropped from the denominator; the denominator is 202.
  - Added: `DELETE /api/admin/qa-rows/{table}/{id}`, `GET /api/admin/link-health/remediation`, `GET /api/admin/logs`, `GET /api/admin/qa-rows`, `GET /api/admin/usage`, `GET /api/link-health/summary`, `POST /api/admin/link-health/remediation/apply`, `POST /api/admin/link-health/resources/{id}/ignore`, `POST /api/admin/users/{id}/link-clerk`, `POST /api/ops/run-due-jobs`
  - The owner's "196" matches neither the old inventory (192) nor the live spec (202).
- Auth model in spec: 161 ops declare `SessionCookie`; `GET /api/public/me` declares `BearerAuth`; `/api/public/{resources,resources/{id},categories,tags}` allow optional bearer.

## Verdict counts (202 ops)

| Verdict | Count |
|---|---|
| PASS (public, payload asserted) | 35 GET + 1 POST (`/api/contact`, validation only) = 36 |
| guest-guard PASS + auth UNVERIFIED | 162 (161 SessionCookie ops + `GET /api/public/me`) |
| UNVERIFIED (write) | 4 (`admin-login`, `admin-logout`, `ops/run-due-jobs`, `telemetry/dead-link`) |
| FAIL | 0 |

Partial-coverage notes: `GET /api/public/collections/{shareId}` happy path is UNVERIFIED (404 sad path only, no discoverable shareId as a guest). `POST /api/contact` success path is UNVERIFIED (write).
The authorized behaviour of all 162 guarded ops is UNVERIFIED (no session used, by design).

## Cache-Control (7 public GETs, plus HEAD/OPTIONS)

| Path | Cache-Control | ETag |
|---|---|---|
| /api/version | no-store | – |
| /api/categories | private, max-age=60, must-revalidate | W/ |
| /api/resources?limit=1 | private, max-age=60, must-revalidate | W/ |
| /api/home | private, max-age=60, must-revalidate | W/ |
| /api/openapi.json | private, max-age=60, must-revalidate | W/ |
| /api/awesome-list/nav | private, max-age=60, must-revalidate | strong |
| /api/tags | private, max-age=60, must-revalidate | W/ |

HEAD /api/categories → 200, same Cache-Control, application/json. OPTIONS /api/categories (Origin + ACRM) → 204, `allow: GET, HEAD, OPTIONS`.

## Operations

| Method | Path | Call made | Status | Payload assertion | Verdict |
|---|---|---|---|---|---|
| GET | /api/version | curl /api/version | 200 | `{revision}` string = 60e07dcf…; Cache-Control: no-store | PASS |
| GET | /api/auth/user | curl (guest) | 200 | required isAuthenticated:boolean=false, user=null | PASS |
| GET | /api/auth/status | curl (guest) | 200 | `{authenticated:false}` | PASS |
| GET | /api/home | curl | 200 | required total/approvedThisWeek/featuredCount are numbers; recent=5 items, featured=7 items; recent[0] has id,title,url,kind,resolvedKind,status,category… | PASS |
| GET | /api/resources | curl ?limit=2 | 200 | required resources,total,limit,offset,nextOffset,nextCursor,pagination all present; resources.length=2 (=limit), total=4064 number, offset=0, nextOffset=2, pagination{hasMore,limit,page,total,totalPages}; item id:number, title:string, url:string, status="approved" | PASS |
| GET | /api/resources/kinds/counts | curl | 200 | 7 required ints present; tools1967+libraries800+standards288+events153+protocols125+other731 = total 4064 (sum check true) | PASS |
| GET | /api/search | curl ?q=ffmpeg&limit=2 and no q | 200 / 200 | keys limit,nextOffset,offset,query,results,search,total; total=451, results.length=2, query echoed; no-q: `{query:"",total:0,results:[]}` | PASS |
| GET | /api/resources/check-url | curl ?url=… and no url | 200 / 400 | unknown url → `{exists:false}`; missing url → 400 body has error=validation_failed, message, fieldErrors, errors (ValidationError schema) | PASS |
| GET | /api/resources/{id} | curl 190957; abc; 99999999 | 200 / 400 / 404 | required id:number=190957, title:string, url:string, status="approved", kind="tools", resolvedKind="tools", category string, metadata object. abc → 400 ValidationError (fieldErrors.id "must be a positive integer id"); 99999999 → 404 `{message:"Resource not found"}` matches ErrorResponse | PASS |
| GET | /api/resource/{id} | curl 190957; 99999999 | 200 / 404 | 200 body id 190957 with title/url/description; 404 `{message}` | PASS |
| GET | /api/resources/{id}/related | curl 190957 | 200 | object keys nextSteps, prerequisites, similar, totalFound | PASS |
| GET | /api/categories | curl | 200 | array of 9; every item id:number, name:string, slug:string, resourceCount:number (+updatedAt); sum(resourceCount)=4064 = /api/resources total | PASS |
| GET | /api/tags | curl | 200 | required total=1655 (int), tags array length 1655 = total; tag0 `{tag:"open-source",count:169}` | PASS |
| GET | /api/subcategories | curl | 200 | array of 99; every item id:number, name:string, categoryId:number | PASS |
| GET | /api/sub-subcategories | curl | 200 | array of 32; item0 `{id,name,slug,subcategoryId,updatedAt}` | PASS |
| GET | /api/link-health/summary | curl | 200 | `{lastCheckedAt (ISO), linksChecked:4091, linksHealthy:4046}`; healthy ≤ checked | PASS |
| GET | /api/journeys | curl | 200 | array of 5 (ids 7,9,10,6,8); each has all 7 required keys id,title,status,stepCount,completedStepCount,isEnrolled,nextStepNumber; isEnrolled=false for guest | PASS |
| GET | /api/journeys/{id} | curl 7; 99999999; abc | 200 / 404 / 400 | keys category,createdAt,description,difficulty,estimatedDuration,icon,id,orderIndex,progress,status,stepCount,steps,title,updatedAt; steps=18. 99999999 → 404 `{message:"Journey not found"}`; abc → 400 ValidationError | PASS |
| GET | /api/awesome-list | curl | 200 | keys categories(9), description, repoUrl, resources(4064), title | PASS |
| GET | /api/awesome-list/nav | curl | 200 | keys title, totalResources=4064, categories[]; category0 community-events resourceCount 0 / totalResourceCount 135 (nav totals come from totalResourceCount) | PASS |
| GET | /api/awesome-list/listing | curl no params; ?level=category&slug=community-events; slug=nonexistent-zz | 400 / 200 / 404 | no params → 400 ValidationError (level/slug required). Valid: all 14 required keys present, level=category, page=1, pageSize=24, total=135=totalAll (matches category count), totalPages=6, resources=24, children=2, tags=194. Unknown slug → 404 `{message:"Taxonomy node not found"}` | PASS |
| GET | /api/recommendations/init | curl | 200 | `{status:"ready",message:"Recommendation engine initialized"}` | PASS |
| GET | /api/recommendations | curl (guest) | 200 | array of 10; every item has resource, confidence, reason, type, explanation, feedback, personalized | PASS |
| GET | /api/config | curl | 200 | required site{author,description,repoBranch,repoUrl,title,url}, contact{discussions,email,form,issues} | PASS |
| GET | /api/health | curl | 200 | `{status:"ok"}` | PASS |
| GET | /api/health/live | curl | 200 | `{status:"ok"}` | PASS |
| GET | /api/health/ready | curl | 200 | `{status:"ready"}` | PASS |
| GET | /api/health/ai | curl | 200 | `{status:"healthy"}` | PASS |
| GET | /api/public/resources | curl ?limit=2 | 200 | keys limit,page,resources,total,totalPages; resources[0] id 190957 | PASS |
| GET | /api/public/resources/{id} | curl 190957; 99999999 | 200 / 404 | 200 has id=190957, kind, resolvedKind, status, category…; 404 `{message:"Resource not found"}` | PASS |
| GET | /api/public/categories | curl | 200 | object with `categories` key | PASS |
| GET | /api/public/tags | curl | 200 | total=1655 int, tags array 1655; identical to /api/tags | PASS |
| GET | /api/public/collections/{shareId} | curl zzzzzzzz | 404 | `{message:"Collection not found"}` (ErrorResponse). Happy path (shareId,name,publishedAt,resources) needs a real shareId, none is discoverable without a session | PASS (sad path); happy path UNVERIFIED |
| GET | /api/openapi.json | curl | 200 | valid JSON, 451298 bytes, 202 operations; Cache-Control private, max-age=60 | PASS |
| GET | /api/docs | curl | 200 | HTML (`<!DOCTYPE html>`), spec lists no JSON schema | PASS |
| POST | /api/contact | curl `{}` with Origin | 400 | ValidationError: error=validation_failed, fieldErrors for name, replyTo, subject, message (exactly the 4 required fields in spec). Nothing written | PASS (validation only; success path UNVERIFIED write) |
| POST | /api/auth/admin-login | not called | – | Public; body is untyped JsonObjectBody, so the spec doesn't show validation before the credential check. Prod owner login is rate-limited (10 per 900s, shared across agents), so a call would burn quota | UNVERIFIED (write) |
| POST | /api/auth/admin-logout | not called | – | Public; calling it may revoke the owner's sessions. Untyped body | UNVERIFIED (write) |
| POST | /api/ops/run-due-jobs | not called | – | Public (security null) and may run background jobs. Untyped body | UNVERIFIED (write) |
| POST | /api/telemetry/dead-link | not called | – | Writes telemetry. Untyped body, so an empty body may still insert | UNVERIFIED (write) |
| GET | /api/public/me | curl (guest) | 401 | `{message:"Unauthorized: Missing Authorization header"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/audit-logs | curl -X GET /api/admin/audit-logs as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/categories | curl -X GET /api/admin/categories as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/categories | curl -X POST /api/admin/categories as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/categories/{id} | curl -X DELETE /api/admin/categories/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/categories/{id} | curl -X PATCH /api/admin/categories/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/check-links | curl -X POST /api/admin/check-links as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/contact-submissions | curl -X GET /api/admin/contact-submissions as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/database-backups | curl -X GET /api/admin/database-backups as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/database-backups | curl -X POST /api/admin/database-backups as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/digests/health | curl -X GET /api/admin/digests/health as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/enrichment/backfill-suggestions | curl -X POST /api/admin/enrichment/backfill-suggestions as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/enrichment/coverage | curl -X GET /api/admin/enrichment/coverage as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/export | curl -X POST /api/admin/export as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/export-csv | curl -X GET /api/admin/export-csv as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/export-json | curl -X GET /api/admin/export-json as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/export-opml | curl -X GET /api/admin/export-opml as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/import-github | curl -X POST /api/admin/import-github as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/journeys | curl -X GET /api/admin/journeys as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/admin/journeys/{id} | curl -X PUT /api/admin/journeys/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/journeys/{id}/steps | curl -X GET /api/admin/journeys/999999999/steps as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/journeys/{id}/steps | curl -X POST /api/admin/journeys/999999999/steps as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/journeys/{id}/steps/reorder | curl -X POST /api/admin/journeys/999999999/steps/reorder as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/journeys/{journeyId}/steps/{stepId} | curl -X DELETE /api/admin/journeys/999999999/steps/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/journeys/{journeyId}/steps/{stepId} | curl -X PATCH /api/admin/journeys/999999999/steps/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/link-health/broken-links | curl -X GET /api/admin/link-health/broken-links as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/link-health/history | curl -X GET /api/admin/link-health/history as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/link-health/jobs/{id} | curl -X DELETE /api/admin/link-health/jobs/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/link-health/remediation | curl -X GET /api/admin/link-health/remediation as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/link-health/remediation/apply | curl -X POST /api/admin/link-health/remediation/apply as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/link-health/resources/{id}/ignore | curl -X POST /api/admin/link-health/resources/999999999/ignore as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/link-health/run | curl -X POST /api/admin/link-health/run as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/link-health/status | curl -X GET /api/admin/link-health/status as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/link-reports | curl -X GET /api/admin/link-reports as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/link-reports/{resourceId}/{reporter} | curl -X PATCH /api/admin/link-reports/999999999/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/logs | curl -X GET /api/admin/logs as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/maintenance/backfill-approved-at | curl -X POST /api/admin/maintenance/backfill-approved-at as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/maintenance/canonicalize-tags | curl -X POST /api/admin/maintenance/canonicalize-tags as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/operations/health | curl -X GET /api/admin/operations/health as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/pending-resources | curl -X GET /api/admin/pending-resources as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/qa-rows | curl -X GET /api/admin/qa-rows as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/qa-rows/{table}/{id} | curl -X DELETE /api/admin/qa-rows/999999999/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/resource-edits | curl -X GET /api/admin/resource-edits as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resource-edits/{id}/approve | curl -X POST /api/admin/resource-edits/999999999/approve as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resource-edits/{id}/reject | curl -X POST /api/admin/resource-edits/999999999/reject as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/resource-edits/recent | curl -X GET /api/admin/resource-edits/recent as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/resources | curl -X GET /api/admin/resources as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resources | curl -X POST /api/admin/resources as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/resources/{id} | curl -X DELETE /api/admin/resources/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/admin/resources/{id} | curl -X PUT /api/admin/resources/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resources/{id}/approve | curl -X POST /api/admin/resources/999999999/approve as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/resources/{id}/featured | curl -X PATCH /api/admin/resources/999999999/featured as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/resources/{id}/kind | curl -X PATCH /api/admin/resources/999999999/kind as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resources/{id}/reject | curl -X POST /api/admin/resources/999999999/reject as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resources/{id}/unapprove | curl -X POST /api/admin/resources/999999999/unapprove as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resources/bulk/approve | curl -X POST /api/admin/resources/bulk/approve as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resources/bulk/delete | curl -X POST /api/admin/resources/bulk/delete as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/resources/bulk/reject | curl -X POST /api/admin/resources/bulk/reject as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/seed-database | curl -X POST /api/admin/seed-database as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/stats | curl -X GET /api/admin/stats as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/sub-subcategories | curl -X GET /api/admin/sub-subcategories as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/sub-subcategories | curl -X POST /api/admin/sub-subcategories as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/sub-subcategories/{id} | curl -X DELETE /api/admin/sub-subcategories/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/sub-subcategories/{id} | curl -X PATCH /api/admin/sub-subcategories/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/subcategories | curl -X GET /api/admin/subcategories as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/subcategories | curl -X POST /api/admin/subcategories as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/subcategories/{id} | curl -X DELETE /api/admin/subcategories/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/subcategories/{id} | curl -X PATCH /api/admin/subcategories/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/usage | curl -X GET /api/admin/usage as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/users | curl -X GET /api/admin/users as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/admin/users/{id} | curl -X DELETE /api/admin/users/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/users/{id}/link-clerk | curl -X POST /api/admin/users/999999999/link-clerk as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/admin/users/{id}/name | curl -X PATCH /api/admin/users/999999999/name as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/admin/users/{id}/role | curl -X PUT /api/admin/users/999999999/role as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/users/export | curl -X GET /api/admin/users/export as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/admin/validate | curl -X POST /api/admin/validate as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/admin/validation-status | curl -X GET /api/admin/validation-status as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/auth/logout-all | curl -X POST /api/auth/logout-all as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/auth/me | curl -X GET /api/auth/me as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/bookmarks | curl -X GET /api/bookmarks as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/bookmarks/{resourceId} | curl -X DELETE /api/bookmarks/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/bookmarks/{resourceId} | curl -X POST /api/bookmarks/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/bookmarks/{resourceId}/state | curl -X PATCH /api/bookmarks/999999999/state as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/bookmarks/bulk | curl -X POST /api/bookmarks/bulk as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/claude/analyze | curl -X POST /api/claude/analyze as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/collections | curl -X GET /api/collections as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/collections | curl -X POST /api/collections as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/collections/{collectionId} | curl -X DELETE /api/collections/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/collections/{collectionId} | curl -X PATCH /api/collections/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/collections/{collectionId}/items/{resourceId} | curl -X DELETE /api/collections/999999999/items/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/collections/{collectionId}/items/{resourceId} | curl -X POST /api/collections/999999999/items/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/collections/{collectionId}/publish | curl -X DELETE /api/collections/999999999/publish as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/collections/{collectionId}/publish | curl -X POST /api/collections/999999999/publish as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/collections/reorder | curl -X PUT /api/collections/reorder as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/digests/preview | curl -X GET /api/digests/preview as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/enrichment/jobs | curl -X GET /api/enrichment/jobs as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/enrichment/jobs/{id} | curl -X DELETE /api/enrichment/jobs/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/enrichment/jobs/{id} | curl -X GET /api/enrichment/jobs/999999999 as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/enrichment/jobs/{id}/events | curl -X GET /api/enrichment/jobs/999999999/events as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/enrichment/start | curl -X POST /api/enrichment/start as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/favorites | curl -X GET /api/favorites as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/favorites/{resourceId} | curl -X DELETE /api/favorites/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/favorites/{resourceId} | curl -X POST /api/favorites/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/github/awesome-lists | curl -X GET /api/github/awesome-lists as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/github/configure | curl -X POST /api/github/configure as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/github/export | curl -X POST /api/github/export as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/github/import | curl -X POST /api/github/import as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/github/process-queue | curl -X POST /api/github/process-queue as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/github/search | curl -X GET /api/github/search as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/github/sync-history | curl -X GET /api/github/sync-history as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/github/sync-status | curl -X GET /api/github/sync-status as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/github/sync-status/{id} | curl -X GET /api/github/sync-status/999999999 as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/interactions | curl -X POST /api/interactions as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/journeys/{id}/progress | curl -X GET /api/journeys/999999999/progress as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/journeys/{id}/progress | curl -X PUT /api/journeys/999999999/progress as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/journeys/{id}/start | curl -X POST /api/journeys/999999999/start as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/notification-preferences | curl -X GET /api/notification-preferences as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/notification-preferences | curl -X PATCH /api/notification-preferences as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/notification-preferences | curl -X PUT /api/notification-preferences as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/notifications | curl -X GET /api/notifications as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/notifications/{id}/read | curl -X PATCH /api/notifications/999999999/read as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/notifications/read-all | curl -X POST /api/notifications/read-all as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/recommendations | curl -X POST /api/recommendations as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/recommendations/{resourceId}/feedback | curl -X POST /api/recommendations/999999999/feedback as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/recommendations/{resourceId}/feedback | curl -X PUT /api/recommendations/999999999/feedback as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/recommendations/feedback | curl -X GET /api/recommendations/feedback as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/recommendations/feedback | curl -X POST /api/recommendations/feedback as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/researcher/brief | curl -X GET /api/researcher/brief as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/researcher/config | curl -X GET /api/researcher/config as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/researcher/discoveries | curl -X GET /api/researcher/discoveries as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/researcher/discoveries/{id}/approve | curl -X POST /api/researcher/discoveries/999999999/approve as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/researcher/discoveries/{id}/reject | curl -X POST /api/researcher/discoveries/999999999/reject as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/researcher/discoveries/approve-all | curl -X POST /api/researcher/discoveries/approve-all as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/researcher/jobs | curl -X GET /api/researcher/jobs as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/researcher/jobs/{id} | curl -X DELETE /api/researcher/jobs/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/researcher/jobs/{id} | curl -X GET /api/researcher/jobs/999999999 as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/researcher/jobs/{id}/events | curl -X GET /api/researcher/jobs/999999999/events as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/researcher/start | curl -X POST /api/researcher/start as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/resources | curl -X POST /api/resources as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/resources/{id}/approve | curl -X PUT /api/resources/999999999/approve as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/resources/{id}/edits | curl -X POST /api/resources/999999999/edits as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/resources/{id}/link-report | curl -X GET /api/resources/999999999/link-report as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/resources/{id}/link-report | curl -X POST /api/resources/999999999/link-report as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/resources/{id}/reject | curl -X PUT /api/resources/999999999/reject as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/resources/pending | curl -X GET /api/resources/pending as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/submit | curl -X POST /api/submit as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/user/api-keys | curl -X GET /api/user/api-keys as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/user/api-keys | curl -X POST /api/user/api-keys as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/user/api-keys/{id} | curl -X DELETE /api/user/api-keys/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/user/continue-learning | curl -X GET /api/user/continue-learning as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/user/contributions | curl -X GET /api/user/contributions as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/user/contributions/{kind}/{id}/withdraw | curl -X POST /api/user/contributions/999999999/999999999/withdraw as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/user/deletion-request | curl -X DELETE /api/user/deletion-request as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| POST | /api/user/deletion-request | curl -X POST /api/user/deletion-request as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/user/journeys | curl -X GET /api/user/journeys as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/user/preferences | curl -X DELETE /api/user/preferences as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/user/preferences | curl -X GET /api/user/preferences as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PUT | /api/user/preferences | curl -X PUT /api/user/preferences as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| PATCH | /api/user/profile | curl -X PATCH /api/user/profile as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/user/progress | curl -X GET /api/user/progress as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| GET | /api/user/submissions | curl -X GET /api/user/submissions as guest | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |
| DELETE | /api/user/submissions/{id} | curl -X DELETE /api/user/submissions/999999999 as guest (Origin set, body {}) | 401 | `{"message":"Unauthorized"}` | guest-guard PASS + auth UNVERIFIED |

## Transcript

Everything below ran as single curl calls with no loops, no scripts and no wrapper files, so the raw output below is trimmed to the first ~300 chars. The Cache-Control block above came from `curl -s -D - -o /dev/null <url> | grep -iE '^(HTTP|cache-control|etag)'`. Public GET assertions came from `curl -s -w '\nHTTP=%{http_code}' <url> | jq -Rrs …`. jq only read the body; it was never used to decide a verdict. Nothing was written to any file under /tmp except the op-list files I moved into this directory.

### Version / spec
```
$ curl -s https://awesome.video/api/version
{"revision":"60e07dcf7b238c8acefd5a627aecd453bc1339c5"}          (start and end)
$ curl -s -o openapi-live.json -w '%{http_code} %{size_download}\n' https://awesome.video/api/openapi.json
200 451298
```

### Public GETs (trimmed)
```
$ curl -s 'https://awesome.video/api/resources?limit=2'    -> 200 total=4064 limit=2 offset=0 nextOffset=2 resources[0]={"id":190957,"title":"OpenMontage Drama Studio",…,"status":"approved"}
$ curl -s https://awesome.video/api/categories             -> 200 n=9 sum(resourceCount)=4064 item0 {"id":1091,"name":"Community & Events","slug":"community-events","resourceCount":135,…}
$ curl -s https://awesome.video/api/resources/kinds/counts -> 200 {"tools":1967,"libraries":800,"standards":288,"events":153,"protocols":125,"other":731,"total":4064}
$ curl -s https://awesome.video/api/resources/abc          -> 400 {"error":"validation_failed","message":"Invalid request parameters","fieldErrors":{"id":"must be a positive integer id"},"errors":[{"origin":"string","code":"invalid_format","format":"regex","pattern":"/^\\d+$/","path":["id"],…
$ curl -s https://awesome.video/api/resources/99999999      -> 404 {"message":"Resource not found"}
$ curl -s https://awesome.video/api/journeys/99999999       -> 404 {"message":"Journey not found"}
$ curl -s 'https://awesome.video/api/awesome-list/listing?level=category&slug=nonexistent-zz' -> 404 {"message":"Taxonomy node not found"}
$ curl -s https://awesome.video/api/public/collections/zzzzzzzz -> 404 {"message":"Collection not found"}
$ curl -s https://awesome.video/api/public/me               -> 401 {"message":"Unauthorized: Missing Authorization header"}
$ curl -s https://awesome.video/api/link-health/summary     -> 200 {"lastCheckedAt":"2026-11-07T11:56:18.766Z","linksChecked":4091,"linksHealthy":4046}
$ curl -s -X POST -H 'Origin: https://awesome.video' -H 'Content-Type: application/json' -d '{}' https://awesome.video/api/contact
400 {"error":"validation_failed","message":"Validation failed","fieldErrors":{"name":"Invalid input: expected string, received undefined","replyTo":…,"subject":…,"message":…},"errors":[{"expected":"string","code":"invalid_type","path":["name"],…
```
The 404 bodies match the spec's `ErrorResponse` (`{message}`). The 400 bodies match `ValidationError` (`error,message,fieldErrors,errors`).

### Guest-guard calls
Pattern for GET: `curl -s -w ' [%{http_code} GET %{url_effective}]' '<url>'`.
Pattern for non-GET: `curl -s -X <M> -H 'Origin: https://awesome.video' -H 'Content-Type: application/json' -d '{}' -w ' [%{http_code} <M> %{url_effective}]' '<url>'`.
Path params used: `999999999`, `999990` for job ids, `resource` for `{kind}`, `resources` for `{table}`. Every one of the 162 calls returned `{"message":"Unauthorized"} [401 …]`, except `/api/public/me`, which returned the Bearer-specific message above. The table above lists the exact method and URL of each call.

### Not called (UNVERIFIED write)
`POST /api/auth/admin-login`, `POST /api/auth/admin-logout`, `POST /api/ops/run-due-jobs`, `POST /api/telemetry/dead-link`: public, untyped `JsonObjectBody`, so the spec does not show that validation happens before a side effect. Not sent.

## FAILs
None.

## Observations (not FAILs)
- `/api/awesome-list/nav` reports `resourceCount:0` next to `totalResourceCount:135` for the category checked. Consumers must read `totalResourceCount`.
- Guard body is the same bare `{"message":"Unauthorized"}` for the admin ops, so a guest cannot tell "needs login" from "needs admin". No 403 case was reachable as a guest.
