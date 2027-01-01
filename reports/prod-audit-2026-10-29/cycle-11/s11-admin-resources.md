# S2-4 admin resources, categories, subcategories, sub-subcategories (cycle 11, sweep 11)
Revision: 4ffb7e53d5216239b264242a884de251858fabe0 (read from /api/version at start; re-read before each batch)
Method: agent-browser own sessions s11a-*, owner cookie from /tmp/s8-cookie (never printed), in-page fetch wrappers, real clicks and keys. QA rows [QA-audit-1029] S11 … only for writes (ledger s11-qa-ledger.md). Every row driven fresh on this revision.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (RM read-only and dialog rows; writes blocked by a wrapper where a dialog was opened)
RM-01 | PASS | 1440,820,390 | 4ffb7e53 | real /admin#resources: "Resources (25 of 3,827) … ★ 8 featured on the home page", 25 rows, columns ID/Title/Category/Status/Tags/Featured; no h-overflow at 820/390
RM-02 | PASS | 1440 | 4ffb7e53 | INJECTED 500: "Couldn't load resources … retry to load it again." + Retry 44px; wrapper off, real click Retry restores 25 rows
RM-03 | PASS | 1440 | 4ffb7e53 | browser offline, real click "Go to page 2": stays "Page 1 of 154" with "You're offline. Page 2 will load when your connection returns — still showing page 1." + "Stay on page 1" 44px + Retry 44px; Stay on page 1 clears the banner (input 1); back online page 2 loads (input 2)
RM-04 | PASS | 1440 | 4ffb7e53 | INJECTED {resources:[],total:0}: "Resources (0 of 0) … ★ 0 featured on the home page", "No resources yet.", "0 resources"
RM-05 | PASS | 1440,820,390 | 4ffb7e53 | real search "zzzqq-nomatch-xyz": "No resources match "zzzqq-nomatch-xyz". Clear filters"; inline button is a min-h-6 text link 76x24 at 1440/820/390 (inline text link in a sentence, 24px floor); 0 rows
RM-06 | PASS | 1440,820,390 | 4ffb7e53 | rows show ID, title, category, status chip, tags, star (44x44), View (50x44), Edit/Delete (44x44); row checkbox 32x32 with a 44x44 ::after hit area; no h-overflow at 820/390
RM-16 | PASS | 1440 | 4ffb7e53 | "★ Featured only" 44px: aria-pressed false→true, GET …&featured=true; second click returns to false
RM-17 | PASS | 1440 | 4ffb7e53 | typing "mediamtx" applies GET ?search=mediamtx (10 rows); Enter makes no extra request and keeps the 10 rows
RM-18 | PASS | 1440,820,390 | 4ffb7e53 | icon button "Clear filters" appears with an active filter: 50x44 at 1440/820, 258x44 at 390; real click empties the input and restores 25 rows
RM-19 | PASS | 1440,820,390 | 4ffb7e53 | header "Select all resources on this page" (32x32 with 44x44 ::after hit area at all widths): 26 checked (25 rows + header); bar Approve/Reject/Delete/Clear Selection 44px; second click clears to 0
RM-20 | PASS | 1440 | 4ffb7e53 | row checkbox "Select cdl_convert" aria-checked true; header becomes "mixed"
RM-21 | PASS | 1440 | 4ffb7e53 | "Clear Selection" (44px) leaves 0 rows checked
RM-22 | PASS | 1440 | 4ffb7e53 | bar Approve opens "Approve 1 resource? This publishes the selected resource to the live catalog immediately. You can still edit or remove it afterwards." Cancel/Approve 1 44px
RM-23 | PASS | 1440 | 4ffb7e53 | Cancel closes the approve dialog, focus returns to "Approve", wrapper recorded 0 mutations
RM-25 | PASS | 1440 | 4ffb7e53 | bar Reject opens "Reject Selected Resource — … provide a reason (minimum 10 characters)." "0/10 characters minimum"; Cancel/Confirm Rejection (disabled)/Close 44px
RM-26 | PASS | 1440 | 4ffb7e53 | "ab": Confirm Rejection stays disabled; after " a valid reason here" it is enabled
RM-27 | PASS | 1440 | 4ffb7e53 | Cancel closes the reject dialog, focus returns to "Reject", 0 mutations
RM-29 | PASS | 1440 | 4ffb7e53 | bar Delete opens "Delete 1 resource? This permanently deletes the selected resource from the catalog, including any bookmarks, favorites, and journey references… This cannot be undone." naming cdl_convert; Cancel/Delete 44px
RM-30 | PASS | 1440 | 4ffb7e53 | Cancel closes, 0 mutations, focus returns to the bar's Delete button
RM-33 | PASS | 1440 | 4ffb7e53 | "View cdl_convert" (50x44 link, href /resource/190396); real click lands /resource/190396, h1 "cdl_convert"
RM-34 | PASS | 1440 | 4ffb7e53 | "Edit cdl_convert" opens "Edit Resource #190396 — Make changes to the resource below. Click save when done."; fields edit-title/url/category/status/subcategory/subsubcategory/kind/format/provider/skill-level 44px, description 96px, featured switch 24px
RM-35 | PASS | 1440 | 4ffb7e53 | row Delete opens "Delete Resource — Are you sure you want to delete "cdl_convert"? This action cannot be undone." Cancel/Delete 44px
RM-36 | PASS | 1440 | 4ffb7e53 | Cancel closes, 0 mutations, focus returns to "Delete cdl_convert"
RM-39 | PASS | 1440 | 4ffb7e53 | "25 / page" select lists 25/50/100 (44px): 50 → limit=50 and 50 rows, 100 → limit=100 and 100 rows, back to 25 rows
RM-40 | PASS | 1440,820,390 | 4ffb7e53 | paginator Previous (44) | Page 1, current page (32) | Go to page 2 | Go to page 154 | Next (44) at 1440: Next → page=2 (input 2), Previous → input 1, Go to page 154 → page=154; at 820 and 390 numbered links 44x44 / 45x44, Previous 100x44, Next 75x44, page input 64x44
RM-41 | PASS | 1440 | 4ffb7e53 | "Page number, 1 to 154" input: 7 + Enter → GET ?page=7
RM-42 | PASS | 1440 | 4ffb7e53 | 9 then blur → ?page=9; 0 clamps to 1 and 9999 to 154 (input shows the clamped value); "abc" sets aria-invalid with "Enter a whole number between 1 and 154."
RM-43 | PASS | 1440 | 4ffb7e53 | ?create=1 opens "Add New Resource" and ?resourceId=190396 opens "Edit Resource #190396" (one-shot by design, ResourceManager.tsx:907-937 strips the param after opening, so reload shows the plain list); ?status=rejected shows "Resources (25 of 147)" REJECTED rows and ?page=3 shows page input 3, both kept after reload

