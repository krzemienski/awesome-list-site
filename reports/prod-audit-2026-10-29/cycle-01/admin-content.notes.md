# admin-content sweep notes (working file; final = admin-content.md)
Start revision: c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc (curl /api/version, 2026-10-29)
My tab: pageId 4 (chrome-devtools, own tab, 1440x900). Do not touch pages 1,2,3,5.
Auth: /api/auth/user -> admin@example.com role admin, authMethod clerk.
Evidence dir: .local/verify-evidence/rem1029/sweep1/admin-content/

## Done so far (1440 only)
OV-01 PASS card -> #resources (click)
OV-02 PASS card -> #subcategories
OV-03 PASS card -> #users
OV-04 PASS card -> #approvals
AP-01 PASS queue loads 17 pending, GET /api/admin/pending-resources 200
AP-06 PASS select-all checks 18/18, toolbar shows (17)
AP-08 PASS Bulk reject (17) opens dialog
AP-09 PASS reason 5/10 -> Reject disabled; 17/10 -> enabled (not clicked)
AP-10 PASS Escape cancels, no bulk/reject request in network list, pending still 17
AP-12 PASS Approve selected (17) alertdialog
AP-13 PASS Cancel closes, pending still 17
AP-17 PASS Review opens Resource Details
AP-18 PASS URL link target=_blank rel=noopener noreferrer
AP-20 PASS Escape closes
AP-21 PASS row Approve alertdialog, Cancel closes
AP-23 PASS row Reject dialog, textarea, Reject disabled until reason, Escape cancels, pending still 17
ED-01 PASS (queue empty, "No pending edits", recent-resolved table loads) ; ED-04 PASS online only (Check again -> GET /api/admin/resource-edits/recent 200; offline untested)
ED-05..ED-21 UNVERIFIED: edit queue empty on prod (0 pending) - no row to Diff/Approve/Reject; seed would need real contributor edit
RM-01 PASS 25 of 3,826 ; RM-08 PASS filters toggle
RM-73 PARTIAL: empty submit -> "Title/URL/Category is required" (client validation OK)
RM-71 QA CREATE: created id=190384 title "[QA-audit-1029] admin-content sweep row" status=pending url=https://qa-audit-1029.example.invalid/sweep (confirmed via /api/admin/resources?search=QA-audit-1029&status=pending total=1)
LEDGER: 190384 created -> (edit pending) -> (delete pending) -> (absent re-read pending)
API NOTE: /api/admin/resources?status=all => 400 invalid_status (allowed approved|pending|rejected|withdrawn|archived); UI All Status must omit param - verify

## QA LEDGER (final for this row)
190384 | created (RM-71, pending) | edited title+desc (RM-57, deep link ?resourceId= RM-43) | featured on->off (RM-32 happy path) | delete Cancel kept row (RM-36) | deleted via UI confirm (RM-37) | re-read absent: /api/admin/resources?search=QA-audit-1029 total=0 for pending/approved/rejected/withdrawn/archived/no-status; GET /api/resources/190384 -> 404
RM-57 PASS (QA row), RM-37 PASS, RM-36 PASS, RM-32 PARTIAL (happy path only; failure induction not done), RM-71 PASS, RM-43 PARTIAL (?resourceId, ?status=pending verified; ?create=1,?page=N untested)
RM-39 PARTIAL (25/page default verified; 50/100 untested)
RM-40 PASS ?page=2 shows "Showing 26 - 50 of 3,826", paginator 154 pages
RM-41 PASS 9999 -> clamps to page 154 ("Showing 3,826 - 3,826"), Enter navigates
RM-42 PASS 0 -> clamps to 1; 9999 -> 154
RM-11 PARTIAL: status listbox = All Status/Approved/Pending/Rejected/Withdrawn; All Status -> request /api/admin/resources?page=1&limit=25 (no status param, no 400); ?status=pending deep link shows 18 rows
NOTE: wait_for returns giant snapshot on admin pages; use evaluate_script polling

