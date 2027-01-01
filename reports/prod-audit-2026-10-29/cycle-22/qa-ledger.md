# Cycle 22 QA ledger (every audit write, created → deleted + read-back)

| item | title/email | lane | created (UTC) | state changes | deleted + read-back |
|---|---|---|---|---|---|
| bookmark 190924 libgav1 | mb-bm | member | 20:49 add via UI | removed via UI, read-back 12 bookmarks, has=false | net-zero confirmed |
| rec feedback Helpful on 'mppdarkgst' | mb2-fb | member2 | 20:51 toggle on then off via UI | toggled off, reload read-back aria-pressed=false | net-zero confirmed |
| 190925 | [AUDIT] C22 admin-content1 | admin-content | 2026-11-05 create (pending) | edited via UI (title/description, PUT 200) | deleted via UI (DELETE 200), GET /api/resources/190925 -> 404 public + owner |
| 190926 | [AUDIT] C22 admin-content2-1 | admin-content2 | 2026-11-05 via /submit form, pending (private) | approved (public) via AP-22 ~now | deleted via DELETE 200, GET 404 |
| cat 1235 | [AUDIT] C22 ac1 | admin-content | 2026-11-05 20:53 create (POST 201) | renamed + reslugged (PUT) | deleted via UI (DELETE 200); absent from /api/admin/categories |
| submission '[AUDIT] C22 member2-1' | .../issues/c22-member2-1 | member2 | 20:53 submit attempt via UI | created id 190927 pending | lead DELETE 200 21:00Z; public+owner GET 404; pendingApprovals 22->21 (21 real untouched) |
| edit 134 on 190926 | suggest-edit (description) | admin-content2 | 2026-11-05 via Suggest Edit dialog | rejected via ED-20 (134) | deleted via DELETE 200, GET 404 |
| subcat 2358 | [AUDIT] C22 ac2 | admin-content | 2026-11-05 20:54 create (POST 201) | renamed (PUT) | deleted via UI (DELETE 200); absent from /api/admin/subcategories |
| subsub 3791 | [AUDIT] C22 ac3 | admin-content | 2026-11-05 20:56 create (POST 201) | renamed (PUT) | deleted via UI (DELETE 200); absent from /api/admin/sub-subcategories |
| edit [135] on 190926 | suggest-edit #2 | admin-content2 | 2026-11-05 | approved+merged via ED-15 | deleted via DELETE 200, GET 404 |
| collection '[AUDIT] C22 mb2-1' | mb2-col | member2 | 20:56 create via UI | renamed ->1r, published (public URL 200) -> unpublished (404), archived -> restored, delete cancel -> delete confirm | GET /api/collections: exists=false, total=0 (owner had none before) |
| notification prefs (in-app toggle) | mb2-np | member2 | 20:59 | orig: emailDigest=false inApp=false weekly America/New_York paused=null updatedAt=2026-10-30T15:50:09Z; change inApp->true save, restore false save (updatedAt/inAppOptedInAt will change, irreversible) | inApp toggled true then false; read-back after reload [false,false,weekly,null]. IRREVERSIBLE side effect: inAppOptedInAt 2026-10-30T15:50:00Z -> 2026-11-05T20:59:54Z, updatedAt bumped | net-zero except timestamps |
| profile display name | mb2-pn | member2 | 21:00 | orig First=Admin Last=User; change last->'UserC22', restore 'User' | last name User->UserC22 (read-back after reload "Admin UserC22") -> restored User (read-back "Admin User" after reload) | restored |
| edit 136 on 190926 | suggest-edit #3 (conflict) | admin-content2 | 2026-11-05 | rejected via ED-20 390 | deleted via DELETE 200, GET 404 |
| API key '[AUDIT] C22 mb2-1' | mb2-key | member2 | 21:02 create via UI | created, used (Bearer /api/public/me 200), revoke Cancel kept, Revoke key confirmed; GET /api/user/api-keys = [] | revoked, net-zero (owner had no keys) |
| rec feedback on 'Moblin' (Not for me, Hide+Undo) | mb2-fb2 | member2 | 21:03 | each toggled then reverted via UI | Not for me -> card replaced by "Restore: Moblin"; Restore clicked -> card back, aria-pressed=false; reload: Moblin listed again | net-zero |
| mb3 hide feedback | resource 190822 Intel Media SDK recommendation feedback=hidden (owner) | member3 | created 21:12Z; to be restored via UI Undo/Restore same row; rows in /api/recommendations/feedback |
| 190928 | [AUDIT] C22 admin-content2-2 | admin-content2 | 2026-11-05 /submit, pending | rejected via AP-24 | deleted via RM-31 bulk delete 200; list search empty; public GET 404 |
| mb3 hide/already_known feedback | 190822 hidden, 190883 already_known: both restored via UI; GET /api/recommendations/feedback = [] | member3 | closed 21:13Z |
| category | [AUDIT] C22 sh1 | c22-admin-shell | 21:14Z create via UI (slug audit-c22-sh1) | OPEN id=1236 slug now audit-c22-sh1-edit (renamed via CAT-17); delete after SC/SSC rows |
| mb3 favorite | resource 190924 libgav1 favorite (owner) | member3 | created 21:14Z; remove same row |
| mb3 favorite | 190924 favorite added+removed, /api/favorites back to [185551,186357] | member3 | closed 21:14Z |
| mb3 bookmark | resource 190924 bookmark (owner), used for MB-009/023-030; remove at end of group | member3 | created 21:14Z |
| subcategory | [AUDIT] C22 sh2[AUDIT] (id 2359, slug audit-c22-sh2audit, parent Community & Events 1091 by mistake) | c22-admin-shell | 21:15Z | OPEN - will be re-parented to QA cat 1236 via SC-18, renamed, then deleted |
| 190929 | [AUDIT] C22 ac3-1 | c22-admin-content3 | 21:16Z via /submit | many state changes (bulk reject AP-11/RM-28, row reject AP-24 390, Edit re-pends); approved via AP-22 390 (public) 21:51Z | deleted via row Delete (RM-37 390) 21:52Z, GET 404 public+owner |
| 190930 | [AUDIT] C22 ac3-2 | c22-admin-content3 | 21:17Z via /submit | bulk-approved via AP-14 (public) 21:18Z | deleted DELETE 200 21:19Z, GET 404 public+owner |
| mb3 bookmark | 190924 bookmark (queue/note/tag/archive all exercised) removed via card Remove; /api/bookmarks 12, has=false | member3 | closed 21:18Z |
| sub-subcategory | [AUDIT] C22 sh3 under sh2 | c22-admin-shell | 21:18Z | OPEN |
| 190931 | [AUDIT] C22 ac3-3 | c22-admin-content3 | 21:2xZ via /submit | rejected and re-pended several times, featured toggled (net-zero), RM-32/33, 820 rows | deleted DELETE 200 22:08Z (removedEdits 2), GET 404 public+owner |
| mb3 home layout pref | owner homeLayout index (rev 126); changed to curated then restore | member3 | 21:20Z |
| mb3 home layout | restored index (revision 126->128) | member3 | closed 21:21Z; orig learning prefs: beginner/[Encoding & Codecs]/[learn-fundamentals]/[video]/flexible |
| mb3 learning prefs | owner prefs time=flexible formats=[video] changed to weekly+[video,course], restore after row | member3 | 21:21Z |
| category 1236 / subcategory 2359 / sub-subcategory 3792 ([AUDIT] C22 sh1/sh2/sh3) | c22-admin-shell | 21:22Z | ALL DELETED via UI; read-back of /api/admin/categories, /subcategories, /sub-subcategories = 0 AUDIT items |
| mb3 learning prefs | restored flexible/[video]; readback matches original; revision 126->130 | member3 | closed 21:22Z |
| owner notification prefs | lead repro MB-055 | lead | 21:30Z | 'Save choices' clicked with unchanged values while route '**/api/notification-preferences*' failed to abort -> PUT saved identical values; updatedAt bumped to 21:30:14Z (values unchanged: email false, inApp false, weekly, America/New_York, paused null) | net-zero values; timestamp only |
| 190932 | [AUDIT] C22 ac3-4 | c22-admin-content3 | 21:33Z via admin Add form (POST 201) | pending+featured; bulk-approved via RM-24 (public) 21:38Z | deleted via bulk/delete 200 21:39Z, GET 404 public+owner |
| category 1237 | [AUDIT] C22 sh2-1 slug now audit-c22-sh2-1e | c22-admin-shell2 | 21:37Z created via UI at 390 | DELETED
| subcategory 2360 | [AUDIT] C22 sh2-2 slug now audit-c22-sh2-2e parent 1237 | c22-admin-shell2 | 21:39Z created via UI at 390 | DELETED
| sub-subcategory 3793 | [AUDIT] C22 sh2-3 slug audit-c22-sh2-3 under 2360 | c22-admin-shell2 | 21:41Z created via UI at 390 | DELETED via UI, read-back 0 |
| edit 137 on 190931 | suggest-edit (description, conflicted) | c22-admin-content3 | 21:42Z via Suggest Edit | rejected via ED-20 820 (POST 200) | removed with 190931 delete; no edits left for 190931 |
| category 1237 / subcategory 2360 / sub-subcategory 3793 ([AUDIT] C22 sh2-1/2/3) | c22-admin-shell2 | 21:42Z | ALL DELETED via UI confirm; read-back of /api/admin/categories, /subcategories, /sub-subcategories = 0 'AUDIT C22 sh2' matches |
| 190933 | [AUDIT] C22 ac3-5 | c22-admin-content3 | 21:47Z via admin Add form 390 | bulk-approved via RM-24 390 (public) 21:48Z | deleted via bulk/delete 200 21:48Z, GET 404 public+owner |
| mb4 onboarding steps 1-3 walk | owner prefs (completed, step 5, beginner/[Encoding & Codecs]/[learn-fundamentals]/[video]/flexible) | member4 | 22:0xZ | Continue 1->2->3 persisted step; revision 131->133; values identical, draft key removed | read-back values match original | net-zero values; revision counter +2 |
| bookmark note save offline (AMD AMA SDK) | owner bookmark, empty note saved unchanged | member4 | 22:1xZ | Save notes clicked while offline (mutation paused), flushed on reconnect with identical empty note | note unchanged; updatedAt bumped only | net-zero values |
| mb4 favorite | resource 190342 MediaMTX favorited on /tag/hls (owner); remove same row | member4 | 21:53Z created via UI card heart |
| mb4 favorite | 190342 favorite removed, /api/favorites back to [185551,186357] | member4 | closed 21:54Z |
| mb4 bookmark | resource 190342 bookmark added via /tag/hls card (owner); remove same row | member4 | created 21:55Z |
| mb4 bookmark | 190342 bookmark removed via card; /api/bookmarks 12, favorites [185551,186357] | member4 | closed 21:57Z (a stray double-click re-added the favorite, removed again, read-back ok) |
| mb4 favorite+bookmark @390 | resource 190342 via /tag/hls cards at 390; add then remove each in same row | member4 | 22:00Z |
| mb4 favorite+bookmark @390 | 190342 favorite and bookmark each added then removed; /api/bookmarks 12, favorites [185551,186357] | member4 | closed 22:03Z |
| edit 138 on 190931 | suggest-edit #2 | c22-admin-content3 | 22:01Z via Suggest Edit | approved+merged via ED-15 820 (POST 200) | removed with 190931 delete |
| mb4 favorite+bookmark @820 | 190342 favorite+bookmark via /tag/hls at 820; add then remove each | member4 | 22:2xZ |
| mb4 favorite+bookmark @820 | 190342 favorite and bookmark added then removed; bookmarks 12, favorites [185551,186357] | member4 | closed 22:2xZ |
| mb5 collection | [AUDIT] C22 mb5-1 | member5 | 22:07Z creating via /bookmarks 390 (owner had 0 collections) | delete same row |
| mb5 collection | [AUDIT] C22 mb5-2 | member5 | 22:08Z creating via UI 390 | delete same row; mb5-1 (id 189) also open |
| mb5 publish | [AUDIT] C22 mb5-2 (id 190) published link | member5 | 22:09Z | unpublish same row |
| mb5 publish | mb2 (190) unpublished, GET 404 | member5 | 22:09Z closed |
| mb5 collection | mb5-2 (190) deleted via UI confirm (Cancel kept it first), read-back list = mb5-1 only | member5 | 22:09Z closed |
| mb5 bulk move | owner bookmark AMD AMA SDK moved into mb5-1 (189) | member5 | 22:10Z | removed when mb5-1 deleted; read back |
| mb5 collection+bulk | mb5-1 (189) deleted via UI; collections=0; AMD AMA SDK collectionIds [], tags [], notes absent, queue saved, active; bookmarks 12 | member5 | 22:13Z | ALL CLOSED |
| mb5 notification prefs @390 | owner prefs: in-app off/email off/3 sections on/weekly/America/New_York/pausedUntil null | member5 | 22:15Z | changed in-app on, New resources off, biweekly, Europe/London, paused 7d; resumed; restored; read-back identical to original (opt-in timestamps may have bumped) | CLOSED |
| mb5 learning prefs @390 | owner prefs beginner/flexible/[Encoding & Codecs]/[learn-fundamentals]/[video]/index/completed/step5 rev133 | member5 | 22:16Z | changed intermediate+daily, restored; values identical, revision 135 | CLOSED |
| mb5 display name @390 | owner name Admin/User | member5 | 22:17Z | changed last name to 'User C22', restored 'User'; h1 read-back 'Admin User' | CLOSED |
| mb5 api key | [AUDIT] C22 mb5-1 | member5 | 22:18Z creating at 390 | revoke same row (value redacted) |
| mb5 api key | [AUDIT] C22 mb5-1 (id 90c5f70e) created, used on /api/public/me, Revoke cancel then confirm -> listed revoked; value never recorded | member5 | 22:20Z | CLOSED (remains listed as revoked) |
| submission | [AUDIT] C22 member5-1 url .../issues/c22-member5-1 (pending) | member5 | 22:23Z submitting at 390 | lead deletes; id to follow |
| submission | 190934 [AUDIT] C22 member5-1 pending, canWithdraw | member5 | 22:23Z | will withdraw via /contributions at 390 (MB-043) |
| submission | 190934 [AUDIT] C22 member5-1 WITHDRAWN via UI (status withdrawn read-back); lead may delete | member5 | 22:23Z | withdrawn, not public |
| 190934 | [AUDIT] C22 member5-1 | member5 | 22:2xZ submit at 390 (MB-048), withdrawn (MB-043) | lead DELETE 200 22:24Z; public+owner GET 404 | CLOSED |
| mb5 rec feedback | first rec card (Survey on Visual Signal Coding...) Helpful/Not for me/Already know/Hide at 390 | member5 | 22:24Z | must end with feedback [] |
| mb5 rec feedback | feedback on 190666 and 190883 set then all restored; /api/recommendations/feedback = [] | member5 | 22:26Z | CLOSED |
| mb5 onboarding @390 | owner prefs beginner/[Encoding & Codecs]/[learn-fundamentals]/[video]/flexible/completed/step5 | member5 | 22:27Z | walked steps 1-5, Advanced persisted on Continue (rev 139), restored Beginner + Save preferences; read-back values identical, revision 144 | CLOSED |
| mb5 collection @820 | [AUDIT] C22 mb5-820a / mb5-820b | member5 | 22:28Z creating via UI at 820 | delete same row |
| mb5 collections @820 | mb5-820a (191), mb5-820b/820b2 (192) + AMD AMA SDK bookmark tag/archive/status/move/note | member5 | 22:31Z | both collections deleted via UI, collections=0, bookmark saved/active/no tags/no collection/no note, bookmarks 12, favorites unchanged | CLOSED |
| mb5 display name + api key @820 | name Admin/User; key [AUDIT] C22 mb5-820 | member5 | 22:32Z | name changed then restored; key created, used, revoked (value never recorded) | open until closed line |
| mb5 display name + api key @820 | key [AUDIT] C22 mb5-820 created, used on /api/public/me (200), Revoke Cancel kept it, Revoke key -> revoked; name restored Admin User | member5 | 22:34Z | CLOSED |
| mb5 notif+learning prefs @820 | notification prefs (all original), learning prefs beginner/flexible rev 144 | member5 | 22:35Z | both changed + restored; read-back identical (learning rev 146) | CLOSED |
| submission | [AUDIT] C22 member5-2 url .../issues/c22-member5-2 (pending) | member5 | 22:35Z submitting at 820 | withdraw same row |
| mb5 rec feedback @820 | first rec card Helpful/Hide | member5 | 22:36Z | must end with feedback [] |
| submission | 190935 [AUDIT] C22 member5-2 WITHDRAWN via UI (read-back withdrawn), never public; lead may delete | member5 | 22:36Z | withdrawn |
| mb5 rec feedback @820 | Helpful on, off, Hide, Undo; /api/recommendations/feedback = [] | member5 | 22:36Z | CLOSED |
| mb5 onboarding @820 | owner prefs beginner/[Encoding & Codecs]/[learn-fundamentals]/[video]/flexible/completed/step5 | member5 | 22:37Z | walk 1-5, choose Advanced, restore Beginner, Save | must end identical |
| mb5 onboarding @820 | owner prefs | member5 | 22:38Z | Advanced persisted on Continue (rev 151), restored Beginner via flow + Save preferences; read-back beginner/[Encoding & Codecs]/[learn-fundamentals]/[video]/flexible/completed/step5 identical, rev 156 | CLOSED |
| 190935 | [AUDIT] C22 member5-2 | member5 | withdrawn, never public | lead DELETE 200 22:38Z; public+owner GET 404 | CLOSED |
| cat | [AUDIT] C22 p2-taxonomy-1 | p2-taxonomy | 22:56Z about to create via UI @820 | OPEN |
| 190936 | [AUDIT] C22 p3-content-member-1 url .../issues/c22-p3-content-member-1 (pending, private) | p3-content-member | created 22:56Z via /submit | OPEN |
| cat 1238 | [AUDIT] C22 p2-taxonomy-1 | p2-taxonomy | 22:57Z created via UI @820 (POST), public | OPEN |
| subcat | [AUDIT] C22 p2-taxonomy-2 | p2-taxonomy | 22:58Z about to create under cat 1238 | OPEN |
| 190936 | p3 bulk-rejected via AP-11 @820 (POST bulk/reject 200) | p3-content-member | 22:59Z | status rejected (private) | OPEN, will re-pend via Edit for next rows |
| subcat 2361 | [AUDIT] C22 p2-taxonomy-2 | p2-taxonomy | 22:59Z created via UI @820 under cat 1238 (public) | OPEN |
| subsubcat | [AUDIT] C22 p2-taxonomy-3 | p2-taxonomy | 23:01Z about to create under subcat 2361 | OPEN |
| subsubcat 3794 | [AUDIT] C22 p2-taxonomy-3 | p2-taxonomy | 23:02Z created via UI @820 under subcat 2361 (public); slug doubled by my typing, fixed via edit | OPEN |
| subsubcat 3794 | [AUDIT] C22 p2-taxonomy-3 | p2-taxonomy | 23:03Z deleted via UI @820, absent from /api/admin/sub-subcategories | CLOSED |
| subcat 2361 | [AUDIT] C22 p2-taxonomy-2 | p2-taxonomy | 23:05Z deleted via UI @820, absent from /api/admin/subcategories | CLOSED |
| cat 1238 | [AUDIT] C22 p2-taxonomy-1 | p2-taxonomy | 23:06Z deleted via UI @820, absent from /api/admin/categories | CLOSED |
| cat | [AUDIT] C22 p2-taxonomy-4 | p2-taxonomy | 23:10Z about to create via UI @390 (cat), then subcat -5, subsubcat -6 | OPEN |
| cat 1239 | [AUDIT] C22 p2-taxonomy-4 | p2-taxonomy | 23:11Z created via UI @390 (public) | OPEN |
| subcat | [AUDIT] C22 p2-taxonomy-5 | p2-taxonomy | 23:12Z about to create under cat 1239 @390 | OPEN |
| subcat 2362 | [AUDIT] C22 p2-taxonomy-5 | p2-taxonomy | 23:14Z created via UI @390 but landed under REAL category 1091 Community & Events (picker keystroke slip), public; delete right after SSC 390 rows | OPEN |
| edit 139 | suggested edit on 190936 (description) | p3-content-member | 23:15Z | pending edit (QA, private resource) | OPEN, must be rejected/approved or removed with the resource |
| edit 139 | rejected via ED-21 flow @820 (POST reject 200) | p3-content-member | 23:17Z | CLOSED (rejected, queue 0) |
| subsubcat | [AUDIT] C22 p2-taxonomy-6 | p2-taxonomy | 23:18Z about to create under subcat 2362 @390 | OPEN |
| subsubcat 3795 | [AUDIT] C22 p2-taxonomy-6 | p2-taxonomy | 23:19Z created via UI @390 under subcat 2362 (public) | OPEN |
| subsubcat 3795 | [AUDIT] C22 p2-taxonomy-6 | p2-taxonomy | 23:20Z deleted via UI @390, absent | CLOSED |
| 190936 | AP-24 rejected @820 (POST reject 200) | p3-content-member | 23:20Z | rejected, private; next re-pend for AP-14/22 (public briefly, then re-pend) | OPEN |
| 190936 | AP-22 row-approved @820 -> PUBLIC | p3-content-member | 23:21Z | re-pend immediately via Edit | OPEN |
| subcat 2362 | [AUDIT] C22 p2-taxonomy-5 | p2-taxonomy | 23:21Z deleted via UI @390, absent | CLOSED |
| cat 1239 | [AUDIT] C22 p2-taxonomy-4 | p2-taxonomy | 23:21Z deleted via UI @390; all three lists read back absent | CLOSED |
| 190936 | AP-14 bulk-approved @820 -> PUBLIC | p3-content-member | 23:21Z | use for RM rows then re-pend/delete | OPEN |
| 190936 | RM-24 bulk approve @820 (POST 200), public | p3-content-member | 23:22Z | OPEN |
| 190936 | RM-26/28 bulk rejected @820 (409 on approved row proven: toast 'Resource is not pending approval'; then 200 on pending) | p3-content-member | 23:23Z | rejected, private | OPEN |
| 190937 | [AUDIT] C22 p3-content-member-2 (pending, private) | p3-content-member | created 23:24Z | for RM-31 bulk delete | OPEN |
| 190936 | RM-35/36/37 row delete @820 (DELETE 200, 404 read-back) | p3-content-member | 23:24Z | CLOSED |
| 190937 | RM-31 bulk delete @820 (POST bulk/delete), read-back absent | p3-content-member | 23:25Z | CLOSED |
| 190938 | [AUDIT] C22 p3-content-member-3 [QA-audit-1026] (pending, private, admin Add @820) | p3-content-member | created 23:26Z | keep for 390 rows then delete | OPEN |
| 190938 | deleted via API DELETE (200) after 390 RM rows | p3-content-member | 23:28Z | CLOSED |
| 190939 | [AUDIT] C22 p3-content-member-4 [QA-audit-1026] (pending, private, admin Add @390) | p3-content-member | created 23:28Z | for AP/ED 390 | OPEN |
| 190939 | AP-14 bulk-approved @390 (public briefly), re-pended, GET 404 | p3-content-member | 23:30Z | pending private | OPEN |
| edit 140 | suggested edit on 190939 @390 | p3-content-member | 23:31Z | pending | OPEN |
| edit 140 | ED-15 approved & merged @390 (POST approve) | p3-content-member | 23:31Z | CLOSED |
| edit (2nd on 190939) | rejected as cleanup after ED-09 @390 | p3-content-member | 23:33Z | CLOSED |
| 190939 | deleted via API DELETE after AP/ED 390 rows; GET 404 (public and owner) | p3-content-member | 23:33Z | CLOSED |
| rec feedback 190666 | MB-007/040 @1440: Helpful on first profile recommendation (baseline feedback list []) | p5-member-leftovers | 23:37Z | restore to [] pending | OPEN |
| rec feedback 190666 | MB-007/040 @1440 Helpful toggled off; GET /api/recommendations/feedback = [] | p5-member-leftovers | 23:38Z | CLOSED |
| rec feedback 190666 | MB-007 @1440 Hide on first profile rec (hidden) | p5-member-leftovers | 23:38Z | restore via Undo pending | OPEN |
| rec feedback 190666 | MB-007 @1440 Hide undone via toast Undo; GET feedback = [], 9 cards back | p5-member-leftovers | 23:39Z | CLOSED |
| bookmark note 184847 | MB-009 @1440 note edit on /bookmarks (baseline empty note) | p5-member-leftovers | 23:41Z | restore to empty pending | OPEN |
| bookmark note 184847 | MB-009 @1440 note set then cleared; /api/bookmarks[0] has no notes key (as baseline), 12 bookmarks | p5-member-leftovers | 23:43Z | CLOSED |
| member prefs timeCommitment | MB-070 @1440 onboarding step 5: flexible -> other -> Save; baseline flexible, completed/step5, rev160 | p5-member-leftovers | 23:46Z | restore to flexible pending | OPEN |
| member prefs timeCommitment | MB-070 @1440: flexible->daily (rev161)->flexible (rev162); all other fields identical to baseline incl. completedAt, homeLayout index. Revision counter 160->162 not reversible | p5-member-leftovers | 23:48Z | CLOSED |
| member prefs preferredResourceTypes | MB-040 @1440 /settings#learning-preferences: add Articles -> Save; baseline [video], rev162 | p5-member-leftovers | 23:50Z | restore to [video] pending | OPEN |
| member prefs preferredResourceTypes | MB-040 @1440: [video]->[video,article] (rev163)->[video] (rev164); other fields identical. Revision counter not reversible | p5-member-leftovers | 23:52Z | CLOSED |
| QA resource (id TBD) | [AUDIT] C22 p5-member-leftovers-1 (pending, private, admin Add @1440, no description) URL .../issues/c22-p5-member-leftovers-1 | p5-member-leftovers | creating 23:56Z | AP-19 1440+820, then delete | OPEN |
| 190940 | [AUDIT] C22 p5-member-leftovers-1 created pending/private, empty description | p5-member-leftovers | 23:57Z | for AP-19 1440+820 | OPEN |
| 190940 | AP-19 reviewed @1440+820, deleted via API DELETE; public+owner GET read-back (see report) | p5-member-leftovers | 00:01Z | CLOSED |
| rec feedback 190666 | MB-007 @820 Helpful then toggle off; baseline [] | p5-member-leftovers | 00:03Z | restore pending | OPEN |
| rec feedback 190666 | MB-007 @820 helpful->off, hide->Undo; GET feedback = [] , 9 cards | p5-member-leftovers | 00:04Z | CLOSED |
| bookmark 184847 | MB-030 @820: queueStatus saved->watch-next, archive->unarchive, favorite add->remove (baseline saved, archivedAt null, favorites [185551,186357]) | p5-member-leftovers | 00:07Z | restore pending | OPEN |
| bookmark 184847 | MB-030 @820: queue saved->watch-next->saved, archive->restore (archivedAt null), favorite add->remove; favorites back to [185551,186357], 12 bookmarks | p5-member-leftovers | 00:10Z | CLOSED |
| journey progress lastAccessedAt | MB-036 @820 Resume click on FFmpeg Mastery (idempotent start may bump lastAccessedAt; not reversible, no progress change) | p5-member-leftovers | 00:12Z | CLOSED (not reversible; no before/after read was obtained, my progress-endpoint probe errored; journey 8 step state not inspected) |
| member prefs preferredResourceTypes | MB-040 @820 /settings#learning-preferences: add Articles -> Save -> remove -> Save; baseline [video] rev164 | p5-member-leftovers | 00:14Z | restore pending | OPEN |
| member prefs preferredResourceTypes | MB-040 @820: [video]->[video,article] (rev165)->[video] (rev166); other fields identical | p5-member-leftovers | 00:16Z | CLOSED |
| rec feedback 190666 | MB-007 @390 Helpful then toggle off, Hide then Undo; baseline [] | p5-member-leftovers | 00:30Z | restore pending | OPEN |
| rec feedback 190666 | MB-007 @390 helpful->off, hide->Undo; GET feedback = [] , card count 8 restored | p5-member-leftovers | 00:31Z | CLOSED |
| member prefs preferredResourceTypes | MB-040 @390 /settings#learning-preferences: add Articles -> Save -> remove -> Save; baseline [video] rev166 | p5-member-leftovers | 00:32Z | restore pending | OPEN |
| member prefs preferredResourceTypes | MB-040 @390: [video]->[video,article] (rev167)->[video] (rev168); other fields identical | p5-member-leftovers | 00:34Z | CLOSED |
| bookmark 184847 | MB-030/009 @390: queue saved->watch-next->saved, archive->restore, favorite add->remove, note set->cleared (baseline saved, archivedAt null, no notes, favorites [185551,186357]) | p5-member-leftovers | 00:34Z | restore pending | OPEN |
| bookmark 184847 | MB-030/009 @390 all restored: queue saved, archivedAt null, notes key absent, favorites [185551,186357], 12 bookmarks | p5-member-leftovers | 00:40Z | CLOSED |
| journey 8 (FFmpeg Mastery) step order | ACCIDENT p6-ops-a 820: stray Enter on "Move step 1 down" swapped step 1<->2 (Transcoding & Bitrate Control now #1, FFmpeg Fundamentals #2). Baseline: Fundamentals #1, Transcoding #2. Reverting via Move up. | p6-ops-a | 00:05Z | revert pending | OPEN |
| journey 8 (FFmpeg Mastery) step order | ACCIDENT p6-ops-a 820 reverted: Move step 2 up; GET /api/admin/journeys/8/steps = Fundamentals #1, Transcoding #2, rest unchanged (matches baseline) | p6-ops-a | 00:06Z | CLOSED |
| collection | [AUDIT] C22 p8-content-member-1 (create via /bookmarks New collection; for MB-017/019/026) | p8-content-member | 00:17Z | OPEN |
| collection 193 | [AUDIT] C22 p8-content-member-1 created id 193 | p8-content-member | 00:18Z | OPEN |
| collection 194 | [AUDIT] C22 p8-content-member-2 created id 194 | p8-content-member | 00:18Z | OPEN |
| bookmark 184847 (collectionIds) | MB-026 @1440: select it, bulk Move to collection 193 (baseline collectionIds []) | p8-content-member | 00:19Z | restore pending: deleting collection 193 must return collectionIds [] | OPEN |
| bookmark 184847 (collectionIds) | MB-026 @1440 moved to collection 194 (POST /api/bookmarks/bulk 200, collectionIds [194]); @820 will move to 193; delete both collections to restore [] | p8-content-member | 00:20Z | OPEN |
| collection 193 | [AUDIT] C22 p8-content-member-1 deleted via UI; absent from GET /api/collections | p8-content-member | 00:23Z | CLOSED |
| collection 194 | [AUDIT] C22 p8-content-member-2 deleted via UI; GET /api/collections = [] | p8-content-member | 00:23Z | CLOSED |
| bookmark 184847 (collectionIds) | MB-026 restored: both collections deleted; GET /api/bookmarks 12 all saved/null archived, none with collectionIds; favorites [185551,186357]; collections 0 | p8-content-member | 00:23Z | CLOSED |
| submission | [AUDIT] C22 p8-content-member-1 (URL https://github.com/krzemienski/awesome-list-site/issues/c22-p8-content-member-1) submitting via /submit @1440 for MB-043 | p8-content-member | 00:23Z | OPEN |
| resource 190941 | [AUDIT] C22 p8-content-member-1 created pending (POST /api/resources 201), canWithdraw true | p8-content-member | 00:24Z | OPEN: withdraw at /contributions (MB-043), then DELETE + 404 read-back |
| resource 190941 | [AUDIT] C22 p8-content-member-1 withdrawn at /contributions (POST withdraw 200, stale-tab repeat 409), then DELETE /api/admin/resources/190941 200; public GET 404, absent from /api/user/contributions and admin search | p8-content-member | 00:25Z | CLOSED |
| C22-QA-USEXPORT | p7-ops-b | Users Export CSV pressed @820/@390 + one curl of the same URL -> audit-log rows users.exported #29652-#29654 (append-only audit trail; no user data changed; export file not stored server-side) | 00:28Z | CLOSED (irreversible audit rows, ledgered) |
| C22-QA-Q1-NOTIFPREFS | q1-shell-content-member | C6-MB-054 REAL write to the owner's notification preferences (PUT/PATCH /api/notification-preferences) at 1440, 820, 390. Original read-back 01:46Z (saved to e2e-evidence/c22/q1-shell-content-member/C6-MB-054-original.json): emailDigestEnabled false, inAppEnabled false, includeNewResources/WatchNext/JourneyStep true/true/true, cadence weekly, timezone America/New_York, pausedUntil null, emailOptedInAt 2026-10-30T15:50:00.491Z, emailUnsubscribedAt 2026-10-30T15:50:03.703Z, inAppOptedInAt 2026-11-05T22:34:31.834Z, updatedAt 2026-11-05T22:34:45.542Z. Flow: in-app ON + Save choices -> Unsubscribe all -> both off (= original booleans). Timestamps (inAppOptedInAt, updatedAt, maybe emailUnsubscribedAt) will move and cannot be restored: irreversible, ledgered here | 01:46Z | OPEN |
| C22-QA-Q1-NOTIFPREFS | q1-shell-content-member | CLOSED 01:49Z: three save+unsubscribe cycles done (1440 01:46Z, 820 01:47Z, 390 01:48Z). Final read-back equals the original on every setting and on emailOptedInAt/emailUnsubscribedAt; inAppOptedInAt now 2026-11-06T01:48:30.039Z and updatedAt 2026-11-06T01:48:34.833Z (cannot be restored, audit-only timestamps) | 01:49Z | CLOSED (timestamps moved, ledgered) |
| C22-QA-Q4-EX04 | q4-owner-approved | EX-04 Run validation -> confirm, ONCE, owner-approved. Overwrote stored awesome-lint result (was null). Read-back 02:05Z: valid true, 0 errors, 16 warnings (14 url-https, 1 url-protocol, 1 double-blank), 4100 resources / 9 categories, lastUpdated 2026-11-06T02:05:27Z; linkCheck still null | 02:05Z | CLOSED (irreversible, owner-approved) |
| C22-QA-Q4-EX25 | q4-owner-approved | EX-25 Create backup -> confirm, ONCE, owner-approved. Read-back 02:09Z: backups[0] id 20261106T020839Z-7b26b348, 5,800,057 bytes, 42 tables, 100,592 rows, 9.8 s, inFlight false. Archive in private App Storage (contains personal data; never downloaded) | 02:09Z | CLOSED (irreversible, owner-approved) |
| C22-QA-Q4-RS22 | q4-owner-approved | RS-22 real paid researcher launch ONCE, owner-approved: budget cap 0.30, max turns 5, auto brief. Created researcher job 109 (processing at 02:11Z). Cancel via RS-29/30/31 follows; read-back below | 02:11Z | CLOSED (irreversible, owner-approved): cancelled 02:11:35Z, status cancelled, spend $0.0836 of $0.30 cap, 2 of 5 turns, 0 discoveries |
| C22-QA-Q4-EN17 | q4-owner-approved | EN-17 real paid enrichment start ONCE, owner-approved: batch size 1 (form min), filter unenriched. Created enrichment job 37 (processing, 3009 total, 0 processed at 02:13Z). Cancel via EN-22/23/24 follows | 02:13Z | CLOSED (irreversible, owner-approved): cancelled 02:13Z, status cancelled, processed 1 of 3009 (1 ok, 0 failed), est. cost $0.0231 |
