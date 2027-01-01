# S3-4 admin resources, categories, subcategories, sub-subcategories (sweep 3)
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence. Start rev 616c7c98. Visibility measured as computed style.
RM-01 | PASS | 1440 | 616c7c98 | Real load: "Resources (25 of 3,827)", columns ID/Title/Category/Status/Tags/Featured, 25 rows, no page overflow (1434/1434).
RM-02 | PASS | 1440 | 616c7c98 | /api/admin/resources 500: "Couldn't load resources … Retry" (44px) above the empty table; Retry restores 25 of 3,827.
RM-03 | PASS | 1440 | 616c7c98 | Offline Next link: "You're offline. Page 2 will load when your connection returns — still showing page 1." with "Stay on page 1" and Retry (both 44px), 25 rows kept; Stay clears the banner; Retry online loads page 2.
RM-04 | PASS | 1440 | 616c7c98 | INJECTED zero total: "Resources (0 of 0) … ★ 0 featured", "No resources yet.", "0 resources".
RM-05 | PASS | 1440 | 616c7c98 | A no-match search shows "No resources…" with an inline Clear filters; clicking it restores 25 of 3,827.
RM-06 | PASS | 1440 | 616c7c98 | Populated rows with ID, title, category, status, tags ("CDL COLOR GRADING +3"), featured star, View/Edit/Delete; no page overflow.
RM-07 | PASS | 1440 | 616c7c98 | Header search "ffmpeg": 25 of 434, ?search=ffmpeg.
RM-08 | PASS | 1440 | 616c7c98 | "Show filters and tools" toggles to "Hide filters and tools" (aria-expanded true) and reveals the filter region.
RM-09 | PASS | 1440 | 616c7c98 | Filter search "mediamtx": 10 of 10.
RM-10 | PASS | 1440 | 616c7c98 | Category filter: Community & Events 129, Encoding & Codecs 580, Media Tools 705, All Categories 3,827 (URL ?category=…).
RM-11 | PASS | 1440 | 616c7c98 | Status filter: Pending 17, Rejected 147, Withdrawn 29, All Status 4,020, Approved 3,827.
RM-12 | PASS | 1440 | 616c7c98 | Newest first is the default (190396 first); returning to it clears the sort parameter.
RM-13 | PASS | 1440 | 616c7c98 | Oldest first: ?sort=oldest, 184739 first.
RM-14 | PASS | 1440 | 616c7c98 | Title A–Z: ?sort=name-asc, "100-4K …" first.
RM-15 | PASS | 1440 | 616c7c98 | Title Z–A: ?sort=name-desc, "µStreamer …" first.
RM-16 | PASS | 1440 | 616c7c98 | ★ Featured only: 8 of 8 (?featured=true), aria-pressed true; off restores 3,827.
RM-17 | PASS | 1440 | 616c7c98 | Enter in the filter search applies it (?search=mediamtx).
RM-18 | PASS | 1440 | 616c7c98 | "Clear filters" (44px) resets search, category, status and sort to the 3,827 default.
RM-40 | PASS | 1440 | 616c7c98 | Pager is links: Next goes page 2 to 3 (?page=3), Previous back to 2, "Go to page 154" shows the 2-row last page.
RM-41 | PASS | 1440 | 616c7c98 | Typing 5 and Enter in "Page number, 1 to 154" goes to ?page=5.
RM-42 | PASS | 1440 | 616c7c98 | Corrected after finding my first read incomplete. Out-of-range values clamp (999 goes to 154, 0 and -3 go to page 1). Non-numeric or empty input ('abc', '2.5', empty) keeps its text but the paginator sets aria-invalid and shows 'Enter a whole number between 1 and 154.' (text-page-jump-error); the page does not change. That inline feedback is the documented design (BUG-022, 'never a silent reset'), so the earlier FAIL is withdrawn. I had only read the field value.