RM-07 | PASS | 1440 | 4ffb7e53 | header "Search…" (44px) real keys "libsvtav1": GET ?page=1&limit=25&sort=newest&search=libsvtav1&status=approved → 1 row
RM-08 | PASS | 1440 | 4ffb7e53 | "Show filters and tools" → "Hide filters and tools"; reveals Search by title or URL, category, status, sort, rows-per-page, Featured only and page controls, all 44px
RM-09 | PASS | 1440 | 4ffb7e53 | filter search "mediamtx": ?sort=newest&search=mediamtx&status=approved → 10 rows
RM-10 | PASS | 1440 | 4ffb7e53 | category select lists All Categories + 9 categories (44px each); Media Tools: ?category=Media+Tools → only Media Tools rows; All Categories restores the trigger label and 6 distinct categories on the page
RM-11 | PASS | 1440 | 4ffb7e53 | status select: Pending → PENDING rows (18, status=pending), Rejected → REJECTED (25), Withdrawn → WITHDRAWN (25), All Status mixes PENDING/APPROVED/WITHDRAWN (no status param), Approved → APPROVED
RM-12 | PASS | 1440 | 4ffb7e53 | sort options Newest first/Oldest first/Title A–Z/Title Z–A (44px); Newest first: first rows cdl_convert, PyTorchVideoCompression, MediaMTX…
RM-13 | PASS | 1440 | 4ffb7e53 | Oldest first: ?sort=oldest, first rows 184739 MPEG Standards Documentation, 184740 Versatile Video Coding (VVC), 184741 Publicly Available MPEG Stan…
RM-14 | PASS | 1440 | 4ffb7e53 | Title A–Z: ?sort=name-asc, first rows 190060 100-4K (BVI-1004K) Test Sequence, 185020 100ms: RTMP vs WebRTC vs HLS, 189810 151st MPEG Meeting Report
RM-15 | PASS | 1440 | 4ffb7e53 | Title Z–A: ?sort=name-desc, first rows 189878 µStreamer (ustreamer), 185531 µPlayer: Lightweight Video Player, 184905 µPlayer

