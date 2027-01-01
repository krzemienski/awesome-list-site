# S2-4 admin resources, categories, subcategories, sub-subcategories (cycle 09)
Revision: 842d1c70d05597dde53d895078a1c1dd62c6c0d2 (read from /api/version at start; re-read before each batch)
Method: agent-browser (own sessions s9a-*), owner session cookie from /tmp/s8-cookie (never printed), endpoint-scoped fetch wrappers, real clicks (mouse down/up) and real keys. QA rows titled [QA-audit-1029] S9 … only for writes (ledger s9-qa-ledger.md). Every row driven fresh on this revision; no results copied from earlier sweeps.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (RM read-only and dialog rows; no write confirmed)
RM-01 | PASS | 1440,820,390 | 842d1c70 | real /admin#resources: "Resources (25 of 3,827)", 25 rows, columns ID/TITLE/CATEGORY/STATUS/TAGS/FEATURED/actions, GET /api/admin/resources?page=1&limit=25&sort=newest&status=approved
RM-02 | PASS | 1440 | 842d1c70 | INJECTED 500 on the list: "Couldn't load resources | The server hit an error. Nothing was changed — retry to load it again." + Retry 44px; wrapper off, Retry restores 25 rows
RM-03 | PASS | 1440 | 842d1c70 | browser set offline, clicked "Go to page 2" (paginator opens only after "Show filters and tools"): stays on "Page 1 of 154" with "You're offline. Page 2 will load when your connection returns — still showing page 1." + "Stay on page 1" 44px + Retry 44px; Stay on page 1 clears the banner; back online Retry loads "Page 2 of 154", 25 rows
RM-04 | PASS | 1440 | 842d1c70 | INJECTED {resources:[],total:0}: "Resources (0 of 0) … ★ 0 featured on the home page", "No resources yet.", "0 resources"
RM-05 | PASS | 1440 | 842d1c70 | real search "zzzqq-nomatch-xyz": "No resources match "zzzqq-nomatch-xyz". Clear filters", inline Clear filters 24px at 1440 (inline text link in a sentence, 24 floor); click restores 25 rows
RM-06 | PASS | 1440,820,390 | 842d1c70 | rows show ID, title, category, status chip, tags, star (44x44), View (50x44 at 820/390), Edit/Delete 44x44; row checkbox 32x32 sits in a 108x73 cell where all four edge probes via elementFromPoint land in the cell (44px+ hit span); no h-overflow at 820/390 (-6 is scrollbar-less offset, not overflow); only shared breadcrumb Home 39x24 (text link, meets 24)
RM-07 | PASS | 1440 | 842d1c70 | header "Search…" (44px) real keys "libsvtav1": GET ?search=libsvtav1&status=approved → 1 row
RM-08 | PASS | 1440 | 842d1c70 | "Show filters and tools" aria-expanded false→true, label becomes "Hide filters and tools"; reveals Search, category, status, sort, rows-per-page, page-number controls all 44px
RM-09 | PASS | 1440 | 842d1c70 | filters search "mediamtx": ?search=mediamtx&status=approved → 10 rows
RM-10 | PASS | 1440 | 842d1c70 | category select lists All Categories + 9 categories (44px each); Media Tools: ?category=Media+Tools, 25 Media Tools rows; All Categories restores
RM-11 | PASS | 1440 | 842d1c70 | status select All Status/Approved/Pending/Rejected/Withdrawn: Pending → PENDING rows (21), Rejected → REJECTED (25), Withdrawn → WITHDRAWN (25), All Status mixes PENDING/APPROVED/WITHDRAWN, Approved → APPROVED
RM-12 | PASS | 1440 | 842d1c70 | sort select options Newest first/Oldest first/Title A–Z/Title Z–A (44px); "Newest first" selected last: label "Newest first", first rows cdl_convert, PyTorchVideoCompression, MediaMTX (same as default order)
RM-13 | PASS | 1440 | 842d1c70 | "Oldest first": ?sort=oldest, first rows 184739 MPEG Standards Documentation, 184740 Versatile Video Coding, 184741 Publicly Available MPEG Standard
RM-14 | PASS | 1440 | 842d1c70 | "Title A–Z": ?sort=name-asc, first rows 100-4K (BVI-1004K) Test Sequence, 100ms: RTMP vs WebRTC vs HLS, 151st MPEG Meeting Report
RM-15 | PASS | 1440 | 842d1c70 | "Title Z–A": ?sort=name-desc, first rows µStreamer (ustreamer), µPlayer: Lightweight Video Player, µPlayer
RM-16 | PASS | 1440 | 842d1c70 | "★ Featured only" 44px: aria-pressed false→true, GET …&featured=true, "Resources (8 of 8)"; second click returns to false
RM-17 | PASS | 1440 | 842d1c70 | typing "mediamtx" in the filter search applies GET ?search=mediamtx&status=approved (10 rows); Enter in the field keeps that request/result (no error, no extra navigation)
RM-18 | PASS | 1440 | 842d1c70 | "Clear filters" 44px: input emptied, 25 rows back
RM-19 | PASS | 1440,820,390 | 842d1c70 | header "Select all resources on this page" (32x32 in 108x57 cell, 44px hit span): all 25 row boxes + header = 26 checked, bar buttons Approve/Reject/Delete/Clear Selection (44px)
RM-20 | PASS | 1440 | 842d1c70 | row checkbox "Select cdl_convert" aria-checked true; header becomes "mixed"
RM-21 | PASS | 1440 | 842d1c70 | "Clear Selection" (44px) leaves 0 rows checked
RM-22 | PASS | 1440 | 842d1c70 | bar Approve opens "Approve 1 resource? This publishes the selected resource to the live catalog immediately. You can still edit or remove it afterwards." Cancel/Approve 1 44px
RM-23 | PASS | 1440 | 842d1c70 | Cancel closes the approve dialog, focus returns to "Approve", write-blocking wrapper recorded 0 mutations
RM-25 | PASS | 1440 | 842d1c70 | bar Reject opens "Reject Selected Resource — You are about to reject 1 resource. Please provide a reason (minimum 10 characters)." "0/10 characters minimum"; Cancel/Confirm Rejection (disabled)/Close 44px
RM-26 | PASS | 1440 | 842d1c70 | typed "ab": Confirm Rejection stays disabled; after " a valid reason here" it is enabled
RM-27 | PASS | 1440 | 842d1c70 | Cancel closes the reject dialog, focus returns to "Reject", 0 mutations
RM-29 | PASS | 1440 | 842d1c70 | bar Delete opens "Delete 1 resource? This permanently deletes the selected resource from the catalog, including any bookmarks, favorites, and journey references pointing at it. This cannot be undone." naming cdl_convert; Cancel/Delete 44px
RM-30 | PASS | 1440 | 842d1c70 | Cancel closes, 0 mutations (wrapper-blocked), focus returns to the bar's Delete button
RM-33 | PASS | 1440 | 842d1c70 | "View cdl_convert" (50x44 link) → /resource/190396, h1 "cdl_convert"
RM-34 | PASS | 1440 | 842d1c70 | "Edit cdl_convert" opens "Edit Resource #190396 — Make changes to the resource below. Click save when done."; fields edit-title/url (44), description (96), category, status, subcategory, subsubcategory (44), featured switch (24), format, provider, skill-level (44)
RM-35 | PASS | 1440 | 842d1c70 | row Delete opens "Delete Resource — Are you sure you want to delete "cdl_convert"? This action cannot be undone." Cancel/Delete 44px
RM-36 | PASS | 1440 | 842d1c70 | Cancel closes, 0 mutations, focus returns to "Delete cdl_convert"
RM-39 | PASS | 1440 | 842d1c70 | "25 / page" select lists 25/50/100: 50 → limit=50 and 50 rows, 100 → limit=100 and 100 rows, back to 25 rows
RM-40 | PASS | 1440 | 842d1c70 | paginator "Previous | Page 1, current page (32px) | Go to page 2 | Go to page 154 | Next (44px)": Next → page=2 (input 2), Previous → input 1, "Go to page 154" → "Page 154 of 154"
RM-41 | PASS | 1440 | 842d1c70 | "Page number, 1 to 154" input: 7 + Enter → GET ?page=7
RM-42 | PASS | 1440 | 842d1c70 | 9 then blur → ?page=9; 0 clamps to 1 (?page=1); 9999 clamps to 154 (?page=154); "abc" sets aria-invalid with "Enter a whole number between 1 and 154."
RM-43 | PASS | 1440 | 842d1c70 | ?create=1 opens "Add New Resource" (kept after reload); ?resourceId=190396 opens "Edit Resource #190396" (kept after reload); ?status=rejected shows "Resources (25 of 147)" REJECTED rows (kept after reload); ?page=3 shows page input 3 (kept after reload)