RM-19 | PASS | 1440 | 616c7c98 | Header checkbox selects all rows on the page (aria-checked true) and shows the bar Approve/Reject/Delete/Clear Selection; toggling again clears.
RM-20 | PASS | 1440 | 616c7c98 | Row checkbox selects one; header aria-checked "mixed".
RM-21 | PASS | 1440 | 616c7c98 | Clear Selection empties the selection and removes the bar.
RM-22 | PASS | 1440 | 616c7c98 | Bulk Approve on my pending QA row opens "Approve 1 resource? This publishes the selected resource to the live catalog immediately." Cancel/Approve 1 are 44px.
RM-23 | PASS | 1440 | 616c7c98 | Cancel closes it; no POST.
RM-24 | PASS | 1440 | 616c7c98 | Confirm on my QA row: POST /api/admin/resources/bulk/approve 200; the resource reads approved. Deleted afterwards, re-read 404.
RM-25 | PASS | 1440 | 616c7c98 | Bulk Reject opens "Reject Selected Resource … minimum 10 characters" with Cancel/Confirm Rejection/Close 44px.
RM-26 | PASS | 1440 | 616c7c98 | Typed with real keys: 5 characters keep Confirm Rejection disabled, 31 enable it.
RM-27 | PASS | 1440 | 616c7c98 | Cancel closes the dialog; no POST.
RM-28 | PASS | 1440 | 616c7c98 | Confirm on my pending QA row 190417: POST bulk/reject 200, status rejected, deleted afterwards (404). On an approved row the server answers 409 "Resource is not pending approval" and the UI keeps the dialog open with a "Bulk Reject Failed …" toast (intended guard).
RM-29 | PASS | 1440 | 616c7c98 | Bulk Delete opens "Delete 1 resource? This permanently deletes … This cannot be undone." naming the row; Cancel/Delete 44px.
RM-30 | PASS | 1440 | 616c7c98 | Cancel closes it, no request, the QA row is still present.
RM-31 | PASS | 1440 | 616c7c98 | Confirm on my QA row 190414: POST bulk/delete 200; re-read 404.
RM-32 | PASS | 1440 | 616c7c98 | Own QA row: star toggles aria-pressed false to true with PATCH /api/admin/resources/<id>/featured 200 (server reads featured true) and back; with a blocked PATCH the star reverts and "The server hit an error. Nothing was changed. Please try again." appears; server state unchanged. Star is 44px.
RM-33 | PASS | 1440 | 616c7c98 | View is a link to /resource/<id> (44px); click lands there.
RM-34 | PASS | 1440 | 616c7c98 | Edit opens "Edit Resource #<id>" prefilled with title and URL.
RM-35 | PASS | 1440 | 616c7c98 | Delete opens "Delete Resource — Are you sure you want to delete "<title>"? This action cannot be undone." Cancel/Delete 44px.
RM-36 | FAIL | 1440 | 616c7c98 | Cancel (and Escape) on the row delete dialog leave focus on <body> instead of the row's Delete button; four measurements (two Cancel, two Escape). No request is sent. See block below.
RM-37 | PASS | 1440 | 616c7c98 | Confirmed delete of my own QA row 190418: DELETE /api/admin/resources/190418 200; re-read 404; focus lands on the "Resources table, scrollable" region.
RM-38 | UNVERIFIED | - | 616c7c98 | Deleting a pre-existing production resource is outside the grant.
RM-39 | PASS | 1440 | 616c7c98 | Rows per page 50 and 100 and back to 25: 50 rows (?limit=50, "1 to 77" pages), 100 rows (?limit=100, "1 to 39"), 25 rows (154 pages).
RM-43 | PASS | 1440 | 616c7c98 | ?create=1 opens "Add New Resource"; ?resourceId=190396 opens "Edit Resource #190396"; ?status=rejected shows 147 rejected; ?page=3 shows page 3. After a reload the two dialog links come back without the dialog (the dialog is consumed), the two filter links persist.

### FAIL block: RM-36
- Surface: /admin#resources, row "Delete" button, Delete Resource alert dialog (client/src/components/admin/ResourceManager.tsx:2354, onCloseAutoFocus={restoreFocusToTable}).
- Expected: Cancel or Escape returns focus to the row's Delete button that opened it (as the edit dialog does via editTriggerRef, and as US-22 now does).
- Actual: document.activeElement is BODY after Cancel and after Escape (measured twice each). restoreFocusToTable only acts when focusTableOnCloseRef is set by a confirmed delete, so the cancel path falls through to Radix, which has no trigger to return to for this controlled dialog.
- Impact: keyboard and screen-reader users lose their place in a 25-row table after cancelling; P3.
- Why/prevention: same class as US-22; remember the opener (as editTriggerRef does) and restore it on cancel.

