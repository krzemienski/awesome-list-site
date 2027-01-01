# S8 QA ledger (cycle-08, lane S2-3)
| (none yet) | | | |
| resource 190445 | [QA-audit-1029] S8 ap1 | AP rows | created 12:21Z, PENDING delete |
| resource 190446 | [QA-audit-1029] S8 ap2 | AP rows | created 12:21Z, PENDING delete |
| resource 190447 | [QA-audit-1029] S8 ap3 | AP rows | created 12:21Z, PENDING delete |
| resource 190445 | deleted 12:22Z, GET returns 404 | | |
| resource 190446 | deleted 12:22Z, GET returns 404 | | |
| resource 190447 | deleted 12:22Z, GET returns 404 | | |
| resource 190448 | [QA-audit-1029] S8 ap4 | AP-14/15 | created 12:23Z, PENDING delete |
| resource 190449 | [QA-audit-1029] S8 ap5 | AP-14/15 | created 12:23Z, PENDING delete |
| resource 190448 | deleted 12:23Z, GET 404 | | |
| resource 190449 | deleted 12:23Z, GET 404 | | |
| resource 190450 | [QA-audit-1029] S8 ed1 | ED rows | created 12:31Z approved, PENDING delete |
| resource 190451 | [QA-audit-1029] S8 ed2 | ED rows | created 12:31Z approved, PENDING delete |
| resource 190452 | [QA-audit-1029] S8 ed3 | ED rows | created 12:31Z approved, PENDING delete |
| resource 190450 | deleted 12:34Z, GET 404 (edits 91-93 cascade) | | |
| resource 190451 | deleted 12:34Z, GET 404 (edits 91-93 cascade) | | |
| resource 190452 | deleted 12:34Z, GET 404 (edits 91-93 cascade) | | |
| journey step | [QA-audit-1029] S8 step on journey 10 (DRM) | JN-20..27 | added 12:53Z, PENDING delete |
| journey step | [QA-audit-1029] S8 step re-added for JN-22/23 | JN-22/23 | added 12:54Z, PENDING delete |
| journey step 274, 275 | [QA-audit-1029] S8 step | deleted 12:55Z via UI, DELETE 200; journey 10 has no QA step, original order restored | |
| (cleanup check) | lane S2-3 final | 0 live [QA-audit-1029] resources (all statuses), no QA category/subcategory/sub-subcategory, journey 10 has 18 original steps, resource-edits queue empty | 12:59Z |
| resource 190454 | [QA-audit-1029] S8 rm1 | RM-71.. | created 13:16Z pending, PENDING delete |
| resource 190455 | [QA-audit-1029] S8 rm2 | RM bulk rows | created 13:19Z , PENDING delete |
| resource 190456 | [QA-audit-1029] S8 rm3 | RM bulk rows | created 13:19Z , PENDING delete |
| resource 190457 | [QA-audit-1029] S8 rm4 | RM bulk rows | created 13:19Z , PENDING delete |
| resource 190454 | [QA-audit-1029] S8 rm | deleted 13:22Z (190455/190456 via UI bulk delete, 190457 via UI row delete, 190454 via API), GET 404 | |
| resource 190455 | [QA-audit-1029] S8 rm | deleted 13:22Z (190455/190456 via UI bulk delete, 190457 via UI row delete, 190454 via API), GET 404 | |
| resource 190456 | [QA-audit-1029] S8 rm | deleted 13:22Z (190455/190456 via UI bulk delete, 190457 via UI row delete, 190454 via API), GET 404 | |
| resource 190457 | [QA-audit-1029] S8 rm | deleted 13:22Z (190455/190456 via UI bulk delete, 190457 via UI row delete, 190454 via API), GET 404 | |
| category 1224 | [QA-audit-1029] S8 cat1 | CAT-11..20, SC rows | created 13:25Z, PENDING delete |
| subcategory (S8 sc1) | [QA-audit-1029] S8 sc1 under cat 1224 | SC-12..22 | created 13:30Z, PENDING delete |
| sub-subcategory (S8 ssc1) | [QA-audit-1029] S8 ssc1 under sc1/cat1 | SSC-13..23 | created 13:34Z, PENDING delete |
| category 1224, subcategory 2352, sub-subcategory 3784 | [QA-audit-1029] S8 cat1/sc1/ssc1 | deleted 13:36Z via UI bottom-up, each DELETE 200; /api/admin lists of categories, subcategories, sub-subcategories contain no QA row | |
