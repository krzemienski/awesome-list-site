# S9 QA ledger (cycle-09, lane S2-3)
| (none yet) | | | |
| resource 190458 | [QA-audit-1029] S9 ap1 | AP-11/22/24 | created 14:05Z pending, PENDING delete |
| resource 190459 | [QA-audit-1029] S9 ap2 | AP-11/22/24 | created 14:05Z pending, PENDING delete |
| resource 190460 | [QA-audit-1029] S9 ap3 | AP-11/22/24 | created 14:05Z pending, PENDING delete |
| resource 190458 | deleted 14:06Z, GET 404 | | |
| resource 190459 | deleted 14:06Z, GET 404 | | |
| resource 190460 | deleted 14:06Z, GET 404 | | |
| resource 190461 | [QA-audit-1029] S9 ap4 | AP-14 | created 14:06Z, PENDING delete |
| resource 190462 | [QA-audit-1029] S9 ap5 | AP-14 | created 14:06Z, PENDING delete |
| resource 190461 | deleted 14:06Z, GET 404 | | |
| resource 190462 | deleted 14:06Z, GET 404 | | |
| resource 190463 | [QA-audit-1029] S9 ed1 | ED rows | created 14:08Z approved, PENDING delete |
| resource 190464 | [QA-audit-1029] S9 ed2 | ED rows | created 14:08Z approved, PENDING delete |
| resource 190465 | [QA-audit-1029] S9 ed3 | ED rows | created 14:08Z approved, PENDING delete |
| resource 190463 | deleted 14:10Z, GET 404 (edits 94-96 cascade) | | |
| resource 190464 | deleted 14:10Z, GET 404 (edits 94-96 cascade) | | |
| resource 190465 | deleted 14:10Z, GET 404 (edits 94-96 cascade) | | |
| journey step | [QA-audit-1029] S9 step on journey 10 | JN-20..27 | added/deleted via UI during sweep 9 run; PENDING verify | 
| journey steps 276, 277 | [QA-audit-1029] S9 step | deleted via UI, DELETE 200 each; journey 10 verified at 18 original steps (ids 235..252) | 14:24Z |
| (cleanup check) | lane S2-3 sweep 9 final | 0 live [QA-audit-1029] resources in any status, edits queue empty, journey 10 has no QA step | 14:24Z |
## Lane S2-4 sweep 9 (agent s9a) rev 842d1c70
| resource 190466 | [QA-audit-1029] S9 rm1 | created via admin API 10:5xZ, deleted at once (rm1 is created through the UI for RM-71 instead) | GET 404 |
| resource 190467 | [QA-audit-1029] S9 rm2 | RM-24/32 | created pending via admin API, PENDING delete |
| resource 190468 | [QA-audit-1029] S9 rm3 | RM-28/31 | created pending via admin API, PENDING delete |
| resource 190469 | [QA-audit-1029] S9 rm4 | RM-37 | created pending via admin API, PENDING delete |
| resource 190470 | [QA-audit-1029] S9 rm1 (edited) | RM-44..57,59..73 | created via Add dialog (RM-71) pending; edited (PUT/PATCH featured/kind), deleted by admin API DELETE 200 (RM-37 itself run on rm4 via UI), GET 404 |
| resource 190467 | [QA-audit-1029] S9 rm2 | RM-24/32/31 | approved (public) ~1 min for RM-24, bulk-deleted via UI (RM-31) POST bulk/delete 200, GET 404 |
| resource 190468 | [QA-audit-1029] S9 rm3 | RM-28/31 | bulk-rejected (RM-28), bulk-deleted (RM-31), GET 404 |
| resource 190469 | [QA-audit-1029] S9 rm4 | RM-37 | deleted via row Delete in UI, DELETE 200, GET 404 |
| category 1225 | [QA-audit-1029] S9 cat1 (renamed) | CAT/SC/SSC | created, renamed via UI; deleted last via UI DELETE /categories/1225 200 |
| subcategory 2353 | [QA-audit-1029] S9 sc1 (renamed) | SC/SSC | created under 1225, renamed; deleted via UI DELETE /subcategories/2353 200 (before its parent) |
| sub-subcategory 3785 | [QA-audit-1029] S9 ssc1 (renamed) | SSC | created under 2353, renamed; deleted first via UI DELETE /sub-subcategories/3785 200 |
| (cleanup check) | lane S2-4 sweep 9 final | 0 live [QA-audit-1029] resources in approved/pending/rejected/withdrawn, 0 in /api/categories, /api/subcategories, /api/sub-subcategories | s9a |
## Lane S2-2 sweep 9 (agent s9a) rev 842d1c70
| api key 033b273f… | [QA-audit-1029] S9 key1 | MB-012/013 | created via UI 201, revoked via UI DELETE 200 (REVOKED) |
| api key 21f03a8d… | [QA-audit-1029] S9 key2 | MB-012/074 | created via UI 201 (1 year), used against /api/public/me, revoked via UI DELETE 200; secret never printed, temp file removed |
| favorite 185551 (Audacity) | real favorite removed and re-added | MB-008 | DELETE 200 then POST 200, favorites snapshot identical |
| bookmark 184847 (AMD AMA SDK) | real bookmark removed and re-added | MB-009 | DELETE 200 then POST 200 (no notes before), bookmarks snapshot identical |
| profile name | identical Admin/User saved | MB-003 | PATCH 200, name unchanged |
| collection 175 | [QA-audit-1029] S9 col1 | MB-017..022 | created via UI POST 201, PENDING delete |
| collection 176 | [QA-audit-1029] S9 col2 | MB-017..022 | created via UI POST 201, PENDING delete |
| collection 175 | [QA-audit-1029] S9 col1 | MB-017..022 | published/unpublished (guest GET 200 then 404), deleted via UI DELETE 200 |
| collection 176 | [QA-audit-1029] S9 col2 (renamed) | MB-018/019/026 | renamed, reordered, used as move target, deleted via UI DELETE 200 |
| bookmark 190396 (cdl_convert) | my own bookmark | MB-025..030 | added via resource page POST 200; status/tag/move/archive/note/favorite exercised; removed via card DELETE 200; favorites 190396 added+removed |
| favorite 184847 | queued offline click on a real card replayed after reconnect (MB-031) | DELETE 200 undo, favorites snapshot identical to start |
| resource 190471 | [QA-audit-1029] S9 sub1 | MB-048/043 | submitted via /submit POST 201 pending; PENDING withdraw+delete |
| resource 190471 | [QA-audit-1029] S9 sub1 | MB-043/048 | withdrawn via UI (POST withdraw 200, 2nd withdraw -> see MB-043), deleted via admin DELETE 200, GET 404 |
| recommendations feedback | helpful on 190088 then cleared; hide on 189969 then undone | MB-037/039 | PUT 200 each, GET /api/recommendations/feedback = [] afterwards |
| journey 10 progress | 18 steps completed then all undone | MB-035 | progress snapshot identical to start (journeys 6..10) |
| user preferences | learning prefs, theme system/accent, home layout changed then restored; onboarding steps replayed | MB-040/059..073 | final prefs identical to start except the revision counter (104 -> 123) |
| notification-preferences | channels/section/cadence/timezone/pause changed then restored | MB-052..055 | restored to weekly/America/New_York/both off; server-side emailOptedInAt/emailUnsubscribedAt/inAppOptedInAt timestamps now 2026-10-30T15:50Z (moved by the toggles, not restorable through the UI) |

| (S2-5 ops lane) | none | EN/GH/RW/DB/DG | no QA rows created; all writes denied or answered by client-side stubs |
| (final cleanup check) | S2-2/S2-4 sweep 9 closed | all PENDING lines above have a later deleted/removed line; live API: 0 [QA-audit-1029] resources (approved/pending/rejected/withdrawn), 0 in categories/subcategories/sub-subcategories, collections [], 0 open traces; only revoked API keys S9 key1/key2 remain | s9a |
