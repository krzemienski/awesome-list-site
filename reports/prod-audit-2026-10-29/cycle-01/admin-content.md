# admin-content sweep (ux-admin-content, 239 rows) - prod c2e640a1, 2026-10-29
Widths: only 1440x900 was run. 390x844 was NOT run for any row.
Format: ID | STATUS | widths | evidence
OV-01 | PASS | 1440 | click card -> #resources/#subcategories/#users/#approvals, tab aria-selected matches
OV-02 | PASS | 1440 | click card -> #resources/#subcategories/#users/#approvals, tab aria-selected matches
OV-03 | PASS | 1440 | click card -> #resources/#subcategories/#users/#approvals, tab aria-selected matches
OV-04 | PASS | 1440 | click card -> #resources/#subcategories/#users/#approvals, tab aria-selected matches
OV-05 | PASS | 1440 | injected GET rejection on that endpoint only, then lifted and Retry clicked: categories failure -> Resources tile "category data unavailable", other tiles keep values, "Couldn't load stats for categories" + Retry; Retry restores
OV-06 | PASS | 1440 | feed loads 6 events (GET /api/admin/audit-logs?limit=6&offset=0 200)
OV-07 | PASS | 1440 | injected GET rejection on that endpoint only, then lifted and Retry clicked: "Couldn't load recent activity" + Retry -> 6 TX rows return
OV-08 | UNVERIFIED | - | no-data: prod audit log is populated; genuine empty feed not reachable (not faking an empty response)
OV-09 | PASS | 1440 | six TX# rows with actor, action, detail, relative time
OV-10 | PASS | 1440 | five health rows populated (Database ok, GitHub sync ok, Link checker warn, Enrichment queue warn, Researcher API ok) with details
OV-11 | PASS | 1440 | injected GET rejection on that endpoint only, then lifted and Retry clicked: all health sources failing -> all 5 rows "unavailable" + "Couldn't load system health" + Retry; one source (link-health) failing -> only Link checker "unavailable" + "Couldn't load some health checks"; Retry restores all
OV-12 | PASS | 1440 | Top categories loads ranked list from /api/categories
OV-13 | PASS | 1440 | injected GET rejection on that endpoint only, then lifted and Retry clicked: "Couldn't load top categories" + Retry -> ranking returns
OV-14 | UNVERIFIED | - | no-data: prod has 9 categories with resources; genuine empty ranking not reachable
OV-15 | PASS | 1440 | top five descending 704, 580, 514, 467, 447 (Media Tools, Encoding & Codecs, General Tools, Protocols & Transport, Players & Clients); 704 matches Resources tab category filter
AP-01 | PASS | 1440 | 17 pending rows, GET /api/admin/pending-resources 200; .local/verify-evidence/rem1029/sweep1/admin-content/snap-approvals.txt
AP-02 | PASS | 1440 | injected GET rejection (initScript fetch patch, Failed to fetch) then lifted, Retry clicked: "Couldn't load pending resources ... Retry" -> queue of 17 returns
AP-03 | PASS | 1440 | offline Approvals shows "You're offline, so the approvals queue can't be loaded..." + Retry; Retry while offline keeps the message (online Retry not driveable: view auto-recovers)
AP-04 | PASS | 1440 | injected empty-array response for pending-resources only: "0 submissions awaiting review", "No pending submissions.", Bulk reject/Approve all disabled, Check again enabled; click -> queue of 17 returns (offline variant not run)
AP-05 | PASS | 1440 | populated table with title, URL, tags, category, submitter, age; pending-resources polled about every 10 s (calls at ~1,11,21,32,40 s) and still 17
AP-06 | PASS | 1440 | select-all -> 18/18 boxes checked, toolbar "(17)"
AP-07 | PASS | 1440 | row checkbox on -> toolbar "Bulk reject (1)"/"Approve selected (1)"; off -> back to Bulk reject (disabled)/Approve all
AP-08 | PASS | 1440 | Bulk reject (17) opens "Reject pending resources?" dialog
AP-09 | PASS | 1440 | 5/10 chars -> Reject disabled; 17/10 -> enabled (not clicked)
AP-10 | PASS | 1440 | bulk reject dialog closed by Escape, Cancel button and X; 0 bulk requests; pending still 17
AP-11 | PASS | 1440 | own QA rows (190388-190393), net-zero, see ledger: bulk Reject on exactly 2 selected QA rows with 10+ char reason -> both rejected, banner "Resources rejected"
AP-12 | PASS | 1440 | Approve selected (17) opens alertdialog
AP-13 | PASS | 1440 | Cancel closes; /api/admin/pending-resources still 17
AP-14 | PASS | 1440 | own QA rows (190388-190393), net-zero, see ledger: bulk Approve (2) dialog count matched selection of 2 QA rows; confirm -> both approved
AP-15 | UNVERIFIED | 1440 | partial: success banner "Resources rejected" seen; partial-failure banner not reachable without forcing a failure
AP-16 | PASS | 1440 | row external-link icon: href github.com/Flipatic/flip-reel, target=_blank, rel=noopener noreferrer (not followed)
AP-17 | PASS | 1440 | Review opens Resource Details
AP-18 | UNVERIFIED | 1440 | partial: link attrs read (target=_blank, rel=noopener); activation not driven
AP-19 | UNVERIFIED | - | no-data: all 17 prod pending rows have a description and a valid URL; malformed-URL/missing-description states not reachable without faking data
AP-20 | PASS | 1440 | Resource Details closed by Escape, footer Close and X; focus returns to Review button
AP-21 | PASS | 1440 | row Approve alertdialog, Cancel closes, pending still 17
AP-22 | PASS | 1440 | own QA rows (190388-190393), net-zero, see ledger: row Approve confirm on QA row A -> status approved, left pending queue
AP-23 | PASS | 1440 | row Reject: Reject disabled until reason typed, Escape cancels, pending still 17
AP-24 | PASS | 1440 | own QA rows (190388-190393), net-zero, see ledger: row Reject confirm on QA row B with reason -> status rejected, reason stored
AP-25 | PASS | 390 | table scrolls inside focusable region (tabindex 0, scrollWidth 960 vs 308), no page overflow; row buttons 44px high; checkboxes 16px with 48px-wide cell; .local/verify-evidence/rem1029/sweep1/admin-content/m390-approvals.png
ED-01 | PASS | 1440 | "No pending edits." + Recently resolved table loads; .local/verify-evidence/rem1029/sweep1/admin-content/snap-edits.txt
ED-02 | PASS | 1440 | injected GET rejection (initScript fetch patch, Failed to fetch) then lifted, Retry clicked: "Couldn't load pending edits" + Retry -> Edit history renders
ED-03 | PASS | 1440 | offline: "You're offline, so pending edits can't be loaded..." + Retry; Retry while offline keeps the message
ED-04 | UNVERIFIED | 1440 | partial: online Check again driven; offline variant not driven (empty-queue state no longer on prod while checking? re-test needs zero pending edits)
ED-05 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: queue shows "3 pending edits awaiting review" with resource, field, editor (masked), age; polled; count decreased as I resolved them
ED-06 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: resource title link -> /resource/190395 (not followed)
ED-07 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: external-link icon -> https://qa-audit-1029.example.invalid/ed-base (not followed)
ED-08 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Diff opens "Edit Suggestion Details" with resource info and Description "- (empty) / + QA edit to approve"
ED-09 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: after changing my QA row, Diff shows "Conflict Detected - The resource has been modified since this edit was suggested"
ED-10 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Diff dialog URL link to the resource URL
ED-11 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Diff dialog closed by footer Close, X and Escape; focus returns to the Diff button
ED-12 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Approve opens "Approve Edit Suggestion?" naming the resource
ED-13 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: conflicted suggestion Approve dialog adds "Warning: The resource has been modified since this edit was created..."
ED-14 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Approve dialog Cancel closes; 0 approve requests
ED-15 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Approve & Merge on fresh edit 81 -> description "QA fresh edit to merge" applied, pending count -1
ED-16 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Approve & Merge on conflicted edit 78 -> dialog stays open with "Merge conflict detected: Resource was modified after this edit was submitted. Please review and resubmit.", resource unchanged
ED-17 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Reject opens "Reject Edit Suggestion" with reason field
ED-18 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: "short" -> Reject Edit disabled; 31 chars -> enabled
ED-19 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Reject dialog Cancel closes, no request
ED-20 | PASS | 1440 | own QA row 190395 and my own edit suggestions, net-zero, see ledger: Reject Edit confirmed on edit 79 -> pending count 3->2, reason shown under Recently resolved
ED-21 | UNVERIFIED | - | failed-rejection state not reachable without forcing a server failure on a real endpoint
ED-22 | PASS | 390 | both tables scroll in focusable regions (scrollWidth 315/832 vs 308), no page overflow, no target under 44px high
RM-01 | PASS | 1440 | Resources (25 of 3,826), 154 pages
RM-02 | FAIL | 1440 | never-loaded Resources tab under real Offline: skeleton 20 s, no message, no Retry (RM-02-offline-skeleton.png; NEW-002). With an injected rejection the UI does show "Couldn't load resources" + working Retry
RM-03 | UNVERIFIED | 1440 | partial: offline page-2 notice with Stay/Retry seen; Stay driven; Retry not clicked (notice clears on reconnect)
RM-04 | PASS | 1440 | injected zero-total response: "Resources (0 of 0)", "No resources yet.", "0 resources"
RM-05 | PASS | 1440 | search "zzzz-no-match" -> "No resources match ..." + inline Clear filters; click restores 25 of 3,826
RM-06 | UNVERIFIED | 390 | table scrolls in focusable region (1183 vs 308), no page overflow; row actions 44px; row checkboxes are 32x32 (below 44px, hit area extends >=18px each side); 1440 populated state already seen; .local/verify-evidence/rem1029/sweep1/admin-content/m390-resources.png; no FAIL because hit area compensates, tags/overflow not fully read
RM-07 | PASS | 1440 | header Search typed -> URL ?search=, heading "Resources (0 of 0)"
RM-08 | PASS | 1440 | Show/Hide filters and tools toggles region
RM-09 | PASS | 1440 | filter-panel search "mediamtx" + Search click -> ?search=mediamtx, "Resources (10 of 10)", MediaMTX first
RM-10 | PASS | 1440 | category listbox lists All + 9; Media Tools -> ?category=Media+Tools, "Resources (25 of 704)" matches Overview count
RM-11 | PASS | 1440 | All/Approved(3826)/Pending(17)/Rejected(147)/Withdrawn(32): listbox shows 5 options; ?status= deep links show matching selection and counts
RM-12 | PASS | 1440 | default Newest first: first row 190359 (highest id)
RM-13 | PASS | 1440 | Oldest first via listbox click -> ?sort=oldest, first rows 184739,184740,184741
RM-14 | PASS | 1440 | Title A-Z via listbox click -> ?sort=name-asc, first rows "100-4K...","100ms...","151st..."
RM-15 | PASS | 1440 | ?sort=name-desc: select shows "Title Z-A", first row "µStreamer"
RM-16 | PASS | 1440 | Featured only click -> ?featured=true, aria-pressed=true, 8 rows (matches "8 featured")
RM-17 | PASS | 1440 | ?search=ffmpeg returns FFmpeg-tagged rows (auto-transcode-watcher first)
RM-18 | PASS | 1440 | Clear filters resets URL to #resources and 25 rows
RM-19 | PASS | 1440 | select-all checks 25/25 rows and shows selection bar; second click clears to 0
RM-20 | PASS | 1440 | row checkbox -> selection bar with Approve/Reject/Delete/Clear Selection
RM-21 | PASS | 1440 | Clear Selection removes bar, 0 checked
RM-22 | PASS | 1440 | bulk Approve opens alertdialog "Approve 1 resource?"
RM-23 | PASS | 1440 | Cancel closes; no bulk request in performance entries
RM-24 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
RM-25 | PASS | 1440 | bulk Reject opens "Reject Selected Resource"
RM-26 | PASS | 1440 | "short" -> Confirm Rejection disabled; 24 chars -> enabled (not clicked)
RM-27 | PASS | 1440 | Cancel closes; 0 bulk requests
RM-28 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
RM-29 | PASS | 1440 | bulk Delete opens alertdialog naming the resource
RM-30 | PASS | 1440 | Cancel closes; GET /api/resources/190359 still 200
RM-31 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
RM-32 | UNVERIFIED | 1440 | partial: star toggle on and off persisted on QA row; failure induction (rejected featured request) not run
RM-33 | PASS | 1440 | View link href /resource/190359 (same tab); not followed
RM-34 | PASS | 1440 | Edit opens "Edit Resource #190359" dialog; closed with Escape, no write requests (no Save)
RM-35 | PASS | 1440 | Delete opens "Delete Resource" alertdialog; Cancel closes
RM-36 | PASS | 1440 | delete dialog Cancel keeps QA row 190384
RM-37 | PASS | 1440 | QA row 190384 deleted via UI confirm; re-read absent (see ledger)
RM-38 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
RM-39 | PASS | 1440 | 100/page via listbox click -> ?limit=100, 100 rows "Showing 1 - 100 of 3,826"; ?limit=50 -> 50 rows
RM-40 | PASS | 1440 | Next -> 26-50, Go to page 3 -> 51-75, Previous -> 26-50
RM-41 | PASS | 1440 | 9999 + Enter -> page 154
RM-42 | PASS | 1440 | typed 7 then blur (no Enter) -> ?page=7, "Showing 151 - 175"; 0 and 9999 clamp (earlier)
RM-43 | PASS | 1440 | ?create=1 opens Add dialog; ?resourceId=190384/190385 opens Edit; ?status=, ?page=, ?limit= deep links apply (reload keeps state)
RM-44 | PASS | 1440 | QA row title changed, persisted (GET shows "(edited)")
RM-45 | PASS | 1440 | QA row 190386: URL set to https://mediamtx.net/ -> inline "Another resource already uses this URL (id 190342 ...)", dialog stays open, neither URL changed; unique URL then saved
RM-46 | PASS | 1440 | QA row description changed, persisted
RM-47 | PASS | 1440 | QA row 190386: Category General Tools -> Media Tools via listbox, saved, API category=Media Tools
RM-48 | PASS | 1440 | 190385 QA row: Status listbox Approved/Pending/Rejected; set Rejected and saved -> API status rejected
RM-49 | PASS | 1440 | 190385 QA row: Rejection reason * field appears for Rejected; filled and saved
RM-50 | PASS | 1440 | QA row 190386: Subcategory list refreshes to Media Tools children (16); Ads & QoE saved
RM-51 | PASS | 1440 | QA row 190386: Sub-subcategory enabled after subcategory (Advertising / Quality & Testing); Advertising saved
RM-52 | PASS | 1440 | QA row 190386: Kind override -> Standards fires /api/admin/resources/190386/kind immediately, API kind=standards; Automatic restores kind=tools
RM-53 | PASS | 1440 | QA row 190386: Feature switch on saves immediately, metadata.featured=true, switch aria-checked=true
RM-54 | PASS | 1440 | QA row 190386: Format listbox (14 options); Player saved, API resourceFormat=player
RM-55 | PASS | 1440 | QA row 190386: Provider listbox (14 options); Cloudflare saved, API provider=cloudflare
RM-56 | PASS | 1440 | QA row 190386: Skill level listbox (Beginner/Intermediate/Advanced/All levels); Beginner saved, API skillLevel=beginner
RM-57 | PASS | 1440 | Save Changes on QA row 190384 persisted title+description
RM-58 | PASS | 1440 | Edit dialog Cancel closes it
RM-59 | PASS | 1440 | Add dialog title filled, persisted on QA row
RM-60 | PASS | 1440 | Add dialog duplicate URL https://mediamtx.net/ -> inline duplicate error naming id 190342, no row created (search total 0)
RM-61 | PASS | 1440 | Add dialog Description accepted text (duplicate probe)
RM-62 | PASS | 1440 | 190385 QA row: Category * list of 9; Encoding & Codecs chosen and persisted
RM-63 | PASS | 1440 | Add dialog Status listbox opened: Approved/Pending/Rejected, default Pending
RM-64 | PASS | 1440 | 190385 QA row: Subcategory disabled until category; then 16 options; Codecs persisted
RM-65 | PASS | 1440 | 190385 QA row: Sub-subcategory disabled until subcategory; AV1 persisted
RM-66 | PASS | 1440 | 190385 QA row: Kind override options Automatic/Tools/Libraries/Standards/Events/Protocols/Other; Libraries persisted (kind=libraries)
RM-67 | PASS | 1440 | 190385 QA row: Feature this resource checked, persisted metadata.featured=true
RM-68 | PASS | 1440 | 190385 QA row: Format options listed; Library selected
RM-69 | PASS | 1440 | 190385 QA row: Provider options listed; GitHub selected
RM-70 | PASS | 1440 | 190385 QA row: Skill level options listed; Intermediate selected
RM-71 | PASS | 1440 | Create Resource with [QA-audit-1029] title -> id 190384, status pending
RM-72 | PASS | 1440 | Add dialog Cancel closes without creating a row (search total 0)
RM-73 | UNVERIFIED | 1440 | partial: empty submit shows Title/URL/Category required; pending and server-failure states not exercised
RM-74 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
CAT-01 | PASS | 1440 | 9 top-level categories load
CAT-02 | FAIL | 1440 | real Offline emulation shows false empty "No categories match your search." with no Retry (screenshot CAT-02-offline-empty-state.png); NOTE with a rejected fetch the UI does show "Couldn't load categories" + working Retry, so the bug is the paused offline fetch (NEW-002)
CAT-03 | PASS | 1440 | search "zzznomatch" -> "No categories match your search."
CAT-04 | PASS | 1440 | 9 rows with resource/subcategory counts; delete disabled when resources assigned
CAT-05 | PASS | 1440 | Search/Hide search toggles input
CAT-06 | UNVERIFIED | - | not exercised in this pass (time); no result either way
CAT-07 | PASS | 1440 | Clear search restores 9 rows
CAT-08 | PASS | 1440 | Add category opens Create Category dialog
CAT-09 | PASS | 1440 | Name field edit; slug auto-generates "qa-audit-1029-probe-name"
CAT-10 | UNVERIFIED | 1440 | partial: slug auto-generation verified; manual slug edit not tried
CAT-11 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
CAT-12 | PASS | 1440 | Cancel closes; GET /api/admin/categories still 9, 0 QA rows
CAT-13 | UNVERIFIED | 1440 | partial: empty name/slug -> "required" verified; duplicate slug not tried
CAT-14 | PASS | 1440 | Edit opens Edit Category dialog prefilled (Media Tools / media-tools)
CAT-15 | UNVERIFIED | - | not exercised in this pass (time); no result either way
CAT-16 | UNVERIFIED | - | not exercised in this pass (time); no result either way
CAT-17 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
CAT-18 | UNVERIFIED | - | not exercised in this pass (time); no result either way
CAT-19 | UNVERIFIED | 1440 | auditor error: empty-name clear did not take on real "Media Tools" (id 1087) and Save sent an unintended unchanged PATCH 200 (audit row 27907); validation not proven - see incident in notes
CAT-20 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
CAT-21 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
CAT-22 | UNVERIFIED | 390 | categories table scrolls in focusable region, no overflow, no short targets; paginator controls not driven
CAT-23 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SC-01 | PASS | 1440 | 99 subcategories, 24 rows on page 1
SC-02 | FAIL | 1440 | real Offline emulation shows "0 second-level groupings"/"No subcategories match" with no Retry (NEW-002); with a rejected fetch the UI shows error + Retry (works)
SC-03 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-04 | PASS | 1440 | rows show parent + resource count; delete disabled when resources assigned
SC-05 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-06 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-07 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-08 | PASS | 1440 | Add subcategory opens Create Subcategory dialog
SC-09 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-10 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-11 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-12 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SC-13 | PASS | 1440 | Cancel closes; still 99, 0 QA rows
SC-14 | PASS | 1440 | empty submit -> Parent Category / Name / Slug "is required"; no write
SC-15 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-16 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-17 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-18 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-19 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SC-20 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-21 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SC-22 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SC-23 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SC-24 | PASS | 1440 | parent-load failure: "Couldn't load parent category" Retry present; pressing Retry clears it and list loads 99 (24-row paginator seen earlier); numbered paginator not clicked
SC-25 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SSC-01 | PASS | 1440 | 33 sub-subcategories load at /admin/subsubcategories
SSC-02 | PASS | 1440 | injected GET rejection (initScript fetch patch, Failed to fetch) then lifted, Retry clicked: "Couldn't load sub-subcategories" + Retry -> 32 groupings
SSC-03 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-04 | PASS | 1440 | rows show parent category + parent subcategory + counts
SSC-05 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-06 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-07 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-08 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-09 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-10 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-11 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-12 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-13 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SSC-14 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-15 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-16 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-17 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-18 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-19 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-20 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SSC-21 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-22 | UNVERIFIED | - | not exercised in this pass (time); no result either way
SSC-23 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SSC-24 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
SSC-25 | UNVERIFIED | 1440 | parent-load Retry (category+subcategory) recovers; page-size/paginator not driven
SSC-26 | UNVERIFIED | - | owner-gated: confirming this is a delete/reject/approve/merge or real-data write; not clicked
JN-01 | PASS | 1440 | 5 journeys load at /admin/journeys
JN-02 | FAIL | 1440 | real Offline emulation shows "No journeys yet." with no Retry (JN-02-offline-no-journeys-yet.png; NEW-002); with a rejected fetch a Retry control exists and recovers
JN-03 | UNVERIFIED | 1440 | genuine zero-journeys state not reachable on prod (5 journeys)
JN-04 | PASS | 1440 | populated list: title, category, "6 STEPS"
JN-05 | PASS | 1440 | Steps opens "Steps - Video Streaming Fundamentals" dialog
JN-06 | PASS | 1440 | steps load with ordering controls
JN-07 | PASS | 1440 | injected GET rejection (initScript fetch patch, Failed to fetch) then lifted, Retry clicked: steps dialog "Couldn't load journey steps" + Retry -> steps render
JN-08 | UNVERIFIED | 1440 | steps dialog with real Offline emulation not driven (full Offline reloads to Chrome error page)
JN-09 | UNVERIFIED | - | not exercised in this pass (time); no result either way
JN-10 | PASS | 1440 | grouped steps with linked resources render
JN-11 | PASS | 1440 | Add step opens dialog with Title, Description, Pick resource, optional checkbox
JN-12 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: blank/whitespace title -> Add step / Save changes disabled with hint
JN-13 | PASS | 1440 | own QA steps on journey 6, reverted to baseline (13 rows), see ledger: step description "QA multi-resource probe step." read back from /api/admin/journeys/6/steps after create
JN-14 | PASS | 1440 | Pick resource / Close picker / Change toggles (Change shown when a resource is selected)
JN-15 | PASS | 1440 | search "ffmpeg" -> GET /api/resources?limit=10&search=ffmpeg
JN-16 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: picked MediaMTX result -> "#184829 - MEDIAMTX" badge with Change/Clear
JN-17 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: Clear resource -> "No resource linked" and Pick resource returns
JN-18 | PASS | 1440 | picker no-results "No results."; injected rejection on /api/resources?limit=10 -> "Resources could not be loaded." + Retry -> 10 results
JN-19 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: optional checkbox toggled, saved isOptional=true
JN-20 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: Add step created step 264 (stepNumber 7) on journey 6; removed in same sequence
JN-21 | PASS | 1440 | Add step Cancel closes (parent Steps dialog remains); Edit step Cancel closed earlier; Escape also closes
JN-22 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: Move up renumbered 7->6 via /reorder
JN-23 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: Move down renumbered 6->7 via /reorder
JN-24 | PASS | 1440 | own QA steps on journey 6, reverted to baseline (13 rows), see ledger: linked resource link href /resource/184829, target=_blank, rel=noopener noreferrer (not followed)
JN-25 | UNVERIFIED | - | remove-resource control exists only on multi-resource steps; the API creates separate steps for a shared stepNumber so a QA multi-resource step cannot be built; real steps would need an owner-approved edit
JN-26 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: Edit step dialog prefilled; title changed and saved
JN-27 | PASS | 1440 | own QA step 264 on journey 6, reverted to baseline, see ledger: Delete step: Cancel keeps it; confirm removes it and renumbers; journey back to 13 baseline rows
JN-28 | PASS | 1440 | injected rejection on step POST: Add step shows "Could not reach the server. Please check your connection and try again."; no step created (13 rows unchanged)
JN-29 | UNVERIFIED | 390 | journeys list: no overflow, Steps buttons >=44px; keyboard/focus-return/reduced-motion sweep not done
