# S7 QA ledger (cycle-07, lane S2-6)
| resource 190443 | [QA-audit-1029] S7 lhreport A | LH-20..24 | created 11:32Z, PENDING delete |
| resource 190444 | [QA-audit-1029] S7 lhreport B | LH-20..24 | created 11:32Z, PENDING delete |
| resource 190443 | deleted 11:33Z, GET /api/resources/190443 returned 404 (report row cascades) | | |
| resource 190444 | deleted 11:33Z, GET /api/resources/190444 returned 404 (report row cascades) | | |
| (cleanup check) | lane S2-6 final | resources?search=QA-audit-1029&limit=100 empty; /api/categories, /api/subcategories, /api/sub-subcategories contain no QA-audit rows; link-reports open/resolved/dismissed empty | 11:38Z |