## INCIDENT (auditor error, disclosed)
While testing CAT-19 (Edit Category empty-name validation) on the REAL category "Media Tools" (id 1087), my `fill` with an empty value did not clear the field (snapshot still showed value="Media Tools"), and I clicked Save without re-checking.
Result: PATCH /api/admin/categories/1087 body {"name":"Media Tools","slug":"media-tools"} -> 200, updatedAt 2026-10-30T00:36:49.555Z, audit log row 27907 category_updated.
Values unchanged (name/slug identical); only updatedAt + audit row changed. Not reversible. CAT-19/CAT-23 therefore MARKED as violated-rule, not PASS. No further category/subcategory Save clicks on pre-existing rows.
Lesson: verify the input actually changed (read value) before clicking any Save on a real row; for validation tests use the Create dialog (no persisted row) instead.

## Rule (lead, 2026-10-29): on pre-existing rows, read field values back via evaluate_script before any Save/Confirm; validation tests = read client error then Cancel/Escape. PARTIAL = UNVERIFIED.

## FAIL blocks (offline false-empty state)
CAT-02 / SC-02 / JN-02 | severity: P2 (admin sees "no data" for a failed load and has no Retry) | viewport 1440x900 | auth: admin (owner Clerk session)
Repro: open /admin, emulate Offline, click the Categories (or Subcategories) tab; or open /admin/journeys offline. Wait 4-6 s.
Observed: "No categories match your search." / "0 second-level groupings ... No subcategories match your search." / "No journeys yet."; no [role=alert], no Retry button. Resources tab (never loaded) shows only a skeleton for 55 s with no error; Edits tab handles it correctly ("You're offline..." + Retry).
Evidence: .local/verify-evidence/rem1029/sweep1/admin-content/CAT-02-offline-empty-state.png, JN-02-offline-no-journeys-yet.png
Acceptance: a failed list load shows an error state with a working Retry (as Edits does), never an empty-state message.
Not a FAIL but noted: Resources never-loaded tab offline = indefinite skeleton, no error (RM-02).

## QA LEDGER row 2
190385 "[QA-audit-1029] add-dialog fields" created (pending, featured=true, kind=libraries, Encoding & Codecs/Codecs/AV1). Delete + absent re-read PENDING.
Observation: sub-subcategory list for Encoding & Codecs/Codecs contains a leftover "[QA-audit-1026] SSC 820 X" row from an earlier audit (not mine; untouched).
190385 | created (add dialog, all fields set) | edited status pending->rejected with reason | deleted via UI confirm | re-read absent: search=QA-audit-1029 total 0 for all 5 statuses + unfiltered; GET /api/resources/190385 -> 404 (190384 also 404)

## FAIL block RM-02 (NEW-002 class)
severity P2 | 1440x900 | admin | Repro: emulate Offline, open /admin, click Resources tab (never loaded), wait 20 s. Observed: 6 skeleton rows, 0 [role=alert], no offline text, no Retry. Evidence: RM-02-offline-skeleton.png. Acceptance: offline load shows an offline/error message with Retry (as Approvals/Edits do).