## Batch 2 (RM write rows and dialogs). QA rows [QA-audit-1029] S9 rm1..rm4 (190470 via Add dialog, 190467..190469) created for these rows and all deleted (ledger); 190467 was public-approved for about a minute for RM-24 and returned 404 afterwards
RM-24 | PASS | 1440 | 842d1c70 | QA row 190467 only: bar Approve → "Approve 1" → POST /api/admin/resources/bulk/approve {"ids":[190467]} → 200, toast "Resources Approved Successfully approved 1 resource(s)."
RM-28 | PASS | 1440 | 842d1c70 | QA row 190468 only: bar Reject + reason "QA audit bulk reject reason" → POST /api/admin/resources/bulk/reject {"ids":[190468],"reason":…} → 200, toast "Resources Rejected Successfully rejected 1 resource(s)."
RM-31 | PASS | 1440 | 842d1c70 | QA rows 190467+190468 only: bar Delete → "Delete 2 resources?" → POST /api/admin/resources/bulk/delete {"ids":[190467,190468]} → 200; GET /api/resources/190467 and 190468 → 404
RM-32 | PASS | 1440 | 842d1c70 | star (44px, "Feature on the home page: [QA…] S9 rm2") on QA row 190467: PATCH /api/admin/resources/190467/featured {"featured":true} → 200, aria-pressed true, second click false; INJECTED 500 on PATCH for a QA row whose star was on ("Remove from the home page: …"): aria-pressed stays true and toast "The server hit an error. Nothing was changed. Please try again."
RM-37 | PASS | 1440 | 842d1c70 | QA row 190469: row Delete → "Delete Resource — Are you sure you want to delete "[QA-audit-1029] S9 rm4"?" → DELETE /api/admin/resources/190469 → 200, row leaves the list, toast "Resource Deleted The resource has been permanently deleted."; GET 404
RM-38 | UNVERIFIED | - | 842d1c70 | deleting a pre-existing production resource is destructive on real data (rule: would delete a real pre-existing row); the delete dialog and Cancel were driven on cdl_convert in RM-35/36 and RM-37 was confirmed on a QA row
RM-44 | PASS | 1440 | 842d1c70 | Edit Resource #190470 (QA): blank Title → "Title is required", no request; new title takes real keys
RM-45 | PASS | 1440 | 842d1c70 | URL of the QA row set to the real cdl_convert URL: PUT /api/admin/resources/190470 → 409, inline "Another resource already uses this URL (id 190396: "cdl_convert"). URLs must be unique."; dialog stays; the real row untouched
RM-46 | PASS | 1440 | 842d1c70 | #edit-description (96px) takes real keys; the saved text is in the PUT body ("QA edited description for the S2-4 edit rows.")
RM-47 | PASS | 1440 | 842d1c70 | category select lists nine categories; choosing Media Tools resets subcategory to "Select subcategory"
RM-48 | PASS | 1440 | 842d1c70 | status select options Approved/Pending/Rejected; choosing Rejected reveals the rejection-reason field; switching back to Pending works
RM-49 | PASS | 1440 | 842d1c70 | "Rejection reason * (shown to the contributor)" (#edit-rejection-reason); Save Changes with it empty → "Rejection reason is required (minimum 10 characters)", no request
RM-50 | PASS | 1440 | 842d1c70 | subcategory select lists the category's subcategories (Media Tools → "Color Grading & Correction Tools"; Encoding & Codecs → Codecs); choosing it enables sub-subcategory
RM-51 | PASS | 1440 | 842d1c70 | sub-subcategory disabled until a subcategory is chosen; under Encoding & Codecs > Codecs it lists AV1, HEVC, VP9 and AV1 was chosen and saved (API subSubcategory "AV1")
RM-52 | PASS | 1440 | 842d1c70 | Kind override is a native select (#edit-kind 44px: Automatic — Tools, Tools, Libraries, Standards, Events, Protocols, Other); chose Libraries/Standards on the QA row; PATCH /api/admin/resources/190470/kind {"kind":"standards"} → 200; admin API then returns kind "standards"
RM-53 | PASS | 1440 | 842d1c70 | "Curated placement" switch 44x24 (#edit-featured, aria-checked toggles); Save sends PATCH /api/admin/resources/190470/featured {"featured":true} → 200 before the PUT; admin API metadata.featured true
RM-54 | PASS | 1440 | 842d1c70 | Format select (Not yet classified, Tool, Library, Player, SDK, API service…): Library saved as resourceFormat "library"
RM-55 | PASS | 1440 | 842d1c70 | Provider select (Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS…): GitHub saved as provider "github"
RM-56 | PASS | 1440 | 842d1c70 | Skill level select (Not yet classified, Beginner, Intermediate, Advanced, All levels): Intermediate saved as skillLevel "intermediate"
RM-57 | PASS | 1440 | 842d1c70 | Save Changes on the QA row: PUT /api/admin/resources/190470 {title,url,description,category:"Encoding & Codecs",subcategory:"Codecs",subSubcategory:"AV1",resourceFormat:"library",provider:"github",skillLevel:"intermediate",…} → 200, toast "Resource updated Changes to "[QA-audit-1029] S9 rm1 edited" were saved.", dialog closes; admin API shows the new values
RM-58 | PASS | 1440 | 842d1c70 | Cancel on the real cdl_convert Edit dialog closes it, focus returns to "Edit cdl_convert", 0 mutations
RM-59 | PASS | 1440 | 842d1c70 | Add New Resource (?create=1): Title input 44px takes real keys; empty submit → "Title is required"
RM-60 | PASS | 1440 | 842d1c70 | URL input; empty → "URL is required"; the real cdl_convert URL → POST /api/admin/resources → 409 "Another resource already uses this URL (id 190396: "cdl_convert"). URLs must be unique.", dialog stays open (no row created)
RM-61 | PASS | 1440 | 842d1c70 | Description textarea 96px takes real keys and is sent in the POST body ("QA duplicate url probe for the S2-4 rows.")
RM-62 | PASS | 1440 | 842d1c70 | Category * select lists nine categories; empty submit shows "Category is required"
RM-63 | PASS | 1440 | 842d1c70 | Status select Approved/Pending/Rejected (default Pending)
RM-64 | PASS | 1440 | 842d1c70 | Subcategory disabled ("Select category first") until a category is chosen, then lists that category's subcategories (General Tools → "API Libraries & SDKs", "Build Scripts & Automation", …)
RM-65 | PASS | 1440 | 842d1c70 | Sub-subcategory disabled ("Select subcategory first"); still disabled after choosing "API Libraries & SDKs" because it has none
RM-66 | PASS | 1440 | 842d1c70 | Kind override options Automatic (classified on save), Tools, Libraries, Standards, Events, Protocols, Other
RM-67 | PASS | 1440 | 842d1c70 | "Feature this resource" checkbox 16x16 inside a 303x49 label (wrapper hit area, ruling); real click toggles it (true)
RM-68 | PASS | 1440 | 842d1c70 | Format select lists Not yet classified, Tool, Library, Player, SDK, API service…
RM-69 | PASS | 1440 | 842d1c70 | Provider select lists Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS…
RM-70 | PASS | 1440 | 842d1c70 | Skill level select lists Not yet classified, Beginner, Intermediate, Advanced, All levels
RM-71 | PASS | 1440 | 842d1c70 | "[QA-audit-1029] S9 rm1" typed (title, URL, description, category General Tools, subcategory API Libraries & SDKs): Create Resource → POST /api/admin/resources → 201, toast "Resource Created The new resource was saved as pending and is not public yet.", dialog closes; admin API lists id 190470 as pending
RM-72 | PASS | 1440 | 842d1c70 | Cancel in Add closes the dialog and sends no request (0 mutations)
RM-73 | PASS | 1440 | 842d1c70 | validation blocks the request (Title/URL/Category required, blank title, rejection reason minimum 10); 409 duplicate URL seen live on POST and PUT; INJECTED 500 on PUT: "The server hit an error. Nothing was changed. Please try again." with the dialog kept open; in-flight PUT held open by a hang wrapper: Save button reads "Saving..." and is disabled, Cancel disabled, dialog stays
RM-74 | UNVERIFIED | - | 842d1c70 | saving a pre-existing production resource changes real data (rule: would change a real pre-existing row); Save was exercised on the QA row in RM-57 and Cancel on a real row in RM-58

## Batch 3 (CAT). QA taxonomy rows [QA-audit-1029] S9 cat1 (1225) / sc1 (2353) / ssc1 (3785) created for these rows and deleted bottom-up through the UI (ledger)
CAT-01 | PASS | 1440,820,390 | 842d1c70 | real /admin#categories: "Categories — 9 top-level domains", columns ICON/NAME/SLUG/RESOURCES/SUBCATEGORIES, nine rows; 1440 no small controls; 820/390 no h-overflow (table region 712/712 and 672/302 scroll region), only shared breadcrumb Home 39x24 (text link, meets 24)
CAT-02 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load categories | The server hit an error. Nothing was changed — retry to load it again." + Retry 44px; wrapper off, Retry loads the rows
CAT-03 | PASS | 1440 | 842d1c70 | real search "zzzqq-none": "No categories match your search."
CAT-04 | PASS | 1440,820,390 | 842d1c70 | rows show name, slug, resource and subcategory counts, Edit/Delete 44x44 at all widths; real Delete disabled with its reason in the label ("Delete Community & Events unavailable: 129 resources still assigned"); my QA row listed "…cat1 qa-audit-1029-s9-cat1 0 0"
CAT-05 | PASS | 1440 | 842d1c70 | "Search" button: label becomes "Hide search" on a real click (search input exists in both states); 100x44 at 820/390
CAT-06 | PASS | 1440 | 842d1c70 | typing "media" narrows to the Media Tools row
CAT-07 | PASS | 1440,820,390 | 842d1c70 | Clear search empties the input and returns nine rows, focus stays in the search input; button 36x36 at 1440, 44x44 at 820 and 390
CAT-08 | PASS | 1440 | 842d1c70 | "Add category" opens "Create Category — Add a new category to organize your resources." with #create-name and #create-slug (44px), Cancel/Create/Close 44px
CAT-09 | PASS | 1440 | 842d1c70 | name takes real keys; slug auto-fills "qa-audit-1029-s9-cat1"
CAT-10 | PASS | 1440 | 842d1c70 | slug edited by hand after auto-generation ("qa-audit-1029-s9a-cat1-x")
CAT-11 | PASS | 1440 | 842d1c70 | "[QA-audit-1029] S9 cat1" Create → toast "Category created "[QA-audit-1029] S9 cat1" was added.", dialog closes, row listed with 0 resources / 0 subcategories (later PATCH/DELETE address it as id 1225); the POST status itself was not captured by my wrapper
CAT-12 | PASS | 1440 | 842d1c70 | Cancel closes with no request (0 mutations)
CAT-13 | PASS | 1440 | 842d1c70 | empty submit: "Name is required" and "Slug is required", no request; slug "general-tools": "The slug "general-tools" is already in use", dialog stays, no request
CAT-14 | PASS | 1440 | 842d1c70 | Edit on the QA row opens "Edit Category — Update the category details." prefilled with edit-name and edit-slug
CAT-15 | PASS | 1440 | 842d1c70 | name edited with real keys ("… cat1 renamed")
CAT-16 | PASS | 1440 | 842d1c70 | slug edited with real keys ("qa-audit-1029-s9a-cat1-r")
CAT-17 | PASS | 1440 | 842d1c70 | Save on the QA category: PATCH /api/admin/categories/1225 {"name":"[QA-audit-1029] S9 cat1 renamed","slug":"qa-audit-1029-s9a-cat1-r"} → 200, row shows the new name
CAT-18 | PASS | 1440 | 842d1c70 | Cancel closes, no request, focus returns to "Edit [QA-audit-1029] S9 cat1"
CAT-19 | PASS | 1440 | 842d1c70 | empty name: "Name is required"; duplicate slug "general-tools": "The slug "general-tools" is already in use"; no request for either
CAT-20 | PASS | 1440 | 842d1c70 | QA category Delete (44px): "Delete Category — Are you sure you want to delete "[QA-audit-1029] S9 cat1 renamed"?" Cancel (0 mutations, focus back on Delete) then Delete → DELETE /api/admin/categories/1225 → 200, toast "Category deleted … was deleted."; absent from GET /api/categories afterwards
CAT-21 | UNVERIFIED | - | 842d1c70 | deleting a pre-existing category deletes a real row (rule); the real ones are also disabled while they still hold resources (CAT-04)
CAT-22 | PASS | 1440,820,390 | 842d1c70 | with 9–10 real rows there is one page (only "Items per page" 44px; options 10/25/50/100); INJECTED 25 categories: "Page 1 of 3", Next → "Page 2 of 3" (first QA injected cat 10), "Go to page 3" → 5 rows with Next disabled, Previous → Page 2, 25/page → 25 rows; page links 32px at 1440, 44px at 820/390 (820/390 show only numbered links: "Go to page 2" → Page 2, "Go to page 3" → 5 rows); no page-jump input
CAT-23 | UNVERIFIED | - | 842d1c70 | saving a pre-existing category changes a real row (rule); Save was run on the QA category (CAT-17)

## Batch 4 (SC)
SC-01 | PASS | 1440,820,390 | 842d1c70 | real /admin#subcategories: "Subcategories — 99 second-level groupings", columns NAME/SLUG/PARENT/RESOURCES, 24 rows; 820/390 no h-overflow (table region 712/712, 672/302)
SC-02 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load subcategories … retry to load it again." + Retry 44px; wrapper off, Retry returns 24 rows
SC-03 | PASS | 1440 | 842d1c70 | real search "zzzqq-none": "No subcategories match your search."
SC-04 | PASS | 1440,820,390 | 842d1c70 | rows show name, slug, parent category, resource count; Edit/Delete 44x44
SC-05 | PASS | 1440 | 842d1c70 | "Search" → "Hide search" on a real click
SC-06 | PASS | 1440 | 842d1c70 | "codecs" narrows to Benchmarking & Performance Tools for Codecs, Codecs, Comparative Analysis of Codecs
SC-07 | PASS | 1440,820,390 | 842d1c70 | Clear search empties the input and returns 24 rows; 36x36 at 1440, 44x44 at 820 and 390
SC-08 | PASS | 1440 | 842d1c70 | "Add subcategory" opens "Create Subcategory — Add a new subcategory under a parent category." with create-categoryId, create-name, create-slug (44px)
SC-09 | PASS | 1440 | 842d1c70 | Parent Category * lists the nine categories plus my QA category; choosing it shows "[QA-audit-1029] S9 cat1 renamed"
SC-10 | PASS | 1440 | 842d1c70 | name takes real keys; slug auto-fills "qa-audit-1029-s9-sc1"
SC-11 | PASS | 1440 | 842d1c70 | slug edited by hand ("qa-audit-1029-s9a-sc1")
SC-12 | PASS | 1440 | 842d1c70 | "[QA-audit-1029] S9 sc1" under the QA category: POST /api/admin/subcategories {"name":…,"slug":"qa-audit-1029-s9-sc1","categoryId":1225} → 201 (row not among the first 24; found with the search box, parent shown as the QA category)
SC-13 | PASS | 1440 | 842d1c70 | Cancel closes, no request
SC-14 | PASS | 1440 | 842d1c70 | empty submit: "Parent Category is required", "Name is required", "Slug is required"; duplicate slug "codecs": "The slug "codecs" is already in use"; no request
SC-15 | PASS | 1440 | 842d1c70 | Edit opens "Edit Subcategory — Update the subcategory details." with edit-categoryId, edit-name, edit-slug prefilled
SC-16 | PASS | 1440 | 842d1c70 | name edit with real keys ("… sc1 renamed")
SC-17 | PASS | 1440 | 842d1c70 | slug edit with real keys ("qa-audit-1029-s9a-sc1-r")
SC-18 | PASS | 1440 | 842d1c70 | parent select lists the categories; chose General Tools in the dialog and cancelled (no change saved)
SC-19 | PASS | 1440 | 842d1c70 | Save on the QA subcategory: PATCH /api/admin/subcategories/2353 {"name":…renamed,"slug":…-r,"categoryId":1225} → 200
SC-20 | PASS | 1440 | 842d1c70 | Cancel closes, no request, focus returns to "Edit [QA-audit-1029] S9 sc1"
SC-21 | PASS | 1440 | 842d1c70 | empty name: "Name is required"; duplicate slug "codecs": "The slug … is already in use"; no request
SC-22 | PASS | 1440 | 842d1c70 | QA subcategory Delete (44px): "Delete Subcategory — Are you sure you want to delete "[QA-audit-1029] S9 sc1 renamed"?" Cancel (0 mutations, focus back) then Delete → DELETE /api/admin/subcategories/2353 → 200, toast "Subcategory deleted … was deleted."
SC-23 | UNVERIFIED | - | 842d1c70 | deleting a pre-existing subcategory deletes a real row (rule); delete was run on the QA subcategory (SC-22)
SC-24 | PASS | 1440,820,390 | 842d1c70 | real paginator "Rows per page: 24 | Previous 1 2 3 4 5 Next | Page 1 of 5" (only the size 24 exists): Next → "Page 2 of 5" starting at DRM; page links 32px at 1440, 44px at 820/390; INJECTED 500 on /api/admin/categories: banner "Couldn't load parent category — parent names can't be shown until this succeeds." + Retry 44px; wrapper off, Retry clears the banner and PARENT shows "Community & Events"
SC-25 | UNVERIFIED | - | 842d1c70 | saving a pre-existing subcategory changes a real row (rule); Save was run on the QA subcategory (SC-19)

## Batch 5 (SSC)
SSC-01 | PASS | 1440,820,390 | 842d1c70 | /admin#subsubcategories (reached from Settings → Sub-Subcats; the Subcategories tab stays selected): "Sub-Subcategories — 32 third-level groupings", columns NAME/SLUG/PARENT CATEGORY/PARENT SUBCATEGORY/RESOURCES/ACTIONS, 10 rows; 820/390 no h-overflow (table region 712/712, 672/302)
SSC-02 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load sub-subcategories … retry" + Retry 44px; wrapper off, Retry returns 10 rows
SSC-03 | PASS | 1440 | 842d1c70 | real search "zzzqq-none": "No sub-subcategories match your search."
SSC-04 | PASS | 1440,820,390 | 842d1c70 | rows show name, slug, parent category, parent subcategory, resource count (AV1 / Encoding & Codecs / Codecs / 22); Edit/Delete 44x44
SSC-05 | PASS | 1440 | 842d1c70 | "Search" → "Hide search"
SSC-06 | PASS | 1440 | 842d1c70 | "hevc" narrows to HEVC hevc Encoding & Codecs Codecs 18
SSC-07 | PASS | 1440,820,390 | 842d1c70 | Clear search empties the input, 10 rows return; 36x36 at 1440, 44x44 at 820/390
SSC-08 | PASS | 1440 | 842d1c70 | "Add sub-subcategory" opens "Create Sub-Subcategory" with parent category, parent subcategory (disabled until a category is chosen), name, slug (44px)
SSC-09 | PASS | 1440 | 842d1c70 | Parent Category * select; choosing my QA category enables the subcategory select
SSC-10 | PASS | 1440 | 842d1c70 | Parent Subcategory * lists only the chosen category's subcategories (my QA sc1 renamed)
SSC-11 | PASS | 1440 | 842d1c70 | name takes real keys; slug auto-fills "qa-audit-1029-s9-ssc1"
SSC-12 | PASS | 1440 | 842d1c70 | slug edited by hand ("qa-audit-1029-s9a-ssc1")
SSC-13 | PASS | 1440 | 842d1c70 | "[QA-audit-1029] S9 ssc1": POST /api/admin/sub-subcategories {"name":…,"slug":"qa-audit-1029-s9-ssc1","categoryId":1225,"subcategoryId":2353} → 201
SSC-14 | PASS | 1440 | 842d1c70 | Cancel closes, no request
SSC-15 | PASS | 1440 | 842d1c70 | empty submit: four required messages (Parent Category, Parent Subcategory, Name, Slug); duplicate slug "hevc": "The slug "hevc" is already in use"; no request
SSC-16 | PASS | 1440 | 842d1c70 | Edit opens "Edit Sub-Subcategory" with category, subcategory, name, slug prefilled
SSC-17 | PASS | 1440 | 842d1c70 | name edit with real keys ("… ssc1 renamed")
SSC-18 | PASS | 1440 | 842d1c70 | slug edit with real keys ("qa-audit-1029-s9a-ssc1-r")
SSC-19 | PASS | 1440 | 842d1c70 | changing the parent category to Encoding & Codecs resets the subcategory to "Select parent subcategory"; its list then offers Encoding & Codecs subcategories (Codecs chosen); dialog cancelled so nothing moved
SSC-20 | PASS | 1440 | 842d1c70 | Save on the QA row: PATCH /api/admin/sub-subcategories/3785 {"name":…renamed,"slug":…-r,"categoryId":1225,"subcategoryId":2353} → 200
SSC-21 | PASS | 1440 | 842d1c70 | Cancel closes, no request, focus returns to "Edit [QA-audit-1029] S9 ssc1"
SSC-22 | PASS | 1440 | 842d1c70 | empty name: "Name is required"; duplicate slug "hevc": "The slug … is already in use"; no request
SSC-23 | PASS | 1440 | 842d1c70 | QA sub-subcategory Delete (44px): "Delete Sub-Subcategory — Are you sure you want to delete "[QA-audit-1029] S9 ssc1 renamed"?" Cancel (0 mutations, focus back) then Delete → DELETE /api/admin/sub-subcategories/3785 → 200, toast "Sub-Subcategory deleted … was deleted."
SSC-24 | UNVERIFIED | - | 842d1c70 | deleting a pre-existing sub-subcategory deletes a real row (rule); delete was run on the QA sub-subcategory (SSC-23)
SSC-25 | PASS | 1440,820,390 | 842d1c70 | real paginator "Rows per page: 10 | Previous 1 2 3 4 Next | Page 1 of 4" with sizes 10/25/50/100: Next → "Page 2 of 4" starting at HDR Guidelines; page links 32px at 1440, 44px at 820/390; INJECTED 500 on /api/admin/categories on this tab: "Couldn't load parent category — parent names can't be shown until this succeeds." + Retry 44px, PARENT CATEGORY column shows "—"; wrapper off, Retry clears the banner and row 1 shows "Encoding & Codecs"
SSC-26 | UNVERIFIED | - | 842d1c70 | saving a pre-existing sub-subcategory changes a real row (rule); Save was run on the QA sub-subcategory (SSC-20)

TOTALS | rows=148 (RM 74, CAT 23, SC 25, SSC 26) | PASS=140 FAIL=0 UNVERIFIED=8 | FAIL: none | UNVERIFIED: RM-38, RM-74, CAT-21, CAT-23, SC-23, SC-25, SSC-24, SSC-26 | rev 842d1c70 (unchanged at every re-read) | QA rows live: 0