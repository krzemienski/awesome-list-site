# admin-resources (25 RM/OV rows, production c2e640a1)

OV-08 | UNVERIFIED | - | empty audit feed not reachable on production (log has 17k+ events); empty-response injection did not take effect and is not a real state, so not claimed
OV-14 | UNVERIFIED | - | empty top-categories not reachable (9 categories with approved resources); not faked
RM-03 | UNVERIFIED | 1440 | failure injected on admin/resources before Next click and on page change: page 2 loaded normally and no Stay/Retry notice rendered, so the offline notice was not reproduced by in-page injection; other lane saw notice with real offline
RM-06 | PASS | 1440,390 | 1440: 25 of 3,826 rows, cols ID/Title/Category/Status/Tags/Featured, table 1278=1278 no overflow; 390 measured by admin-content lane (focusable scroll region, no page overflow; row checkboxes 32x32)
RM-24 | PASS | 1440 | own QA row 190394: bulk Approve dialog "Approve 1 resource?" -> status pending->approved. Also own row 190387 already rejected: server 409 "Resource is not pending approval" (response body read)
RM-28 | PASS | 1440 | own QA row 190387: Reject dialog requires >=10-char reason (Confirm disabled at 0 and 5 chars, enabled at 33) -> status pending->rejected
RM-31 | PASS | 1440 | own QA rows: bulk Delete dialog "Delete 1 resource?" named only [QA-audit-1029] row -> deleted; read back via /api/admin/resources?search=QA-audit-1029: absent
RM-32 | PASS | 1440 | own QA row 190394: real click star on->off persisted (server featured true->false); with featured PUT forced 500, click on shows "The server hit an error. Nothing was changed." and UI+server stay off
RM-38 | PASS | 1440 | real row 190359: Delete dialog "Are you sure you want to delete PyTorchVideoCompression? ... cannot be undone" -> Cancel, 0 writes (never confirmed); own-row delete confirmed OK separately
RM-45 | PASS | 1440 | own row Edit URL: duplicate https://videotext.io/?src=directory -> "Another resource already uses this URL (id 190383)", dialog stays open, server URL unchanged; valid URL change persisted (-v2)
RM-47 | PASS | 1440 | own row Edit Category: Encoding & Codecs -> General Tools resets Subcategory and Sub-subcategory; saved category persisted
RM-50 | PASS | 1440 | own row Edit Subcategory: General Tools -> Build Scripts & Automation (sub-sub stays disabled, none exist); later Codecs persisted on save
RM-51 | PASS | 1440 | own row Edit Sub-subcategory: Codecs lists AV1/HEVC/VP9; HEVC saved and read back subSubcategory=HEVC
RM-52 | PASS | 1440 | own row Kind override Automatic->Libraries saves immediately: server kind=libraries
RM-53 | PASS | 1440 | own row Curated placement switch toggled: saves immediately, server metadata.featured true
RM-54 | PASS | 1440 | own row Format Not yet classified->Library; saved, server resourceFormat=library
RM-55 | PASS | 1440 | own row Provider ->GitHub; saved, server provider=github
RM-56 | PASS | 1440 | own row Skill level ->Intermediate; saved, server skillLevel=intermediate
RM-58 | PASS | 1440 | own row Edit: title changed then Cancel -> closes, no confirm, 0 PUTs, server title unchanged
RM-60 | PASS | 1440 | Add dialog: duplicate URL -> "Another resource already uses this URL (id 190383: VideoText)", dialog stays open, nothing created; unique URL created row 190387
RM-61 | PASS | 1440 | Add dialog Description textarea accepts text (QA probe description) and persists on created row
RM-63 | PASS | 1440 | Add dialog Status listbox: Approved/Pending/Rejected, default Pending
RM-72 | PASS | 1440 | Add dialog Cancel closes, 0 admin/resources requests, no row created
RM-73 | PASS | 1440 | empty submit: Title/URL/Category required; duplicate-URL server rejection shown inline with dialog kept open; pending state not captured; Reject reason validation also seen
RM-74 | PASS | 1440 | real row 190359: Edit dialog opens with Save Changes, Cancel only, 0 writes (Save never clicked); own-row save OK (PUT 1, all fields persisted)
