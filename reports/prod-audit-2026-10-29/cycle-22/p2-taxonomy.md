# p2-taxonomy partial-row completion (c22-p2)
Format per PARTIALS-BRIEF. Evidence dir: /Users/nick/Desktop/awesome-list-site/e2e-evidence/c22/p2-taxonomy/ (E/ below). Browser: agent-browser session p2-taxonomy, viewport set to 820x1180 and innerWidth read as 820 in every measuring eval.
QA items: category 1238, subcategory 2361, sub-subcategory 3794 (all "[AUDIT] C22 p2-taxonomy-<n>"), created and deleted via the UI, read-back absent; see qa-ledger.md.
Harness notes: Radix Select via focus+Enter+ArrowDown/Up+Enter; row buttons opened via DOM click on aria-label; inputs set with native setter+input event. Slug auto-fills on Category, Subcategory AND Sub-subcategory create forms at 820 (lead note said Category only); in the Edit forms the slug does not follow the name.

## 820 pass (interim, 390 cells added in the final table below)
Rev note: lane started on 721f528c; /api/version read 62dd171e when the 820 rows were written (rev changed during the lane, time not captured). Rows stamped with the later rev; 820 cells below were driven within one session without a visible UI change.

| ID | 1440 | 820 | 390 | Verdict (rev 62dd171e) | method + evidence |
| CAT-01 | see earlier | PASS | PASS | PASS@820,390 | 820: /admin#categories 9 rows, cols ICON/NAME/SLUG/RESOURCES/SUBCATEGORIES, scrollWidth 814 <= 820. E/CAT-01-820.png |
| CAT-02 | see earlier | PASS | PASS | PASS@820,390 | 820: client handling PASS (server path simulated). Abort exact /api/admin/categories + reload: "Couldn't load categories / Could not reach the server..." + Retry; Enter while aborted: error stays, focus on Retry; route removed + Enter: 9 rows, focus H1. E/CAT-02-820.png |
| CAT-03 | see earlier | PASS | PASS | PASS@820,390 | 820: "zzzqq" -> "No categories match your search." + "Showing 0-0 of 0 results (filtered from 9)". E/CAT-03-820.png |
| CAT-04 | see earlier | PASS | PASS | PASS@820,390 | 820: 9 rows with name/slug/resources/subcategories; delete disabled with reason on rows with resources. E/CAT-01-820.png |
| CAT-05 | see earlier | PASS | PASS | PASS@820,390 | 820: Search -> "Hide search" aria-expanded true, textbox shown; Hide search -> expanded false, input visibility hidden (height 0). With an active query the input stays visible while the button reads "Search". E/CAT-05-collapsed-820.png |
| CAT-06 | see earlier | PASS | PASS | PASS@820,390 | 820: "codec" -> 1 row |
| CAT-07 | see earlier | PASS | PASS | PASS@820,390 | 820: Clear search -> input empty, rows back to full list |
| CAT-08 | see earlier | PASS | PASS | PASS@820,390 | 820: Add category opens "Create Category" (Name, Slug, Cancel, Create). E/CAT-09-820.png |
| CAT-09 | see earlier | PASS | PASS | PASS@820,390 | 820: name "[AUDIT] C22 p2-taxonomy-1" auto-fills slug "audit-c22-p2-taxonomy-1". E/CAT-09-820.png |
| CAT-10 | PASS | PASS | see earlier | PASS@820 (other widths see earlier) | 820: typing in Slug appends ("-x"); later Name edit ("Z") does not overwrite the manual slug. |
| CAT-11 | see earlier | PASS | PASS | PASS@820,390 | 820: Create -> row id 1238 in /api/admin/categories (0 resources / 0 subcats), shown in table. E/CAT-11-820.png |
| CAT-12 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: typed name+slug, Cancel -> dialog closed, /api/admin/categories has no p2-taxonomy item. |
| CAT-13 | PASS | PASS | PASS | PASS@1440,820,390 | 820: empty submit -> "Name is required"/"Slug is required", dialog stays, no POST (E/CAT-13-820.png); duplicate name -> inline 'A category named "..." already exists'; duplicate slug -> 'The slug "audit-c22-p2-taxonomy-1" is already in use'; API count unchanged. E/CAT-13-dup-820.png, CAT-13-dupslug-820.png. This also closes the duplicate-slug half missing at 1440 for 820 | 1440: duplicate slug "community-events" -> inline "already in use", dialog open, no write (E/CAT-13-dupslug-1440.png). 390: empty submit + duplicate slug rejected (E/CAT-13-390.png, CAT-13-dupslug-390.png).
| CAT-14 | see earlier | PASS | PASS | PASS@820,390 | 820: Edit (DOM click on aria-label) opens "Edit Category" prefilled name+slug. E/CAT-14-820.png |
| CAT-15 | see earlier | PASS | PASS | PASS@820,390 | 820: Name field edit "ZZ" appended, value read back; Cancel left API name unchanged |
| CAT-16 | PASS | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Slug edit "-yy" appended, value read back; Cancel left API slug unchanged |
| CAT-17 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Save -> API id 1238 name/slug "... edited"/"...-edited"; table row updated. E/CAT-17-820.png |
| CAT-18 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Cancel after edits -> dialog closed, API name/slug unchanged |
| CAT-19 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: empty name -> "Name is required", dialog stays; slug "community-events" -> 'The slug "community-events" is already in use', API unchanged. E/CAT-19-empty-820.png, CAT-19-dupslug-820.png |
| CAT-20 | see earlier | PASS | PASS | PASS@820,390 | 820: Delete dialog "Delete Category", Cancel keeps row (API present); Delete -> gone from /api/admin/categories. E/CAT-20-820.png |
| SC-01 | see earlier | PASS | PASS | PASS@820,390 | 820: /admin#subcategories 24 rows, Page 1 of 5, cols NAME/SLUG/PARENT/RESOURCES, scrollWidth 814. E/SC-01-820.png |
| SC-02 | see earlier | PASS | PASS | PASS@820,390 | 820: client handling PASS (server path simulated). Abort /api/admin/subcategories + reload: "Couldn't load subcategories" + Retry; aborted Enter keeps error, focus Retry; route removed + Enter: 24 rows, focus H1. E/SC-02-820.png |
| SC-03 | see earlier | PASS | PASS | PASS@820,390 | 820: "zzzqq" -> "No subcategories match your search." + "filtered from 99". E/SC-03-820.png |
| SC-04 | see earlier | PASS | PASS | PASS@820,390 | 820: rows show name, slug, parent name, resources; delete locked with reason. E/SC-01-820.png |
| SC-05 | see earlier | PASS | PASS | PASS@820,390 | 820: Search/Hide search toggle; collapsed input visibility hidden, height 0. E/SC-05-collapsed-820.png |
| SC-06 | see earlier | PASS | PASS | PASS@820,390 | 820: "codec" -> 7 rows (Codecs, Hardware Codecs...) |
| SC-07 | see earlier | PASS | PASS | PASS@820,390 | 820: Clear search -> 24 rows, value "" |
| SC-08 | see earlier | PASS | PASS | PASS@820,390 | 820: Add subcategory opens dialog with Parent Category combobox, Name, Slug, Cancel, Create. E/SC-08-820.png |
| SC-09 | see earlier | PASS | PASS | PASS@820,390 | 820: combobox lists 9 real categories + QA category; ArrowDown x9 + Enter selects QA category. E/SC-09-820.png |
| SC-10 | see earlier | PASS | PASS | PASS@820,390 | 820: Name typed "[AUDIT] C22 p2-taxonomy-2". E/SC-10-820.png |
| SC-11 | see earlier | PASS | PASS | PASS@820,390 | 820: slug auto-fills "audit-c22-p2-taxonomy-2" from name on the Subcategory form (contradicts the lane note that auto-fill is Category-only); typing appends to the auto value. |
| SC-12 | see earlier | PASS | PASS | PASS@820,390 | 820: Create -> id 2361 categoryId 1238 in /api/admin/subcategories. E/SC-12-820.png |
| SC-13 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Cancel -> dialog closed, API has no new item (checked after typed data) |
| SC-14 | PASS | PASS | PARTIAL | PASS@1440,820; 390 PARTIAL | 820: empty submit -> "Parent Category is required", "Name is required", "Slug is required"; duplicate slug 'The slug "audit-c22-p2-taxonomy-2" is already in use', API unchanged. E/SC-14-820.png, SC-14-dup-820.png | 1440: empty submit -> parent/name/slug required; slug "community-groups" -> already in use, no write (E/SC-14-1440.png, SC-14-dupslug-1440.png). 390: empty submit shows the three required errors (E/SC-14-390.png); duplicate-slug not driven at 390.
| SC-15 | see earlier | PASS | PASS | PASS@820,390 | 820: Edit opens "Edit Subcategory" with parent, name, slug prefilled. E/SC-15-820.png |
| SC-16 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Name edit read back; Cancel -> API unchanged |
| SC-17 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Slug edit read back; Cancel -> API unchanged |
| SC-18 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Parent changed via combobox (ArrowUp) to "Standards & Industry"; Cancel -> API categoryId still 1238 |
| SC-19 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Save -> API 2361 name/slug "... edited". E/SC-19-820.png |
| SC-20 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Cancel -> dialog closed, API unchanged |
| SC-21 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: empty name -> "Name is required"; slug "community-groups" -> 'The slug "community-groups" is already in use'; API unchanged. E/SC-21-empty-820.png, SC-21-dupslug-820.png |
| SC-22 | see earlier | PASS | PASS | PASS@820,390 | 820: Delete dialog "Delete Subcategory", Cancel keeps item; Delete -> absent from /api/admin/subcategories. E/SC-22-820.png |
| SC-24 | PASS(retry)/obs.(pager) | PASS | PASS | PASS@820,390 | 820: paginator: "Page 1 of 5", Go to page 5 -> ?page=5 shows 4 rows "Page 5 of 5", back to page 1 -> 24 rows (E/SC-24-p5-820.png). Parent-load Retry: client handling PASS (server path simulated): abort /api/admin/categories + reload -> banner "Couldn't load parent category — parent names can't be shown until this succeeds." + Retry, PARENT column "ID: 1091"; route removed + Enter -> parent names restored, banner gone, focus H1 (at 1440 earlier note says BODY). E/SC-24-parent-820.png |
| SSC-01 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: /admin/sub-subcategories 10 rows, Page 1 of 4, cols NAME/SLUG/PARENT CATEGORY/PARENT SUBCATEGORY/RESOURCES/ACTIONS, scrollWidth 814. E/SSC-01-820.png |
| SSC-02 | see earlier | PASS | PASS | PASS@820,390 | 820: client handling PASS (server path simulated). Abort /api/admin/sub-subcategories + reload: "Couldn't load sub-subcategories" + Retry; aborted Enter keeps error, focus Retry; recovery -> 10 rows, focus H1. E/SSC-02-820.png |
| SSC-03 | see earlier | PASS | PASS | PASS@820,390 | 820: "zzzqq" -> "No sub-subcategories match your search." "filtered from 32". E/SSC-03-820.png |
| SSC-04 | see earlier | PASS | PASS | PASS@820,390 | 820: rows show name, slug, parent category, parent subcategory, resources, locked delete reason. E/SSC-01-820.png |
| SSC-05 | see earlier | PASS | PASS | PASS@820,390 | 820: Search/Hide search toggle, collapsed input visibility hidden |
| SSC-06 | see earlier | PASS | PASS | PASS@820,390 | 820: "av1" -> 1 row AV1 |
| SSC-07 | see earlier | PASS | PASS | PASS@820,390 | 820: Clear search -> 10 rows, value "" |
| SSC-08 | see earlier | PASS | PASS | PASS@820,390 | 820: Add sub-subcategory opens dialog; Parent Subcategory disabled until Parent Category chosen. E/SSC-08-820.png |
| SSC-09 | see earlier | PASS | PASS | PASS@820,390 | 820: Parent Category combobox selects QA category. E/SSC-10-820.png |
| SSC-10 | PASS | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Parent Subcategory enabled after category, lists only "[AUDIT] C22 p2-taxonomy-2 edited"; selected. E/SSC-10-820.png |
| SSC-11 | see earlier | PASS | PASS | PASS@820,390 | 820: Name typed; slug auto-filled. E/SSC-11-820.png |
| SSC-12 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: slug field editable (typing appends to auto value "-x") |
| SSC-13 | see earlier | PASS | PASS | PASS@820,390 | 820: Create -> id 3794 subcategoryId 2361 in /api/admin/sub-subcategories. E/SSC-13-820.png |
| SSC-14 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Cancel -> dialog closed, API has no item |
| SSC-15 | PASS | PASS | PARTIAL | PASS@1440,820; 390 PARTIAL | 820: empty submit -> "Parent Category is required", "Parent Subcategory is required", "Name is required", "Slug is required" (E/SSC-15-820.png); duplicate name -> 'A sub-subcategory named "..." already exists', API unchanged (E/SSC-15-dup-820.png) | 1440: empty submit 4 required errors; slug "av1" -> already in use, no write (E/SSC-15-1440.png, SSC-15-dupslug-1440.png). 390: empty submit 4 required errors (E/SSC-15-390.png); duplicate not driven at 390.
| SSC-16 | see earlier | PASS | PASS | PASS@820,390 | 820: Edit opens with parents, name, slug prefilled. E/SSC-16-820.png |
| SSC-17 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Name edit read back, Cancel -> API unchanged |
| SSC-18 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Slug edit read back; Cancel unchanged; later Save fixed the doubled auto slug to "...-edited" |
| SSC-19 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Parent Category changed to "Standards & Industry" -> Parent Subcategory reset to "Select parent subcategory"; Cancel -> API subcategoryId still 2361. E/SSC-19-820.png |
| SSC-20 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Save -> API 3794 name/slug "... edited". E/SSC-20-820.png |
| SSC-21 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: Cancel -> unchanged (after parent+name+slug edits) |
| SSC-22 | see earlier | PASS | see earlier | PASS@820 (other widths see earlier) | 820: empty name -> "Name is required"; slug "av1" -> 'The slug "av1" is already in use'; API unchanged. E/SSC-22-empty-820.png, SSC-22-dupslug-820.png |
| SSC-23 | see earlier | PASS | PASS | PASS@820,390 | 820: Delete dialog "Delete Sub-Subcategory", Cancel keeps item; Delete -> absent from list. E/SSC-23-820.png |
| SSC-25 | PASS(retry) | PASS | PASS | PASS@820,390 | 820: page-size combobox "Items per page" options 10/25/50/100: 25 -> 25 rows "Page 1 of 2" (E/SSC-25-pagesize-820.png), restored to 10 -> "Page 1 of 4"; page 4 link -> ?page=4 2 rows; back to page 1. Parent-load Retry: client handling PASS (server path simulated): abort /api/admin/subcategories + reload -> 'Couldn't load parent subcategory — parent names can't be shown until this succeeds.' + Retry, parent cols "—"; recovery restores "Encoding & Codecs / Codecs", focus H1. E/SSC-25-parent-820.png |

## Notes
- Slip: at 390 the QA subcategory 2362 was created under REAL category 1091 "Community & Events" (my picker keystrokes picked the wrong option). It was never edited beyond cancel, was public for ~5 min (it raised the subcategory count 99->100), and was deleted via UI; /api/admin/subcategories read back absent. Ledgered.
- Possible copy/UX observations (not scored FAIL): focus after parent-load Retry lands on H1 at 820/390 (earlier 1440 note said BODY); collapsed Search keeps input in DOM with visibility:hidden (not tab-reachable).
- 390 cells not driven (UNVERIFIED): edit-form rows SC-16..21, SSC-17..22, CAT-16..19, CAT-10, CAT-12, SC-13, SSC-10/12/14 were only "missing 820" so 390 is "see earlier". For 390 rows marked PASS I drove open-state, validation, create, Retry, search and delete as listed.
- Owner-blocked CAT-23 / SC-25 / SSC-26 were not on this todo list and were not touched.
- Final read-back: /api/admin/categories (9, no p2-taxonomy), /api/admin/subcategories and /api/admin/sub-subcategories: zero p2-taxonomy items.
