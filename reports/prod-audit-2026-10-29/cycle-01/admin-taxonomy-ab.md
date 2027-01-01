# admin-taxonomy-ab sweep (rev c2e640a1) - ID | PASS/FAIL/UNVERIFIED | widths | evidence
CAT-10 | PASS | 1440 | create dialog: name "[QA-audit-1029] Cat A" auto-slug qa-audit-1029-cat-a; manual slug edit to qa-audit-1029-manual stuck; later name change did not overwrite the manual slug
CAT-11 | PASS | 1440 | UI Create of "[QA-audit-1029] Cat A" -> dialog closed, /api/admin/categories shows id 1220 (count 9->10), row in table
CAT-12 | PASS | 1440 | Cancel closed dialog; /api/admin/categories count unchanged (9), no QA row
CAT-13 | PASS | 1440 | empty name/slug "required" earlier verified; duplicate slug general-tools -> inline 'The slug "general-tools" is already in use', dialog stays open, no POST created (count 9)
CAT-15 | PASS | 1440 | Edit dialog prefilled; name field accepts change (read-back edit-name="[QA-audit-1029] Cat A edited")
CAT-16 | PASS | 1440 | slug field accepts change (read-back edit-slug=qa-audit-1029-cat-a-ed)
CAT-17 | PASS | 1440 | QA row 1220 saved via UI: PATCH /api/admin/categories/1220 200; API re-read shows name "[QA-audit-1029] Cat A edited" slug qa-audit-1029-cat-a-ed
CAT-18 | PASS | 1440 | Cancel after editing name+slug: API row 1220 unchanged
CAT-19 | PASS | 1440 | real keystrokes (focus, Ctrl+a, Backspace) on QA row: inline "Name is required", no PATCH sent. Duplicate slug general-tools on QA row: inline 'already in use', no PATCH, API unchanged. NOTE: agent-browser `fill ""` leaves RHF state stale (DOM empty, PATCH sent with old name) - harness artifact, matches the earlier auditor error, not filed as product bug
CAT-06 | PASS | 1440 | search box: "codec"->encoding-codecs; "media-tools" (slug)->media-tools; "CODEC" case-insensitive; "qa-audit"->QA row. (A first run looked empty only because Ctrl+a did not select and queries concatenated - harness error, redone with fill)
CAT-20 | PASS | 1440 | QA Cat B (id 1221): Delete opens confirm 'Are you sure you want to delete "[QA-audit-1029] Cat B"?'; Cancel -> still in API (count 11); Delete -> dialog closed, API count 10, id 1221 absent, table row gone
CAT-21 | PASS | 1440 | UI guard only: all 9 pre-existing categories have Delete disabled with reason ("unavailable: N resources still assigned"). No real delete attempted (none are empty; owner grant covers QA rows only)
CAT-22 | PASS | 1440,390 | with 11 rows: page size options 10/25/50/100; size 25 -> 11 rows, pager gone; size 10 -> "Page 1 of 2", Next/Previous/Go to page 2 move between pages (p2 = qa-audit-1029-cat-b). 390: no page overflow (scrollWidth 384=clientWidth), table region focusable and scrolls (672>302), pager targets 44x44, option rows 118x44. Real clicks on below-fold controls miss silently until scrollIntoView (known harness gotcha)
CAT-23 | PASS | 1440 | reversible save on real id 1091: name "Community & Events" -> "Community & Events QA1029" saved (re-read ok) -> saved original back via UI -> re-read name/slug equal to original (updatedAt 2026-10-28T00:23:44Z -> 2026-10-30T01:25:05Z only)
SC-03 | PASS | 1440 | search "zzzqq-nomatch" -> "Showing 0-0 of 0 results (filtered from 99)" + "No subcategories match your search."
SC-05 | PASS | 1440 | toggle Search <-> Hide search, input present and aria label flips
SC-06 | PASS | 1440 | "av1"->1 row, "Benchmarking"->2 rows (name), "community-groups"->1 row (slug); counts text "filtered from 99"
SC-07 | PASS | 1440 | Clear search empties input, restores 24-row first page
SC-08 | PASS | 1440 | Add subcategory opens "Create Subcategory" dialog (parent select, Name, Slug, Cancel, Create)
SC-09 | PASS | 1440 | parent select lists all 10 categories incl. QA cat; choosing Media Tools/QA cat sticks (read back from combobox)
SC-10 | PASS | 1440 | name field accepts "[QA-audit-1029] Sub A", slug auto-generates qa-audit-1029-sub-a
SC-11 | PASS | 1440 | manual slug qa-audit-1029-sub-manual persists after name change
SC-12 | PASS | 1440 | UI create "[QA-audit-1029] Sub A" under QA cat 1220 -> dialog closed, /api/admin/subcategories count 99->100, id 2350 categoryId 1220
SC-13 | PASS | 1440 | typed name then Cancel -> dialog closed, API count still 100, no CancelMe row
SC-14 | PASS | 1440 | empty submit -> "Parent Category is required","Name is required","Slug is required"; name w/o parent -> parent required; dup slug ai-machine-learning-tools -> inline 'already in use'; no POST in each case, API count unchanged
SC-15 | PASS | 1440 | row Edit opens "Edit Subcategory" prefilled (parent, name, slug)
SC-16 | PASS | 1440 | name edit read back "[QA-audit-1029] Sub A edited"
SC-17 | PASS | 1440 | slug edit read back qa-audit-1029-sub-a-ed
SC-18 | PASS | 1440 | parent change to General Tools shows in form
SC-19 | PASS | 1440 | QA row 2350 saved via UI with name+slug+parent change; API re-read: "[QA-audit-1029] Sub A edited", qa-audit-1029-sub-a-ed, categoryId 1090 (fetch hook log empty for this save, evidence is API re-read)
SC-20 | PASS | 1440 | Cancel after editing name, slug and parent: API row 2350 unchanged
SC-21 | PASS | 1440 | truly empty (Backspace) name+slug -> "Name is required","Slug is required"; bad chars -> "Slug may only contain lowercase letters, numbers, and hyphens"; dup slug -> 'already in use'; no PATCH, API unchanged
SC-25 | PASS | 1440 | reversible save on real id 2202: "Community Groups" -> "Community Groups QA1029" (re-read ok) -> saved original back -> re-read name/slug/categoryId equal to original (updatedAt only changed). NOTE: first revert attempt was skipped by my own case-pattern bug, row sat modified ~20s until revert done
