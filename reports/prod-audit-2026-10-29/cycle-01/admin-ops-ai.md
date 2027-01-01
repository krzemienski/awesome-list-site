# admin-ops-ai sweep (production c2e640a1)

EN-01 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-02 | PASS | 1440 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail
EN-03 | UNVERIFIED | - | needs enrichment list failure in-tab; /api/enrichment/jobs is shared with dashboard so injection takes down whole dashboard
EN-04 | UNVERIFIED | - | needs zero enrichment jobs; production has 33
EN-05 | PASS | 1440 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail
EN-06 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-07 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-08 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-09 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-10 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-11 | PASS | 1440 | Job Control batch size: blank/1.5/0/-3/51 -> invalid + Start disabled; 1 and 50 valid; 0 writes
EN-12 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-13 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-14 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-15 | PASS | 1440,390 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
EN-16 | PASS | 1440 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail
EN-17 | PASS | 1440 | owner grant: Start enrichment confirmed, batch 1 unenriched -> job #35 processing, enriched resource 190396 (cdl_convert) 1/1; cost ~$0.056
EN-18 | UNVERIFIED | - | needs zero resources matching filter; production has 2,737 unenriched
EN-19 | UNVERIFIED | - | needs active/failed-start job states
EN-20 | UNVERIFIED | - | non-production failed start only
EN-21 | PASS | 1440 | job #35 observed pending -> processing (0 -> 1 processed) via /api/enrichment/jobs polling
EN-22 | PASS | 1440 | active job #35 showed Cancel Job button
EN-23 | UNVERIFIED | - | Keep running branch not exercised on job #35
EN-24 | PASS | 1440 | owner grant: Cancel Job dialog "Cancel this enrichment job?" -> Cancel job: job #35 status cancelled, processed 1, completedAt set
EN-25 | UNVERIFIED | - | non-production cancellation failure only
EN-26 | PASS | 1440 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail
EN-27 | PASS | 1440 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail
EN-28 | PASS | 1440 | fresh tab, /api/enrichment/jobs/:id rejected: dialog "Couldn't load this job's details" + Retry + Close
EN-29 | PASS | 1440 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail
EN-30 | PASS | 1440 | Enrichment tab: stats, 34-job table, show-all, job controls, advanced fields, start-confirm cancelled (no POST, jobs stay 33), job #24 detail
EN-31 | PASS | 1440 | job #34 (41 events): expand via click, Enter and Space; Tab advances to next event; aria-expanded toggles, label Show/Hide detail
RS-01 | PASS | 1440,390 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
RS-02 | PASS | 1440,390 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
RS-03 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-04 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-05 | PASS | 1440,390 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
RS-06 | PASS | 1440,390 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
RS-07 | PASS | 1440,390 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
RS-08 | PASS | 1440,390 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
RS-09 | PASS | 1440,390 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only; 390: no h-overflow, controls >=44px except shared breadcrumb Home 39x24
RS-10 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-11 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-12 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-13 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-14 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-15 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-16 | PASS | 1440 | fresh tab, /api/researcher/config rejected: preview shows "Could not reach the server" and Launch stays disabled (no Retry button)
RS-17 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-18 | UNVERIFIED | - | needs an active research run
RS-19 | UNVERIFIED | - | submit validation would launch a paid run if valid; not driven
RS-20 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-21 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-22 | PASS | 1440 | owner grant: Launch confirmed ($0.25 cap, 3 turns, target 1): run #104 -> budget_stopped, cost $0.2741, 2 turns, 0 discoveries, "Reached maximum budget ($0.25)"
RS-23 | PASS | 1440 | jobs failure -> Launch disabled; error with Retry. active-run and preflight-failure guards not shown
RS-24 | UNVERIFIED | - | non-production failed launch only
RS-25 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-26 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-27 | PASS | 1440 | fresh tab, /api/researcher/jobs/103 rejected: "Couldn't load run #103" + Retry + Start another run
RS-28 | UNVERIFIED | - | needs an active run
RS-29 | UNVERIFIED | - | needs an active run
RS-30 | UNVERIFIED | - | needs an active run
RS-31 | UNVERIFIED | - | needs active run (policy: no write/paid production action)
RS-32 | UNVERIFIED | - | needs an active run polling
RS-33 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-34 | PASS | 1440 | run #91 failed: FAILED badge, phases not reached, "Run failed — relaunch it" with API 400 text
RS-35 | PASS | 1440 | run #96 STOPPED AT BUDGET: "Budget cap reached ($10.00)"; Relaunch with a higher cap -> researcher form, focus on Budget cap (value left $3.00, not prefilled)
RS-36 | UNVERIFIED | 1440 | ended-empty seen on run #91 ("This run saved no discoveries"); active-empty needs a running job, none exist
RS-37 | PASS | 1440 | fresh tab, discoveries?jobId rejected: "Couldn't load this run's discoveries" + Retry
RS-38 | FAIL | 390 | FAIL-1: 275 discovery URL links 296x24 (<44px) at 390 touch; .local/verify-evidence/rem1029/sweep1/admin-ops/rs-390-discovery-url-targets.png
RS-39 | PASS | 1440 | owner grant: approved real discovery #2321 cdl_convert -> resource 190396 approved; job 103 approved=1
RS-40 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-41 | PASS | 1440 | owner grant: rejected real discovery #2320 gradekit with reason; left pending list; job 103 rejected=1; no resource created
RS-42 | PASS | 1440 | "Review later — go to job history" leaves run view to Researcher > Job History; Done button present
RS-43 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-44 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-45 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-46 | PASS | 1440 | fresh tab, jobs?limit rejected: "Couldn't load research jobs" + Retry; populated + Load more seen earlier
RS-47 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-48 | PASS | 1440 | fresh tab, discoveries rejected: "Couldn't load pending discoveries" + Retry; populated seen earlier
RS-49 | PASS | 1440 | Researcher form/preview/launch-confirm/approve-all/reject dialogs; cancelled, network log GET-only
RS-50 | UNVERIFIED | - | bulk publish write (policy: no write/paid production action)
RS-51 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-52 | PASS | 1440 | run #103 view, ?jobId=999999 empty state, event log/agent graph tabs, Load more 20->40 of 103, job details dialog
RS-53 | PASS | 1440 (820/390 measured earlier) | real keys: tablist reachable by Tab, ArrowRight moves tab, 3px focus ring; Launch dialog traps focus over 3 Tabs, Escape closes and returns focus to Launch research run (never Enter). Offline/motion not driven
GH-01 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-02 | PASS | 1440 | fresh tab, only /api/config rejected: "Couldn't load the repository settings" + Retry; Pull/export stay disabled
GH-03 | UNVERIFIED | - | needs no configured repository
GH-04 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-05 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-06 | UNVERIFIED | - | GitHub import write (policy: no write/paid production action)
GH-07 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-08 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-09 | UNVERIFIED | - | GitHub export write (policy: no write/paid production action)
GH-10 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-11 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-12 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-13 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-14 | PASS | 1440 | fresh tab, sync-status/history delayed 9s: "Loading sync activity…" with busy indicator; no-activity text shown for history while loading
GH-15 | UNVERIFIED | - | needs pending/processing/partial rows; only completed/failed exist
GH-16 | PASS | 1440 | details expanded + sync-status rejected: "Couldn't load the sync queue" + Retry rendered in Sync Status card
GH-17 | PASS | 1440 | injected sync-history failure -> "could not be loaded." + Retry; Retry cleared it
GH-18 | PASS | 1440 | View Commit on GitHub is a link to github.com/krzemienski/awesome-video/commit/be0c146 with target=_blank rel=noopener noreferrer (not clicked)
GH-19 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-20 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-21 | UNVERIFIED | - | needs empty history; 49 jobs exist
GH-22 | PASS | 1440,820,390 | GitHub: pull/export confirms cancelled (0 writes), repo editor validation+reset, job #45 failed log; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
GH-23 | UNVERIFIED | - | API-only dry-run POST is a write-class call; not made
RW-01 | PASS | 1440,820,390 | Research workspace: 4 notes, note dialog, Review candidates -> ?jobId=103, Escape closes; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
RW-02 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
RW-03 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
RW-04 | PASS | 1440,820,390 | Research workspace: 4 notes, note dialog, Review candidates -> ?jobId=103, Escape closes; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
RW-05 | PASS | 1440,820,390 | Research workspace: 4 notes, note dialog, Review candidates -> ?jobId=103, Escape closes; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
RW-06 | PASS | 1440,820,390 | Research workspace: 4 notes, note dialog, Review candidates -> ?jobId=103, Escape closes; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
RW-07 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
RW-08 | PASS | 1440,820,390 | Research workspace: 4 notes, note dialog, Review candidates -> ?jobId=103, Escape closes; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
RW-09 | PASS | 1440,820,390 | Research workspace: 4 notes, note dialog, Review candidates -> ?jobId=103, Escape closes; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-01 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-02 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-03 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-04 | UNVERIFIED | - | validation job run (policy: no write/paid production action)
EX-05 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-06 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-07 | UNVERIFIED | - | link-check job run (policy: no write/paid production action)
EX-08 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
EX-09 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
EX-10 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
EX-11 | UNVERIFIED | - | needs active check (policy: no write/paid production action)
EX-12 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-13 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-14 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-15 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-16 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
EX-17 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-18 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-19 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-20 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-21 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-22 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
EX-23 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
EX-24 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
EX-25 | UNVERIFIED | - | DB backup write (policy: no write/paid production action)
EX-26 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
EX-27 | PASS | 1440,820,390 | Export: confirms cancelled; JSON/CSV/MD/OPML downloads 200 non-empty; history 1-20 of 230 pagination; no validation results; no backups; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-01 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-02 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-03 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-04 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-05 | UNVERIFIED | - | DB write (policy: no write/paid production action)
DB-06 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-07 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-08 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-09 | UNVERIFIED | - | DB write (policy: no write/paid production action)
DB-10 | UNVERIFIED | - | non-production seed result only
DB-11 | UNVERIFIED | - | non-production seed result only
DB-12 | UNVERIFIED | - | non-production seed request failure only
DB-13 | PASS | 1440,820,390 | Database: 41 tables/92,431 rows; seed confirm cancel; RESEED gate foo/reseed disabled, RESEED enabled, cancelled; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
DB-14 | UNVERIFIED | - | needs empty tableStats/upstream stats failure; stats failure takes down whole dashboard
US-01 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-02 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
US-03 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
US-04 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-05 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-06 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-07 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-08 | PASS | 1440 | download 200 text/csv 135 rows (earlier)
US-09 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-10 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-11 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-12 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-13 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-14 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-15 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-16 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-17 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-18 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-19 | UNVERIFIED | - | role write (policy: no write/paid production action)
US-20 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-21 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-22 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-23 | UNVERIFIED | - | user delete (policy: no write/paid production action)
US-24 | PASS | 1440,820,390 | Users: 135 rows/7 pages, search, sorts, reveal, role+delete dialogs cancelled under fetch write-guard (0 writes), self row has no Edit/Delete, CSV 200; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
US-25 | PASS | 820,390 | table scrolls inside container (sw 832/cw 308); Edit role button 44x44 and in view after scrollLeft max
LH-01 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-02 | PASS | 1440 | fresh tabs, per-endpoint failures: scan history "Couldn't load scan history"+Retry; problem links "Couldn't load problem links"+Retry; status + member reports earlier
LH-03 | UNVERIFIED | - | needs state before any scan; scan #9 exists
LH-04 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-05 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-06 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-07 | UNVERIFIED | - | link-check run (policy: no write/paid production action)
LH-08 | UNVERIFIED | - | needs an active scan
LH-09 | UNVERIFIED | - | needs an active scan
LH-10 | UNVERIFIED | - | needs an active scan
LH-11 | UNVERIFIED | - | cancel needs active scan (policy: no write/paid production action)
LH-12 | UNVERIFIED | - | needs a failed/cancelled scan
LH-13 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-14 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-15 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-16 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-17 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-18 | PASS | 1440 | isolated injection on /api/admin/link-reports: member reports panel shows "Couldn't load member link reports" + Retry while dashboard stays up; Retry re-fires (still fails while patch active)
LH-19 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-20 | UNVERIFIED | - | needs a populated member report; 0 reports
LH-21 | UNVERIFIED | - | resolve write; 0 open reports (policy: no write/paid production action)
LH-22 | UNVERIFIED | - | dismiss write; 0 open reports (policy: no write/paid production action)
LH-23 | UNVERIFIED | - | before-scan and during-scan states need no completed scan / an active scan; production has completed scan #9 and none running
LH-24 | FAIL | 390 | FAIL-2: Link Health Recent failures URL links 356x28 and resource titles 54x16 at 390 touch (<44px), 37 sub-44px links; .local/verify-evidence/rem1029/sweep1/admin-ops/lh-390-problem-link-targets.png
LH-25 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-26 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-27 | PASS | 1440,390 | 7-check trend chart with legend Healthy/Broken/Redirects/Timeouts; chart 276px wide at 390 with no page overflow; tooltip not observable via synthetic or CDP hover (recharts shows none) so tooltip itself unverified
LH-28 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-29 | PASS | 1440 | Link Health: scan #9 3799+20+7=3826; run confirms cancelled (status stays completed #9); Open/Resolved/Dismissed; Timeouts filter empty
LH-30 | PASS | 1440,390 | Recent failures region scrolls both axes at 390 (sw 795/cw 316, scrolled to 200,0); resource links internal, external links target=_blank rel=noopener noreferrer; but links under 44px = FAIL-2
LH-31 | UNVERIFIED | - | non-production failure only
LH-32 | UNVERIFIED | 390 | reduced-motion: 0 running animations, no overflow; arrow-key/keyboard sweep of Link Health selects not driven; full real-touch sweep not driven
DG-01 | PASS | 1440 | Digests: transport Available, queue 0, Refresh refetches
DG-02 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
DG-03 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
DG-04 | PASS | 1440 | Digests: transport Available, queue 0, Refresh refetches
DG-05 | PASS | 1440 | Digests: transport Available, queue 0, Refresh refetches
DG-06 | PASS | 1440 | Digests: transport Available, queue 0, Refresh refetches
DG-07 | PASS | 1440 | Digests: transport Available, queue 0, Refresh refetches
AU-01 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-02 | PASS | 1440 | injected fetch failure on audit-logs -> "Couldn't load the audit log" + Retry; after restore Retry -> 26 rows
AU-03 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
AU-04 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-05 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-06 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-07 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-08 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-09 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-10 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-11 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
AU-12 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-13 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-14 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-15 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-16 | PASS | 1440,820,390 | Audit: 17,237 events; ID filter rejects 0/-5/>int4 without request; 50 rows; pager; entry dialog; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-17 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
AU-18 | PASS | 1440,820,390 | Contact inbox: 1 message, Enter opens, reveal/mask, mailto, Escape; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-19 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
AU-20 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
AU-21 | UNVERIFIED | - | not driven: needs injected failure/empty/active state, or 820/390 pass not reached
AU-22 | PASS | 1440,820,390 | Contact inbox: 1 message, Enter opens, reveal/mask, mailto, Escape; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-23 | PASS | 1440,820,390 | Contact inbox: 1 message, Enter opens, reveal/mask, mailto, Escape; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-24 | PASS | 1440,820,390 | Contact inbox: 1 message, Enter opens, reveal/mask, mailto, Escape; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-25 | PASS | 1440,820,390 | Contact inbox: 1 message, Enter opens, reveal/mask, mailto, Escape; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-26 | PASS | 1440,820,390 | Contact inbox: 1 message, Enter opens, reveal/mask, mailto, Escape; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
AU-27 | PASS | 1440,820,390 | Contact inbox: 1 message, Enter opens, reveal/mask, mailto, Escape; 820/390: no page h-overflow, no target <44px (shared breadcrumb Home 39x24 only)
