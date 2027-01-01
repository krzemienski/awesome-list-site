# final-pass writes (lane final-L4, account awesome-c22-member-ddcc8a, SHA 496c51c9)

| time (UTC) | kind | id | label | undone |
|---|---|---|---|---|
| 22:16Z | resource (pending) | 191002 | [QA-qa-audit-20261108T1819Z] final-L4 submit, url https://awesome.video/qa-audit-20261108T1819Z-final-L4-1 (POST /api/resources 201) | pending, see below |
| 22:18Z | resource (pending) | 191003 | [QA-qa-audit-20261108T1819Z] invalid url probe, url https://awesome.video/qa-audit-20261108T1819Z-final-L4-long. UNINTENDED: long-text step filled stale uids so form submitted the earlier short values (POST 201). Title starts [QA-]. | withdrawn next (see below) |
| 22:20Z | withdraw | 191002 | final-L4 submit withdrawn by member via /contributions dialog; read back WITHDRAWN | done (row remains, title starts [QA-]; lead deletes in cleanup) |
| 22:21Z | withdraw | 191003 | invalid url probe withdrawn, read back WITHDRAWN; /contributions shows 0 PENDING | done (row remains, title starts [QA-]; lead deletes in cleanup) |
| 22:33Z | favorite | resource 188182 | POST /api/favorites/188182 200 | removal pending, see below |
| 22:33Z | bookmark | resource 188182 | POST /api/bookmarks/188182 200 (no notes) | removal pending, see below |
| 22:33Z | user_interactions view row | resource 188182 | POST /api/interactions 201 from opening /resource/188182 signed in (also 190957 not opened this pass) | not undoable |
| 22:23Z | collection | 209 | [QA-qa-audit-20261108T1819Z] final-L4 collection (created via New collection) | deletion pending, see below |
| 22:27Z | removals | collection 209, favorite 188182, bookmark 188182 | collection deleted via Delete dialog; favorite and bookmark removed from /bookmarks. API read-back: no 188182 in /api/bookmarks or /api/favorites; /api/collections [] (also with includeArchived); the account's 2 pre-existing bookmarks (185285, 190924) untouched | done, net zero |
| 22:29Z | profile | own user user_3Lk0O4nWTo2VnwbqvnFWyoCDyPo | lastName "C22 Member" -> "C22 Member L4tmp" (Edit display name dialog, Save); /api/auth/user read-back confirms | restore pending, see below |
| 22:32Z | profile restore | own user | lastName restored to "C22 Member"; read back after reload: first "[AUDIT]", last "C22 Member", name "[AUDIT] C22 Member" | done, net zero |
| 22:34Z | user_interactions view row | resource 190957 | POST /api/interactions 201 from opening /resource/190957 signed in for the L4-08 dialog check; Suggest Edit dialog opened and Cancelled, no edit POST, no new edit suggestion | not undoable (view row) |
| 22:38Z | user_interactions view rows | resource 190957 x2 more | opening /resource/190957 at 768 and 390 for the dialog check (POST /api/interactions); no edit suggestion submitted, no edit id created | not undoable (view rows) |
Other: this lane signed in once as the audit member (one Clerk session, never signed out). Rejected/non-writes: invalid URL (client validation, 0 POST), duplicate URL (POST 409 x3), long text (client validation, 0 POST), dialog cancels.
| 23:0xZ | L6: audit admin sign-in | auth.login audit row | final-L6 signed in once as audit admin (one Clerk session, never signed out); no other writes. Invalid-budget probes (0, -5, "abc") returned 400, no job created; run count stayed 111. Dialog/radio/form interactions not submitted. | not undoable (audit row) |

# final-L5 writes (admin account awesome-tier2-admin-e30275, SHA ff4d51bf)
| time (UTC) | kind | id | label | undone |
|---|---|---|---|---|
| ~22:50Z | admin sign-in | auth.login | final-L5 signed in once as audit admin (never signed out); expect exactly one auth.login row (30263) | not undoable (audit row) |
| ~22:55Z | resource (pending) | 191004-191009 | [QA-qa-audit-20261108T1819Z] final-L5 1..6, urls https://awesome.video/qa-audit-20261108T1819Z-final-L5-<n>, created via admin Add dialog (rows 1 and 2 by UI fill, 3-6 by DOM-driven dialog) | pending, resolution below |
| ~22:50-23:05Z | approve | 191004 (single), 191008+191009 (bulk "Approve 2" at 390) | read public 200 after approve | deleted, see below |
| ~22:50Z | reject | 191005 (single, reason), 191006+191007 (bulk Reject 2) | read back rejected, public 404 | deleted, see below |
| ~22:58Z | edit | 191006 | title +" EDITED", description set, read back via admin API | deleted, see below |
| ~23:03Z | delete | 191004-191009 | all six deleted via admin UI confirm dialogs; admin API shows 0 rows in pending/approved/rejected, public /api/resources/<id> 404 for all six, curl for approved ones api=404 page=404 | done, net zero |
| ~23:10Z | subcategory | 2368 under Community & Events | created "[QA-qa-audit-20261108T1819Z] final-L5 sub", renamed "... sub renamed", deleted via UI; admin and public /api/subcategories both back to 99, 0 qa-audit rows | done, net zero |
| ~23:20Z | export audit rows | catalog/resources/categories exports + users CSV | Download buttons and refetches for content scan added append-only export audit rows | not undoable (append-only, expected) |
| ~23:20Z | cancelled only | Seed and Re-seed dialogs | opened and Cancelled; no seed request | none |
Final-L5 net: QA resources 191004-191009 and subcategory 2368 created and deleted, read back gone. No role changes, no non-QA rows touched, never signed out.
