# S11 QA ledger (lane S2-3)
| object | title | rows | state |
|---|---|---|---|
| resource 190482 | [QA-audit-1029] S11 v1 | NEW-034 | created 18:40Z pending, PENDING delete |
| resource 190483 | [QA-audit-1029] S11 v2 | NEW-034 | created 18:40Z pending, PENDING delete |
| resource 190484 | [QA-audit-1029] S11 v3 | NEW-034 | created 18:40Z pending, PENDING delete |
| resource 190485 | [QA-audit-1029] S11 v4 | NEW-034 | created 18:40Z pending, PENDING delete |
| resource 190482 | [QA-audit-1029] S11 v | NEW-034 | all POSTs stubbed (stayed pending), DELETED 18:41Z, GET 404 |
| resource 190483 | [QA-audit-1029] S11 v | NEW-034 | all POSTs stubbed (stayed pending), DELETED 18:41Z, GET 404 |
| resource 190484 | [QA-audit-1029] S11 v | NEW-034 | all POSTs stubbed (stayed pending), DELETED 18:41Z, GET 404 |
| resource 190485 | [QA-audit-1029] S11 v | NEW-034 | all POSTs stubbed (stayed pending), DELETED 18:41Z, GET 404 |
| resource 190486 | [QA-audit-1029] S11 ap1 | AP | created 19:01Z pending, PENDING delete |
| resource 190487 | [QA-audit-1029] S11 ap2 | AP | created 19:01Z pending, PENDING delete |
| resource 190488 | [QA-audit-1029] S11 ap3 | AP | created 19:01Z pending, PENDING delete |
| resource 190489 | [QA-audit-1029] S11 ap4 | AP | created 19:01Z pending, PENDING delete |
| resource 190490 | [QA-audit-1029] S11 ap5 | AP | created 19:01Z pending, PENDING delete |
| resource 190486 | [QA-audit-1029] S11 ap1 | AP-22 approved (public ~1 min) via UI | DELETED 19:06Z, GET 404 |
| resource 190487 | [QA-audit-1029] S11 ap2 | AP-24 rejected via UI | DELETED 19:07Z, GET 404 |
| resource 190488 | [QA-audit-1029] S11 ap3 | AP-11 bulk-rejected via UI | DELETED 19:07Z, GET 404 |
| resource 190489 | [QA-audit-1029] S11 ap4 | AP-14 bulk-approved via UI | DELETED 19:07Z, GET 404 |
| resource 190490 | [QA-audit-1029] S11 ap5 | AP-14 bulk-approved via UI | DELETED 19:07Z, GET 404 |
| resource 190491 | [QA-audit-1029] S11 ap6 | AP-15 | created 19:07Z pending, PENDING delete |
| resource 190492 | [QA-audit-1029] S11 ap7 | AP-15 | created 19:07Z pending, PENDING delete |
| resource 190491 | [QA-audit-1029] S11 ap6/7 | AP-15 | stayed pending (bulk approve stubbed), DELETED 19:08Z, GET 404 |
| resource 190492 | [QA-audit-1029] S11 ap6/7 | AP-15 | stayed pending (bulk approve stubbed), DELETED 19:08Z, GET 404 |
| resource 190493 | [QA-audit-1029] S11 ed1 | ED | created 19:14Z pending, PENDING delete (edits cascade) |
| resource 190494 | [QA-audit-1029] S11 ed2 | ED | created 19:14Z pending, PENDING delete (edits cascade) |
| resource 190495 | [QA-audit-1029] S11 ed3 | ED | created 19:14Z pending, PENDING delete (edits cascade) |
| resource 190493 | [QA-audit-1029] S11 ed | ED-01..22 | DELETED 19:19Z (edit 100 approved, 101 pending/conflict, 102 rejected; cascade), GET 404 |
| resource 190494 | [QA-audit-1029] S11 ed | ED-01..22 | DELETED 19:19Z (edit 100 approved, 101 pending/conflict, 102 rejected; cascade), GET 404 |
| resource 190495 | [QA-audit-1029] S11 ed | ED-01..22 | DELETED 19:19Z (edit 100 approved, 101 pending/conflict, 102 rejected; cascade), GET 404 |
| journey-10 step | [QA-audit-1029] S11 step | JN-20..27 | about to add (baseline saved /tmp/s11/j10-before.json) 19:25Z, PENDING delete |
| journey-10 step | [QA-audit-1029] S11 step | JN-20..27 | added via UI (201), reordered up/down (200/200), edited (PATCH 200), DELETED via UI (DELETE 200) 19:38Z; journey 10 verified identical to baseline (18 rows) |
| (final cleanup check) | lane S2-3 sweep 11 | all QA resources (190482..190495 incl. NEW-034 and ED rows) GET 404; journey-10 QA step deleted, journey identical to baseline; live API: 0 [QA-audit-1029] resources, 0 in categories/subcategories/sub-subcategories, no pending edits; real pending queue untouched | s10a |
| resource 190496 | [QA-audit-1029] S11 rm2 | RM | created 19:52Z pending, PENDING delete |
| resource 190497 | [QA-audit-1029] S11 rm3 | RM | created 19:52Z pending, PENDING delete |
| resource 190498 | [QA-audit-1029] S11 rm4 | RM | created 19:52Z pending, PENDING delete |
| resource 190496 | [QA-audit-1029] S11 rm2 | RM-24 bulk-approved (public ~1 min), RM-31 bulk-deleted via UI | DELETED 19:56Z, GET 404 |
| resource 190497 | [QA-audit-1029] S11 rm3 | RM-28 bulk-rejected, RM-31 bulk-deleted via UI | DELETED 19:56Z, GET 404 |
| resource 190498 | [QA-audit-1029] S11 rm4 | RM-37 row-deleted via UI | DELETED 19:56Z, GET 404 |
| resource 190499 | [QA-audit-1029] S11 rm5 | RM-32 star, created APPROVED (public) 19:56Z, PENDING delete |
| resource 190499 | [QA-audit-1029] S11 rm5 | RM-32 star on/off (PATCH featured 200), injected 500 keeps star on | DELETED 19:58Z, GET 404 |
| resource 190500 | [QA-audit-1029] S11 rm1 | RM-44..57 edit dialog | created 19:58Z pending, PENDING delete |
| resource 190501 | [QA-audit-1029] S11 rm6 | RM-71 created via Add dialog (201), pending | PENDING delete |
| resource 190500 | [QA-audit-1029] S11 rm1/rm6 | RM-44..57,59..73 | DELETED 20:04Z, GET 404 |
| resource 190501 | [QA-audit-1029] S11 rm1/rm6 | RM-44..57,59..73 | DELETED 20:04Z, GET 404 |
| (S2-4 RM cleanup check) | sweep 11 S2-4 RM batch | all RM QA resources (190496..190501) GET 404; live search 0 [QA-audit-1029] | s10a |
