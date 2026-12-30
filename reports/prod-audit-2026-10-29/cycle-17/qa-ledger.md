# C17 QA ledger (all lanes append)
| item id | title | lane | state |
|---|---|---|---|
| clerk user + users row | krzemienski+audit1103@gmail.com (audit member), users.id user_3LaiiIDB3BPhvv0sRExJX7rkymv | c17-member | EXISTS: created 09:38:25Z by the old c17-member lane (found by lead 11:36Z, never ledgered); role user; CLOSED 12:5xZ by lead: DELETE /api/admin/users/user_3LaiiIDB3BPhvv0sRExJX7rkymv 200 {clerkIdentity:deleted, resourcesDetached:0, editsDeleted:0}; absent from all 140 users (pages 1-2) |
| resource 190897 | [QA-audit-1103] C17 ac1 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190898 | [QA-audit-1103] C17 ac2 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190899 | [QA-audit-1103] C17 ac3 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190900 | [QA-audit-1103] C17 ac4 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190901 | [QA-audit-1103] C17 ac5 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190902 | [QA-audit-1103] C17 ac6 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190903 | [QA-audit-1103] C17 ac7 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190904 | [QA-audit-1103] C17 ac8 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190905 | [QA-audit-1103] C17 ac9 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190906 | [QA-audit-1103] C17 ac10 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190907 | [QA-audit-1103] C17 ac11 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190908 | [QA-audit-1103] C17 ac12 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190909 | [QA-audit-1103] C17 ac13 | c17-admin-content | created 04:33, deleted 09:47Z by lead (DELETE 200, GET 404) |
| resource 190910 | [QA-audit-1103] C17 ad1 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190911 | [QA-audit-1103] C17 ad2 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190912 | [QA-audit-1103] C17 ad3 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190913 | [QA-audit-1103] C17 ad4 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190914 | [QA-audit-1103] C17 ad5 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190915 | [QA-audit-1103] C17 ad6 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190916 | [QA-audit-1103] C17 ad7 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190917 | [QA-audit-1103] C17 ad8 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| resource 190918 | [QA-audit-1103] C17 ad9 | c17r-admin | created 04:52 local; deleted 05:40 local by c17r-admin (RM-31 bulk 200 / RM-37 single 200, GET 404) |
| edits 128-131 | QA edit proposals on resource 190911 (ad2) | c17r-admin | resolved: 128 approved, 129+130 rejected, 131 superseded; rows removed with resource 190911 delete 05:40 local |
| edit 132 | ED-13 prod recheck proposal on 190910 (ad1) | lead | created 10:39Z; ED-13 verified on it 10:40Z; removed with resource 190910 (c17r-admin delete 10:40Z), edits queue empty |
| resource 190919 | [QA-audit-1103] C17 lead1 | lead | created 10:41Z; deleted 10:42Z (DELETE 200, GET 404) |
| edit 133 | ED-13 clean-approve neighbour on 190919 | lead | created 10:42Z; approved (merged) then removed with resource 190919 |
| category 1233 | [QA-audit-1103] C17 ad1 Cat (slug qa-audit-1103-c17-ad1-cat) | c17r-admin | created via CAT-11 POST 201; deleted 05:49 local via CAT-20 (DELETE 200, absent from admin + public lists) |
| category 1234 | [QA-audit-1103] C17 ad2 Cat | c17r-admin | created via POST 201 (820); deleted 05:53 local at 390 (DELETE 200, absent from admin list) |
| sub-subcategory 3790 | [QA-audit-1103] C17 ad1 Sub (under Encoding & Codecs > Codecs) | c17r-admin | created POST 201; deleted 06:03 local via SSC-23 (DELETE 200, absent from admin list) |
| paid run | enrichment, Unenriched Only, batch size 1 | c17r-ai | started 11:30Z; NOT STARTED: confirm dialog says whole 3,012-resource run (~$20.99), not one batch; awaiting lead |
| LH scan | full | c17r-ops | started 11:31Z |
| paid run | researcher launch, stop after 1, budget $0.25, max turns 3 | c17r-ai | started 11:31Z; job 108 launched; final state budget_stopped |
| LH scan | full | c17r-ops | update 11:33Z: job 11 (4102 links) processing via dialog Run check at 1440 (LH-07/EX-07); outcome pending |
| LH scan | full | c17r-ops | update 11:53Z: job 11 ended status=failed 3880/4102 "Interrupted by server restart" at 11:52:21Z (no completed result; previous completed scan #9 remains). Not re-run (one scan per pass). |
| LH scan | full | c17r-ops | job 11 = failed, interrupted by lead deploy restart 11:52:21Z (3880/4102). Rerun approved by lead; started 12:04Z on 151d686c: {"success":true,"job":{"id":12,"status":"processing","totalLinks":4102,"checkedLinks":0,"healthyLinks":0,"brokenLinks":0,"redirectLinks":0,"timeoutLinks":0,"suspectLinks":0,"startedAt":"2026-11-03T12: |
| paid run | recommendations refresh (one, /advanced AI Recommendations, owner session) | c17r-ai | started 12:13Z; done: one GET /api/recommendations?limit=10&refresh=true, 9 resources, button back to "Refresh recommendations" |
| LH scan | full | c17r-ops | job 12 COMPLETED 12:39:18Z (started 12:04:02Z, ~35 min; pass 1 done ~12:33Z, verification pass ~6 min): checked 4102, healthy 4059, broken 34, redirect 0, timeout 0, suspect 9 (rev 151d686c, API-confirmed). Closed. |
| 13:01:07Z | member account | krzemienski+audit202611031301@gmail.com | created 13:01:55Z via /sign-up (chrome-devtools MCP), users.id user_3Lb7Sh97iKdbry7PUDm1ayeQEea, role user | CLOSED 14:36:52Z: deleted |
| 13:10Z | member submission (pending contribution) | [QA-audit-1103] C17 member1 | attempted by c17r-member2 via /submit as audit member (URL https://example.com/qa-audit-1103-member1) | NOT CREATED 13:12Z — submit rejected client/server-side: reserved test domain example.com (by design). Nothing to delete. Awaiting lead URL decision. |
| 13:20Z | member submission (pending contribution) | [QA-audit-1103] C17 member1 | c17r-member2 submitting via /submit as audit member, URL https://github.com/krzemienski/awesome-list-site/issues/qa-audit-1103-member1 | CLOSED 14:36:52Z (deleted with account/resource) — lead deletes with admin; resource id 190920, status pending (created 13:21Z) |
| 13:4xZ | member collection | audit collection 179 (2 resources) | c17r-member2, audit account: created, published (public 200), unpublished (public 404), deleted; account at 0 bookmarks/favorites/collections | CLOSED by lane (logged late by lead) |
| 13:4xZ | member journey progress | journey 6 'Video Streaming Fundamentals' started on audit account | c17r-member2 (C6-MB-035/036) | CLOSED 14:36:52Z (deleted with account/resource) — user_journey_progress row on audit account; removed with the account at close-out (logged late by lead) |
| 14:0xZ | member settings | audit account notification prefs (unsubscribed all), homeLayout toggled back to index, learning prefs empty | c17r-member2 (C6-MB-052..061) | audit-account-only state; homeLayout index verified by lead (/api/user/preferences); goes with the account |
| 14:58Z | member account | krzemienski+audit202611031454@gmail.com (users.id user_3LbLamKMO5QpiSwqlt8EKjQe7iC, role user) | c17r-r107-member, created via /sign-up | CLOSED 16:59Z — lead DELETE /api/admin/users/user_3LbLamKMO5QpiSwqlt8EKjQe7iC 200 {clerkIdentity:deleted}; personal data cascades; absent from 140 users (e2e-evidence/c17-cleanup/delete-r107-user.txt) |
| 15:00Z | member deletion request | audit account r107 (user_3LbLamKMO5QpiSwqlt8EKjQe7iC) | c17r-r107-member, 820: requested then withdrawn same step | CLOSED 15:01Z (withdrawn, /api/auth/user deletionRequestedAt null) |
| 15:00Z | member API key | qa-audit-1103-820 | c17r-r107-member, 820: created, used (200), revoked (401) | CLOSED 15:00Z (revoked; revoked record stays on audit account, goes with the account) |
| 15:05Z | member collections | qa-audit-1103 col R1 (184), R2 | c17r-r107-member, 820 reorder test on audit account | CLOSED 15:12Z (both deleted, GET returns 0 collections, 0 bookmarks) |
| 15:17Z | member submission (pending contribution) | [QA-audit-1103] C17 r107 member | c17r-r107-member via /submit at 820 on the r107 audit account, URL https://github.com/krzemienski/awesome-list-site/issues/qa-audit-1103-r107 | CLOSED 15:45Z — lead DELETE /api/admin/resources/190921 200; read-back absent from pending + search (e2e-evidence/c17-cleanup/delete-190921.txt) |
| 15:25Z | member learning prefs | r107 audit account preferences (Encoding & Codecs, learn-fundamentals, video, weekly) | c17r-r107-member, 820 save then reset | CLOSED 15:26Z (Reset -> /api/user/preferences preferences null) |
| 15:31Z | member onboarding prefs | r107 audit account preferences (intermediate, Encoding & Codecs, learn-fundamentals, video, daily, completed) | c17r-r107-member, 820 onboarding steps 1-5 | CLOSED 15:32Z (DELETE /api/user/preferences 200 -> preferences null) |
| 15:50Z | member collections | qa-audit-1103 col M1 (186), M2 | c17r-r107-member, 390 reorder test on r107 audit account | CLOSED 15:55Z (both deleted; 0 collections, 0 bookmarks, 0 favorites) |
| 16:05Z | member onboarding dismissal | r107 audit account preferences (onboardingStatus dismissed via "Not now" at 390) | c17r-r107-member | CLOSED 16:06Z (DELETE /api/user/preferences 200 -> preferences null) |
| 16:12Z | member onboarding + home layout prefs | r107 audit account preferences (curated layout then index; onboarding intermediate/daily completed) | c17r-r107-member, 390 | CLOSED 16:14Z (homeLayout index; Reset preferences -> preferences null) |
| 16:25Z | member notification prefs + home layout | r107 audit account: offline queued write set emailDigestEnabled true, timezone America/New_York, homeLayout curated then index | c17r-r107-member, 390 offline test (MB-075) | CLOSED 16:28Z (homeLayout index; email digest toggled back off; audit-account-only, emailOptedInAt/timezone remain, goes with the account) |
| 16:35Z | member journey enrollment | journey 7 "Building Your First Streaming Platform" started on the r107 audit account | c17r-r107-member (C6-MB-034, 390) | CLOSED 16:59Z — lead DELETE /api/admin/users/user_3LbLamKMO5QpiSwqlt8EKjQe7iC 200 {clerkIdentity:deleted}; personal data cascades; absent from 140 users (e2e-evidence/c17-cleanup/delete-r107-user.txt) |
| 16:45Z | member guest-to-member merge | guest bookmark (resource 186477) merged into r107 audit account on sign-in | c17r-r107-member, 390 (MB-001/032) | CLOSED 16:46Z (bookmark deleted, 0 bookmarks) |
| 15:46Z | member bookmarks | resources 185062, 186357 bookmarked/archived/restored on the r107 audit account | verify-204 (C6-MB-028) | CLOSED 15:52Z — removed by the lane, 0 active / 0 archived |
| 15:50Z | member preferences | r107 audit account preferences null -> onboarding in_progress step 2 (beginner, flexible) | verify-204 (MB-073) | CLOSED 16:59Z — lead DELETE /api/admin/users/user_3LbLamKMO5QpiSwqlt8EKjQe7iC 200 {clerkIdentity:deleted}; personal data cascades; absent from 140 users (e2e-evidence/c17-cleanup/delete-r107-user.txt) |
| 15:55Z | member submission | 190922 [QA-audit-1103] C17 r108 submission | r108-member (C6-MB-043/048, 390) | CLOSED 16:2xZ — lead DELETE /api/admin/resources/190922 (e2e-evidence/c17-cleanup/delete-190922.txt) |
| 16:36Z | member submission | 190923 [QA-audit-1103] C17 v206 | verify-206 (MB-043) | CLOSED — lead DELETE 190923 (e2e-evidence/c17-cleanup/delete-190923.txt) |
| 16:4xZ | member API key | 749378c5-... [QA-audit-1103] v206 | verify-206 (MB-013) | CLOSED — revoked by lane; account deletion removes it |
| 16:5xZ | member API keys | v207-1440 (9fc8138e...), v207-390 (81cc8234...) | verify-207 (MB-013-RING) | CLOSED — revoked by lane; account deletion removes them |
