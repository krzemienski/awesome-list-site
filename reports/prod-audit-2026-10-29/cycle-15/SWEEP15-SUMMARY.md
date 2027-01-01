# Sweep 15 summary (final, 2026-11-03 05:35Z)

Production at the end: `604f3306` (`/api/version` == `origin/main`). Sweep 15 started on `d4af2a16`, and five deploys happened during it.

**Verdict: NOT CLEAN.** It found four real defects. All four are fixed and re-checked on production. The clean-sweep counter stays at 0 of 2. Sweep 16 has to run on one revision with no deploys during it.

## Defects found in this sweep

| ID | Defect | Fix | Production re-check |
|---|---|---|---|
| NEW-037 | Optional contact and breadcrumb chunks never re-fetched after a failed load. The browser caches a failed `import()` per URL. | PR #175 (ineffective), then #177: retry the import with `?retry=n` | `e3eb1fc0`: 820, 1024, 1440 and 390 recover, and the dialog opens (`e2e-evidence/s15/deploy-e3eb1fc0/`) |
| NEW-038 | /advanced "Clear all" sat off-screen at 390 | PR #176 `flex-wrap` | `8103be92`: 390, 820 and 1440, and a real click clears the filters |
| NEW-039 | Sign-in "Can't check your sign-in status": Retry never reloads Clerk after the script failed | PR #181: Retry reloads when Clerk never loaded | `22c3b78d`: 1440, 820 and 390 land on "Welcome back" (`e2e-evidence/s15/new039-prod/`) |
| NEW-041 | Approve on a researcher discovery published on one click with no confirm | PR #183: confirm dialog in `useDiscoveryReview` | `604f3306`: 1440 and 390 dialog, Cancel and Escape keep 2322 pending (`e2e-evidence/s15/new041-prod/`) |

Withdrawn: NEW-040. The breadcrumb measured at 24px was the visually hidden `sr-only` shell breadcrumb (PR #182 closed unmerged). OBS-1, the consent banner over the pager, was an artifact of a 2800px-tall viewport. At the real 390x844 the two do not overlap.

## Engagement work shipped alongside (owner brief, 2026-11-02 21:49)

- PR #178: tag pages count only the facets they render. Cold tag TTFB p75 on production went from 0.975 s to 0.433 s.
- PR #179: resource pages show the category plus "More like this" above the fold, sending `resource_next_step_clicked`. The `/submit` funnel now sends events.
- PR #180: automated browsers (`navigator.webdriver`) send no analytics, and site-error counting no longer includes extension, aborted or offline noise.

## Lane tallies (unique IDs, from each lane file)

| Lane | Rows | PASS | PARTIAL | UNVERIFIED | FAIL |
|---|---|---|---|---|---|
| public-core | 66 | 61 | 0 | 5 | 0 |
| public-secondary | 63 | 42 + 5 PASS with UNVERIFIED sub-parts | 0 | 15 (account, sign-in or theme writes) | 1, PS-049 = NEW-039, fixed |
| a11y | 63 | 13 | 0 | 50 (44 SH rows moved to s15-sh, plus screen-reader and touch) | 0 |
| admin-content | 239 | 230 | 0 | 9 (each a write on real data) | 0 |
| admin-ops | 132 | 89 | 16 | 27 | 0 |
| admin-ai | 116 | 74 | 11 | 31 | 0 |
| sh (signed-in shell) | 44 | 30 (SH-43 PASS by lead) | 1 | 13 | 0 |
| member | 81 | not run: needs an owner throwaway member account (D5) | | | |

UNVERIFIED rows each name their reason: a paid AI run, a write on real data, an export to the real repo, a member account, Sign out, the theme picker, real touch, or a state production cannot show.

## Production side effects this sweep

- Researcher run #107 ($0.90). Discovery 2323 was approved by mistake (s15-admin-ai incident), creating resource 190582 "Shrinkerr". The owner chose to keep it. Discovery 2322 is still pending.
- One awesome-lint validation run.
- Link Health scan #10, started and cancelled at 260 of 3,827.
- Export runs added audit-log history.
- QA rows: every `[QA-audit-1102] S15` row was deleted. An admin search returns 0, and `/api/categories` shows 0 `[QA-]` entries.

## Carried to sweep 16

- RS-40 at 820 and 390 is now done. Still open: GH-02, 16, 17 and 20 at 820, the SH-09, 12, 13 and 14 loading and failure states via `route --abort`, the `/sign-in` keyboard walk at 820 and 390, and reduced motion at 390.
- The member lane (81 rows) once the owner provides a member account.
