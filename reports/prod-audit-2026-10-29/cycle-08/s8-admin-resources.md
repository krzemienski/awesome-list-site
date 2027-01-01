# S2-4 admin resources, categories, subcategories, sub-subcategories (cycle 08)
Revision: 3e7c640ff20d05e1fedb378774a59f59f4d66d44 (read from /api/version at start; re-read before each batch)
Method: agent-browser, owner session (value from /tmp/s8-cookie in a private file), endpoint-scoped fetch injection, QA rows titled [QA-audit-1029] only for writes (ledger s8-qa-ledger.md). Every row re-driven on this revision.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (RM read-only and dialog rows; no write confirmed yet)
RM-01 | PASS | 1440,820,390 | 3e7c640f | real /admin#resources: "Resources (25 of 3,827) — ★ 8 featured on the home page", 25 rows, columns ID/TITLE/CATEGORY/STATUS/TAGS/FEATURED/actions, GET /api/admin/resources?page=1&limit=25&status=approved
RM-02 | PASS | 1440 | 3e7c640f | INJECTED 500 on the list: "Couldn't load resources … retry to load it again." + Retry 44px; wrapper off, Retry restores 25 rows
RM-03 | PASS | 1440 | 3e7c640f | INJECTED rejected fetch for page 2 (paginator opens only after "Show filters and tools"; links "Previous 1 2 … 154 Next"): stays on "Page 1 of 154" with "Couldn't load resources — Could not reach the server… Showing the last loaded results." + Retry 44px; Retry with the wrapper off loads Page 2 of 154. No "Stay on page N" control was shown in this state
RM-04 | PASS | 1440 | 3e7c640f | INJECTED {resources:[],total:0}: "Resources (0 of 0) — ★ 0 featured", "No resources yet.", "0 resources"
RM-05 | PASS | 1440 | 3e7c640f | real search "zzzqq-nomatch-xyz": "No resources match "zzzqq-nomatch-xyz". Clear filters" with the inline Clear filters 24px at 1440; click restores 25 rows
RM-06 | PASS | 1440,820,390 | 3e7c640f | populated rows with ID, title, category, status chip, tags "+3", featured star (44px), View/Edit/Delete 44px; row checkboxes 32px but the cell makes a 44px hit span (elementFromPoint probe) at all widths; no page overflow at 820/390 (-6); only shared breadcrumb Home 39x24 is under the floor
RM-07 | PASS | 1440 | 3e7c640f | header "Search…" (44px) real keys "libsvtav1": request ?search=libsvtav1&status=approved → 1 row
RM-08 | PASS | 1440 | 3e7c640f | "Show filters and tools" 44px: aria-expanded false→true, label "Hide filters and tools"; reveals search, category, status, sort, rows-per-page, page-number controls (44px each)
RM-09 | PASS | 1440 | 3e7c640f | filters search "mediamtx": request ?search=mediamtx&status=approved → 10 rows
RM-10 | PASS | 1440 | 3e7c640f | category select lists All Categories + 9 categories (44px each); choosing Media Tools: ?category=Media+Tools, "Resources (25 of 705)", all rows Media Tools; All Categories restores (25 of 3,827)
RM-11 | PASS | 1440 | 3e7c640f | status select All Status/Approved/Pending/Rejected/Withdrawn: Pending → 18 PENDING rows, Rejected → "25 of 147" REJECTED, Withdrawn → WITHDRAWN rows, All Status mixes statuses, Approved default
RM-12 | PASS | 1440 | 3e7c640f | "Newest first": ?sort=newest, first rows cdl_convert, PyTorchVideoCompression, MediaMTX — (matches the default)
RM-13 | PASS | 1440 | 3e7c640f | "Oldest first": ?sort=oldest, first rows MPEG Standards Documentation, Versatile Video Coding…, Publicly Available MPEG S…
RM-14 | PASS | 1440 | 3e7c640f | "Title A–Z": ?sort=name-asc, first rows 100-4K (BVI-1004K) Test S…, 100ms: RTMP vs WebRTC…, 151st MPEG Meeting Report
RM-15 | PASS | 1440 | 3e7c640f | "Title Z–A": ?sort=name-desc, first rows µStreamer (ustreamer), µPlayer: Lightweight…, µPlayer
RM-16 | PASS | 1440 | 3e7c640f | "★ Featured only" 44px: aria-pressed false→true, request ...&featured=true, "Resources (8 of 8)"; second click restores
RM-17 | PASS | 1440 | 3e7c640f | Enter in the filter search refetches with ?search=mediamtx&status=approved (the Search submit button is in the filters panel)
RM-18 | PASS | 1440 | 3e7c640f | "Clear filters" (44px): input emptied, 25 rows back
RM-19 | PASS | 1440,820,390 | 3e7c640f | header "Select all resources on this page" (32x32 in a 108x57 cell, 44px hit span): all 25 row boxes + header → 26 checked, selection bar with Approve/Reject/Delete/Clear Selection; partial selection shows header "mixed"
RM-20 | PASS | 1440 | 3e7c640f | row checkbox toggles aria-checked true; header becomes "mixed"
RM-21 | PASS | 1440 | 3e7c640f | "Clear Selection" (44px) unchecks every row
RM-22 | PASS | 1440 | 3e7c640f | bar "Approve" 44px opens "Approve 1 resource? This publishes the selected resource to the live catalog immediately. You can still edit or remove it afterwards." Cancel/Approve 1 44px
RM-23 | PASS | 1440 | 3e7c640f | Cancel closes, focus returns to Approve, no write (wrapper-blocked mutations = [])
RM-25 | PASS | 1440 | 3e7c640f | bar "Reject" opens "Reject Selected Resource — reject 1 resource… reason (minimum 10 characters)" with "0/10 characters minimum", Cancel/Confirm Rejection/Close 44px
RM-26 | PASS | 1440 | 3e7c640f | typed "ab": Confirm Rejection disabled; after a valid reason it is enabled
RM-27 | PASS | 1440 | 3e7c640f | Cancel closes, focus returns to Reject, no write
RM-29 | PASS | 1440 | 3e7c640f | bar "Delete" opens "Delete 1 resource? This permanently deletes the selected resource from the catalog, including any bookmarks, favorites, and journey references pointing at it. This cannot be undone." naming cdl_convert; Cancel/Delete 44px
RM-30 | PASS | 1440 | 3e7c640f | Cancel closes, no write, focus returns to the bar Delete button
RM-33 | PASS | 1440 | 3e7c640f | "View cdl_convert" (44px link) → /resource/190396, h1 "cdl_convert"
RM-34 | PASS | 1440 | 3e7c640f | "Edit cdl_convert" opens "Edit Resource #190396" with edit-title/url/description/category/status/subcategory/subsubcategory/featured/format/provider/skill-level; fields 44px (description 96px, the featured switch 24px)
RM-35 | PASS | 1440 | 3e7c640f | row Delete opens "Delete Resource — Are you sure you want to delete "cdl_convert"? This action cannot be undone." Cancel/Delete 44px
RM-36 | PASS | 1440 | 3e7c640f | Cancel closes, no DELETE sent, focus returns to "Delete cdl_convert"
RM-38 | UNVERIFIED | - | 3e7c640f | deleting a pre-existing production resource is destructive on real data; held (dialog and cancel driven in RM-35/36)
RM-39 | PASS | 1440 | 3e7c640f | "25 / page" select lists 25/50/100: 50 → limit=50 and 50 rows, 100 → limit=100 and 100 rows, back to 25
RM-40 | PASS | 1440 | 3e7c640f | paginator "Previous 1 2 … 154 Next" (44px; current-page link 32px): Next → page=2, Previous → page=1; "Showing 1 - 25 of 3,827 resources / Page 1 of 154"
RM-41 | PASS | 1440 | 3e7c640f | "Page number, 1 to 154" input: 7 + Enter → ?page=7
RM-42 | PASS | 1440 | 3e7c640f | typing 9 then blurring commits page=9; 0 clamps to page 1; 9999 clamps to page 154; "abc" is flagged aria-invalid with "Enter a whole number between 1 and 154."
RM-43 | PASS | 1440 | 3e7c640f | ?create=1 opens "Add New Resource" (kept after reload); ?resourceId=190396 opens "Edit Resource #190396" (kept after reload); ?status=rejected shows "25 of 147" REJECTED rows (kept); ?page=3 shows page 3 (kept after reload)

