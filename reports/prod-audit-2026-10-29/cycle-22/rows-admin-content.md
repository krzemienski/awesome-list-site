| ID | Lane | Surface | Interaction | Trigger | API dependency | Priority (P0/P1/P2) |
|---|---|---|---|---|---|---|
| SH-01 | ux-a11y | Global desktop header | Activate `Admin` | /api/auth/user | P1 |
| SH-02 | ux-a11y | Global sidebar | Activate `Admin` | /api/auth/user | P1 |
| SH-03 | ux-a11y | Account menu | Open menu, then activate `Admin` | UI/client state; no direct API named | P1 |
| SH-04 | ux-a11y | Account menu / owner session | Activate `Sign out` | /api/auth/admin-logout, /api/auth/user | P1 |
| SH-05 | ux-a11y | `/sign-in?admin` | Submit correct owner password | /api/auth/admin-login | P1 |
| SH-06 | ux-a11y | `/sign-in?admin` | Submit incorrect password | UI/client state; no direct API named | P1 |
| SH-07 | ux-a11y | `/sign-in?admin` | Submit after rate limit is reached | UI/client state; no direct API named | P1 |
| SH-08 | ux-a11y | `/sign-in?admin` | Submit while offline | UI/client state; no direct API named | P2 |
| SH-09 | ux-a11y | `/admin` guard | Load while `GET /api/auth/user` is pending | UI/client state; no direct API named | P2 |
| SH-10 | ux-a11y | `/admin` signed out | Activate `Sign in to continue →` | UI/client state; no direct API named | P1 |
| SH-11 | ux-a11y | `/admin` signed-in non-admin | Activate `Back to home →` | UI/client state; no direct API named | P1 |
| SH-12 | ux-a11y | `/admin` expired session | Activate `Sign in to continue →` after a protected 401 | UI/client state; no direct API named | P1 |
| SH-13 | ux-a11y | `/admin` initial stats | Open with `GET /api/admin/stats` pending | UI/client state; no direct API named | P2 |
| SH-14 | ux-a11y | `/admin` initial stats failure | Activate dashboard `Retry` | /api/admin/stats | P2 |
| SH-15 | ux-a11y | `/admin/<unknown>` | Open an unknown admin section | UI/client state; no direct API named | P2 |
| SH-16 | ux-a11y | `/admin/:section`, hash, aliases | Open every canonical section and aliases `link-health`, `sub-subcategories`, `sub-subcats`, `github-sync` | UI/client state; no direct API named | P2 |
| SH-17 | ux-a11y | `/admin#<tab>` and `?tab=` | Change hash/query, then use Back/Forward | UI/client state; no direct API named | P1 |
| SH-18 | ux-a11y | Admin tab strip overflow | Activate `Scroll tabs left` | UI/client state; no direct API named | P1 |
| SH-19 | ux-a11y | Admin tab strip overflow | Activate `Scroll tabs right` | UI/client state; no direct API named | P1 |
| SH-20 | ux-a11y | Admin tab strip | Use arrow keys, Enter, and Space | UI/client state; no direct API named | P1 |
| SH-21 | ux-a11y | Strip `Overview` | Activate tab | UI/client state; no direct API named | P1 |
| SH-22 | ux-a11y | Strip `Approvals` | Activate tab | UI/client state; no direct API named | P1 |
| SH-23 | ux-a11y | Strip `Edits` | Activate tab | UI/client state; no direct API named | P1 |
| SH-24 | ux-a11y | Strip `Enrichment` | Activate tab | UI/client state; no direct API named | P1 |
| SH-25 | ux-a11y | Strip `Researcher` | Activate tab | UI/client state; no direct API named | P1 |
| SH-26 | ux-a11y | Strip `Export` | Activate tab | UI/client state; no direct API named | P1 |
| SH-27 | ux-a11y | Strip `Database` | Activate tab | UI/client state; no direct API named | P1 |
| SH-28 | ux-a11y | Strip `Resources` | Activate tab | UI/client state; no direct API named | P1 |
| SH-29 | ux-a11y | Strip `Categories` | Activate tab | UI/client state; no direct API named | P1 |
| SH-30 | ux-a11y | Strip `Subcategories` | Activate tab, including return from Sub-Subcats | UI/client state; no direct API named | P1 |
| SH-31 | ux-a11y | Strip `Users` | Activate tab | UI/client state; no direct API named | P1 |
| SH-32 | ux-a11y | Strip `GitHub` | Activate tab | UI/client state; no direct API named | P1 |
| SH-33 | ux-a11y | Strip `Link Health` | Activate tab | UI/client state; no direct API named | P1 |
| SH-34 | ux-a11y | Strip `Audit` | Activate tab | UI/client state; no direct API named | P1 |
| SH-35 | ux-a11y | Strip `Research` | Activate tab | UI/client state; no direct API named | P1 |
| SH-36 | ux-a11y | Masthead `Settings` | Open/close the Settings menu | UI/client state; no direct API named | P1 |
| SH-37 | ux-a11y | Settings menu | Activate `Theme settings` | UI/client state; no direct API named | P1 |
| SH-38 | ux-a11y | Settings menu, pending count > 0 | Activate `Pending approvals` | UI/client state; no direct API named | P1 |
| SH-39 | ux-a11y | Settings menu, rejected count > 0 | Activate `Rejected resources` | UI/client state; no direct API named | P1 |
| SH-40 | ux-a11y | Settings menu | Activate `Sub-Subcats` | UI/client state; no direct API named | P1 |
| SH-41 | ux-a11y | Settings menu | Activate `Journeys` | UI/client state; no direct API named | P1 |
| SH-42 | ux-a11y | Settings menu | Activate `Digests` | UI/client state; no direct API named | P1 |
| SH-43 | ux-a11y | Masthead `New entry` | Activate twice, including while Resources is already open | UI/client state; no direct API named | P1 |
| SH-44 | ux-a11y | Entire admin shell | Sweep auth, tab, menu, focus, scroll, and motion states at real coarse pointer | UI/client state; no direct API named | P2 |
| OV-01 | ux-admin-content | `/admin#overview` Resources card | Activate card or its keyboard equivalent | /api/admin/stats, /api/categories | P0 |
| OV-02 | ux-admin-content | Overview Subcategories card | Activate card | /api/subcategories | P0 |
| OV-03 | ux-admin-content | Overview Active users card | Activate card | /api/admin/users | P0 |
| OV-04 | ux-admin-content | Overview Pending approvals card | Activate card | /api/admin/stats, /api/admin/pending-resources | P0 |
| OV-05 | ux-admin-content | Overview metric strip | Trigger partial source failure, then `Retry` | UI/client state; no direct API named | P2 |
| OV-06 | ux-admin-content | Overview Recent activity | Load activity | /api/admin/audit-logs?limit=6&offset=0 | P2 |
| OV-07 | ux-admin-content | Overview Recent activity | Activate `Retry` after failure | UI/client state; no direct API named | P2 |
| OV-08 | ux-admin-content | Overview Recent activity | Load with no audit rows | UI/client state; no direct API named | P2 |
| OV-09 | ux-admin-content | Overview Recent activity | Inspect populated six-row feed | UI/client state; no direct API named | P0 |
| OV-10 | ux-admin-content | Overview System health | Inspect all populated health rows | /api/health/ai | P0 |
| OV-11 | ux-admin-content | Overview System health | Trigger one and all health-source failures, then `Retry` | UI/client state; no direct API named | P2 |
| OV-12 | ux-admin-content | Overview Top categories | Load categories | /api/categories | P2 |
| OV-13 | ux-admin-content | Overview Top categories | Activate `Retry` after failure | /api/categories | P2 |
| OV-14 | ux-admin-content | Overview Top categories | Load with no approved-resource categories | UI/client state; no direct API named | P2 |
| OV-15 | ux-admin-content | Overview Top categories | Inspect top-five populated ranking | UI/client state; no direct API named | P0 |
| AP-01 | ux-admin-content | `/admin#approvals` | Load queue | /api/admin/pending-resources | P2 |
| AP-02 | ux-admin-content | Approvals queue | Activate `Retry` after a failed load | UI/client state; no direct API named | P2 |
| AP-03 | ux-admin-content | Approvals queue offline | Activate `Retry` | UI/client state; no direct API named | P2 |
| AP-04 | ux-admin-content | Approvals empty queue | Activate `Check again`, including offline | UI/client state; no direct API named | P2 |
| AP-05 | ux-admin-content | Approvals populated queue | Inspect table and poll update | /api/admin/pending-resources | P0 |
| AP-06 | ux-admin-content | Approvals table header | Toggle `Select all pending resources` | UI/client state; no direct API named | P0 |
| AP-07 | ux-admin-content | Approvals row | Toggle row checkbox | UI/client state; no direct API named | P0 |
| AP-08 | ux-admin-content | Approvals toolbar | Open `Bulk reject (N)` | UI/client state; no direct API named | P0 |
| AP-09 | ux-admin-content | Bulk-reject dialog | Enter short and valid rejection reasons | UI/client state; no direct API named | P0 |
| AP-10 | ux-admin-content | Bulk-reject dialog | Cancel via button, X, or Escape | /api/admin/resources/bulk/reject | P0 |
| AP-11 | ux-admin-content | Bulk-reject confirmation | Confirm selected rejection | /api/admin/resources/bulk/reject | P0 |
| AP-12 | ux-admin-content | Approvals toolbar | Open `Approve selected (N)` or `Approve all` | UI/client state; no direct API named | P0 |
| AP-13 | ux-admin-content | Bulk-approve dialog | Cancel | /api/admin/resources/bulk/approve | P0 |
| AP-14 | ux-admin-content | Bulk-approve confirmation | Confirm approval | /api/admin/resources/bulk/approve | P0 |
| AP-15 | ux-admin-content | Approvals bulk outcome | Inspect success and partial-failure result banner | UI/client state; no direct API named | P2 |
| AP-16 | ux-admin-content | Approvals row title | Open external URL icon | UI/client state; no direct API named | P0 |
| AP-17 | ux-admin-content | Approvals row | Open `Review` | UI/client state; no direct API named | P0 |
| AP-18 | ux-admin-content | Resource Details | Activate valid URL | UI/client state; no direct API named | P0 |
| AP-19 | ux-admin-content | Resource Details | Inspect malformed URL and missing description states | UI/client state; no direct API named | P0 |
| AP-20 | ux-admin-content | Resource Details | Activate `Close`, X, or Escape | UI/client state; no direct API named | P0 |
| AP-21 | ux-admin-content | Approvals row | Open `Approve`, then cancel | UI/client state; no direct API named | P0 |
| AP-22 | ux-admin-content | Approvals row approve confirmation | Confirm approval | /api/admin/resources/:id/approve | P0 |
| AP-23 | ux-admin-content | Approvals row | Open `Reject`, edit reason, then cancel | UI/client state; no direct API named | P2 |
| AP-24 | ux-admin-content | Approvals row reject confirmation | Confirm rejection | /api/admin/resources/:id/reject | P0 |
| AP-25 | ux-admin-content | Approvals table | Swipe and keyboard-scroll horizontally at narrow widths | UI/client state; no direct API named | P0 |
| ED-01 | ux-admin-content | `/admin#edits` | Load edit queue | /api/admin/resource-edits | P2 |
| ED-02 | ux-admin-content | Edit queue | Activate `Retry` after failure | UI/client state; no direct API named | P2 |
| ED-03 | ux-admin-content | Edit queue offline | Activate `Retry` | UI/client state; no direct API named | P2 |
| ED-04 | ux-admin-content | Edit queue empty | Activate `Check again`, including offline | UI/client state; no direct API named | P2 |
| ED-05 | ux-admin-content | Edit queue populated | Inspect pending rows and polling | /api/admin/resource-edits | P0 |
| ED-06 | ux-admin-content | Edit row resource title | Activate internal resource link | UI/client state; no direct API named | P0 |
| ED-07 | ux-admin-content | Edit row external-link icon | Activate external resource URL | UI/client state; no direct API named | P0 |
| ED-08 | ux-admin-content | Edit row | Open `Diff` | UI/client state; no direct API named | P0 |
| ED-09 | ux-admin-content | Edit Details conflict state | Inspect conflict detected after resource changed | UI/client state; no direct API named | P0 |
| ED-10 | ux-admin-content | Edit Details | Activate resource URL | UI/client state; no direct API named | P0 |
| ED-11 | ux-admin-content | Edit Details | Activate `Close`, X, or Escape | UI/client state; no direct API named | P0 |
| ED-12 | ux-admin-content | Edit row | Open ordinary `Approve` | UI/client state; no direct API named | P0 |
| ED-13 | ux-admin-content | Edit row conflict | Open `Approve` on conflicted suggestion | UI/client state; no direct API named | P0 |
| ED-14 | ux-admin-content | Approve Edit dialog | Cancel | /api/admin/resource-edits/:id/approve | P2 |
| ED-15 | ux-admin-content | Approve Edit confirmation | Confirm `Approve & Merge` | /api/admin/resource-edits/:id/approve | P0 |
| ED-16 | ux-admin-content | Approve Edit dialog | Inspect failed approval state | UI/client state; no direct API named | P2 |
| ED-17 | ux-admin-content | Edit row | Open `Reject` | UI/client state; no direct API named | P0 |
| ED-18 | ux-admin-content | Reject Edit dialog | Enter short and valid reasons | UI/client state; no direct API named | P0 |
| ED-19 | ux-admin-content | Reject Edit dialog | Cancel | /api/admin/resource-edits/:id/reject | P2 |
| ED-20 | ux-admin-content | Reject Edit confirmation | Confirm rejection | /api/admin/resource-edits/:id/reject | P0 |
| ED-21 | ux-admin-content | Reject Edit dialog | Inspect failed rejection state | UI/client state; no direct API named | P2 |
| ED-22 | ux-admin-content | Edit table | Swipe and keyboard-scroll horizontally | UI/client state; no direct API named | P0 |
| RM-01 | ux-admin-content | `/admin#resources` | Initial load | /api/admin/resources | P0 |
| RM-02 | ux-admin-content | Resources table | Activate `Retry` after load failure | UI/client state; no direct API named | P2 |
| RM-03 | ux-admin-content | Resources offline | Request another page, then use `Stay on page N` or `Retry` | UI/client state; no direct API named | P2 |
| RM-04 | ux-admin-content | Resources empty catalog | Load with zero total | UI/client state; no direct API named | P2 |
| RM-05 | ux-admin-content | Resources filtered-empty | Activate inline `Clear filters` | UI/client state; no direct API named | P2 |
| RM-06 | ux-admin-content | Resources populated table | Inspect rows, counts, tags, status, and horizontal overflow | /api/admin/resources | P0 |
| RM-07 | ux-admin-content | Resources header | Type in `Search…` | UI/client state; no direct API named | P0 |
| RM-08 | ux-admin-content | Resources header | Toggle `Show/Hide filters and tools` | UI/client state; no direct API named | P0 |
| RM-09 | ux-admin-content | Resource filters | Type in `Search by title or URL...` | UI/client state; no direct API named | P0 |
| RM-10 | ux-admin-content | Resource filters | Choose each category including `All Categories` | UI/client state; no direct API named | P0 |
| RM-11 | ux-admin-content | Resource filters | Choose Approved/Pending/Rejected/Withdrawn/All Status | UI/client state; no direct API named | P0 |
| RM-12 | ux-admin-content | Resource sort | Choose `Newest first` | UI/client state; no direct API named | P0 |
| RM-13 | ux-admin-content | Resource sort | Choose `Oldest first` | UI/client state; no direct API named | P0 |
| RM-14 | ux-admin-content | Resource sort | Choose `Title A–Z` | UI/client state; no direct API named | P0 |
| RM-15 | ux-admin-content | Resource sort | Choose `Title Z–A` | UI/client state; no direct API named | P0 |
| RM-16 | ux-admin-content | Resource filters | Toggle `★ Featured only` | UI/client state; no direct API named | P0 |
| RM-17 | ux-admin-content | Resource filters | Activate Search submit button or Enter | /api/admin/resources | P0 |
| RM-18 | ux-admin-content | Resource filters | Activate `Clear filters` icon | UI/client state; no direct API named | P0 |
| RM-19 | ux-admin-content | Resources header checkbox | Toggle `Select all resources on this page` | UI/client state; no direct API named | P2 |
| RM-20 | ux-admin-content | Resource row | Toggle row checkbox | UI/client state; no direct API named | P0 |
| RM-21 | ux-admin-content | Resource selection bar | Activate `Clear Selection` | UI/client state; no direct API named | P0 |
| RM-22 | ux-admin-content | Resource selection bar | Open bulk `Approve` | UI/client state; no direct API named | P0 |
| RM-23 | ux-admin-content | Bulk Approve dialog | Cancel | /api/admin/resources/bulk/approve | P0 |
| RM-24 | ux-admin-content | Bulk Approve confirmation | Confirm approval | /api/admin/resources/bulk/approve | P0 |
| RM-25 | ux-admin-content | Resource selection bar | Open bulk `Reject` | UI/client state; no direct API named | P0 |
| RM-26 | ux-admin-content | Bulk Reject dialog | Enter short and valid reasons | UI/client state; no direct API named | P0 |
| RM-27 | ux-admin-content | Bulk Reject dialog | Cancel | /api/admin/resources/bulk/reject | P0 |
| RM-28 | ux-admin-content | Bulk Reject confirmation | Confirm rejection | /api/admin/resources/bulk/reject | P0 |
| RM-29 | ux-admin-content | Resource selection bar | Open bulk `Delete` | UI/client state; no direct API named | P0 |
| RM-30 | ux-admin-content | Bulk Delete dialog | Cancel | /api/admin/resources/bulk/delete | P0 |
| RM-31 | ux-admin-content | Bulk Delete confirmation | Confirm deletion | /api/admin/resources/bulk/delete | P0 |
| RM-32 | ux-admin-content | Resource row Featured cell | Toggle star on a QA row and induce failure | /api/admin/resources/:id/featured | P2 |
| RM-33 | ux-admin-content | Resource row | Activate `View` | UI/client state; no direct API named | P0 |
| RM-34 | ux-admin-content | Resource row | Activate `Edit` | /api/resources/:id | P0 |
| RM-35 | ux-admin-content | Resource row | Activate `Delete` | UI/client state; no direct API named | P0 |
| RM-36 | ux-admin-content | Delete Resource dialog | Cancel | /api/admin/resources/:id | P0 |
| RM-37 | ux-admin-content | Delete Resource confirmation | Delete the auditor's own QA row by ID | /api/admin/resources/:id | P2 |
| RM-38 | ux-admin-content | Delete Resource confirmation | Delete a pre-existing production resource | UI/client state; no direct API named | P0 |
| RM-39 | ux-admin-content | Resources pagination | Choose 25, 50, and 100 rows per page | UI/client state; no direct API named | P0 |
| RM-40 | ux-admin-content | Resources paginator | Use Previous, Next, and numbered page links | UI/client state; no direct API named | P0 |
| RM-41 | ux-admin-content | Resources page-number input | Type a page and press Enter | UI/client state; no direct API named | P0 |
| RM-42 | ux-admin-content | Resources page-number input | Commit on blur; try invalid and out-of-range values | UI/client state; no direct API named | P0 |
| RM-43 | ux-admin-content | Resources deep links | Open `?create=1`, `?resourceId=N`, `?status=rejected`, and `?page=N`, then reload | UI/client state; no direct API named | P0 |
| RM-44 | ux-admin-content | Edit Resource | Change `Title *` | UI/client state; no direct API named | P0 |
| RM-45 | ux-admin-content | Edit Resource | Change `URL *`, including duplicate URL | UI/client state; no direct API named | P2 |
| RM-46 | ux-admin-content | Edit Resource | Change `Description` | UI/client state; no direct API named | P0 |
| RM-47 | ux-admin-content | Edit Resource | Change `Category` | UI/client state; no direct API named | P0 |
| RM-48 | ux-admin-content | Edit Resource | Change `Status` among Approved/Pending/Rejected | UI/client state; no direct API named | P0 |
| RM-49 | ux-admin-content | Edit Resource, rejected status | Edit `Rejection reason *` | UI/client state; no direct API named | P2 |
| RM-50 | ux-admin-content | Edit Resource | Change `Subcategory` | UI/client state; no direct API named | P0 |
| RM-51 | ux-admin-content | Edit Resource | Change `Sub-subcategory` | UI/client state; no direct API named | P0 |
| RM-52 | ux-admin-content | Edit Resource | Change `Kind override`, including Automatic | /api/admin/resources/:id/kind | P2 |
| RM-53 | ux-admin-content | Edit Resource | Toggle `Curated placement` | /api/admin/resources/:id/featured | P2 |
| RM-54 | ux-admin-content | Edit Resource | Change `Format` | UI/client state; no direct API named | P0 |
| RM-55 | ux-admin-content | Edit Resource | Change `Provider` | UI/client state; no direct API named | P0 |
| RM-56 | ux-admin-content | Edit Resource | Change `Skill level` | UI/client state; no direct API named | P0 |
| RM-57 | ux-admin-content | Edit Resource footer | Activate `Save Changes` on a QA row | /api/admin/resources/:id | P0 |
| RM-58 | ux-admin-content | Edit Resource footer | Activate `Cancel` | UI/client state; no direct API named | P0 |
| RM-59 | ux-admin-content | Add Resource | Edit `Title *` | UI/client state; no direct API named | P0 |
| RM-60 | ux-admin-content | Add Resource | Edit `URL *`, including duplicate URL | UI/client state; no direct API named | P2 |
| RM-61 | ux-admin-content | Add Resource | Edit `Description` | UI/client state; no direct API named | P0 |
| RM-62 | ux-admin-content | Add Resource | Choose required `Category *` | UI/client state; no direct API named | P2 |
| RM-63 | ux-admin-content | Add Resource | Choose `Status` | UI/client state; no direct API named | P0 |
| RM-64 | ux-admin-content | Add Resource | Choose `Subcategory` | UI/client state; no direct API named | P0 |
| RM-65 | ux-admin-content | Add Resource | Choose `Sub-subcategory` | UI/client state; no direct API named | P0 |
| RM-66 | ux-admin-content | Add Resource | Choose `Kind override` | UI/client state; no direct API named | P0 |
| RM-67 | ux-admin-content | Add Resource | Toggle `Feature this resource` | UI/client state; no direct API named | P0 |
| RM-68 | ux-admin-content | Add Resource | Choose `Format` | UI/client state; no direct API named | P0 |
| RM-69 | ux-admin-content | Add Resource | Choose `Provider` | UI/client state; no direct API named | P0 |
| RM-70 | ux-admin-content | Add Resource | Choose `Skill level` | UI/client state; no direct API named | P0 |
| RM-71 | ux-admin-content | Add Resource footer | Activate `Create Resource` with `[QA-audit-1026]` title | /api/admin/resources | P0 |
| RM-72 | ux-admin-content | Add Resource footer | Activate `Cancel` | /api/admin/resources | P0 |
| RM-73 | ux-admin-content | Create/Edit Resource | Exercise client validation, pending, and server-failure states | UI/client state; no direct API named | P2 |
| RM-74 | ux-admin-content | Edit Resource footer | Activate `Save Changes` on a pre-existing production resource | /api/admin/resources/:id | P0 |
| CAT-01 | ux-admin-content | `/admin#categories` | Load category list | /api/admin/categories | P2 |
| CAT-02 | ux-admin-content | Categories | Activate `Retry` after list failure | UI/client state; no direct API named | P2 |
| CAT-03 | ux-admin-content | Categories | Search with no matches | UI/client state; no direct API named | P0 |
| CAT-04 | ux-admin-content | Categories | Inspect populated rows | /api/awesome-list/nav | P0 |
| CAT-05 | ux-admin-content | Categories header | Toggle `Search`/`Hide search` | UI/client state; no direct API named | P0 |
| CAT-06 | ux-admin-content | Categories search | Type name/slug query | UI/client state; no direct API named | P0 |
| CAT-07 | ux-admin-content | Categories search | Activate `Clear search` | UI/client state; no direct API named | P0 |
| CAT-08 | ux-admin-content | Categories header | Open `Add category` | UI/client state; no direct API named | P2 |
| CAT-09 | ux-admin-content | Create Category | Edit `Name *` | UI/client state; no direct API named | P0 |
| CAT-10 | ux-admin-content | Create Category | Edit `Slug *` after auto-generation | UI/client state; no direct API named | P0 |
| CAT-11 | ux-admin-content | Create Category footer | Submit with `[QA-audit-1026]` name | /api/admin/categories | P0 |
| CAT-12 | ux-admin-content | Create Category footer | Cancel | /api/admin/categories | P0 |
| CAT-13 | ux-admin-content | Create Category | Submit empty name and duplicate slug | UI/client state; no direct API named | P2 |
| CAT-14 | ux-admin-content | Category row | Activate `Edit` | UI/client state; no direct API named | P0 |
| CAT-15 | ux-admin-content | Edit Category | Change `Name *` | UI/client state; no direct API named | P0 |
| CAT-16 | ux-admin-content | Edit Category | Change `Slug *` | UI/client state; no direct API named | P0 |
| CAT-17 | ux-admin-content | Edit Category footer | Save a QA category | /api/admin/categories/:id | P0 |
| CAT-18 | ux-admin-content | Edit Category footer | Cancel | /api/admin/categories/:id | P0 |
| CAT-19 | ux-admin-content | Edit Category | Submit empty name or duplicate slug | UI/client state; no direct API named | P2 |
| CAT-20 | ux-admin-content | Category row delete flow | Open, cancel, then delete own empty QA category | /api/admin/categories/:id | P2 |
| CAT-21 | ux-admin-content | Category row delete confirmation | Delete a pre-existing category | UI/client state; no direct API named | P0 |
| CAT-22 | ux-admin-content | Categories pagination | Change rows per page and use numbered/Previous/Next/jump controls | UI/client state; no direct API named | P0 |
| CAT-23 | ux-admin-content | Edit Category footer | Save a pre-existing category | /api/admin/categories/:id | P0 |
| SC-01 | ux-admin-content | `/admin#subcategories` | Load subcategories | /api/admin/subcategories | P2 |
| SC-02 | ux-admin-content | Subcategories | Activate `Retry` after list failure | UI/client state; no direct API named | P2 |
| SC-03 | ux-admin-content | Subcategories | Search with no matches | UI/client state; no direct API named | P0 |
| SC-04 | ux-admin-content | Subcategories | Inspect populated rows | /api/awesome-list/nav | P0 |
| SC-05 | ux-admin-content | Subcategories header | Toggle `Search`/`Hide search` | UI/client state; no direct API named | P0 |
| SC-06 | ux-admin-content | Subcategories search | Type name/slug query | UI/client state; no direct API named | P0 |
| SC-07 | ux-admin-content | Subcategories search | Activate `Clear search` | UI/client state; no direct API named | P0 |
| SC-08 | ux-admin-content | Subcategories header | Open `Add subcategory` | UI/client state; no direct API named | P0 |
| SC-09 | ux-admin-content | Create Subcategory | Choose `Parent Category *` | /api/admin/categories | P0 |
| SC-10 | ux-admin-content | Create Subcategory | Edit `Name *` | UI/client state; no direct API named | P0 |
| SC-11 | ux-admin-content | Create Subcategory | Edit `Slug *` | UI/client state; no direct API named | P0 |
| SC-12 | ux-admin-content | Create Subcategory footer | Submit with `[QA-audit-1026]` name | /api/admin/subcategories | P0 |
| SC-13 | ux-admin-content | Create Subcategory footer | Cancel | /api/admin/subcategories | P0 |
| SC-14 | ux-admin-content | Create Subcategory | Submit missing parent/name or duplicate slug | UI/client state; no direct API named | P2 |
| SC-15 | ux-admin-content | Subcategory row | Activate `Edit` | UI/client state; no direct API named | P0 |
| SC-16 | ux-admin-content | Edit Subcategory | Change `Name *` | UI/client state; no direct API named | P0 |
| SC-17 | ux-admin-content | Edit Subcategory | Change `Slug *` | UI/client state; no direct API named | P0 |
| SC-18 | ux-admin-content | Edit Subcategory | Change `Parent Category *` | UI/client state; no direct API named | P0 |
| SC-19 | ux-admin-content | Edit Subcategory footer | Save a QA subcategory | /api/admin/subcategories/:id | P0 |
| SC-20 | ux-admin-content | Edit Subcategory footer | Cancel | /api/admin/subcategories/:id | P0 |
| SC-21 | ux-admin-content | Edit Subcategory | Submit invalid fields or duplicate slug | UI/client state; no direct API named | P2 |
| SC-22 | ux-admin-content | Subcategory row delete flow | Open, cancel, then delete own empty QA subcategory | /api/admin/subcategories/:id | P2 |
| SC-23 | ux-admin-content | Subcategory row delete confirmation | Delete a pre-existing subcategory | UI/client state; no direct API named | P0 |
| SC-24 | ux-admin-content | Subcategories pagination and parent errors | Use 24-row page control/paginator; activate parent-load `Retry` | UI/client state; no direct API named | P2 |
| SC-25 | ux-admin-content | Edit Subcategory footer | Save a pre-existing subcategory | /api/admin/subcategories/:id | P0 |
| SSC-01 | ux-admin-content | `/admin/subsubcategories` or Settings → Sub-Subcats | Load list | /api/admin/sub-subcategories | P2 |
| SSC-02 | ux-admin-content | Sub-Subcategories | Activate `Retry` after list failure | UI/client state; no direct API named | P2 |
| SSC-03 | ux-admin-content | Sub-Subcategories | Search with no matches | UI/client state; no direct API named | P0 |
| SSC-04 | ux-admin-content | Sub-Subcategories | Inspect populated rows | UI/client state; no direct API named | P0 |
| SSC-05 | ux-admin-content | Sub-Subcategories header | Toggle `Search`/`Hide search` | UI/client state; no direct API named | P0 |
| SSC-06 | ux-admin-content | Sub-Subcategories search | Type name/slug query | UI/client state; no direct API named | P0 |
| SSC-07 | ux-admin-content | Sub-Subcategories search | Activate `Clear search` | UI/client state; no direct API named | P0 |
| SSC-08 | ux-admin-content | Sub-Subcategories header | Open `Add sub-subcategory` | UI/client state; no direct API named | P0 |
| SSC-09 | ux-admin-content | Create Sub-Subcategory | Choose `Parent Category *` | UI/client state; no direct API named | P0 |
| SSC-10 | ux-admin-content | Create Sub-Subcategory | Choose `Parent Subcategory *` | /api/admin/subcategories | P2 |
| SSC-11 | ux-admin-content | Create Sub-Subcategory | Edit `Name *` | UI/client state; no direct API named | P0 |
| SSC-12 | ux-admin-content | Create Sub-Subcategory | Edit `Slug *` | UI/client state; no direct API named | P0 |
| SSC-13 | ux-admin-content | Create Sub-Subcategory footer | Submit with `[QA-audit-1026]` name | /api/admin/sub-subcategories | P0 |
| SSC-14 | ux-admin-content | Create Sub-Subcategory footer | Cancel | /api/admin/sub-subcategories | P0 |
| SSC-15 | ux-admin-content | Create Sub-Subcategory | Submit missing parents/name or duplicate slug | UI/client state; no direct API named | P2 |
| SSC-16 | ux-admin-content | Sub-Subcategory row | Activate `Edit` | UI/client state; no direct API named | P0 |
| SSC-17 | ux-admin-content | Edit Sub-Subcategory | Change `Name *` | UI/client state; no direct API named | P0 |
| SSC-18 | ux-admin-content | Edit Sub-Subcategory | Change `Slug *` | UI/client state; no direct API named | P0 |
| SSC-19 | ux-admin-content | Edit Sub-Subcategory | Change parent Category, then parent Subcategory | UI/client state; no direct API named | P0 |
| SSC-20 | ux-admin-content | Edit Sub-Subcategory footer | Save a QA row | /api/admin/sub-subcategories/:id | P0 |
| SSC-21 | ux-admin-content | Edit Sub-Subcategory footer | Cancel | /api/admin/sub-subcategories/:id | P0 |
| SSC-22 | ux-admin-content | Edit Sub-Subcategory | Submit invalid fields or duplicate slug | UI/client state; no direct API named | P2 |
| SSC-23 | ux-admin-content | Sub-Subcategory row delete flow | Open, cancel, then delete own empty QA row | /api/admin/sub-subcategories/:id | P2 |
| SSC-24 | ux-admin-content | Sub-Subcategory row delete confirmation | Delete a pre-existing row | UI/client state; no direct API named | P0 |
| SSC-25 | ux-admin-content | Sub-Subcategories pagination and parent errors | Change page size/use paginator; activate parent-load `Retry` | UI/client state; no direct API named | P2 |
| SSC-26 | ux-admin-content | Edit Sub-Subcategory footer | Save a pre-existing row | /api/admin/sub-subcategories/:id | P0 |
