# S3 QA ledger (each row deleted right after its check, re-read absent)
| id | title | use | final |
| 190405 | [QA-audit-1029] S3 bulkrej | AP-11: rejected via bulk reject | deleted, re-read 404 |
| 190406 | [QA-audit-1029] S3 rowapp | AP-22: approved (public) via row approve | deleted, re-read 404 |
| 190407 | [QA-audit-1029] S3 rowrej | AP-24: rejected via row reject | deleted, re-read 404 |
| 190408 | [QA-audit-1029] S3 bulkapp | AP-14: approved (public) via bulk approve | deleted, re-read 404 |
| 190410 | [QA-audit-1029] S3 rowrej3 | AP-23 cancel re-measure | deleted, re-read 404 |
| 190409 | [QA-audit-1029] S3 rowrej2 | create-and-delete (dialog not opened, stale list) | deleted, 404 re-read |
| 190411 | [QA-audit-1029] S3 edit target | approved resource; edit 85 approved, edit 86 rejected | deleted, 404 re-read |
| step 270 (journey 6) | [QA-audit-1029] S3 step | added, moved up/down, edited, deleted; journey 6 re-read = original 13 rows | deleted |

# S3-4 QA ledger (taxonomy and resources; each deleted right after its check)
| id | title | use | final |
| 190412 | [QA-audit-1029] S34 bapprove | RM-22..24 bulk approve | deleted, 404 re-read |
| 190413 | [QA-audit-1029] S34 breject | RM-25..27 dialogs, 409 guard | deleted, 404 re-read |
| 190414 | [QA-audit-1029] S34 bdelete | RM-29..31 bulk delete | deleted via bulk delete, 404 re-read |
| 190415 | [QA-audit-1029] S34 feat | RM-32 featured star (on, off, forced failure) | deleted, 404 re-read |
| 190416 | [QA-audit-1029] S34 edit | RM-33..58 edit dialog, all fields saved and restored | deleted, 404 re-read |
| 190417 | [QA-audit-1029] S34 brejp | RM-28 bulk reject (rejected) | deleted, 404 re-read |
| 190418 | [QA-audit-1029] S34 rowdel | RM-37 row delete via UI | deleted, 404 re-read |
| 190419 | [QA-audit-1029] S34 created | RM-59..71 created via dialog with every field set | deleted, 404 re-read |