RM-44 | PASS | 1440 | 616c7c98 | Own QA row: clearing the title with real keys (End + Backspace) and pressing Save keeps the dialog open, sets aria-invalid, shows "Title is required", puts focus on the field and sends no request; the title is unchanged on the server. (Select-all shortcuts do not select in this browser, so earlier attempts only shortened or appended the title; those saves were restored and re-read.)
RM-45 | PASS | 1440 | 616c7c98 | Own QA row: a duplicate URL (cdl_convert's) gives PUT 409 and the dialog stays open with "already uses this URL (id 190396: "cdl_convert")"; the row's URL is unchanged.
RM-46 | PASS | 1440 | 616c7c98 | Own QA row: appended " EDITED" to the description, PUT 200, public API read the new text; restored, PUT 200, read-back equals the original.
RM-47 | PASS | 1440 | 616c7c98 | Category Community & Events to Encoding & Codecs: PUT 200, read-back Encoding & Codecs; restored and re-read Community & Events.
RM-48 | PASS | 1440 | 616c7c98 | Status Approved to Pending: PUT 200, public API no longer serves it as approved (admin list shows pending); back to Approved re-read approved.
RM-49 | PASS | 1440 | 616c7c98 | Choosing Rejected shows "Rejection reason * (shown to the contributor)"; Save without a reason keeps the dialog open and sends nothing; with a reason, PUT 200 and the row reads rejected; back to Approved re-read approved.
RM-50 | PASS | 1440 | 616c7c98 | Subcategory options for Community & Events: Community Groups, Events & Conferences; saving Community Groups PUT 200, read-back Community Groups. Observation: once a subcategory is set, no option clears it (my QA row keeps it until deleted).
RM-51 | PASS | 1440 | 616c7c98 | Sub-subcategory enables after a subcategory (Online Forums, Slack & Meetups); saved Online Forums PUT 200, read-back Online Forums.
RM-52 | PASS | 1440 | 616c7c98 | Kind override is a native select (Automatic, Tools, Libraries, Standards, Events, Protocols, Other) that saves immediately: Tools gave PATCH /kind 200 and kind=tools, resolvedKind=tools; Automatic gave PATCH 200 and kind back to events.
RM-53 | PASS | 1440 | 616c7c98 | "Feature this resource" switch saves immediately: PATCH /featured 200, aria-checked true, metadata featured true; off again, PATCH 200, featured false.
RM-54 | PASS | 1440 | 616c7c98 | Format options (Not yet classified, Tool, Library, Player, SDK, API service, Platform, Course, Article, Video, Book, Specification, Dataset, Community); Tool saved PUT 200, read-back tool; restored to unknown.
RM-55 | PASS | 1440 | 616c7c98 | Provider options (Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS, …); GitHub saved PUT 200, read-back github; restored.
RM-56 | PASS | 1440 | 616c7c98 | Skill level options (Not yet classified, Beginner, Intermediate, Advanced, All levels); Beginner saved PUT 200, read-back beginner; restored.
RM-57 | PASS | 1440 | 616c7c98 | "Save Changes" on my QA row PUTs /api/admin/resources/<id> 200, closes the dialog and the table reflects it; exercised for every field above with read-back.
RM-58 | PASS | 1440 | 616c7c98 | Typing then Cancel closes the dialog, sends nothing, description unchanged; focus lands on the "Resources table, scrollable" region.
RM-59 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Add dialog: real typing in Title; a blank title shows "Title is required" and sends nothing.
RM-60 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | URL: "not-a-url" shows "Invalid URL format" client-side (no request); a duplicate (cdl_convert's URL) gives POST 409 and "Another resource already uses this URL (id 190396: "cdl_convert"). URLs must be unique."; dialog stays open. RM-60-duplicate.png
RM-61 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Description accepts typed text and keeps it.
RM-62 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Category * is required ("Category is required" on a blank submit); choosing Community & Events clears it and enables Subcategory.
RM-63 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Status options Approved, Pending, Rejected; default Pending.
RM-64 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Subcategory (after a category) lists Community Groups and Events & Conferences; chose Community Groups.
RM-65 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Sub-subcategory (after a subcategory) lists Online Forums and Slack & Meetups; chose Online Forums.
RM-66 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Kind override combobox: Automatic (classified on save), Tools, Libraries, Standards, Events, Protocols, Other; chose Tools.
RM-67 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | "Curated placement / Feature this resource" checkbox toggles aria-checked false to true to false.
RM-68 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Format chosen (Tool) and kept in the created row.
RM-69 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Provider chosen (GitHub) and kept in the created row.
RM-70 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Skill level chosen (Beginner) and kept in the created row.
RM-71 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Create Resource with a [QA-audit-1029] title: POST /api/admin/resources 201; admin list read-back shows id 190419, pending, Community Groups / Online Forums, tool, github, beginner, kind tools. Deleted right after, re-read 404.
RM-72 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Typing then Cancel (opened with the Add button) closes the dialog, sends nothing, creates nothing and returns focus to "Add"; reopening starts with an empty title. Observation: when the dialog is opened by the ?create=1 deep link focus lands on <body> (no opener).
RM-73 | PASS | 1440 | 616c7c98 or be960fbf (production moved between the version check after RM-58 and the one after RM-73; not re-read per row) | Client validation: blank submit shows Title/URL/Category required, no request. Server failure (blocked POST, status 500): dialog stays open, typed values kept, "The server hit an error…". Pending: button reads "Creating..." and is disabled. No probe row was created (searched all statuses).
RM-74 | UNVERIFIED | - | be960fbf | Not driven: the lane was stopped when production changed revision.

## STOPPED: production changed revision
Production served 616c7c98 until at least the check after RM-58 and was serving be960fbfa686eabdd693d55b1cd68b8b6d1441e0 at the check after RM-73. As instructed I stopped. Not driven: RM-74, CAT-01..23, SC-01..25, SSC-01..26 (74 rows). All my QA rows are deleted and re-read as absent (see cycle-03/s3-qa-ledger.md); no QA taxonomy rows were created.
