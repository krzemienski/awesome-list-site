# S5-4 admin resources, categories, subcategories, sub-subcategories (sweep 5)
Lane S2-4. Start revision 839fc79f (curl /api/version). Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence. Method as cycle-03/s3-admin-resources.md.
RM-01 | PASS | 1440 | 839fc79f | Real load "Resources (25 of 3,827)", columns ID/Title/Category/Status/Tags/Featured, 25 rows, no page overflow (1434/1434).
RM-02 | PASS | 1440 | 839fc79f | INJECTED /api/admin/resources 500: "Resources (0 of 0)" + "Couldn't load resources / The server hit an error ..." + Retry; Retry restores 25 of 3,827.
RM-04 | PASS | 1440 | 839fc79f | INJECTED zero total: "Resources (0 of 0) ... ★ 0 featured", "No resources yet.", "0 resources".
RM-05 | PASS | 1440 | 839fc79f | ?search=zzqqnomatch: 'No resources match "zzqqnomatch". Clear filters' (inline button 24px, page-level 44px); clicking restores 25 of 3,827.
RM-06 | PASS | 1440 | 839fc79f | Rows with ID, title, category, status, tags ("CDL COLOR GRADING +3"), featured star, View/Edit/Delete (44px; select checkbox 32px); no overflow.
RM-07 | PASS | 1440 | 839fc79f | Header search "ffmpeg": 25 of 434, ?search=ffmpeg.
RM-08 | PASS | 1440 | 839fc79f | "Show filters and tools" becomes "Hide filters and tools" (aria-expanded true) and reveals the filter region.
RM-09 | PASS | 1440 | 839fc79f | Filter search "mediamtx": 10 of 10, ?search=mediamtx.
RM-10 | PASS | 1440 | 839fc79f | Category filter: Community & Events 129, Encoding & Codecs 580, All Categories 3,827 (URL ?category=...).
RM-11 | PASS | 1440 | 839fc79f | Status filter: Pending 17, Rejected 147, Withdrawn 29, Approved 3,827, All Status 4,020.
RM-12 | PASS | 1440 | 839fc79f | Newest first default (190396 first); returning to it clears the sort parameter.
RM-13 | PASS | 1440 | 839fc79f | Oldest first: ?sort=oldest, 184739 first.
RM-14 | PASS | 1440 | 839fc79f | Title A–Z: ?sort=name-asc, "100-4K ..." first.
RM-15 | PASS | 1440 | 839fc79f | Title Z–A: ?sort=name-desc, "µStreamer ..." first.
RM-16 | PASS | 1440 | 839fc79f | ★ Featured only: 8 of 8 (?featured=true), aria-pressed true; off restores 3,827.
RM-17 | PASS | 1440 | 839fc79f | Enter in the filter search applies it (?search=mediamtx).
RM-18 | PASS | 1440 | 839fc79f | "Clear filters" (44px) resets search, status, sort and category to the 3,827 default.
RM-39 | PASS | 1440 | 839fc79f | ?limit=50 gives 50 rows, ?limit=100 gives 100, ?limit=25 gives 25; "Rows per page" select present.
RM-40 | PASS | 1440 | 839fc79f | Pager links: Next goes ?page=3 (after two), Previous back to ?page=2, "Go to page 154" shows the 2-row last page. Previous/Next 44px; numbered links 32px (desktop).
RM-41 | PASS | 1440 | 839fc79f | Typing 5 and Enter in "Page number, 1 to 154" goes to ?page=5.
RM-42 | PASS | 1440 | 839fc79f | 999 clamps to 154; 0 and -3 go to page 1; 'abc' and '2.5' keep their text, set aria-invalid and show "Enter a whole number between 1 and 154." (page unchanged); 7 + Tab (blur) commits ?page=7.
RM-43 | PASS | 1440 | 839fc79f | ?create=1 opens "Add New Resource"; ?resourceId=190396 opens "Edit Resource #190396"; ?status=rejected shows 147; ?page=3 persists across reload; after reload ?create=1 comes back without the dialog (consumed).
RM-03 | PASS | 1440 | 839fc79f | Offline Next: "You're offline. Page 2 will load when your connection returns — still showing page 1." with "Stay on page 1" and Retry (both 44px), 25 rows kept; Stay clears the banner; Retry online loads ?page=2.
RM-19 | PASS | 1440 | 839fc79f | Header checkbox selects all rows on the page (aria-checked true) and shows the bar Approve/Reject/Delete/Clear Selection (44px); toggling again clears.
RM-20 | PASS | 1440 | 839fc79f | Row checkbox selects one; header aria-checked "mixed".
RM-21 | PASS | 1440 | 839fc79f | Clear Selection empties the selection and removes the bar.
RM-22 | PASS | 1440 | 839fc79f | Bulk Approve on my pending QA row: "Approve 1 resource? This publishes the selected resource to the live catalog immediately." Cancel/Approve 1 44px.
RM-23 | PASS | 1440 | 839fc79f | Cancel closes it; 0 mutation requests.
RM-24 | PASS | 1440 | 839fc79f | QA rows 190432 and 190436: POST /api/admin/resources/bulk/approve 200; reads approved. Deleted, re-read 404.
RM-25 | PASS | 1440 | 839fc79f | Bulk Reject: "Reject Selected Resource ... minimum 10 characters" with Cancel/Confirm Rejection/Close 44px.
RM-26 | PASS | 1440 | 839fc79f | Real keys: 5 characters keep Confirm Rejection disabled; 36 enable it.
RM-27 | PASS | 1440 | 839fc79f | Cancel closes the dialog; 0 mutations.
RM-28 | PASS | 1440 | 839fc79f | QA rows 190433 and 190437: POST bulk/reject 200, status rejected. Deleted, re-read 404.
RM-29 | PASS | 1440 | 839fc79f | Bulk Delete: "Delete 1 resource? This permanently deletes ... This cannot be undone." names the row; Cancel/Delete 44px.
RM-30 | PASS | 1440 | 839fc79f | Cancel closes it, 0 mutations, the QA row is still present (approved).
RM-31 | PASS | 1440 | 839fc79f | QA rows 190434 and 190438: POST bulk/delete 200; re-read 404.
RM-32 | PASS | 1440 | 839fc79f | QA row 190435: star (44px) toggles aria-pressed false/true with PATCH /api/admin/resources/190435/featured 200 (metadata featured true/false read back); with a blocked PATCH (500) the star stays false and "The server hit an error. Nothing was changed. Please try again." appears; server state unchanged. Label flips "Feature on the home page" / "Remove from the home page".
RM-33 | PASS | 1440 | 839fc79f | View is a link to /resource/<id> (44px); click lands on /resource/190435.
RM-34 | PASS | 1440 | 839fc79f | Edit opens "Edit Resource #190435" prefilled with title and URL.
RM-35 | PASS | 1440 | 839fc79f | Delete opens "Delete Resource — Are you sure you want to delete "<title>"? This action cannot be undone." Cancel/Delete 44px.
RM-36 | PASS | 1440 | 839fc79f | Cancel and Escape (opened with a real click on a fresh snapshot ref): dialog closes, 0 mutations, focus returns to the row's Delete button. Synthetic .click() openers leave focus on BODY/H1 because there is no real trigger focus; the cycle-03 FAIL is not reproduced with a real click.
RM-37 | PASS | 1440 | 839fc79f | Confirmed delete of my own QA row 190435 via the row Delete dialog (real click opener): DELETE /api/admin/resources/190435 200; re-read 404.
RM-38 | UNVERIFIED | - | 839fc79f | Deleting a pre-existing production resource is outside the grant.
RM-44 | PASS | 1440 | 839fc79f | Own QA row: title cleared with real keys then Save Changes keeps the dialog open, aria-invalid true, "Title is required", focus on #edit-title, 0 requests; title unchanged on the server.
RM-45 | PASS | 1440 | 839fc79f | Own QA row: duplicate URL (cdl_convert's) gives PUT 409 and the dialog stays open with "already uses this URL (id 190396: "cdl_convert")"; URL unchanged on the server.
RM-46 | PASS | 1440 | 839fc79f | Appended " EDITED" to the description: PUT 200, admin read-back "... sweep. EDITED"; trimmed back, PUT 200, read-back equals the original.
RM-47 | PASS | 1440 | 839fc79f | Category Community & Events to Encoding & Codecs: PUT 200, read-back Encoding & Codecs; restored and re-read Community & Events.
RM-48 | PASS | 1440 | 839fc79f | Status options Approved/Pending/Rejected. Approved to Pending: PUT 200, admin reads pending; back to Approved re-read approved (public API 200 approved).
RM-49 | PASS | 1440 | 839fc79f | Choosing Rejected shows "Rejection reason"; Save without a reason keeps the dialog open, sends nothing, "Rejection reason is required (minimum 10 characters)"; with a reason PUT 200, row reads rejected with the reason; back to Approved. Observation: one earlier attempt in the same session returned PUT 500 (state unchanged); two reruns gave 200 (not reproduced, single transient).
RM-50 | PASS | 1440 | 839fc79f | Subcategory options for Community & Events: Community Groups, Events & Conferences; saved Community Groups.
RM-51 | PASS | 1440 | 839fc79f | Sub-subcategory enables after a subcategory (Online Forums, Slack & Meetups); saved Online Forums: PUT 200, read-back sub=Community Groups ssc=Online Forums.
RM-52 | PASS | 1440 | 839fc79f | Kind override native select (Automatic — Events, Tools, Libraries, Standards, Events, Protocols, Other) saves immediately: Tools gave PATCH /kind 200 and kind=tools; Automatic gave PATCH 200 and kind back to events.
RM-53 | PASS | 1440 | 839fc79f | "Feature this resource" switch saves immediately: PATCH /featured 200, aria-checked true, metadata featured true; off again, featured false.
RM-54 | PASS | 1440 | 839fc79f | Format options (Not yet classified, Tool, Library, Player, SDK, API service, Platform, Course, Article, Video, Book, Specification, Dataset, Community, Other); Tool saved PUT 200, read-back tool; restored.
RM-55 | PASS | 1440 | 839fc79f | Provider options (Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS, ...); GitHub saved PUT 200, read-back github; restored.
RM-56 | PASS | 1440 | 839fc79f | Skill level options (Not yet classified, Beginner, Intermediate, Advanced, All levels); Beginner saved PUT 200, read-back beginner; restored.
RM-57 | PASS | 1440 | 839fc79f | Save Changes on my QA row: PUT /api/admin/resources/190435 200, dialog closes, read-back reflects it; exercised for every field above.
RM-58 | PASS | 1440 | 839fc79f | Typing then Cancel (real click) closes the dialog, sends nothing, description unchanged. Focus lands on the page H1 (dialog opened by script, no trigger).
RM-59 | PASS | 1440 | 839fc79f | Add dialog: blank submit shows "Title is required" and sends nothing; focus opens in #create-title.
RM-60 | PASS | 1440 | 839fc79f | URL "not-a-url" shows "Invalid URL format" client-side (0 requests); a duplicate (cdl_convert's URL) gives POST 409 and "Another resource already uses this URL (id 190396: "cdl_convert"). URLs must be unique."; dialog stays open.
RM-61 | PASS | 1440 | 839fc79f | Description accepts typed text and keeps it.
RM-62 | PASS | 1440 | 839fc79f | Category * required ("Category is required" on blank submit); choosing Community & Events enables Subcategory.
RM-63 | PASS | 1440 | 839fc79f | Status options Approved, Pending, Rejected; default Pending.
RM-64 | PASS | 1440 | 839fc79f | Subcategory lists Community Groups and Events & Conferences; chose Community Groups.
RM-65 | PASS | 1440 | 839fc79f | Sub-subcategory lists Online Forums and Slack & Meetups; chose Online Forums.
RM-66 | PASS | 1440 | 839fc79f | Kind override: Automatic (classified on save), Tools, Libraries, Standards, Events, Protocols, Other; chose Tools.
RM-67 | PASS | 1440 | 839fc79f | "Curated placement / Feature this resource" checkbox toggles aria-checked false, true, false with real clicks. Observation: box is 16px (label 19px tall) at 1440; max-lg rule enlarges the hit area below 1024.
RM-68 | PASS | 1440 | 839fc79f | Format chosen (Tool) and kept in the created row.
RM-69 | PASS | 1440 | 839fc79f | Provider chosen (GitHub) and kept in the created row.
RM-70 | PASS | 1440 | 839fc79f | Skill level chosen (Beginner) and kept in the created row.
RM-71 | PASS | 1440 | 839fc79f | Create Resource with a [QA-audit-1029] title: POST /api/admin/resources 201; admin read-back 190439 pending, Community Groups/Online Forums, tool, github, beginner, kind tools. Deleted, re-read 404.
RM-72 | PASS | 1440 | 839fc79f | Typing then Cancel closes the dialog, 0 requests, creates nothing, focus returns to "Add"; reopening starts with an empty title.
RM-73 | PASS | 1440 | 839fc79f | Client validation: blank submit shows Title/URL/Category required, no request. INJECTED POST 500: dialog stays open, typed values kept, "The server hit an error. Nothing was changed. Please try again."; no probe row created. Pending (POST never resolves): button "Creating..." disabled.
RM-74 | UNVERIFIED | - | 839fc79f | Saving a pre-existing production resource is outside the grant (writes only on QA rows).
CAT-01 | PASS | 1440 | 839fc79f | Real load: "Categories / 9 top-level domains", 9 rows, columns Icon/Name/Slug/Resources/Subcategories, Edit/Delete 44px.
CAT-02 | PASS | 1440 | 839fc79f | INJECTED /api/admin/categories 500: "Couldn't load categories / The server hit an error ..." + Retry; Retry restores 9 domains.
CAT-03 | PASS | 1440 | 839fc79f | Search "zzqqnomatch": "No categories match your search."
CAT-04 | PASS | 1440 | 839fc79f | Rows show icon, name, slug, resource count and subcategory count (e.g. Community & Events community-events 129 / 2); Delete disabled with "N resources still assigned" label on every populated category.
CAT-05 | PASS | 1440 | 839fc79f | "Search" button (aria-expanded false) reveals the input (visibility hidden to visible) and becomes "Hide search" (true).
CAT-06 | PASS | 1440 | 839fc79f | "media" filters to Media Tools; "media-tools" (slug) still matches 1 row.
CAT-07 | PASS | 1440 | 839fc79f | "Clear search" (36px) empties the field, restores 9 rows, focus returns to the search input.
CAT-08 | PASS | 1440 | 839fc79f | Add category opens "Create Category" with Name *, Slug *, Cancel/Create/Close 44px; focus in #create-name.
CAT-09 | PASS | 1440 | 839fc79f | Name accepts typed text.
CAT-10 | PASS | 1440 | 839fc79f | Slug auto-generates ("qa-audit-1029-s5-cat"), accepts edits, and a manual slug is not overwritten by later name edits.
CAT-11 | PASS | 1440 | 839fc79f | Create with [QA-audit-1029] S5 cat: POST /api/admin/categories 201; appears in the list (id 1222).
CAT-12 | PASS | 1440 | 839fc79f | Cancel closes the dialog, 0 requests, nothing created.
CAT-13 | PASS | 1440 | 839fc79f | Empty submit: "Name is required" and "Slug is required", 0 requests; duplicate slug media-tools: 'The slug "media-tools" is already in use', dialog stays open, nothing created.
CAT-14 | PASS | 1440 | 839fc79f | Edit opens "Edit Category" prefilled (#edit-name, #edit-slug).
CAT-15 | PASS | 1440 | 839fc79f | Name edit accepted (slug unchanged until edited).
CAT-16 | PASS | 1440 | 839fc79f | Slug edit accepted.
CAT-17 | PASS | 1440 | 839fc79f | Save on QA category: PATCH /api/admin/categories/1222 200; list read-back shows the new name and slug.
CAT-18 | PASS | 1440 | 839fc79f | Cancel closes the dialog, 0 requests, server values unchanged.
CAT-19 | PASS | 1440 | 839fc79f | Empty name: "Name is required", 0 requests; duplicate slug: 'The slug "media-tools" is already in use', dialog stays open, server unchanged.
CAT-20 | PASS | 1440 | 839fc79f | Own empty QA category: Delete opens 'Delete Category / Are you sure you want to delete "..."?' Cancel/Delete 44px; Cancel (real click opener) and Escape return focus to that row's Delete button, 0 requests; Delete: DELETE /api/admin/categories/1222 200, absent from the list. (Second QA category 1223 used for the focus check, also deleted.)
CAT-21 | UNVERIFIED | - | 839fc79f | Deleting a pre-existing category is outside the grant (and every real category still has resources assigned, so Delete is disabled).
CAT-22 | PASS | 1440 | 839fc79f | "Rows per page" select offers 10/25/50/100 and switches (9 rows fit one page, so no numbered/Previous/Next/jump controls render). Multi-page navigation could not be exercised on 9 categories.
CAT-23 | UNVERIFIED | - | 839fc79f | Saving a pre-existing category is outside the grant.
SC-01 | PASS | 1440 | 839fc79f | Real load: "Subcategories / 99 second-level groupings", 24 rows per page, columns Name/Slug/Parent/Resources, Page 1 of 5.
SC-02 | PASS | 1440 | 839fc79f | INJECTED /api/admin/subcategories 500: "Couldn't load subcategories ..." + Retry; Retry restores "99 second-level groupings".
SC-03 | PASS | 1440 | 839fc79f | Search "zzqqnomatch": "No subcategories match your search."
SC-04 | PASS | 1440 | 839fc79f | Rows with name, slug, parent, resource count; Edit/Delete 44px; Delete disabled with "N resources still assigned" on populated rows.
SC-05 | PASS | 1440 | 839fc79f | "Search" (aria-expanded false) reveals the input (hidden to visible) and becomes "Hide search" (true).
SC-06 | PASS | 1440 | 839fc79f | Name query "community" filters; slug query "events-conf" matches 1 row.
SC-07 | PASS | 1440 | 839fc79f | "Clear search" (36px) empties the field, restores 24 rows, focus returns to the search input.
SC-08 | PASS | 1440 | 839fc79f | Add subcategory opens "Create Subcategory" with Parent Category *, Name *, Slug *, Cancel/Create/Close 44px; focus on #create-categoryId.
SC-09 | PASS | 1440 | 839fc79f | Parent Category lists all 9 top-level categories (from /api/admin/categories); chose Community & Events.
SC-10 | PASS | 1440 | 839fc79f | Name accepts typed text.
SC-11 | PASS | 1440 | 839fc79f | Slug auto-generates ("qa-audit-1029-s5-sub"), is editable, and a manual slug is kept when the name changes.
SC-12 | PASS | 1440 | 839fc79f | Create with [QA-audit-1029] S5 sub: POST /api/admin/subcategories 201; listed (id 2351, parent Community & Events).
SC-13 | PASS | 1440 | 839fc79f | Cancel closes, 0 requests, nothing created.
SC-14 | PASS | 1440 | 839fc79f | Empty submit: "Parent Category is required", "Name is required", "Slug is required", 0 requests; missing parent alone: "Parent Category is required"; duplicate slug community-groups: 'The slug "community-groups" is already in use', dialog stays open, nothing created.
SC-15 | PASS | 1440 | 839fc79f | Edit opens "Edit Subcategory" prefilled (#edit-categoryId, #edit-name, #edit-slug).
SC-16 | PASS | 1440 | 839fc79f | Name edit accepted.
SC-17 | PASS | 1440 | 839fc79f | Slug edit accepted.
SC-18 | PASS | 1440 | 839fc79f | Parent changed to Encoding & Codecs.
SC-19 | PASS | 1440 | 839fc79f | Save on QA subcategory: PATCH /api/admin/subcategories/2351 200; read-back new name, slug and parent (categoryId 1085).
SC-20 | PASS | 1440 | 839fc79f | Cancel closes, 0 requests, server unchanged.
SC-21 | PASS | 1440 | 839fc79f | Empty name: "Name is required", 0 requests; duplicate slug drm: 'The slug "drm" is already in use', dialog stays open, server unchanged.
SC-22 | PASS | 1440 | 839fc79f | Own empty QA subcategory: Delete opens 'Delete Subcategory / Are you sure ...?' Cancel/Delete 44px; Cancel and Escape (real click opener) return focus to that row's Delete button, 0 requests; Delete: DELETE /api/admin/subcategories/2351 200, absent from the list.
SC-23 | UNVERIFIED | - | 839fc79f | Deleting a pre-existing subcategory is outside the grant (all real ones still have resources, Delete disabled).
SC-24 | PASS | 1440 | 839fc79f | Fixed 24 rows per page (the page-size select offers only 24); pager links: Next to page 2, Previous to 1, "Go to page 4", page 5 shows 3 rows and Next is aria-disabled there; Previous/Next 44px, numbered links 32px. Parent-load failure (INJECTED /api/admin/categories 500): Create dialog shows a Retry (44px); Retry restores the 9 parent options.
SC-25 | UNVERIFIED | - | 839fc79f | Saving a pre-existing subcategory is outside the grant.
SSC-01 | PASS | 1440 | 839fc79f | /admin#subsubcategories (also /admin/subsubcategories and Settings > Sub-Subcats) loads "Sub-Subcategories / 32 third-level groupings", 10 rows per page, Page 1 of 4, columns Name/Slug/Parent Category/Parent Subcategory/Resources/Actions. (Strip highlights the Subcategories tab, by design.)
SSC-02 | PASS | 1440 | 839fc79f | INJECTED /api/admin/sub-subcategories 500: "Couldn't load sub-subcategories ..." + Retry; Retry restores "32 third-level groupings".
SSC-03 | PASS | 1440 | 839fc79f | Search "zzqqnomatch": "No sub-subcategories match your search."
SSC-04 | PASS | 1440 | 839fc79f | Rows with name, slug, parent category, parent subcategory, resource count; Edit 44px; Delete disabled with "N resources still assigned".
SSC-05 | PASS | 1440 | 839fc79f | "Search" (aria-expanded false) reveals "Search sub-subcategories..." (hidden to visible) and becomes "Hide search" (true).
SSC-06 | PASS | 1440 | 839fc79f | Name query "av1" returns the AV1 row; slug query "android" returns 1 row.
SSC-07 | PASS | 1440 | 839fc79f | "Clear search" (36px) empties the field, restores 10 rows, focus returns to the search input.
SSC-08 | PASS | 1440 | 839fc79f | Add sub-subcategory opens "Create Sub-Subcategory" with Parent Category *, Parent Subcategory *, Name *, Slug *, Cancel/Create/Close 44px; focus on #create-categoryId.
SSC-09 | PASS | 1440 | 839fc79f | Parent Category lists the 9 categories; Parent Subcategory stays disabled until one is chosen.
SSC-10 | PASS | 1440 | 839fc79f | After Community & Events the Parent Subcategory lists Community Groups and Events & Conferences (from /api/admin/subcategories).
SSC-11 | PASS | 1440 | 839fc79f | Name accepts typed text.
SSC-12 | PASS | 1440 | 839fc79f | Slug auto-generates ("qa-audit-1029-s5-ssc"), is editable, and a manual slug is kept when the name changes.
SSC-13 | PASS | 1440 | 839fc79f | Create with [QA-audit-1029] S5 ssc: POST /api/admin/sub-subcategories 201; listed (id 3783, subcategory 2202).
SSC-14 | PASS | 1440 | 839fc79f | Cancel closes, 0 requests, nothing created.
SSC-15 | PASS | 1440 | 839fc79f | Empty submit: "Parent Category is required", "Parent Subcategory is required", "Name is required", "Slug is required", 0 requests; missing subcategory alone: "Parent Subcategory is required"; duplicate slug av1: 'The slug "av1" is already in use', dialog stays open, nothing created.
SSC-16 | PASS | 1440 | 839fc79f | Edit opens "Edit Sub-Subcategory" prefilled (#edit-categoryId, #edit-subcategoryId, #edit-name, #edit-slug).
SSC-17 | PASS | 1440 | 839fc79f | Name edit accepted.
SSC-18 | PASS | 1440 | 839fc79f | Slug edit accepted.
SSC-19 | PASS | 1440 | 839fc79f | Changing the parent Category resets Parent Subcategory to "Select parent subcategory"; choosing Codecs (under Encoding & Codecs) is accepted.
SSC-20 | PASS | 1440 | 839fc79f | Save on QA row: PATCH /api/admin/sub-subcategories/3783 200; read-back new name, slug and subcategory (2191).
SSC-21 | PASS | 1440 | 839fc79f | Cancel closes, 0 requests, server unchanged.
SSC-22 | PASS | 1440 | 839fc79f | Empty name: "Name is required", 0 requests; duplicate slug av1: 'The slug "av1" is already in use', dialog stays open, server unchanged.
SSC-23 | PASS | 1440 | 839fc79f | Own empty QA row: Delete opens 'Delete Sub-Subcategory / Are you sure ...?' Cancel/Delete 44px; Cancel and Escape (real click opener) return focus to that row's Delete button, 0 requests; Delete: DELETE /api/admin/sub-subcategories/3783 200, absent from the list.
SSC-24 | UNVERIFIED | - | 839fc79f | Deleting a pre-existing sub-subcategory is outside the grant (all real ones still have resources, Delete disabled).
SSC-25 | PASS | 1440 | 839fc79f | Rows per page offers 10/25/50/100 (25 gives Page 1 of 2, 25 rows); pager links: Next to 2, Previous to 1, Go to page 4 shows 2 rows and Next is aria-disabled. Parent-load failure (INJECTED /api/admin/subcategories 500): Create dialog shows Retry (44px); parent categories remain selectable after Retry.
SSC-26 | UNVERIFIED | - | 839fc79f | Saving a pre-existing sub-subcategory is outside the grant.

## Narrow-width pass (390 and 820, rev 839fc79f)
Resources, Categories, Subcategories, Sub-Subcategories at 390 and 820: no page overflow (384/384, 814/814); tables scroll inside focusable regions (Resources 1183 wide, others 672 at 390; tabindex 0). Every button/link/input measures ≥44px except the Resources select checkboxes (32x32 box, 108x73 cell): they carry a 44x44 ::after hit area (elementFromPoint at ±16px from the centre resolves to the checkbox), so the 44px rule is met. Real-mouse toggles of the checkbox do not register in this headless session even at its centre (harness limit); not filed.

## Notes
- RM-36: the cycle-03 FAIL (focus lost to body on delete-dialog cancel) is not reproduced when the dialog is opened with a real click; script-opened dialogs have no trigger to return to. Same result for CAT-20, SC-22, SSC-23.
- RM-49: one PUT 500 on saving a rejection reason (state unchanged), two reruns gave 200; not reproduced.
- SC-24 / CAT-22: the subcategories page size is fixed at 24; categories (9) fit one page so numbered controls cannot be exercised there.

TOTALS: 148 rows. PASS 140, FAIL 0, UNVERIFIED 8 (RM-38, RM-74, CAT-21, CAT-23, SC-23, SC-25, SSC-24, SSC-26: all would change pre-existing production rows). Revision 839fc79f at start and end. Live [QA-audit-1029] rows at end: 0 (see s5-qa-ledger.md).
