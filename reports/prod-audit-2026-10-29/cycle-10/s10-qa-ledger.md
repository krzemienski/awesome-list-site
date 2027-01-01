# S10 QA ledger (lane S2-3)
| object | title | rows | state |
|---|---|---|---|
| resource 190472 | [QA-audit-1029] S10 ap1 | AP-22 | created 17:31Z pending, PENDING delete |
| resource 190473 | [QA-audit-1029] S10 ap2 | AP | created 17:31Z pending, PENDING delete |
| resource 190474 | [QA-audit-1029] S10 ap3 | AP | created 17:31Z pending, PENDING delete |
| resource 190475 | [QA-audit-1029] S10 ap4 | AP | created 17:31Z pending, PENDING delete |
| resource 190476 | [QA-audit-1029] S10 ap5 | AP | created 17:31Z pending, PENDING delete |
| resource 190472 | [QA-audit-1029] S10 ap1 | AP-22 | approved (public) ~1 min via UI, DELETED 17:44Z, GET 404 |
| resource 190473 | [QA-audit-1029] S10 ap2 | AP-24 | rejected via UI, DELETED 17:45Z, GET 404 |
| resource 190474 | [QA-audit-1029] S10 ap3 | AP-11 | bulk-rejected via UI, DELETED 17:45Z, GET 404 |
| resource 190475 | [QA-audit-1029] S10 ap4 | AP-14 | bulk-approved via UI (public <1 min), DELETED 17:46Z, GET 404 |
| resource 190476 | [QA-audit-1029] S10 ap5 | AP-14 | bulk-approved via UI (public <1 min), DELETED 17:46Z, GET 404 |
| resource 190477 | [QA-audit-1029] S10 ap6 | AP-15 | created 17:46Z pending, PENDING delete |
| resource 190478 | [QA-audit-1029] S10 ap7 | AP-15 | created 17:46Z pending, PENDING delete |
| resource 190477 | [QA-audit-1029] S10 ap6 | AP-15 | stayed pending (bulk approve stubbed), DELETED 17:47Z, GET 404 |
| resource 190478 | [QA-audit-1029] S10 ap7 | AP-15 | stayed pending (bulk approve stubbed), DELETED 17:47Z, GET 404 |
| resource 190479 | [QA-audit-1029] S10 ed1 | ED | created 17:51Z pending, PENDING delete (edits cascade) |
| resource 190480 | [QA-audit-1029] S10 ed2 | ED | created 17:51Z pending, PENDING delete (edits cascade) |
| resource 190481 | [QA-audit-1029] S10 ed3 | ED | created 17:51Z pending, PENDING delete (edits cascade) |
| resource 190479 | [QA-audit-1029] S10 ed | ED-01..22 | DELETED 17:57Z (edit 97 approved, 98 stayed pending/conflict, 99 rejected; cascade), GET 404 |
| resource 190480 | [QA-audit-1029] S10 ed | ED-01..22 | DELETED 17:57Z (edit 97 approved, 98 stayed pending/conflict, 99 rejected; cascade), GET 404 |
| resource 190481 | [QA-audit-1029] S10 ed | ED-01..22 | DELETED 17:57Z (edit 97 approved, 98 stayed pending/conflict, 99 rejected; cascade), GET 404 |
| journey-10 step | [QA-audit-1029] S10 step | JN-20..27 | about to add (journey 10 baseline: 18 rows, ids 235..252, saved /tmp/s10a/j10-before.json) 18:11Z, PENDING delete |
| journey-10 step 278 | [QA-audit-1029] S10 step | JN-20..27 | added via UI (201), reordered up/down (200/200), edited (PATCH 200), DELETED via UI (DELETE 200) 18:13Z; journey 10 verified identical to baseline: 18 rows, ids 235..252, same order/titles/descriptions/resources |
| (final cleanup check) | lane S2-3 sweep 10 | all ten QA resources (190472..190481) GET 404; journey-10 step 278 deleted and journey verified identical to baseline; live API: 0 [QA-audit-1029] resources in any status, 0 in categories/subcategories/sub-subcategories, no pending edits; real pending queue untouched (18 submissions incl. FlashKit Subtitle Translator) | s10a |
| (S2-4 stop) | sweep 10 S2-4 stopped on rev change bca1971f->4ffb7e53 | no QA rows were created in S2-4; live search 0 | s10a |
