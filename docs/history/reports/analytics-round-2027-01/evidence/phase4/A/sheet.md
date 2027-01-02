# Package A fix sheet: admin screens and review (HEAD 30b7b9b3b)

Reading only. Nothing run. How often each happens in production was not measured. All live checks need sign-in.
Order: E3, E2, E14, E15, H5, E8, H13, H12, H21. Rejected: H22, H30.
Initial JavaScript: no fix adds to it (admin code is lazy; no new import reaches the public entry).
Local setup for all: one admin, one member, one approved resource R (`$R`), Clerk development keys.

## 1. E3 · high · real: unrelated writes supersede pending edit suggestions
- Who: every contributor with a pending suggestion, and the reviewing admin. Triggers: Featured toggle, Kind change, category rename, "Link is fine", URL rewrite, enrichment.
- Reproduce: member `POST /api/resources/$R/edits` (description). Then either admin toggles Featured, or `UPDATE resources SET updated_at = now() WHERE id = $R;`. Approve: 409 "Merge conflict detected", `SELECT status FROM resource_edits` = superseded. Wrong because no suggested field changed.
- Cause: conflict is judged on `updatedAt` alone: server/repositories/AuditRepository.ts:733-750 (approve), ~520 (contributor list shows "superseded"), withdrawPendingResourceEdit (SQL date_trunc test), client/src/components/admin/PendingEdits.tsx:249-255 (`hasConflict`), server/github/reviewQueue.ts:141 (Lane D).
- Compared the two fixes:
  - (a) Judge on the suggested fields. RECOMMENDED. One rule, covers every writer including ones that really change other fields (enrichment, URL rewrite, rename).
  - (b) Stop writers bumping `updatedAt`. Not enough: enrichment and URL rewrite are real changes and must bump, so edits still die. It also changes sitemap lastmod (server/routes/non-api.ts:130), the category explorer's "activity" date, exports and reviewQueue. catalogStamp would survive (xmin).
- Fix (a): new server/repositories/resourceEditStaleness.ts with `staleEditFields(edit, resource)`:
  - field stale when `JSON.stringify(current) !== JSON.stringify(proposedChanges[f].old)`, current = `f === 'tags' ? metadata.tags ?? [] : resource[f] ?? null` (same expression as the submit route, catalog-contributions.ts ~1232);
  - also stale when `resource.statusChangedAt > edit.originalResourceUpdatedAt` (today the timestamp is what stops a merge into an archived or rejected row; field comparison alone would lose that).
  - Use it in approve, in the contributor list (select the current columns there) and in withdraw (row lock + helper instead of the SQL test). GET /api/admin/resource-edits (admin-content.ts:1206) returns `staleFields`; PendingEdits reads it and can name the fields. One producer.
  - Legacy rows with client-written `old` values would read as stale: the safe direction.
  - A suggestion for a subcategory after the parent moved is still checked by `resolveCategoryPath` at approval.
- Timestamp dependents: linkRemediation.ts reads no `updatedAt` (grep), so Lane D needs no change there. Lane D owns server/github/reviewQueue.ts:141; until it uses the helper, that screen stays stricter (says "Stale" where approve would work). No data risk.
- Files: new resourceEditStaleness.ts; AuditRepository.ts (901, over 500); admin-content.ts (1907, over); PendingEdits.tsx (763, over). Nothing else.
- Live check: audit admin creates and approves a `[QA-qa-audit-<RUN_ID>]` resource; audit member suggests a description; admin toggles Featured; Approve answers 200 and the description changes. Second edit: admin changes the description first; Approve still refuses. Clean up through /api/admin/qa-rows.

