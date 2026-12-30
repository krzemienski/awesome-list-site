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
| JN-01 | ux-admin-content | `/admin/journeys` | Load journeys | /api/admin/journeys | P2 |
| JN-02 | ux-admin-content | Journeys list | Activate `Retry` after failure | UI/client state; no direct API named | P2 |
| JN-03 | ux-admin-content | Journeys list | Load with no journeys | UI/client state; no direct API named | P2 |
| JN-04 | ux-admin-content | Journeys list | Inspect populated journeys | /api/admin/journeys | P0 |
| JN-05 | ux-admin-content | Journey row | Activate `Steps` | /api/admin/journeys/:id/steps | P0 |
| JN-06 | ux-admin-content | Journey Steps dialog | Load steps | UI/client state; no direct API named | P2 |
| JN-07 | ux-admin-content | Journey Steps dialog | Activate `Retry` after request failure | UI/client state; no direct API named | P2 |
| JN-08 | ux-admin-content | Journey Steps dialog offline | Activate `Retry` | UI/client state; no direct API named | P2 |
| JN-09 | ux-admin-content | Journey Steps dialog | Open journey with zero steps | UI/client state; no direct API named | P2 |
| JN-10 | ux-admin-content | Journey Steps dialog | Inspect populated grouped steps | UI/client state; no direct API named | P0 |
| JN-11 | ux-admin-content | Journey Steps dialog | Open `Add step` | UI/client state; no direct API named | P2 |
| JN-12 | ux-admin-content | Step editor | Edit `Title *`, including blank | UI/client state; no direct API named | P0 |
| JN-13 | ux-admin-content | Step editor | Edit `Description` | UI/client state; no direct API named | P0 |
| JN-14 | ux-admin-content | Step editor resource picker | Toggle `Pick resource`/`Change`/`Close picker` | /api/resources?limit=10 | P0 |
| JN-15 | ux-admin-content | Resource picker | Type a title search | /api/resources?search=…&limit=10 | P0 |
| JN-16 | ux-admin-content | Resource picker results | Choose a resource | /api/resources/:id | P0 |
| JN-17 | ux-admin-content | Resource picker selected badge | Activate `Clear resource` | UI/client state; no direct API named | P0 |
| JN-18 | ux-admin-content | Resource picker | Exercise no-results, error, offline, and `Retry` | UI/client state; no direct API named | P2 |
| JN-19 | ux-admin-content | Step editor | Toggle `Mark this step as optional` | UI/client state; no direct API named | P0 |
| JN-20 | ux-admin-content | Add Step footer | Confirm `Add step` on a real journey | /api/admin/journeys/:id/steps | P0 |
| JN-21 | ux-admin-content | Step editor footer | Cancel Add/Edit | UI/client state; no direct API named | P0 |
| JN-22 | ux-admin-content | Journey step | Activate `Move … up` | /api/admin/journeys/:id/steps/reorder | P0 |
| JN-23 | ux-admin-content | Journey step | Activate `Move … down` | /api/admin/journeys/:id/steps/reorder | P0 |
| JN-24 | ux-admin-content | Linked journey resource | Activate resource link | UI/client state; no direct API named | P0 |
| JN-25 | ux-admin-content | Multi-resource step | Open remove-resource, cancel, or confirm removal | /api/admin/journeys/:journeyId/steps/:stepId | P0 |
| JN-26 | ux-admin-content | Journey step | Open `Edit`, change fields, and save | UI/client state; no direct API named | P0 |
| JN-27 | ux-admin-content | Journey step | Open `Delete`, cancel, or confirm | UI/client state; no direct API named | P0 |
| JN-28 | ux-admin-content | Journey step mutations | Inspect failure copy on a non-production fixture | UI/client state; no direct API named | P2 |
| JN-29 | ux-admin-content | Journey manager and step dialogs | Complete keyboard, 44px-target, focus-return, and reduced-motion sweep | UI/client state; no direct API named | P2 |
