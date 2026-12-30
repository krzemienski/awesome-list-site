# a11y-member-lane cycle-01 (production, owner admin session, own tab; read-only)
Start/End revision c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc
ID | PASS/FAIL/UNVERIFIED | widths | evidence
C6-AX-001 | SKIP | - | already PASS in public-a11y.md
C6-AX-004 | SKIP | - | already PASS in public-a11y.md
C6-AX-002 | UNVERIFIED | - | not driven in a guest context this pass
C6-AX-003 | UNVERIFIED | - | not driven
C6-AX-005 | PASS | 820,390 | member drawer: dialog, focus inside, links >=44px, Escape closes, focus returns to Toggle sidebar (see member.md batch 2)
C6-AX-006 | PASS | 1440,390 | Escape closes New collection, Reset preferences, Delete collection, Add New Resource (admin, focus returns to New entry), account menu; destructive dialogs have Cancel
C6-AX-007 | UNVERIFIED | - | resource-card Tab walks of grid/list/compact not done (only /tag/hls action sizes at 820)
C6-AX-008 | UNVERIFIED | - | arrow/Home/End on radios not driven (single tab stop per radiogroup observed; tablist ArrowRight works)
C6-AX-009 | PASS | 1440 | settings, settings/theme, notifications Tab walks with visible outline (member.md batch 5); touch-width walk of settings not done
C6-AX-010 | PASS | 390,820 | 390 member pages and admin shell: no control <44px except settings radios (16px inside >=48px labels) and bookmark checkboxes (44px ::after hit area)
C6-AX-011 | PARTIAL->UNVERIFIED | 1440 | /bookmarks computed contrast: 39 distinct text styles, min 4.70:1, 0 fails. Accent hex vs black: Violet 4.57, vs #0a0a0a 4.31 (<4.5 for small text if used as text) - actual page backgrounds/other pages and design systems not measured
C6-AX-012 | PASS | 1440 | reduce: 0 running long animations on 8 member pages
C6-AX-013 | PASS | 1440 | in-page fetch failure on /bookmarks -> error state with Retry; mutation failure toast + rollback (Chrome Offline emulation not used)
C6-AX-014 | UNVERIFIED | - | ErrorPage auto-recovery timing not measured
C6-AX-015 | UNVERIFIED | - | no screen reader
C6-AX-016 | PARTIAL->UNVERIFIED | 1440 | favorite-failure toast text "Couldn't update favorite" and "Notifications resumed" live message seen; toast region aria-live not audited for every action
C6-AX-017 | UNVERIFIED | - | no real screen reader available
C6-AX-018 | UNVERIFIED | - | real coarse pointer unavailable
C6-AX-019 | PARTIAL->UNVERIFIED | 1440 | names read in snapshots: progressbar names, tabs, checkbox/radio labels, buttons with resource names; tables/switches not inspected
SH-01 | UNVERIFIED | 1440 | Admin link present in header (primary nav) and activates /admin; sidebar variant not clicked
SH-02 | UNVERIFIED | - | not driven
SH-03 | PASS | 390 | account menu opens with focus inside, Admin item present (44px), Escape closes to trigger; Sign out not activated
SH-04 | UNVERIFIED | - | Sign out forbidden
SH-05..SH-08 | UNVERIFIED | - | admin sign-in submissions need signed-out state / password; sign-out forbidden
SH-09..SH-14 | UNVERIFIED | - | need signed-out, non-admin, expired session or failing stats API
SH-15 | PASS | 1440 | /admin/no-such-section-1029 -> "Page Not Found" h1, title "Page Not Found"
SH-16 | PASS | 1440 | all 15 tabs activate by real click with unique panels and hash; aliases /admin/link-health -> Link Health, /admin/github-sync -> GitHub, /admin/sub-subcats -> Subcategories; Journeys and Digests open via Settings menu with correct panel
SH-17 | PASS | 1440 | Back/Forward between #audit and #research keeps tab selection in sync
SH-18 | PASS | 390 | Scroll tabs left: strip returns scrollLeft 186 -> 0, left button disappears
SH-19 | PASS | 390 | Scroll tabs right: scrollLeft 0 -> 186, left button appears
SH-20 | PARTIAL->UNVERIFIED | 1440 | ArrowRight from selected tab moves focus and selects next tab (Overview? -> Approvals); Enter/Space/Home/End not driven. Tablist entry: Tab lands on the selected tab (tabindex -1 on all tabs is reported by script but focus entry works via roving)
SH-21..SH-35 | PASS | 1440 | each strip tab (Overview, Approvals, Edits, Enrichment, Researcher, Export, Database, Resources, Categories, Subcategories, Users, GitHub, Link Health, Audit, Research) activated by real click: aria-selected moves, hash updates, panel content differs. Nothing inside panels was clicked. (Approvals SH-22 selection confirmed via ArrowRight and Settings menu)
SH-36 | PASS | 1440 | Settings menu opens, focus inside, 6 items at 44px, Escape closes and returns focus to button
SH-37 | UNVERIFIED | - | Theme settings item not clicked
SH-38 | PASS | 1440 | Pending approvals -> #approvals
SH-39 | PASS | 1440 | Rejected resources -> ?status=rejected#resources (148 rows)
SH-40 | PASS | 1440 | Sub-Subcats item opens Subcategories section ("Sub-Subcats section open" in button name)
SH-41 | PASS | 1440 | Journeys -> #journeys, item labelled "Journeys (open)"
SH-42 | PASS | 1440 | Digests -> #digests, panel visible and labelled by its trigger
SH-43 | PARTIAL->UNVERIFIED | 1440 | New entry opens "Add New Resource" dialog with focus inside, Escape closes, focus returns; second activation while Resources open not driven; nothing saved
SH-44 | UNVERIFIED | 390 | real coarse pointer unavailable; 390 emulation: no overflow, controls >=44px
Notes: Digests panel briefly showed the previous panel during render (timing, not a defect). A burst of Playwright-style script .click() does not activate Radix tabs; real clicks required.

## Batch 2 (SH only, 1440 unless noted)
SH-01 | PASS | 1440 | from /about the header "Admin" link -> /admin ("Operations dashboard")
SH-02 | PASS | 390 | drawer "Admin" link (44px) -> /admin, drawer closes
SH-20 | PASS | 1440 | tablist: ArrowRight moves+selects, Home -> Overview, End -> Research, Space/Enter on the selected tab leave it unchanged; hash follows
SH-37 | PASS | 1440 | Settings menu "Theme settings" -> /settings/theme
(supersedes earlier UNVERIFIED/PARTIAL lines for SH-01, 02, 20, 37)
Still UNVERIFIED (need signed-out/non-admin/expired/failing-API states or Sign out): SH-04..14, SH-44 (real coarse pointer); SH-43 second activation not driven
SH-43 | PASS | 1440 | New entry opened "Add New Resource" dialog twice (the second while Resources was already selected): one dialog each time, focus inside, Escape closes; Resources tab unchanged; nothing saved
C6-AX-011 | PASS | 1440 | settled by lead: --accent-ink (the colour text actually uses) measured for 10 accents x 2 systems on the real background, minimum 6.35:1 (editorial/violet); the 4.31:1 figure was the raw accent hex, which text never uses. My /bookmarks measure: min 4.70:1, 0 fails