## QA LEDGER row 3
190386 "[QA-audit-1029] edit-dialog row" created (pending, General Tools). Delete + absent re-read PENDING.
(Earlier: duplicate-URL create attempt against https://mediamtx.net/ was rejected inline "Another resource already uses this URL (id 190342...)"; no row created, verified search total 0.)
190386 | created | edited url (dup rejected inline), category/sub/subsub, format/provider/skill saved; kind override Standards->Automatic and Feature switch toggled (immediate-save); Cancel closed | deleted via UI confirm | re-read absent: all 5 statuses 0 for "edit-dialog"; GET /api/resources/190386 -> 404
Note: 190387 "[QA-audit-1029] resources-sweep row (sweep1-admin-ops)" belongs to another lane; not touched.

## OWNER GRANT 2026-10-30 01:14Z - AP lane ledger
Created via POST /api/admin/resources (Origin set), status pending, General Tools:
190388 "[QA-audit-1029] ap A row-approve" ; 190389 "... B row-reject" ; 190390 "... C bulk-reject-1" ; 190391 "... D bulk-reject-2" ; 190392 "... E bulk-approve-1" ; 190393 "... F bulk-approve-2"
Plan: approve A via row Approve (then Unapprove/delete), reject B w/ 10+ char reason, bulk reject C+D, bulk approve E+F, then DELETE all six and re-read absent. One real pending item will NOT be approved (owner grant allows one + POST /unapprove; QA rows cover the controls).
AP LEDGER RESULT (all six deleted via UI bulk Delete, titles verified in dialog, selections read back first):
190388 A: row Approve confirmed (approved) -> bulk deleted | 190389 B: row Reject w/ reason "QA probe: rejected during QA audit sweep." (rejected) -> bulk deleted
190390 C, 190391 D: bulk Reject w/ reason (both rejected) -> bulk deleted | 190392 E, 190393 F: bulk Approve (both approved) -> bulk deleted
Re-read absent: GET /api/resources/190388..190393 all 404; search "QA-audit-1029 ap" 0 across 5 statuses; real pending queue 17 (unchanged). No real pending item was approved/rejected.
Another lane's rows (190387, 190394 "resources-sweep") not touched.

## ED LEDGER (owner grant: only edits I submitted on a QA row)
190395 "[QA-audit-1029] ed base row" created (pending, General Tools). Edit suggestions submitted by me via POST /api/resources/190395/edits: id 78 (to approve), 79 (to reject), 80 (conflict probe). Delete row + re-read absent PENDING.
ED LEDGER RESULT: edits 78/79/80 + 81 (all mine) on QA row 190395. Reject confirmed on 79 (reason "QA probe edit rejection reason."); description changed via PUT /api/admin/resources/190395 (my row) to make 78/80 stale -> "Conflict Detected" in Diff + conflict warning in Approve; Approve & Merge on stale 78 -> inline "Merge conflict detected..." and no change; fresh edit 81 Approve & Merge -> description "QA fresh edit to merge" applied. Row 190395 deleted via UI; re-read absent: GET /api/resources/190395 = 404, search 0 across 5 statuses, pending-edits list has no QA entry (remaining stale edit 80 removed with its row).

## JN LEDGER (owner grant: reversible journey step writes)
Baseline journey 6 "Video Streaming Fundamentals": 13 step rows ids 163,164,165 (step1) 166,167,168 (2) 169,171 (3) 172 (4) 175 (5) 259,260,261 (6). Plan: add step "[QA-audit-1029] jn step" (new row), edit it, move up/down, pick/clear resource, then delete it; re-read step list equals baseline.
JN step created: journey 6 step id 264 (stepNumber 7, optional, no resource) "[QA-audit-1029] jn step". Reversal (delete via UI) PENDING - must remove same step.
JN LEDGER RESULT: QA step 264 on journey 6: added (optional, no resource), move up (7->6) and down (6->7) via UI, title edited to "... edited", delete Cancel kept it, delete confirmed. Re-read: journey 6 steps = 13 rows, ids 163,164,165,166,167,168,169,171,172,175,259,260,261 = baseline; 0 QA steps. Step 264 was live on public journey for a few minutes.
JN QA steps created via POST (journey 6): 265 (step 7, res 184829) and 266 (step 8, res 190342) "[QA-audit-1029] jn multi". Both must be deleted this step; re-read steps == baseline (163..261, 13 rows).
JN RESULT 2: QA steps 265,266 (multi) and 267,268 (grp) created via POST on journey 6 and removed (266 via DELETE API, 265 via UI Delete, 267/268 via DELETE API); each time re-read = baseline 13 rows ids 163..261, 0 QA steps. POST with same stepNumber creates separate steps (7,8), so a multi-resource step cannot be built through that API; JN-25 stays UNVERIFIED (would require modifying a real multi-resource step).
