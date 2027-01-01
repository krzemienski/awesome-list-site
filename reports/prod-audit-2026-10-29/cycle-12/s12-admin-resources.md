# S2-4 admin resources, categories, subcategories, sub-subcategories (cycle 12, lane 2)
Revision: 02ed19e2e1f01265162bd7a5f0bed54f1400d24b (re-read before each batch)
Method: agent-browser own sessions s12a-*, owner cookie jar /tmp/s8-cookie, in-page fetch injection, QA rows `[QA-audit-1029] S12 …` only for writes (ledger s12-qa-ledger.md).
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (RM read-only; RM-09, 16, 17, 18, 24, 28, 31, 32, 37, 38, 44+ pending re-run)
RM-01 | PASS | 1440,820,390 | 02ed19e2 | real /admin#resources: "Resources (25 of 3,827) … ★ 8 featured on the home page", 25 rows, columns ID/Title/Category/Status/Tags/Featured; no h-overflow at 820/390
RM-02 | PASS | 1440 | 02ed19e2 | INJECTED 500: "Couldn't load resources … retry to load it again." + Retry 44px; wrapper off, real click Retry restores 25 rows
RM-03 | PASS | 1440 | 02ed19e2 | browser offline, "Go to page 2": stays "Page 1 of 154", "You're offline. Page 2 will load when your connection returns — still showing page 1." + Stay on page 1 / Retry 44px; Stay clears banner (input 1); back online input 2
RM-04 | PASS | 1440 | 02ed19e2 | INJECTED {resources:[],total:0}: "Resources (0 of 0) … ★ 0 featured", "No resources yet.", "0 resources"
RM-05 | PASS | 1440,820,390 | 02ed19e2 | real search "zzzqq-nomatch-xyz": "No resources match "…". Clear filters", 0 rows; inline text-link button min-h-6 76x24 at 1440/820/390 (24px floor for inline sentence link)
RM-06 | PASS | 1440 | 02ed19e2 | row controls: checkbox 32x32 (44x44 ::after), star 44x44, View 50x44, Edit 44x44, Delete 44x44; ID/title/category/status chip/tags shown
RM-07 | PASS | 1440 | 02ed19e2 | header "Search…" (44px) real keys "libsvtav1": GET ?page=1&limit=25&sort=newest&search=libsvtav1&status=approved → 1 row
RM-08 | PASS | 1440 | 02ed19e2 | "Show filters and tools" → "Hide filters and tools"; reveals search by title or URL, category, status, sort, rows per page, all 44px
RM-10 | PASS | 1440 | 02ed19e2 | category select lists All Categories + 9 categories (44px each); Media Tools → ?category=Media+Tools, only Media Tools rows; All Categories restores (6 categories on page)
RM-11 | PASS | 1440 | 02ed19e2 | status: Pending 18 PENDING, Rejected 25 REJECTED, Withdrawn 25 WITHDRAWN, All Status mixed chips (no status param), Approved APPROVED
RM-12 | PASS | 1440 | 02ed19e2 | sort options Newest first/Oldest first/Title A–Z/Title Z–A (44px); Newest: cdl_convert, PyTorchVideoCompression, MediaMTX…
RM-13 | PASS | 1440 | 02ed19e2 | Oldest first: ?sort=oldest, first 184739 MPEG Standards Documentation, 184740, 184741
RM-14 | PASS | 1440 | 02ed19e2 | Title A–Z: ?sort=name-asc, first 190060 100-4K (BVI-1004K) Test Sequence, 185020, 189810
RM-15 | PASS | 1440 | 02ed19e2 | Title Z–A: ?sort=name-desc, first 189878 µStreamer, 185531, 184905
RM-19 | PASS | 1440,820,390 | 02ed19e2 | header "Select all resources on this page" 32x32 with 44x44 ::after: 26 checked (25 rows + header); bar Approve/Reject/Delete/Clear Selection 44px; second click clears to 0
RM-20 | PASS | 1440 | 02ed19e2 | row checkbox aria-checked true; header becomes "mixed"
RM-21 | PASS | 1440 | 02ed19e2 | "Clear Selection" 44px
RM-22 | PASS | 1440 | 02ed19e2 | bar Approve opens "Approve 1 resource? This publishes the selected resource to the live catalog immediately…" Cancel/Approve 1 44px
RM-23 | PASS | 1440 | 02ed19e2 | Cancel closes approve dialog, focus returns to Approve, wrapper 0 writes
RM-25 | PASS | 1440 | 02ed19e2 | bar Reject opens "Reject Selected Resource … minimum 10 characters", "0/10"; Cancel/Confirm Rejection (disabled)/Close 44px
RM-26 | PASS | 1440 | 02ed19e2 | short reason keeps Confirm Rejection disabled; valid reason enables
RM-27 | PASS | 1440 | 02ed19e2 | Cancel closes, focus returns to Reject, 0 writes
RM-29 | PASS | 1440 | 02ed19e2 | bar Delete opens "Delete 1 resource? … permanently deletes … This cannot be undone." naming cdl_convert; Cancel/Delete 44px
RM-30 | PASS | 1440 | 02ed19e2 | Cancel closes, 0 writes, focus returns to Delete
RM-33 | PASS | 1440 | 02ed19e2 | "View cdl_convert" 50x44 link href /resource/190396; real click lands there, h1 "cdl_convert"
RM-34 | PASS | 1440 | 02ed19e2 | Edit opens "Edit Resource #190396 — Make changes … Click save when done."; fields title/url/category/status/subcategory/subsubcategory/kind/format/provider/skill 44px, description 96, featured checkbox 24
RM-35 | PASS | 1440 | 02ed19e2 | row Delete opens "Delete Resource — Are you sure you want to delete "cdl_convert"? This action cannot be undone." Cancel/Delete 44px
RM-36 | PASS | 1440 | 02ed19e2 | Cancel closes, 0 writes, focus returns to "Delete cdl_convert"
RM-39 | PASS | 1440 | 02ed19e2 | "25 / page" select lists 25/50/100 (44px): 50 → limit=50, 50 rows; 100 → limit=100, 100 rows; back to 25 rows
RM-40 | PASS | 1440,820,390 | 02ed19e2 | pager Previous/Next 44, current 32, Go to page links 32 at 1440; at 820/390 links 44x44 (154: 45x44), Previous 100x44, Next 75x44, page input 64x44; Next → page=2, Previous → 1, Go to page 154 → page=154
RM-41 | PASS | 1440 | 02ed19e2 | "Page number, 1 to 154": 7 + Enter → GET ?page=7
RM-42 | PASS | 1440 | 02ed19e2 | 9 + blur → ?page=9; 0 clamps to 1; 9999 clamps to 154; "abc" sets aria-invalid with "Enter a whole number between 1 and 154."
RM-43 | PASS | 1440 | 02ed19e2 | ?create=1 opens "Add New Resource" and ?resourceId=190396 opens "Edit Resource #190396" (one-shot, reload shows plain list); ?status=rejected shows REJECTED rows (25 of 147), persists on reload; ?page=3 sets input 3, persists
RM-09 | PASS | 1440 | 02ed19e2 | filter search "mediamtx": GET ?sort=newest&search=mediamtx&status=approved → 10 rows
RM-16 | PASS | 1440 | 02ed19e2 | "★ Featured only" 44px: aria-pressed false→true with GET …&featured=true; second click returns to false and drops the param
RM-17 | PASS | 1440 | 02ed19e2 | typing applies GET ?search=mediamtx (10 rows); Enter makes no extra request (2→2) and keeps 10 rows
RM-18 | PASS | 1440,820,390 | 02ed19e2 | icon button "Clear filters" appears with an active filter: 50x44 at 1440/820, 258x44 at 390; real click empties input and restores 25 rows