## Batch 2 (RM write rows and dialogs). QA rows [QA-audit-1029] S11 rm1..rm6 (190500, 190496..190499, 190501) created for these rows and all deleted (ledger); 190496 was public-approved for about a minute for RM-24 and 190499 was created approved for RM-32; all return 404
RM-24 | PASS | 1440 | 4ffb7e53 | QA row 190496 only: bar Approve → "Approve 1" → POST /api/admin/resources/bulk/approve {"ids":[190496]} → 200, toast "Resources Approved Successfully approved 1 resource(s)."
RM-28 | PASS | 1440 | 4ffb7e53 | QA row 190497 only: bar Reject + reason "QA audit bulk reject reason" → POST /api/admin/resources/bulk/reject {"ids":[190497],"reason":…} → 200, toast "Resources Rejected Successfully rejected 1 resource(s)."; row shows REJECTED
RM-31 | PASS | 1440 | 4ffb7e53 | QA rows 190496+190497 only: bar Delete → "Delete 2 resources?" → POST /api/admin/resources/bulk/delete {"ids":[190496,190497]} → 200, toast "Resources Deleted Successfully deleted 2 resource(s)."; GET 404 for both
RM-32 | PASS | 1440 | 4ffb7e53 | star (44x44, "Feature on the home page: [QA…] S11 rm5") on QA row 190499: PATCH /api/admin/resources/190499/featured {"featured":true} → 200, aria-pressed true, second click {"featured":false} → 200, false; INJECTED 500 on the PATCH with the star on ("Remove from the home page: …"): aria-pressed stays true and toast "The server hit an error. Nothing was changed. Please try again."
RM-37 | PASS | 1440 | 4ffb7e53 | QA row 190498: row Delete → "Delete Resource — Are you sure you want to delete "[QA-audit-1029] S11 rm4"?" → DELETE /api/admin/resources/190498 → 200, toast "Resource Deleted The resource has been permanently deleted.", row leaves the list; GET 404
RM-38 | UNVERIFIED | - | 4ffb7e53 | deleting a pre-existing production resource is destructive on real data (rule); the delete dialog and Cancel were driven on cdl_convert in RM-35/36 and RM-37 was confirmed on a QA row
RM-44 | PASS | 1440 | 4ffb7e53 | Edit Resource #190500 (QA): blank Title → "Title is required", no request; new title takes real keys
RM-45 | PASS | 1440 | 4ffb7e53 | URL of the QA row set to the real cdl_convert URL: PUT /api/admin/resources/190500 → 409, inline "Another resource already uses this URL (id 190396: "cdl_convert"). URLs must be unique."; dialog stays; the real row untouched
RM-46 | PASS | 1440 | 4ffb7e53 | #edit-description (96px) takes real keys ("QA edited description for the S2-4 edit rows."); the saved text is in the PUT body
RM-47 | PASS | 1440 | 4ffb7e53 | category select lists nine categories; choosing Media Tools / Encoding & Codecs resets subcategory to "Select subcategory"
RM-48 | PASS | 1440 | 4ffb7e53 | status select options Approved/Pending/Rejected; choosing Rejected reveals the rejection-reason field; switching back to Pending works
RM-49 | PASS | 1440 | 4ffb7e53 | "Rejection reason * (shown to the contributor)" (#edit-rejection-reason); Save Changes with it empty → "Rejection reason is required (minimum 10 characters)", no request
RM-50 | PASS | 1440 | 4ffb7e53 | subcategory select lists the category's subcategories (Media Tools → "Color Grading & Correction Tools"; Encoding & Codecs → Codecs); choosing Codecs enables sub-subcategory (disabled before)
RM-51 | PASS | 1440 | 4ffb7e53 | sub-subcategory disabled until a subcategory is chosen; under Community Groups it lists Online Forums / Slack & Meetups, under Encoding & Codecs > Codecs it lists AV1, HEVC, VP9; AV1 chosen and saved (API subSubcategory "AV1")
RM-52 | PASS | 1440 | 4ffb7e53 | Kind override is a native select (#edit-kind 44px: Automatic — Events, Tools, Libraries, Standards, Events, Protocols, Other); chose Libraries; PATCH /api/admin/resources/190500/kind {"kind":"libraries"} → 200; admin API then returns kind "libraries"
RM-53 | PASS | 1440 | 4ffb7e53 | "Curated placement" switch 44x24 (#edit-featured, toggles false→true); Save sends PATCH /api/admin/resources/190500/featured {"featured":true} → 200 before the PUT; metadata.featured true
RM-54 | PASS | 1440 | 4ffb7e53 | Format select (Not yet classified, Tool, Library, Player, SDK, API service…): Library saved as resourceFormat "library"
RM-55 | PASS | 1440 | 4ffb7e53 | Provider select (Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS…): GitHub saved as provider "github"
RM-56 | PASS | 1440 | 4ffb7e53 | Skill level select (Not yet classified, Beginner, Intermediate, Advanced, All levels): Intermediate saved as skillLevel "intermediate"
RM-57 | PASS | 1440 | 4ffb7e53 | Save Changes on the QA row: PUT /api/admin/resources/190500 {category:"Encoding & Codecs",subcategory:"Codecs",subSubcategory:"AV1",resourceFormat:"library",provider:"github",skillLevel:"intermediate",…} → 200, toast "Resource updated Changes to "[QA-audit-1029] S11 rm1" were saved."; dialog closes
RM-58 | PASS | 1440 | 4ffb7e53 | Cancel on the real cdl_convert Edit dialog closes it, focus returns to "Edit cdl_convert", 0 mutations (wrapper-blocked)
RM-59 | PASS | 1440 | 4ffb7e53 | Add New Resource (?create=1): Title input 44px takes real keys; empty submit → "Title is required"
RM-60 | PASS | 1440 | 4ffb7e53 | URL input 44px; empty → "URL is required"; the real cdl_convert URL → POST /api/admin/resources → 409 "Another resource already uses this URL (id 190396: "cdl_convert")…", dialog stays open (no row created)
RM-61 | PASS | 1440 | 4ffb7e53 | Description textarea 96px takes real keys and is sent in the POST body ("QA duplicate url probe for the S2-4 rows.")
RM-62 | PASS | 1440 | 4ffb7e53 | Category * select lists nine categories; empty submit shows "Category is required"
RM-63 | PASS | 1440 | 4ffb7e53 | Status select Approved/Pending/Rejected (default Pending)
RM-64 | PASS | 1440 | 4ffb7e53 | Subcategory disabled ("Select category first") until a category is chosen, then lists that category's subcategories (General Tools → "API Libraries & SDKs", "Build Scripts & Automation", …)
RM-65 | PASS | 1440 | 4ffb7e53 | Sub-subcategory disabled ("Select subcategory first"); still disabled after choosing "API Libraries & SDKs" because it has none
RM-66 | PASS | 1440 | 4ffb7e53 | Kind override options Automatic (classified on save), Tools, Libraries, Standards, Events, Protocols, Other
RM-67 | PASS | 1440 | 4ffb7e53 | "Feature this resource" checkbox 16x16 inside a 303x49 label (wrapper hit area, ruling); real click toggles it (true)
RM-68 | PASS | 1440 | 4ffb7e53 | Format select lists Not yet classified, Tool, Library, Player, SDK, API service…
RM-69 | PASS | 1440 | 4ffb7e53 | Provider select lists Not yet classified, Self-hosted, GitHub, YouTube, Vimeo, AWS…
RM-70 | PASS | 1440 | 4ffb7e53 | Skill level select lists Not yet classified, Beginner, Intermediate, Advanced, All levels
RM-71 | PASS | 1440 | 4ffb7e53 | "[QA-audit-1029] S11 rm6" typed (title, URL, description, category General Tools, subcategory API Libraries & SDKs): Create Resource → POST /api/admin/resources → 201, toast "Resource Created The new resource was saved as pending…", dialog closes; row appears pending in the admin list; deleted afterwards
RM-72 | PASS | 1440 | 4ffb7e53 | Cancel in Add closes the dialog and sends no request (0 mutations)
RM-73 | PASS | 1440 | 4ffb7e53 | validation blocks the request (Title/URL/Category required, blank title, rejection reason minimum 10); 409 duplicate URL seen live on POST and PUT; INJECTED 500 on PUT: dialog stays open with "The server hit an error. Nothing was changed. Please try again."; Cancel then closes it
RM-74 | UNVERIFIED | - | 4ffb7e53 | saving a pre-existing production resource changes real data (rule); Save was exercised on the QA row in RM-57 and Cancel on a real row in RM-58