## Batch 2 (RM write rows and dialogs). QA rows [QA-audit-1029] S8 rm1..rm4 (190454..190457) created for these rows and deleted afterwards (ledger). 190455 was approved (public) for under a minute for RM-24 and deleted at once; GET /api/resources/190455 returned 404
RM-24 | PASS | 1440 | 3e7c640f | QA row 190455 only: bar Approve → "Approve 1" → POST /api/admin/resources/bulk/approve {"ids":[190455]} → 200, toast "Resources Approved Successfully approved 1 resource(s)."
RM-28 | PASS | 1440 | 3e7c640f | QA row 190456 only: bar Reject + reason → POST /api/admin/resources/bulk/reject {"ids":[190456],"reason":…} → 200, toast "Resources Rejected Successfully rejected 1 resource(s)."
RM-31 | PASS | 1440 | 3e7c640f | QA rows 190455+190456 only: bar Delete → "Delete 2 resources?" → POST /api/admin/resources/bulk/delete {"ids":[190455,190456]} → 200; both return 404 afterwards
RM-32 | PASS | 1440 | 3e7c640f | star (44px, aria-label "Feature on the home page: …") on QA row 190455: PATCH /api/admin/resources/190455/featured {"featured":true} → 200, aria-pressed true, second click turns it off; INJECTED 500 on a QA row whose star was on ("Remove from the home page: …"): aria-pressed stays true and "The server hit an error. Nothing was changed. Please try again."
RM-37 | PASS | 1440 | 3e7c640f | QA row 190457: row Delete → "Delete Resource" → DELETE /api/admin/resources/190457 → 200, row leaves the list, toast "Resource Deleted The resource has been permanently deleted."
RM-44 | PASS | 1440 | 3e7c640f | Edit Resource #190454 (QA): blank Title → "Title is required", no request; new title takes real keys
RM-45 | PASS | 1440 | 3e7c640f | URL of the QA row set to an existing real resource's URL: PUT /api/admin/resources/190454 → 409, inline "Another resource already uses this URL (id 190396: "cdl_convert"…". The real row was not touched
RM-46 | PASS | 1440 | 3e7c640f | #edit-description (96px) takes real keys; saved text appears in the PUT body
RM-47 | PASS | 1440 | 3e7c640f | category select lists nine categories; choosing Media Tools resets subcategory to "Select subcategory"
RM-48 | PASS | 1440 | 3e7c640f | status select Approved/Pending/Rejected; choosing Rejected reveals the reason field
RM-49 | PASS | 1440 | 3e7c640f | "Rejection reason * (shown to the contributor)" (#edit-rejection-reason); Save Changes with it empty: "Rejection reason is required (minimum 10 characters)", no request
RM-50 | PASS | 1440 | 3e7c640f | subcategory select lists the category's subcategories (e.g. "Color Grading & Correction Tools" under Media Tools); choosing it enables sub-subcategory
RM-51 | PASS | 1440 | 3e7c640f | sub-subcategory select is disabled until a subcategory is chosen; with the subcategory Codecs (Encoding & Codecs) the Add dialog lists AV1, HEVC, VP9 and lets me choose AV1
RM-52 | PASS | 1440 | 3e7c640f | Kind override options Automatic/Tools/Libraries/Standards/Events/Protocols/Other; chose Libraries on the QA row; after Save the admin API returns kind "libraries" for 190454
RM-53 | PASS | 1440 | 3e7c640f | "Curated placement" switch 44x24 in the Edit dialog (aria-checked false→true) sends PATCH /api/admin/resources/190454/featured {"featured":true} → 200 at the time of Save; admin API then shows metadata.featured true
RM-54 | PASS | 1440 | 3e7c640f | Format select ("Not yet classified, Tool, Library, Player, SDK, API service…"); Library saved as resourceFormat "library"
RM-55 | PASS | 1440 | 3e7c640f | Provider select ("Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS…"); GitHub saved as provider "github"
RM-56 | PASS | 1440 | 3e7c640f | Skill level select (Not yet classified, Beginner, Intermediate, Advanced, All levels); Intermediate saved as skillLevel "intermediate"
RM-57 | PASS | 1440 | 3e7c640f | Save Changes on the QA row: PUT /api/admin/resources/190454 {...} → 200, toast "Resource updated Changes to "…" were saved.", dialog closes
RM-58 | PASS | 1440 | 3e7c640f | Cancel on a real row's Edit dialog closes it, focus returns to "Edit cdl_convert", no request
RM-59 | PASS | 1440 | 3e7c640f | Add New Resource: Title input 44px, real keys; empty submit → "Title is required"
RM-60 | PASS | 1440 | 3e7c640f | URL input; empty → "URL is required"; an existing real URL → POST /api/admin/resources → 409 with "Another resource already uses this URL…", dialog stays open (no row created)
RM-61 | PASS | 1440 | 3e7c640f | Description textarea 96px takes real keys and is sent in the POST body
RM-62 | PASS | 1440 | 3e7c640f | Category * select lists nine categories; submitting without one shows "Category is required"
RM-63 | PASS | 1440 | 3e7c640f | Status select Approved/Pending/Rejected (default Pending)
RM-64 | PASS | 1440 | 3e7c640f | Subcategory select disabled ("Select category first") until a category is chosen, then lists that category's subcategories ("API Libraries & SDKs" under General Tools…)
RM-65 | PASS | 1440 | 3e7c640f | Sub-subcategory select disabled ("Select subcategory first") until a subcategory is chosen
RM-66 | PASS | 1440 | 3e7c640f | Kind override options Automatic (classified on save), Tools, Libraries, Standards, Events, Protocols, Other
RM-67 | PASS | 1440 | 3e7c640f | "Feature this resource" checkbox 16x16 inside a 303x49 label (per ruling the label is the hit area); real click toggles aria-checked true/false
RM-68 | PASS | 1440 | 3e7c640f | Format select lists Not yet classified, Tool, Library, Player, SDK, API service…
RM-69 | PASS | 1440 | 3e7c640f | Provider select lists Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS…
RM-70 | PASS | 1440 | 3e7c640f | Skill level select lists Not yet classified, Beginner, Intermediate, Advanced, All levels
RM-71 | PASS | 1440 | 3e7c640f | "[QA-audit-1029] S8 rm1" typed (title, URL, description, category General Tools, subcategory API Libraries & SDKs): Create Resource → POST /api/admin/resources → 201, toast "Resource Created…", dialog closes, row appears as PENDING (not public)
RM-72 | PASS | 1440 | 3e7c640f | Cancel in Add closes the dialog and sends no request
RM-73 | PASS | 1440 | 3e7c640f | client validation messages (Title/URL/Category required, blank title, rejection reason minimum 10) block the request; INJECTED 500 on PUT: "The server hit an error. Nothing was changed. Please try again." with the dialog kept open; 409 duplicate-URL path seen live; the in-flight/pending button state was not captured
RM-74 | UNVERIFIED | - | 3e7c640f | saving a pre-existing production resource changes real data; held

## Batch 3 (CAT). QA taxonomy rows [QA-audit-1029] S8 cat1 (1224) / sc1 (2352) / ssc1 (3784) created for these rows and deleted bottom-up through the UI (ledger)
CAT-01 | PASS | 1440,820,390 | 3e7c640f | real /admin#categories: "Categories — 9 top-level domains", columns ICON/NAME/SLUG/RESOURCES/SUBCATEGORIES, nine rows (e.g. Media Tools media-tools 705 / 16); no overflow at 820/390; only shared breadcrumb Home 39x24 under the floor
CAT-02 | PASS | 1440 | 3e7c640f | INJECTED 500: "Couldn't load categories … retry to load it again." + Retry 44px; wrapper off, Retry loads the rows
CAT-03 | PASS | 1440 | 3e7c640f | real search "zzzqq-none": "No categories match your search."
CAT-04 | PASS | 1440 | 3e7c640f | populated rows show name, slug, resource and subcategory counts, Edit 44px; Delete is disabled with its reason in the label ("Delete Community & Events unavailable: 129 resources still assigned"; for my QA category with a child "…unavailable: 1 subcategory still assigned")
CAT-05 | PASS | 1440 | 3e7c640f | "Search" button 44px: label becomes "Hide search" on a real click (the search input element exists in both states)
CAT-06 | PASS | 1440 | 3e7c640f | typing "media" narrows to the Media Tools row
CAT-07 | PASS | 1440,820,390 | 3e7c640f | "Clear search" empties the input, nine rows return, focus stays in the search input; button 36x36 at 1440, 44x44 at 820 and 390
CAT-08 | PASS | 1440 | 3e7c640f | "Add category" 44px opens "Create Category" with #create-name and #create-slug (44px), Cancel/Create/Close 44px
CAT-09 | PASS | 1440 | 3e7c640f | name takes real keys; slug auto-fills "qa-audit-1029-s8-cat1"
CAT-10 | PASS | 1440 | 3e7c640f | slug edited by hand after auto-generation ("qa-audit-1029-s8-cat1-x")
CAT-11 | PASS | 1440 | 3e7c640f | "[QA-audit-1029] S8 cat1" Create → toast "Category created … was added.", row appears with 0 resources / 0 subcategories; admin API listed id 1224
CAT-12 | PASS | 1440 | 3e7c640f | Cancel closes with no request
CAT-13 | PASS | 1440 | 3e7c640f | empty submit: "Name is required" and "Slug is required", no request; slug "general-tools": "The slug "general-tools" is already in use", dialog stays, no request
CAT-14 | PASS | 1440 | 3e7c640f | Edit on the QA row opens "Edit Category" prefilled with edit-name and edit-slug
CAT-15 | PASS | 1440 | 3e7c640f | name edited with real keys ("… cat1 renamed")
CAT-16 | PASS | 1440 | 3e7c640f | slug edited ("qa-audit-1029-s8-cat1-r")
CAT-17 | PASS | 1440 | 3e7c640f | Save on the QA category: PATCH /api/admin/categories/1224 {"name":…,"slug":…} → 200, row shows the new name
CAT-18 | PASS | 1440 | 3e7c640f | Cancel closes, no request, focus returns to "Edit [QA…]"
CAT-19 | PASS | 1440 | 3e7c640f | empty name: "Name is required"; duplicate slug "general-tools": "The slug … is already in use"; no request for either
CAT-20 | PASS | 1440,820,390 | 3e7c640f | Delete on the QA category was disabled while it had a subcategory; after the children were deleted: "Delete Category — Are you sure…" Cancel (no write, focus back) then Delete → DELETE /api/admin/categories/1224 → 200, toast "Category deleted … was deleted."
CAT-21 | UNVERIFIED | - | 3e7c640f | deleting a pre-existing category changes real data (and the real ones are disabled while they still hold resources); held
CAT-22 | PASS | 1440,820,390 | 3e7c640f | with 9–10 real rows there is one page (only "Items per page" 10/25/50/100, 44px each); INJECTED 25 categories: "Previous 1 2 3 Next / Page 1 of 3": Next → Page 2 (first QA injected cat 10), Go to page 3 → 5 rows with Next disabled, Previous → Page 2, 25/page → 25 rows; page links 32px at 1440, 44px at 820/390; there is no page-jump input
CAT-23 | UNVERIFIED | - | 3e7c640f | saving a pre-existing category changes real data; held

## Batch 4 (SC)
SC-01 | PASS | 1440,820,390 | 3e7c640f | real /admin#subcategories: "Subcategories — 99 second-level groupings", columns NAME/SLUG/PARENT/RESOURCES, 24 rows; no overflow at 820/390 (table scroll region 672/302 at 390)
SC-02 | PASS | 1440 | 3e7c640f | INJECTED 500: "Couldn't load subcategories … retry" + Retry 44px; wrapper off, 24 rows return
SC-03 | PASS | 1440 | 3e7c640f | real search "zzzqq-none": "No subcategories match your search."
SC-04 | PASS | 1440 | 3e7c640f | rows show name, slug, parent category, resource count, Edit/Delete 44px
SC-05 | PASS | 1440 | 3e7c640f | "Search" → "Hide search" on a real click
SC-06 | PASS | 1440 | 3e7c640f | "codecs" narrows to Benchmarking & Performance Tools for Codecs, Codecs, Comparative Analysis of Codecs
SC-07 | PASS | 1440,820,390 | 3e7c640f | Clear search empties the input, 24 rows return; 36px at 1440, 44px at 820/390
SC-08 | PASS | 1440 | 3e7c640f | "Add subcategory" opens "Create Subcategory" with create-categoryId (44px), create-name, create-slug
SC-09 | PASS | 1440 | 3e7c640f | Parent Category * lists the nine categories (and my QA category while it existed); choosing it shows the name
SC-10 | PASS | 1440 | 3e7c640f | name takes real keys; slug auto-fills "qa-audit-1029-s8-sc1"
SC-11 | PASS | 1440 | 3e7c640f | slug edited by hand
SC-12 | PASS | 1440 | 3e7c640f | "[QA-audit-1029] S8 sc1" under the QA category: POST /api/admin/subcategories {"name":…,"slug":…,"categoryId":1224} → 201 (the row appeared in a filtered search, not in the first 24 rows)
SC-13 | PASS | 1440 | 3e7c640f | Cancel closes, no request
SC-14 | PASS | 1440 | 3e7c640f | empty submit: "Parent Category is required", "Name is required", "Slug is required"; duplicate slug "codecs": "The slug "codecs" is already in use"; no request
SC-15 | PASS | 1440 | 3e7c640f | Edit opens "Edit Subcategory" with edit-categoryId, edit-name, edit-slug prefilled
SC-16 | PASS | 1440 | 3e7c640f | name edit with real keys
SC-17 | PASS | 1440 | 3e7c640f | slug edit with real keys
SC-18 | PASS | 1440 | 3e7c640f | parent select lists the categories; chose General Tools in the dialog and cancelled (no change saved)
SC-19 | PASS | 1440 | 3e7c640f | Save on the QA subcategory: PATCH /api/admin/subcategories/2352 {"name":…,"slug":…,"categoryId":1224} → 200
SC-20 | PASS | 1440 | 3e7c640f | Cancel closes, no request, focus returns to "Edit [QA…]"
SC-21 | PASS | 1440 | 3e7c640f | empty name: "Name is required"; duplicate slug "codecs": "The slug … is already in use"; no request
SC-22 | PASS | 1440 | 3e7c640f | QA subcategory Delete: "Delete Subcategory — Are you sure…" Cancel (no write, focus back) then Delete → DELETE /api/admin/subcategories/2352 → 200, toast "Subcategory deleted … was deleted."
SC-23 | UNVERIFIED | - | 3e7c640f | deleting a pre-existing subcategory changes real data; held
SC-24 | PASS | 1440,820,390 | 3e7c640f | real paginator "Rows per page: 24 | Previous 1 2 3 4 5 Next | Page 1 of 5" (only the 24 size exists): Next → Page 2 starting at DRM; page links 32px at 1440, 44px at 820/390; INJECTED 500 on /api/admin/categories: banner "Couldn't load parent category — parent names can't be shown until this succeeds." + Retry 44px; wrapper off, Retry clears the banner and the PARENT column shows "Community & Events"
SC-25 | UNVERIFIED | - | 3e7c640f | saving a pre-existing subcategory changes real data; held

## Batch 5 (SSC)
SSC-01 | PASS | 1440,820,390 | 3e7c640f | /admin#subsubcategories (also via Settings → Sub-Subcats; the Subcategories tab stays selected): "Sub-Subcategories — 32 third-level groupings", columns NAME/SLUG/PARENT CATEGORY/PARENT SUBCATEGORY/RESOURCES/ACTIONS, 10 rows; no overflow at 820/390
SSC-02 | PASS | 1440 | 3e7c640f | INJECTED 500: "Couldn't load sub-subcategories … retry" + Retry 44px; wrapper off, 10 rows return
SSC-03 | PASS | 1440 | 3e7c640f | real search "zzzqq-none": "No sub-subcategories match your search."
SSC-04 | PASS | 1440 | 3e7c640f | rows show name, slug, parent category, parent subcategory, resource count (e.g. AV1 / Encoding & Codecs / Codecs / 22), Edit/Delete 44px
SSC-05 | PASS | 1440 | 3e7c640f | "Search" → "Hide search"
SSC-06 | PASS | 1440 | 3e7c640f | "hevc" narrows to HEVC hevc Encoding & Codecs Codecs 18
SSC-07 | PASS | 1440,820,390 | 3e7c640f | Clear search 36px at 1440, 44px at 820/390; list returns
SSC-08 | PASS | 1440 | 3e7c640f | "Add sub-subcategory" opens "Create Sub-Subcategory" with parent category, parent subcategory (disabled until a category is chosen), name, slug (44px)
SSC-09 | PASS | 1440 | 3e7c640f | Parent Category * select; choosing my QA category enables the subcategory select
SSC-10 | PASS | 1440 | 3e7c640f | Parent Subcategory * lists only the chosen category's subcategories (my QA sc1)
SSC-11 | PASS | 1440 | 3e7c640f | name takes real keys; slug auto-fills "qa-audit-1029-s8-ssc1"
SSC-12 | PASS | 1440 | 3e7c640f | slug edited by hand
SSC-13 | PASS | 1440 | 3e7c640f | "[QA-audit-1029] S8 ssc1": POST /api/admin/sub-subcategories {"name":…,"slug":…,"categoryId":1224,"subcategoryId":2352} → 201
SSC-14 | PASS | 1440 | 3e7c640f | Cancel closes, no request
SSC-15 | PASS | 1440 | 3e7c640f | empty submit: four required messages (parent category, parent subcategory, name, slug); duplicate slug "hevc": "The slug "hevc" is already in use"; no request
SSC-16 | PASS | 1440 | 3e7c640f | Edit opens "Edit Sub-Subcategory" with category, subcategory, name, slug prefilled
SSC-17 | PASS | 1440 | 3e7c640f | name edit with real keys
SSC-18 | PASS | 1440 | 3e7c640f | slug edit with real keys
SSC-19 | PASS | 1440 | 3e7c640f | changing the parent category to Encoding resets the subcategory to "Select parent subcategory"; the subcategory list then offers Encoding & Codecs subcategories (Codecs chosen); dialog cancelled so nothing moved
SSC-20 | PASS | 1440 | 3e7c640f | Save on the QA row: PATCH /api/admin/sub-subcategories/3784 {...} → 200
SSC-21 | PASS | 1440 | 3e7c640f | Cancel closes, no request, focus returns to "Edit [QA…]"
SSC-22 | PASS | 1440 | 3e7c640f | empty name: "Name is required"; duplicate slug "hevc": "The slug … is already in use"; no request
SSC-23 | PASS | 1440 | 3e7c640f | QA sub-subcategory Delete: "Delete Sub-Subcategory — Are you sure…" Cancel (no write) then Delete → DELETE /api/admin/sub-subcategories/3784 → 200, toast "Sub-Subcategory deleted … was deleted."
SSC-24 | UNVERIFIED | - | 3e7c640f | deleting a pre-existing sub-subcategory changes real data; held
SSC-25 | UNVERIFIED | - | 3e7c640f | partial: real paginator "Rows per page: 10 | Previous 1 2 3 4 Next | Page 1 of 4" with sizes 10/25/50/100; Next → Page 2 starting at HDR Guidelines; page links 32px at 1440, 44px at 820/390; the parent-load Retry was only driven on the Subcategories tab (SC-24), not on this tab
SSC-26 | UNVERIFIED | - | 3e7c640f | saving a pre-existing sub-subcategory changes real data; held

TOTALS | rows=148 (RM 74, CAT 23, SC 25, SSC 26) | PASS=139 FAIL=0 UNVERIFIED=9 | FAIL: none | UNVERIFIED: RM-38, RM-74, CAT-21, CAT-23, SC-23, SC-25, SSC-24, SSC-25, SSC-26 | rev 3e7c640f | QA rows live: 0