## Batch 2 (RM writes on QA rows [QA-audit-1029] S12 rm1..rm5 = 190516..190520; rm2/rm3/rm4 deleted via UI, rm1/rm5 pending delete at this point)
RM-24 | PASS | 1440 | 02ed19e2 | QA row 190517 only: bar Approve → "Approve 1" → POST /api/admin/resources/bulk/approve {"ids":[190517]} → 200, toast "Resources Approved Successfully approved 1 resource(s)."
RM-28 | PASS | 1440 | 02ed19e2 | QA row 190518 only: bar Reject + reason → POST /api/admin/resources/bulk/reject {"ids":[190518],"reason":"QA audit bulk reject reason"} → 200, toast "Resources Rejected Successfully rejected 1 resource(s)."; row REJECTED
RM-31 | PASS | 1440 | 02ed19e2 | QA rows 190517+190518 only: bar Delete → "Delete 2 resources?" → POST /api/admin/resources/bulk/delete {"ids":[190517,190518]} → 200, toast "Resources Deleted Successfully deleted 2 resource(s)."; GET 404 both
RM-32 | PASS | 1440 | 02ed19e2 | star (44x44, "Feature on the home page: [QA…] S12 rm5") on QA row 190520: PATCH /api/admin/resources/190520/featured → 200, aria-pressed true; second click → false (200); third → true. INJECTED 500 on the PATCH with star on: aria-pressed stays true, toast "The server hit an error. Nothing was changed. Please try again."
RM-37 | PASS | 1440 | 02ed19e2 | QA row 190519 only: row Delete → "Delete Resource — Are you sure you want to delete "[QA-audit-1029] S12 rm4"?" → DELETE /api/admin/resources/190519 → 200, toast "Resource Deleted The resource has been permanently deleted."; row gone
RM-44 | PASS | 1440 | 02ed19e2 | Edit Resource #190516: blank Title → Save shows "Title is required", 0 writes; typed new title accepted
RM-45 | PASS | 1440 | 02ed19e2 | URL set to an existing production URL: PUT → 409, inline "Another resource already uses this URL (id 190396: "cdl_convert"). URLs must be unique.", dialog stays open (no write to the real row)
RM-46 | PASS | 1440 | 02ed19e2 | Description field takes real keys; value carried into the PUT payload
RM-47 | PASS | 1440 | 02ed19e2 | Category select switches General Tools → Media Tools / Encoding & Codecs; Subcategory resets to "Select subcategory"; saved PUT carries category "Encoding & Codecs"
RM-48 | PASS | 1440 | 02ed19e2 | Status select lists Approved / Pending / Rejected (44px); Rejected reveals the reason field; Pending saved in PUT
RM-49 | PASS | 1440 | 02ed19e2 | with status Rejected the field "Rejection reason * (shown to the contributor)" appears (#edit-rejection-reason); Save with it empty is blocked: "Rejection reason is required (minimum 10 characters)", 0 writes
RM-50 | PASS | 1440 | 02ed19e2 | Subcategory under Encoding & Codecs: choosing Codecs enables Sub-subcategory; PUT carries subcategory "Codecs"
RM-51 | PASS | 1440 | 02ed19e2 | Sub-subcategory options under Codecs: AV1, HEVC, VP9; AV1 chosen and saved (PUT subSubcategory "AV1"); disabled with "Select subcategory first" until a subcategory is picked
RM-52 | PASS | 1440 | 02ed19e2 | Kind override (native select 44px): Automatic — Tools, Tools, Libraries, Standards, Events, Protocols, Other; Libraries via agent-browser select → PATCH /api/admin/resources/190516/kind {"kind":"libraries"} → 200
RM-53 | PASS | 1440 | 02ed19e2 | Curated placement/featured toggle 44x24: false → true; Save sends PATCH /resources/190516/featured {"featured":true} → 200
RM-54 | PASS | 1440 | 02ed19e2 | Format changed to Library; PUT carries resourceFormat "library"
RM-55 | PASS | 1440 | 02ed19e2 | Provider changed to GitHub; PUT carries provider "github"
RM-56 | PASS | 1440 | 02ed19e2 | Skill level changed to Intermediate; PUT carries skillLevel "intermediate"
RM-57 | PASS | 1440 | 02ed19e2 | Save Changes on QA row 190516: PUT /api/admin/resources/190516 → 200, dialog closes, toast "Resource updated Changes to "[QA-audit-1029] S12 rm1" were saved."
RM-58 | PASS | 1440 | 02ed19e2 | Cancel closes the Edit dialog, 0 writes, focus returns to "Edit cdl_convert"
RM-73 | PASS | 1440 | 02ed19e2 | edit: blank title/short reason blocked client-side; INJECTED 500 on PUT: dialog stays open with "The server hit an error. Nothing was changed. Please try again."; Cancel closes (create-side validation/pending in RM-59..72 batch)

## Batch 3 (RM Add Resource, QA rows rm6 = 190521 created via the dialog and deleted; 404)
RM-59 | PASS | 1440 | 02ed19e2 | Add New Resource dialog (opened via ?create=1): Title * real keys "[QA-audit-1029] S12 rm6" (input 44px)
RM-60 | PASS | 1440 | 02ed19e2 | URL * real keys; duplicate of an existing production URL: POST /resources → 409, inline "Another resource already uses this URL (id 190396: "cdl_convert"). URLs must be unique.", dialog stays open, nothing created
RM-61 | PASS | 1440 | 02ed19e2 | Description textarea (96px) takes real keys; text carried into the POST payload
RM-62 | PASS | 1440 | 02ed19e2 | Category * lists the 9 categories; General Tools chosen enables Subcategory; empty submit shows "Category is required"
RM-63 | PASS | 1440 | 02ed19e2 | Status select lists Approved / Pending / Rejected, default Pending
RM-64 | PASS | 1440 | 02ed19e2 | Subcategory (disabled "Select category first" until a category) lists API Libraries & SDKs, Build Scripts & Automation, … under General Tools; API Libraries & SDKs sent in the POST
RM-65 | PASS | 1440 | 02ed19e2 | Sub-subcategory stays disabled ("Select subcategory first") until a subcategory is chosen, and remains disabled for API Libraries & SDKs (no sub-subcategories under it)
RM-66 | PASS | 1440 | 02ed19e2 | Kind override lists Automatic (classified on save), Tools, Libraries, Standards, Events, Protocols, Other
RM-67 | PASS | 1440 | 02ed19e2 | "Feature this resource" checkbox 16x16 inside a 303x49 label; real click toggles aria-checked false→true
RM-68 | PASS | 1440 | 02ed19e2 | Format lists Not yet classified, Tool, Library, Player, SDK, API service, …
RM-69 | PASS | 1440 | 02ed19e2 | Provider lists Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS, …
RM-70 | PASS | 1440 | 02ed19e2 | Skill level lists Not yet classified, Beginner, Intermediate, Advanced, All levels
RM-71 | PASS | 1440 | 02ed19e2 | Create Resource with title "[QA-audit-1029] S12 rm6": POST /api/admin/resources → 201, dialog closes, toast "Resource Created The new resource was saved as pending and is not public yet."; deleted afterwards, 404
RM-72 | PASS | 1440 | 02ed19e2 | Cancel closes the Add dialog, 0 writes
RM-38 | UNVERIFIED | - | 02ed19e2 | deleting a pre-existing production resource would destroy real data (rule-based); the dialog itself was exercised on cdl_convert (RM-35/36) with Cancel only
RM-74 | UNVERIFIED | - | 02ed19e2 | Save Changes on a pre-existing production resource would overwrite real data (rule-based); the Save path was exercised on QA row 190516 (RM-57)

## Batch 4 (CAT). QA taxonomy rows created via the UI: category 1226, subcategory 2354, sub-subcategory 3786 ([QA-audit-1029] S12 cat1/sc1/ssc1); deleted bottom-up (ssc, sc, cat); absent from /api/sub-subcategories, /api/subcategories and /api/categories (ledger)
CAT-01 | PASS | 1440,820,390 | 02ed19e2 | real /admin#categories: "Categories — 9 top-level domains", nine rows; all 22 controls ≥24px (1440) / ≥44px (820, 390), no small controls; "Categories table, scrollable" region 1278/1278, 712/712, 672/302; no h-overflow
CAT-02 | PASS | 1440 | 02ed19e2 | INJECTED 500: "Couldn't load categories | The server hit an error. Nothing was changed — retry to load it again." + Retry 44px; wrapper off, Retry loads 9 rows
CAT-03 | PASS | 1440 | 02ed19e2 | real search "zzzqq-none": "No categories match your search."
CAT-04 | PASS | 1440,820,390 | 02ed19e2 | rows show name, slug, resource and subcategory counts; Edit/Delete 44px at all widths; real Delete disabled with its reason in the label ("Delete Community & Events unavailable: 129 resources still assigned"); my QA row listed "…S12 cat1 qa-audit-1029-s12-cat1 0 0"
CAT-05 | PASS | 1440 | 02ed19e2 | "Search" button label becomes "Hide search" on a real click (aria-expanded false→; input present)
CAT-06 | PASS | 1440 | 02ed19e2 | typing "media" narrows to the Media Tools row
CAT-07 | PASS | 1440,820,390 | 02ed19e2 | Clear search empties the input, nine rows return, focus stays in the search input; button 36x36 at 1440, 44x44 at 820 and 390 (hit true)
CAT-08 | PASS | 1440 | 02ed19e2 | "Add category" (139x44) opens "Create Category — Add a new category to organize your resources." with #create-name and #create-slug (44px), Cancel/Create/Close 44px
CAT-09 | PASS | 1440 | 02ed19e2 | name takes real keys; slug auto-fills "qa-audit-1029-s12-cat1"
CAT-10 | PASS | 1440 | 02ed19e2 | slug edited by hand after auto-generation ("qa-audit-1029-s12-cat1-x")
CAT-11 | PASS | 1440 | 02ed19e2 | "[QA-audit-1029] S12 cat1" Create → toast "Category created "[QA-audit-1029] S12 cat1" was added.", dialog closes, row listed with 0 resources / 0 subcategories (later PATCH/DELETE address it as id 1226)
CAT-12 | PASS | 1440 | 02ed19e2 | Cancel closes with no request (0 mutations)
CAT-13 | PASS | 1440 | 02ed19e2 | empty submit: "Name is required" and "Slug is required", no request; slug "general-tools": "The slug "general-tools" is already in use", dialog stays, no request
CAT-14 | PASS | 1440 | 02ed19e2 | Edit on the QA row opens "Edit Category — Update the category details." prefilled with edit-name and edit-slug
CAT-15 | PASS | 1440 | 02ed19e2 | name edited with real keys ("… S12 cat1 renamed")
CAT-16 | PASS | 1440 | 02ed19e2 | slug edited with real keys ("qa-audit-1029-s12-cat1-r")
CAT-17 | PASS | 1440 | 02ed19e2 | Save on the QA category: PATCH /api/admin/categories/1226 {"name":"[QA-audit-1029] S12 cat1 renamed","slug":"qa-audit-1029-s12-cat1-r"} → 200, row shows the new name
CAT-18 | PASS | 1440 | 02ed19e2 | Cancel closes, no request, focus returns to "Edit [QA-audit-1029] S12 cat1"
CAT-19 | PASS | 1440 | 02ed19e2 | empty name: "Name is required"; duplicate slug "general-tools": "The slug "general-tools" is already in use"; no request for either
CAT-20 | PASS | 1440 | 02ed19e2 | QA category Delete (44px): "Delete Category — Are you sure you want to delete "[QA-audit-1029] S12 cat1 renamed"?" Cancel (0 mutations, focus back on Delete) then Delete → DELETE /api/admin/categories/1226 → 200, toast "Category deleted … was deleted."; absent from GET /api/categories afterwards
CAT-21 | UNVERIFIED | - | 02ed19e2 | deleting a pre-existing category deletes a real row (rule); the real ones are also disabled while they still hold resources (CAT-04)
CAT-22 | PASS | 1440,820,390 | 02ed19e2 | with 9 real rows there is one page (only "Items per page" 44px; options 10/25/50/100); INJECTED 25 categories: "Page 1 of 3", Next → "Page 2 of 3" (first row cat 10), "Go to page 3" → 5 rows with Next disabled, Previous → Page 2, 25/page → 25 rows; page links 32x32 at 1440, 44x44 at 820/390, Previous 100x44, Next 75x44
CAT-23 | UNVERIFIED | - | 02ed19e2 | saving a pre-existing category changes a real row (rule); Save was run on the QA category (CAT-17)

## Batch 5 (SC)
SC-01 | PASS | 1440,820,390 | 02ed19e2 | real /admin#subcategories: "Subcategories — 99 second-level groupings", columns NAME/SLUG/PARENT/RESOURCES, 24 rows; all 59 controls ≥24px (1440) / ≥44px (820, 390); regions 1278/1278, 712/712, 672/302; no h-overflow
SC-02 | PASS | 1440 | 02ed19e2 | INJECTED 500: "Couldn't load subcategories … retry to load it again." + Retry 44px; wrapper off, Retry returns 24 rows
SC-03 | PASS | 1440 | 02ed19e2 | real search "zzzqq-none": "No subcategories match your search."
SC-04 | PASS | 1440,820,390 | 02ed19e2 | rows show name, slug, parent category, resource count; Edit/Delete 44x44 at all widths
SC-05 | PASS | 1440 | 02ed19e2 | "Search" → "Hide search" on a real click
SC-06 | PASS | 1440 | 02ed19e2 | "codecs" narrows to Benchmarking & Performance Tools for Codecs, Codecs, Comparative Analysis of Codecs
SC-07 | PASS | 1440,820,390 | 02ed19e2 | Clear search empties the input and returns 24 rows; 36x36 at 1440, 44x44 at 820 and 390 (hit true)
SC-08 | PASS | 1440 | 02ed19e2 | "Add subcategory" (162x44) opens "Create Subcategory — Add a new subcategory under a parent category." with create-categoryId, create-name, create-slug (44px)
SC-09 | PASS | 1440 | 02ed19e2 | Parent Category * lists the nine categories plus my QA category; choosing it shows "[QA-audit-1029] S12 cat1 renamed"
SC-10 | PASS | 1440 | 02ed19e2 | name takes real keys; slug auto-fills "qa-audit-1029-s12-sc1"
SC-11 | PASS | 1440 | 02ed19e2 | slug edited by hand ("qa-audit-1029-s12-sc1")
SC-12 | PASS | 1440 | 02ed19e2 | "[QA-audit-1029] S12 sc1" under the QA category: POST /api/admin/subcategories {"name":…,"slug":"qa-audit-1029-s12-sc1","categoryId":1226} → 201 (found via the search box, parent shown as the QA category)
SC-13 | PASS | 1440 | 02ed19e2 | Cancel closes, no request
SC-14 | PASS | 1440 | 02ed19e2 | empty submit: "Parent Category is required", "Name is required", "Slug is required"; duplicate slug "codecs": "The slug "codecs" is already in use"; no request
SC-15 | PASS | 1440 | 02ed19e2 | Edit opens "Edit Subcategory — Update the subcategory details." with edit-categoryId, edit-name, edit-slug prefilled
SC-16 | PASS | 1440 | 02ed19e2 | name edit with real keys ("… sc1 renamed")
SC-17 | PASS | 1440 | 02ed19e2 | slug edit with real keys ("qa-audit-1029-s12-sc1-r")
SC-18 | PASS | 1440 | 02ed19e2 | parent select lists the categories; chose General Tools in the dialog and cancelled (no change saved)
SC-19 | PASS | 1440 | 02ed19e2 | Save on the QA subcategory: PATCH /api/admin/subcategories/2354 {"name":…renamed,"slug":…-r,"categoryId":1226} → 200
SC-20 | PASS | 1440 | 02ed19e2 | Cancel closes, no request, focus returns to "Edit [QA-audit-1029] S12 sc1"
SC-21 | PASS | 1440 | 02ed19e2 | empty name: "Name is required"; duplicate slug "codecs": "The slug … is already in use"; no request
SC-22 | PASS | 1440 | 02ed19e2 | QA subcategory Delete (44px): "Delete Subcategory — Are you sure you want to delete "[QA-audit-1029] S12 sc1 renamed"?" Cancel (0 mutations, focus back) then Delete → DELETE /api/admin/subcategories/2354 → 200, toast "Subcategory deleted … was deleted."
SC-23 | UNVERIFIED | - | 02ed19e2 | deleting a pre-existing subcategory deletes a real row (rule); delete was run on the QA subcategory (SC-22)
SC-24 | PASS | 1440,820,390 | 02ed19e2 | real paginator "Rows per page: 24 | Previous 1 2 3 4 5 Next | Page 1 of 5" (only size 24): Next → "Page 2 of 5" starting at DRM; page links 32px at 1440, 44x44 at 820/390 (Previous 100x44); INJECTED 500 on /api/admin/categories: banner "Couldn't load parent category — parent names can't be shown until this succeeds." + Retry 44px, parent column shows "ID: 1091"; wrapper off, Retry clears the banner and restores "Community & Events"
SC-25 | UNVERIFIED | - | 02ed19e2 | saving a pre-existing subcategory changes a real row (rule); Save was run on the QA subcategory (SC-19)

## Batch 6 (SSC)
SSC-01 | PASS | 1440,820,390 | 02ed19e2 | /admin#subsubcategories (reached from Settings → Sub-Subcats; the Subcategories tab stays selected): "Sub-Subcategories — 32 third-level groupings", columns NAME/SLUG/PARENT CATEGORY/PARENT SUBCATEGORY/RESOURCES/ACTIONS, 10 rows; all 30 controls ≥24px / ≥44px; regions 1278/1278, 712/712, 672/302; no h-overflow
SSC-02 | PASS | 1440 | 02ed19e2 | INJECTED 500: "Couldn't load sub-subcategories … retry" + Retry 44px; wrapper off, Retry returns 10 rows
SSC-03 | PASS | 1440 | 02ed19e2 | real search "zzzqq-none": "No sub-subcategories match your search."
SSC-04 | PASS | 1440,820,390 | 02ed19e2 | rows show name, slug, parent category, parent subcategory, resource count (AV1 / Encoding & Codecs / Codecs / 22); Edit/Delete 44x44
SSC-05 | PASS | 1440 | 02ed19e2 | "Search" → "Hide search"
SSC-06 | PASS | 1440 | 02ed19e2 | "hevc" narrows to HEVC hevc Encoding & Codecs Codecs 18
SSC-07 | PASS | 1440,820,390 | 02ed19e2 | Clear search empties the input, 10 rows return; 36x36 at 1440, 44x44 at 820/390 (hit true)
SSC-08 | PASS | 1440 | 02ed19e2 | "Add sub-subcategory" (192x44) opens "Create Sub-Subcategory" with parent category, parent subcategory (disabled until a category is chosen), name, slug (44px)
SSC-09 | PASS | 1440 | 02ed19e2 | Parent Category * select; choosing my QA category enables the subcategory select
SSC-10 | PASS | 1440 | 02ed19e2 | Parent Subcategory * lists only the chosen category's subcategories (my QA sc1 renamed)
SSC-11 | PASS | 1440 | 02ed19e2 | name takes real keys; slug auto-fills "qa-audit-1029-s12-ssc1"
SSC-12 | PASS | 1440 | 02ed19e2 | slug edited by hand ("qa-audit-1029-s12-ssc1")
SSC-13 | PASS | 1440 | 02ed19e2 | "[QA-audit-1029] S12 ssc1": POST /api/admin/sub-subcategories {"name":…,"slug":"qa-audit-1029-s12-ssc1","categoryId":1226,"subcategoryId":2354} → 201
SSC-14 | PASS | 1440 | 02ed19e2 | Cancel closes, no request
SSC-15 | PASS | 1440 | 02ed19e2 | empty submit: four required messages (Parent Category, Parent Subcategory, Name, Slug); duplicate slug "hevc": "The slug "hevc" is already in use"; no request
SSC-16 | PASS | 1440 | 02ed19e2 | Edit opens "Edit Sub-Subcategory" with category, subcategory, name, slug prefilled
SSC-17 | PASS | 1440 | 02ed19e2 | name edit with real keys ("… ssc1 renamed")
SSC-18 | PASS | 1440 | 02ed19e2 | slug edit with real keys ("qa-audit-1029-s12-ssc1-r")
SSC-19 | PASS | 1440 | 02ed19e2 | changing the parent category to Encoding & Codecs resets the subcategory to "Select parent subcategory"; its list then offers Encoding & Codecs subcategories (Codecs chosen); dialog cancelled so nothing moved
SSC-20 | PASS | 1440 | 02ed19e2 | Save on the QA row: PATCH /api/admin/sub-subcategories/3786 {"name":…renamed,"slug":…-r,"categoryId":1226,"subcategoryId":2354} → 200
SSC-21 | PASS | 1440 | 02ed19e2 | Cancel closes, no request, focus returns to "Edit [QA-audit-1029] S12 ssc1"
SSC-22 | PASS | 1440 | 02ed19e2 | empty name: "Name is required"; duplicate slug "hevc": "The slug … is already in use"; no request
SSC-23 | PASS | 1440 | 02ed19e2 | QA sub-subcategory Delete (44px): "Delete Sub-Subcategory — Are you sure you want to delete "[QA-audit-1029] S12 ssc1 renamed"?" Cancel (0 mutations, focus back) then Delete → DELETE /api/admin/sub-subcategories/3786 → 200, toast "Sub-Subcategory deleted … was deleted."
SSC-24 | UNVERIFIED | - | 02ed19e2 | deleting a pre-existing sub-subcategory deletes a real row (rule); delete was run on the QA sub-subcategory (SSC-23)
SSC-25 | PASS | 1440,820,390 | 02ed19e2 | real paginator "Rows per page: 10 | Previous 1 2 3 4 Next | Page 1 of 4" with sizes 10/25/50/100: Next → "Page 2 of 4" starting at HDR Guidelines; page links 32px at 1440, 44x44 at 820/390 (Next 75x44); INJECTED 500 on /api/admin/categories: banner "Couldn't load parent category — parent names can't be shown until this succeeds." + Retry 44px, parent category column "—"; Retry clears the banner
SSC-26 | UNVERIFIED | - | 02ed19e2 | saving a pre-existing sub-subcategory changes a real row (rule); Save was run on the QA sub-subcategory (SSC-20)

TOTALS | rows=148 (RM 74, CAT 23, SC 25, SSC 26) | PASS=140 FAIL=0 UNVERIFIED=8 | FAIL: none | UNVERIFIED: RM-38, RM-74, CAT-21, CAT-23, SC-23, SC-25, SSC-24, SSC-26 | rev 02ed19e2 | QA rows live: 0
