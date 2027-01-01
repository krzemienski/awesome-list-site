# S12 QA ledger (lane 1/2)
| object | title | rows | state |
|---|---|---|---|
| resource 190502 | [QA-audit-1029] S12 ap1 | AP | created 20:38Z pending, PENDING delete |
| resource 190503 | [QA-audit-1029] S12 ap2 | AP | created 20:38Z pending, PENDING delete |
| resource 190504 | [QA-audit-1029] S12 ap3 | AP | created 20:38Z pending, PENDING delete |
| resource 190505 | [QA-audit-1029] S12 ap4 | AP | created 20:38Z pending, PENDING delete |
| resource 190506 | [QA-audit-1029] S12 ap5 | AP | created 20:38Z pending, PENDING delete |
| resource 190507 | [QA-audit-1029] S12 ap6 | AP | created 20:38Z pending, PENDING delete |
| resource 190508 | [QA-audit-1029] S12 ap7 | AP | created 20:38Z pending, PENDING delete |
| resource 190507 | [QA-audit-1029] S12 ap6/ap7 | AP-15 success banner (bulk approved via UI, public <2 min) | DELETED 20:48Z, GET 404 |
| resource 190508 | [QA-audit-1029] S12 ap6/ap7 | AP-15 success banner (bulk approved via UI, public <2 min) | DELETED 20:48Z, GET 404 |
| resource 190509 | [QA-audit-1029] S12 v1 | AP-15 partial (stubbed POSTs) | created 20:48Z pending, PENDING delete |
| resource 190510 | [QA-audit-1029] S12 v2 | AP-15 partial (stubbed POSTs) | created 20:48Z pending, PENDING delete |
| resource 190511 | [QA-audit-1029] S12 v3 | AP-15 partial (stubbed POSTs) | created 20:48Z pending, PENDING delete |
| resource 190512 | [QA-audit-1029] S12 v4 | AP-15 partial (stubbed POSTs) | created 20:48Z pending, PENDING delete |
| resource 190509 | [QA-audit-1029] S12 v* AP-15 partial (stubbed, stayed pending) | DELETED 20:49Z, GET /api/resources/:id 404 (verified) |
| resource 190510 | [QA-audit-1029] S12 v* AP-15 partial (stubbed, stayed pending) | DELETED 20:49Z, GET /api/resources/:id 404 (verified) |
| resource 190511 | [QA-audit-1029] S12 v* AP-15 partial (stubbed, stayed pending) | DELETED 20:49Z, GET /api/resources/:id 404 (verified) |
| resource 190512 | [QA-audit-1029] S12 v* AP-15 partial (stubbed, stayed pending) | DELETED 20:49Z, GET /api/resources/:id 404 (verified) |
| resource 190502 | [QA-audit-1029] S12 ap1 AP-22 approved via UI (public ~1 min) | DELETED 20:49Z, GET /api/resources/:id 404 (verified) |
| resource 190503 | [QA-audit-1029] S12 ap2..ap5 | AP-24 / AP-11 rejected, AP-14 bulk-approved via UI | DELETED 20:50Z, GET /api/resources/190503 404 |
| resource 190504 | [QA-audit-1029] S12 ap2..ap5 | AP-24 / AP-11 rejected, AP-14 bulk-approved via UI | DELETED 20:50Z, GET /api/resources/190504 404 |
| resource 190505 | [QA-audit-1029] S12 ap2..ap5 | AP-24 / AP-11 rejected, AP-14 bulk-approved via UI | DELETED 20:50Z, GET /api/resources/190505 404 |
| resource 190506 | [QA-audit-1029] S12 ap2..ap5 | AP-24 / AP-11 rejected, AP-14 bulk-approved via UI | DELETED 20:51Z, GET /api/resources/190506 404 |
| resource 190513 | [QA-audit-1029] S12 ed1 | ED | created 20:51Z pending, PENDING delete |
| resource 190514 | [QA-audit-1029] S12 ed2 | ED | created 20:51Z pending, PENDING delete |
| resource 190515 | [QA-audit-1029] S12 ed3 | ED | created 20:51Z pending, PENDING delete |
| resource 190513 | [QA-audit-1029] S12 ed1..ed3 | ED (edit 103 approved, 105 rejected, 104 left pending then removed with resource) | DELETED 20:56Z, GET /api/resources/190513 404 |
| resource 190514 | [QA-audit-1029] S12 ed1..ed3 | ED (edit 103 approved, 105 rejected, 104 left pending then removed with resource) | DELETED 20:56Z, GET /api/resources/190514 404 |
| resource 190515 | [QA-audit-1029] S12 ed1..ed3 | ED (edit 103 approved, 105 rejected, 104 left pending then removed with resource) | DELETED 20:56Z, GET /api/resources/190515 404 |
| journey 10 step 280 | [QA-audit-1029] S12 step | JN-20 created via UI (baseline 18 rows ids 235..252) | PENDING delete (JN-27 deletes it) |
| journey 10 step 280 | [QA-audit-1029] S12 step | JN-20..27 (add, reorder x2, edit, delete) via UI | DELETED 21:09Z; journey 10 GET steps identical to baseline (18 rows ids 235..252, same order/fields) |
| resource 190516 | [QA-audit-1029] S12 rm1 | RM | created 21:33Z pending, PENDING delete |
| resource 190517 | [QA-audit-1029] S12 rm2 | RM | created 21:33Z pending, PENDING delete |
| resource 190518 | [QA-audit-1029] S12 rm3 | RM | created 21:33Z pending, PENDING delete |
| resource 190519 | [QA-audit-1029] S12 rm4 | RM | created 21:33Z pending, PENDING delete |
| resource 190520 | [QA-audit-1029] S12 rm5 | RM | created 21:33Z pending, PENDING delete |
| resource 190517 | [QA-audit-1029] S12 rm2/rm3/rm4 | RM-24, RM-28 (bulk approve/reject), RM-31 (bulk delete), RM-37 (row delete) via UI | DELETED 21:36Z, GET 404 |
| resource 190518 | [QA-audit-1029] S12 rm2/rm3/rm4 | RM-24, RM-28 (bulk approve/reject), RM-31 (bulk delete), RM-37 (row delete) via UI | DELETED 21:36Z, GET 404 |
| resource 190519 | [QA-audit-1029] S12 rm2/rm3/rm4 | RM-24, RM-28 (bulk approve/reject), RM-31 (bulk delete), RM-37 (row delete) via UI | DELETED 21:36Z, GET 404 |
| resource 190521 | [QA-audit-1029] S12 rm6 | RM-71 created via Add Resource dialog | PENDING delete |
| resource 190516 | [QA-audit-1029] S12 rm1/rm5/rm6 | RM-32, RM-44..57, RM-71 | DELETED 21:46Z, GET 404 |
| resource 190520 | [QA-audit-1029] S12 rm1/rm5/rm6 | RM-32, RM-44..57, RM-71 | DELETED 21:46Z, GET 404 |
| resource 190521 | [QA-audit-1029] S12 rm1/rm5/rm6 | RM-32, RM-44..57, RM-71 | DELETED 21:46Z, GET 404 |
| taxonomy | [QA-audit-1029] S12 cat1 / sc1 / ssc1 | CAT/SC/SSC | about to create via UI 21:53Z; delete bottom-up ssc, sc, cat |
| category 1226 | [QA-audit-1029] S12 cat1 renamed | CAT-11..20 created+edited via UI | PENDING delete (last) |
| sub-sub 3786 / sub 2354 | [QA-audit-1029] S12 ssc1 / sc1 | SC-12..19, SSC-13..20 | PENDING delete |
| 3786 / 2354 / 1226 | [QA-audit-1029] S12 ssc1 / sc1 / cat1 (renamed) | CAT-20, SC-22, SSC-23 deleted bottom-up via UI | DELETED 22:02Z; absent from /api/sub-subcategories, /api/subcategories, /api/categories |
| ledger closed 22:13Z | all S12 QA objects deleted (resources, taxonomy bottom-up, journey step); verified absent from /api/categories, /api/subcategories, /api/sub-subcategories, admin search 0 | | CLOSED |