## 2. E2 · high · real: editor Save writes the whole old row back
- Who: admin, plus the contributor or job whose change is lost (withdraw, approved suggestion, URL rewrite, enrichment).
- Reproduce: open R in Resources > edit. In SQL: `UPDATE resources SET description = 'changed elsewhere', status = 'withdrawn' WHERE id = $R;`. Fix a typo in the title and Save. `SELECT status, description` shows the old values restored.
- Cause: ResourceManager.tsx:1054-1072 sends the full snapshot; admin-content.ts:668-810 calls `updateResource` without `expectedRow`.
- Fix: `expectedRow` can carry it (resourcePublication.ts:95, compared under the row lock; `updateResource` already forwards it).
  - Client sends `expected`: the raw `selectedResource` values of url, status, title, description, category, subcategory, subSubcategory, resourceFormat, provider, skillLevel.
  - Route removes `expected` from the body (like `rejectionReason`), passes it as `expectedRow`, maps `StaleResourceError` to 409.
  - In resourcePublication.ts add the three facets to the field list and compare only keys present in `expected`, so syncService's `expectedRow: conflict.existing` (a catalog row that may lack facets) keeps working. resourcePublication.ts is in no package list: lead to confirm A may edit it.
  - Do not use `updatedAt` as the token: the dialog's own Kind and Featured PATCHes bump it, and Save would refuse itself.
- What the admin sees: dialog stays open with their typing; banner: "This resource changed while you were editing (status, description). Nothing was saved. Close and reopen it to see the current values." Also invalidate `['/api/admin/resources']` on 409 so reopening is fresh. Naming fields needs StaleResourceError to carry them.
- `expected` stays optional, so scripted admin PUTs behave as today.
- Files: ResourceManager.tsx (2475, over); admin-content.ts (over); resourcePublication.ts (under).
- Live check: same SQL-free version: open editor on a QA resource, change it through a second PUT, Save, see the refusal and the untouched row.

## 3. E14 · medium · real: remediation plan not refreshed after a scan
- Who: admin using Link health, each time a scan finishes (manual or scheduled) while the panel is cached.
- Reproduce: open Link health, note "Last scan #N"; Run check; wait for completion: panel still says #N until a full reload (global staleTime is Infinity, so switching tabs does not help).
- Cause: LinkHealthDashboard.tsx:323-332 invalidates history and broken-links only; LinkRemediationPanel.tsx:60-63 never goes stale. Apply rebuilds the plan server-side, so the admin confirms old counts.
- Fix: one line in that effect: invalidate `['/api/admin/link-health/remediation']`. The effect also runs on mount, which covers scans finished while away.
- Files: LinkHealthDashboard.tsx (992, over).
- Live check: after a real scan (or compare after a scheduled one) the panel's scan number matches the history. Admin sign-in.

## 4. E15 · medium-low · real: pending discoveries miss the run's last saves
- Who: admin reviewing research runs; "Approve All (N)" omits them.
- Reproduce: research_jobs row `processing` with fresh heartbeat; open /admin/researcher, expand the pending list; right after a discoveries request insert one `pending_review` research_discoveries row (job_id, title, url) and set the job `completed`. The row never appears until reload.
- Cause: ResearcherTab.tsx:370-378 stops polling when no job is active; nothing invalidates `['/api/researcher/discoveries']` (ResearchRunView.tsx:156,218 invalidate jobs only). Also cached forever across admin tab switches.
- Fix: invalidate that key when the set of active job ids changes, and set `staleTime: 0` on the pending query (:299-302). Prefix also covers the per-job key.
- Files: ResearcherTab.tsx (1177, over).
- Live check: after a real run the list count equals the run view's without reload. A paid run is needed to prove it live; otherwise local only.

## 5. H5 (T144, T145) · low · real: Delete offered for topics the server will refuse
- Who: admin deleting a category level that holds only non-approved resources. Nothing is lost (server refuses).
- Reproduce: new subcategory S; `UPDATE resources SET subcategory = '<S>', category = '<C>', status = 'pending' WHERE id = $R;`. Table shows 0, Delete and bulk select enabled, delete answers 409.
- Cause: admin GETs (admin-content.ts:1424, 1566, 1749) return approved-only `resourceCount`; GenericCrudManager.tsx:1834, 1881-1885, 2629, 2981 use it as the delete guard, while CategoryRepository.deleteX counts every status by name.
- Fix: the three GETs also return `blockingCount` from the same query the guard uses (grouped); the manager disables on `blockingCount ?? resourceCount`, still showing the approved number with a title saying why. Change the category message "counting pending and rejected ones" to "counting every status".
- Files: CategoryRepository.ts (715, over); admin-content.ts (over); GenericCrudManager.tsx (3872, over).
- Live check: Categories tab, a level with only non-approved rows has Delete disabled. Admin sign-in, no write needed if such a level exists.

## 6. E8 · low · real: empty Users page after deleting its only row
- Who: admin with more than one page of users.
- Reproduce: one more user than the page size; page 2; delete that user: "Page 2" with no rows, pager hidden.
- Cause: UsersTab.tsx:216, 570 has no clamp (ResourceManager.tsx:465 does).
- Fix: effect: `if (data && !isPlaceholderData && page > Math.max(1, totalPages)) setPage(Math.max(1, totalPages))`.
- Files: UsersTab.tsx (705, over).
- Live check: local only (would mean deleting a real account).

## 7. H13 (T79) · low · real: a handled link report can be handled again
- Who: admin on a slow connection, or two admins.
- Reproduce: throttle, Resolve a report, press Dismiss on the same row before the list refreshes; `SELECT status` = dismissed.
- Cause: server/routes/domains/link-reports.ts:157-161 updates whatever the current status is.
- Fix at cause: add `status = 'open'` to the where; when nothing updates, 404 if absent else 409 "This report was already handled." Client onError also refreshes the list. UI only offers the buttons on open rows.
- Files: link-reports.ts (165); LinkReportsPanel.tsx (198).
- Live check: PATCH a handled QA report twice: second answers 409. Needs a member report first.

## 8. H12 (T111, T113) · low · real: closing an enrichment run focuses Retry
- Who: keyboard admin, only when the coverage request failed.
- Reproduce: block /api/enrichment coverage, open a run, Close: focus on Retry.
- Cause: EnrichmentPanel.tsx:53, one selector list returns the first DOM match.
- Fix: `querySelector('[role="radio"][aria-checked="true"]') ?? querySelector('button:not(:disabled)')`.
- Files: EnrichmentPanel.tsx (82). Live check: admin, block the request, Close a run.

## 9. H21 (T206) · low (very narrow) · real: offline shows "No events recorded."
- Who: admin who reopens a run whose first fetch returned nothing, while offline.
- Reproduce: open a run with no events, go offline, collapse and reopen.
- Cause: AgentEventLog.tsx:59: `queryUnavailableReason` needs isPending; cached [] is not pending.
- Fix: treat `isPaused && events.length === 0` as offline.
- Files: AgentEventLog.tsx (236). Live check: admin, devtools offline.

## Rejected
- H22 (T23, T24): stale totals after a change in another browser are the app's normal caching (same-browser writes invalidate the prefix); page drift needs more than 100 accounts and a signup mid-fetch. Not worth a change. Whether production exceeds 100 accounts: database only.
- H30 (T234, T235, T244): T234 needs a scan longer than the whole interval; T235 is at most one 10-minute tick (both in linkHealthService.ts, Lane D's). T244: a failed refetch is already named in the dashboard's failed-requests banner (LinkHealthDashboard.tsx:396).

## New faults met
None. Note for Lane D: reviewQueue.ts:141 carries the E3 timestamp rule.

## E3 addendum: two pending suggestions on different fields of one resource (approved by the lead; confirm before building)
Approve writes only the reviewed fields (AuditRepository.ts ~800-825), so after approving A, B's `old` values still match unless A touched them.
- Submit (catalog-contributions.ts ~1232): unchanged. Both store `old` from the row as it was.
- Approve A: writes A's fields, bumps `updatedAt` (no longer read for conflicts). `statusChangedAt` is not touched.
- Approve B, different plain fields: approvable; A's change is kept.
- Approve B, same field as A: refused, marked superseded (as today).
- Tags: stored as one list, so two tag suggestions count as the same field; the second is stale.
- Category levels: if A changed a level B proposes (including one the path resolver rewrote), B is stale; if A changed only a parent, `resolveCategoryPath` validates B's merged path and refuses an impossible one without applying anything.
- Reject B: unchanged. Withdraw B after A: allowed (B is not stale).
- Admin edits list and PendingEdits: `staleFields` is recomputed per request; approving A must refetch the list (check the invalidation when building).
- Contributor "My contributions": B stays "pending", not "superseded".
- GitHub review queue (reviewQueue.ts:141, Lane D): shows B as stale until it adopts the helper; cannot apply anything wrong.
- Editor Save (E2) between submit and approval: only the suggested fields decide, so an unrelated edit no longer blocks B.
