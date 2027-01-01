| ID | Lane | Surface | Interaction | Trigger | API dependency | Priority (P0/P1/P2) |
|---|---|---|---|---|---|---|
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
| EN-01 | ux-admin-ai | `/admin#enrichment` stats | Inspect Last enriched, Queue, and Avg cost | /api/enrichment/jobs | P2 |
| EN-02 | ux-admin-ai | Enrichment jobs | Initial load | /api/enrichment/jobs | P2 |
| EN-03 | ux-admin-ai | Enrichment jobs | Activate `Retry` after list failure | UI/client state; no direct API named | P2 |
| EN-04 | ux-admin-ai | Enrichment jobs | Load with no jobs | UI/client state; no direct API named | P2 |
| EN-05 | ux-admin-ai | Enrichment jobs | Inspect populated table | UI/client state; no direct API named | P1 |
| EN-06 | ux-admin-ai | Enrichment `Job controls & monitoring` | Expand/collapse details | UI/client state; no direct API named | P1 |
| EN-07 | ux-admin-ai | Enrichment jobs | Toggle `Show all N jobs`/`Show fewer` | UI/client state; no direct API named | P1 |
| EN-08 | ux-admin-ai | Enrichment Run job controls | Open Run job from header or Job Control | UI/client state; no direct API named | P1 |
| EN-09 | ux-admin-ai | Job Control | Choose `All Resources` or `Unenriched Only` | /api/admin/enrichment/coverage | P1 |
| EN-10 | ux-admin-ai | Job Control | Enter batch size 1–50 | UI/client state; no direct API named | P1 |
| EN-11 | ux-admin-ai | Job Control | Enter blank, fractional, 0, negative, or >50 batch size | UI/client state; no direct API named | P2 |
| EN-12 | ux-admin-ai | Job Control | Toggle advanced enrichment settings | UI/client state; no direct API named | P1 |
| EN-13 | ux-admin-ai | Advanced enrichment | Edit `Model` | /api/health/ai | P1 |
| EN-14 | ux-admin-ai | Advanced enrichment | Edit `Base URL` | UI/client state; no direct API named | P1 |
| EN-15 | ux-admin-ai | Advanced enrichment | Edit `Auth Token` | UI/client state; no direct API named | P1 |
| EN-16 | ux-admin-ai | Start Enrichment confirmation | Cancel | /api/enrichment/start | P1 |
| EN-17 | ux-admin-ai | Start Enrichment confirmation | Confirm `Start enrichment` | /api/enrichment/start | P1 |
| EN-18 | ux-admin-ai | Start Enrichment confirmation | Open with zero resources matching filter | UI/client state; no direct API named | P1 |
| EN-19 | ux-admin-ai | Enrichment launch guards | Inspect active job, loading jobs, and failed jobs states | UI/client state; no direct API named | P2 |
| EN-20 | ux-admin-ai | Start Enrichment confirmation | Inspect failed start on non-production | UI/client state; no direct API named | P2 |
| EN-21 | ux-admin-ai | Enrichment active job | Observe pending/processing progress | UI/client state; no direct API named | P2 |
| EN-22 | ux-admin-ai | Active enrichment job | Open `Cancel` | UI/client state; no direct API named | P1 |
| EN-23 | ux-admin-ai | Cancel Enrichment dialog | Choose `Keep running` | /api/enrichment/jobs/:id | P1 |
| EN-24 | ux-admin-ai | Cancel Enrichment confirmation | Confirm cancellation | /api/enrichment/jobs/:id | P1 |
| EN-25 | ux-admin-ai | Cancel Enrichment dialog | Inspect cancellation failure on non-production | UI/client state; no direct API named | P2 |
| EN-26 | ux-admin-ai | Enrichment job row | Open `Logs` | /api/enrichment/jobs/:id | P1 |
| EN-27 | ux-admin-ai | Enrichment Job Details | Load selected job | UI/client state; no direct API named | P2 |
| EN-28 | ux-admin-ai | Enrichment Job Details | Activate `Retry` after detail failure | UI/client state; no direct API named | P2 |
| EN-29 | ux-admin-ai | Enrichment Job Details | Inspect populated configuration/statistics/resources/errors and close | UI/client state; no direct API named | P2 |
| EN-30 | ux-admin-ai | Job Details Agent Graph and Agent Events | Inspect loading, waiting, empty, populated, and failed states | /api/enrichment/jobs/:id/events | P2 |
| EN-31 | ux-admin-ai | Agent Events | Expand/collapse a structured event and navigate by keyboard | UI/client state; no direct API named | P1 |
| RS-01 | ux-admin-ai | `/admin#researcher` Brief step | Choose `Auto-generate at launch` | UI/client state; no direct API named | P2 |
| RS-02 | ux-admin-ai | Researcher Brief step | Choose `Write my own` | UI/client state; no direct API named | P1 |
| RS-03 | ux-admin-ai | Custom brief | Activate `Start from a generated brief` | /api/researcher/brief | P2 |
| RS-04 | ux-admin-ai | Custom brief | Edit `Research brief` | UI/client state; no direct API named | P1 |
| RS-05 | ux-admin-ai | Researcher Focus step | Choose category or `All categories` | UI/client state; no direct API named | P1 |
| RS-06 | ux-admin-ai | Researcher Limits | Edit `Stop after (discoveries)` | UI/client state; no direct API named | P1 |
| RS-07 | ux-admin-ai | Researcher Limits | Edit `Budget cap (USD)` | UI/client state; no direct API named | P1 |
| RS-08 | ux-admin-ai | Researcher Limits | Edit `Max turns` | UI/client state; no direct API named | P1 |
| RS-09 | ux-admin-ai | Researcher Endpoint & model | Toggle advanced settings | UI/client state; no direct API named | P1 |
| RS-10 | ux-admin-ai | Advanced researcher | Edit `Orchestrator model` | /api/researcher/config?model=… | P1 |
| RS-11 | ux-admin-ai | Advanced researcher | Edit `Scout model` | UI/client state; no direct API named | P1 |
| RS-12 | ux-admin-ai | Advanced researcher | Edit `Base URL` | UI/client state; no direct API named | P1 |
| RS-13 | ux-admin-ai | Advanced researcher | Edit `Auth token` | UI/client state; no direct API named | P1 |
| RS-14 | ux-admin-ai | Advanced researcher plain HTTP | Toggle insecure-transport acknowledgement | UI/client state; no direct API named | P1 |
| RS-15 | ux-admin-ai | Researcher config preview | Change overrides and observe resolution | UI/client state; no direct API named | P1 |
| RS-16 | ux-admin-ai | Researcher config preview | Trigger `GET /api/researcher/config` failure | UI/client state; no direct API named | P2 |
| RS-17 | ux-admin-ai | Researcher config preview | Inspect current populated/preflight-blocked summaries | UI/client state; no direct API named | P1 |
| RS-18 | ux-admin-ai | Researcher active-run notice | Activate `Follow run #N` | UI/client state; no direct API named | P1 |
| RS-19 | ux-admin-ai | Researcher launch | Submit invalid brief/limits | /api/researcher/start | P1 |
| RS-20 | ux-admin-ai | Researcher launch | Open `Launch research run` with valid form | UI/client state; no direct API named | P1 |
| RS-21 | ux-admin-ai | Launch confirmation | Cancel | /api/researcher/start | P1 |
| RS-22 | ux-admin-ai | Launch confirmation | Confirm `Launch` | /api/researcher/start | P1 |
| RS-23 | ux-admin-ai | Researcher launch guards | Inspect loading/failed jobs, active run, preflight failure, and stale preview states | UI/client state; no direct API named | P2 |
| RS-24 | ux-admin-ai | Launch confirmation | Inspect failed launch on non-production | UI/client state; no direct API named | P2 |
| RS-25 | ux-admin-ai | Research run view | Open `?jobId=N` while detail loads | UI/client state; no direct API named | P2 |
| RS-26 | ux-admin-ai | Research run view missing ID | Open nonexistent `?jobId=N`, then `Start another run` | UI/client state; no direct API named | P2 |
| RS-27 | ux-admin-ai | Research run view | Activate `Retry` after non-404 detail failure | /api/researcher/jobs/:id | P2 |
| RS-28 | ux-admin-ai | Active research run | Observe phase timeline and discovery/turn/spend meters | UI/client state; no direct API named | P1 |
| RS-29 | ux-admin-ai | Active research run | Open `Cancel run` | UI/client state; no direct API named | P1 |
| RS-30 | ux-admin-ai | Cancel Research Run dialog | Dismiss/keep run | /api/researcher/jobs/:id | P1 |
| RS-31 | ux-admin-ai | Cancel Research Run confirmation | Confirm cancellation | /api/researcher/jobs/:id | P1 |
| RS-32 | ux-admin-ai | Research run polling | Interrupt job/events/discoveries poll after good data | UI/client state; no direct API named | P2 |
| RS-33 | ux-admin-ai | Research run completed | Inspect completion outcome and review focus | UI/client state; no direct API named | P2 |
| RS-34 | ux-admin-ai | Research run failed/cancelled | Inspect terminal failure/cancel outcome | UI/client state; no direct API named | P2 |
| RS-35 | ux-admin-ai | Research run budget stopped | Activate `Relaunch with a higher cap` | UI/client state; no direct API named | P1 |
| RS-36 | ux-admin-ai | Research run discoveries | Observe active-empty and ended-empty states | UI/client state; no direct API named | P2 |
| RS-37 | ux-admin-ai | Research run discoveries | Activate `Retry` after discovery-load failure | /api/researcher/discoveries?jobId=N | P2 |
| RS-38 | ux-admin-ai | Research run discovery | Inspect populated item and open external URL | UI/client state; no direct API named | P1 |
| RS-39 | ux-admin-ai | Discovery review (run, pending table, job details) | Confirm `Approve` | /api/researcher/discoveries/:id/approve | P1 |
| RS-40 | ux-admin-ai | Discovery review | Open `Reject`, edit optional reason, then Cancel | UI/client state; no direct API named | P1 |
| RS-41 | ux-admin-ai | Reject Discovery confirmation | Confirm rejection | /api/researcher/discoveries/:id/reject | P1 |
| RS-42 | ux-admin-ai | Ended research run | Activate `Done` or `Review later — go to job history` | UI/client state; no direct API named | P1 |
| RS-43 | ux-admin-ai | Research run view | Activate `Start another run` | UI/client state; no direct API named | P1 |
| RS-44 | ux-admin-ai | Research run details | Toggle raw event log and agent graph region | UI/client state; no direct API named | P1 |
| RS-45 | ux-admin-ai | Research run detail tabs | Switch `Event log` and `Agent graph`; expand an event | /api/researcher/jobs/:id/events | P2 |
| RS-46 | ux-admin-ai | Researcher canonical jobs | Exercise loading/error/empty/populated states and `Show more`/`Load more` | /api/researcher/jobs?limit=N | P2 |
| RS-47 | ux-admin-ai | `All pending discoveries & full job history` | Expand details and switch `Review Discoveries`/`Job History` | UI/client state; no direct API named | P1 |
| RS-48 | ux-admin-ai | Pending discoveries | Exercise loading/error/empty/populated states | /api/researcher/discoveries | P2 |
| RS-49 | ux-admin-ai | Pending discoveries | Open `Approve All`, then Cancel | UI/client state; no direct API named | P1 |
| RS-50 | ux-admin-ai | Approve All confirmation | Confirm bulk approval | /api/researcher/discoveries/approve-all | P1 |
| RS-51 | ux-admin-ai | Full Job History | Use `Load more`, open row Details, or open active-job Cancel | UI/client state; no direct API named | P1 |
| RS-52 | ux-admin-ai | Research Job Details dialog | Inspect loading/error/populated discoveries/log/graph states and close | UI/client state; no direct API named | P2 |
| RS-53 | ux-admin-ai | Researcher end-to-end input/motion/offline sweep | Keyboard-walk launch, run, discovery, history, and dialog controls at 820/390 | UI/client state; no direct API named | P2 |
| GH-01 | ux-admin-ai | `/admin#github` repository card | Load `GET /api/config` | UI/client state; no direct API named | P2 |
| GH-02 | ux-admin-ai | GitHub repository config | Activate `Retry` after config failure | /api/config | P2 |
| GH-03 | ux-admin-ai | GitHub repository config | Load with no configured repository | UI/client state; no direct API named | P1 |
| GH-04 | ux-admin-ai | GitHub repository card | Open `Pull` with valid target | UI/client state; no direct API named | P1 |
| GH-05 | ux-admin-ai | GitHub Pull confirmation | Cancel | /api/github/import | P1 |
| GH-06 | ux-admin-ai | GitHub Pull confirmation | Confirm `Start Import` | /api/github/import | P1 |
| GH-07 | ux-admin-ai | GitHub repository card | Open `Sync now` with valid target | UI/client state; no direct API named | P1 |
| GH-08 | ux-admin-ai | GitHub Sync confirmation | Cancel | /api/github/export | P1 |
| GH-09 | ux-admin-ai | GitHub Sync confirmation | Confirm `Start Export` | /api/github/export | P1 |
| GH-10 | ux-admin-ai | GitHub `More` | Toggle More/Less | UI/client state; no direct API named | P1 |
| GH-11 | ux-admin-ai | Target Repository editor | Enter valid `owner/repository` or GitHub URL | UI/client state; no direct API named | P1 |
| GH-12 | ux-admin-ai | Target Repository editor | Enter invalid repository | UI/client state; no direct API named | P2 |
| GH-13 | ux-admin-ai | Target Repository editor | Activate `Reset to configured repository` | UI/client state; no direct API named | P1 |
| GH-14 | ux-admin-ai | GitHub Sync Status | Observe loading and no-activity states | UI/client state; no direct API named | P2 |
| GH-15 | ux-admin-ai | GitHub Sync Status | Inspect pending, processing, completed, failed, partial, and committed-despite-error rows | /api/github/sync-status | P2 |
| GH-16 | ux-admin-ai | GitHub Sync Status | Activate `Retry` after queue failure | UI/client state; no direct API named | P2 |
| GH-17 | ux-admin-ai | GitHub Sync jobs history | Activate `Retry` after history failure | /api/github/sync-history | P2 |
| GH-18 | ux-admin-ai | Last sync / history detail | Activate `View Commit on GitHub` | UI/client state; no direct API named | P1 |
| GH-19 | ux-admin-ai | Sync jobs row | Open `Logs` | UI/client state; no direct API named | P2 |
| GH-20 | ux-admin-ai | Sync job details | Inspect partial/failed errors, then close | UI/client state; no direct API named | P2 |
| GH-21 | ux-admin-ai | Sync jobs history | Load successful empty history | UI/client state; no direct API named | P2 |
| GH-22 | ux-admin-ai | Sync jobs history | Inspect populated rows and More/Less full-list behavior | UI/client state; no direct API named | P1 |
| GH-23 | ux-admin-ai | GitHub dry-run API (no current UI control in 480a3ace) | `POST /api/admin/import-github` with `{repoUrl, dryRun:true, strictMode}` variants | UI/client state; no direct API named | P2 |
| RW-01 | ux-admin-ai | `/admin#research` | Load research notes | /api/researcher/jobs?limit=4 | P2 |
| RW-02 | ux-admin-ai | Research workspace | Activate `Retry` after notes failure | UI/client state; no direct API named | P2 |
| RW-03 | ux-admin-ai | Research workspace | Load with no jobs | UI/client state; no direct API named | P2 |
| RW-04 | ux-admin-ai | Research workspace | Inspect populated notes | UI/client state; no direct API named | P1 |
| RW-05 | ux-admin-ai | Research note | Open note | /api/researcher/jobs/:id | P1 |
| RW-06 | ux-admin-ai | Research note dialog | Load selected job detail | UI/client state; no direct API named | P2 |
| RW-07 | ux-admin-ai | Research note dialog | Activate `Retry` after detail failure | UI/client state; no direct API named | P2 |
| RW-08 | ux-admin-ai | Research note dialog | Activate `Review candidates for job #N` | UI/client state; no direct API named | P1 |
| RW-09 | ux-admin-ai | Research note dialog | Close via X/Escape | UI/client state; no direct API named | P1 |
| EX-01 | ux-admin-ops | `/admin#export` `Validation controls` | Expand/collapse details | UI/client state; no direct API named | P1 |
| EX-02 | ux-admin-ops | Export validation controls | Open `Run Validation` | UI/client state; no direct API named | P1 |
| EX-03 | ux-admin-ops | Export job confirmation | Cancel validation | /api/admin/validate | P1 |
| EX-04 | ux-admin-ops | Export job confirmation | Confirm `Run validation` | /api/admin/validate | P1 |
| EX-05 | ux-admin-ops | Export validation controls | Open `Run Link Check` | UI/client state; no direct API named | P1 |
| EX-06 | ux-admin-ops | Export job confirmation | Cancel link check | /api/admin/check-links | P1 |
| EX-07 | ux-admin-ops | Export job confirmation | Confirm `Run link check` | /api/admin/check-links | P1 |
| EX-08 | ux-admin-ops | Export link-check panel | Observe pending/processing/completed/failed/cancelled states | /api/admin/link-health/status | P1 |
| EX-09 | ux-admin-ops | Export link-check panel | Activate `Retry` after status failure | UI/client state; no direct API named | P2 |
| EX-10 | ux-admin-ops | Export link-check panel | Activate `Open Link Health for problem links` | UI/client state; no direct API named | P1 |
| EX-11 | ux-admin-ops | Export active link check | Activate `Cancel link check` | /api/admin/link-health/jobs/:id | P1 |
| EX-12 | ux-admin-ops | Export JSON Snapshot card | Activate `Download` | /api/admin/export-json | P1 |
| EX-13 | ux-admin-ops | Export CSV card | Activate `Download` | /api/admin/export-csv | P1 |
| EX-14 | ux-admin-ops | Export README.md card | Activate `Generate` | /api/admin/export | P1 |
| EX-15 | ux-admin-ops | Export OPML card | Activate `Download` | /api/admin/export-opml | P1 |
| EX-16 | ux-admin-ops | All four export cards | Exercise offline and live 5xx failures for JSON/CSV/Markdown/OPML | UI/client state; no direct API named | P2 |
| EX-17 | ux-admin-ops | `Export history & validation results` | Expand/collapse details | UI/client state; no direct API named | P1 |
| EX-18 | ux-admin-ops | Export history pagination | Activate `Previous exports` | /api/admin/audit-logs?actions=… | P1 |
| EX-19 | ux-admin-ops | Export history pagination | Activate `Next exports` | UI/client state; no direct API named | P1 |
| EX-20 | ux-admin-ops | Export history | Exercise loading, error+Retry, zero-total, empty-page, and populated states | UI/client state; no direct API named | P2 |
| EX-21 | ux-admin-ops | Validation Results | Load with no stored awesome-lint result | UI/client state; no direct API named | P2 |
| EX-22 | ux-admin-ops | Validation Results | Inspect populated valid/invalid summaries | /api/admin/validation-status | P1 |
| EX-23 | ux-admin-ops | Validation Results | Toggle `Errors (N)` | UI/client state; no direct API named | P2 |
| EX-24 | ux-admin-ops | Validation Results | Toggle `Warnings (N)` | UI/client state; no direct API named | P1 |
| EX-25 | ux-admin-ops | Full database backup | Activate `Create backup` | /api/admin/database-backups | P1 |
| EX-26 | ux-admin-ops | Full database backup list | Exercise loading, error+Retry, unconfigured, empty, and populated states | /api/admin/database-backups | P2 |
| EX-27 | ux-admin-ops | Latest database backup | Toggle `Show contents`/`Hide contents` | UI/client state; no direct API named | P1 |
| DB-01 | ux-admin-ops | `/admin#database` stats | Observe loading and populated Tables/Rows/Disk/Migrations | /api/admin/stats | P2 |
| DB-02 | ux-admin-ops | Database `Database seeding` | Expand/collapse details | UI/client state; no direct API named | P1 |
| DB-03 | ux-admin-ops | Database seeding | Open `Seed Database` | UI/client state; no direct API named | P1 |
| DB-04 | ux-admin-ops | Seed Database confirmation | Cancel | /api/admin/seed-database | P1 |
| DB-05 | ux-admin-ops | Seed Database confirmation | Confirm `Seed Database` | /api/admin/seed-database | P1 |
| DB-06 | ux-admin-ops | Database seeding | Open `Clear & Re-seed` | UI/client state; no direct API named | P1 |
| DB-07 | ux-admin-ops | Clear & Re-seed dialog | Type incorrect text, lowercase `reseed`, then exact `RESEED` | UI/client state; no direct API named | P1 |
| DB-08 | ux-admin-ops | Clear & Re-seed dialog | Cancel | /api/admin/seed-database | P1 |
| DB-09 | ux-admin-ops | Clear & Re-seed confirmation | Confirm with exact `RESEED` | /api/admin/seed-database | P1 |
| DB-10 | ux-admin-ops | Database seed result | Inspect success result on non-production | UI/client state; no direct API named | P1 |
| DB-11 | ux-admin-ops | Database seed result | Inspect partial-failure result on non-production | UI/client state; no direct API named | P2 |
| DB-12 | ux-admin-ops | Database seed result | Inspect request failure on non-production | UI/client state; no direct API named | P2 |
| DB-13 | ux-admin-ops | Database Tables panel | Inspect populated PostgreSQL table stats | UI/client state; no direct API named | P1 |
| DB-14 | ux-admin-ops | Database Tables panel | Observe missing stats/empty tableStats and upstream stats failure | UI/client state; no direct API named | P2 |
| US-01 | ux-admin-ops | `/admin/users` | Load users | /api/admin/users?page=1&limit=20 | P2 |
| US-02 | ux-admin-ops | Users table | Activate `Retry` after failure | UI/client state; no direct API named | P2 |
| US-03 | ux-admin-ops | Users table | Load empty catalog and zero search matches | UI/client state; no direct API named | P2 |
| US-04 | ux-admin-ops | Users table | Inspect populated rows | /api/admin/users | P1 |
| US-05 | ux-admin-ops | Users header | Toggle `Row actions`/`Hide row actions` | UI/client state; no direct API named | P1 |
| US-06 | ux-admin-ops | Users search | Type email or name | UI/client state; no direct API named | P1 |
| US-07 | ux-admin-ops | Users search | Activate `Clear user search` | UI/client state; no direct API named | P1 |
| US-08 | ux-admin-ops | Users header | Activate `Export CSV` | /api/admin/users/export | P2 |
| US-09 | ux-admin-ops | Users header | Inspect `Invite unavailable` disabled control | UI/client state; no direct API named | P1 |
| US-10 | ux-admin-ops | Users table | Activate `Sort by Name` repeatedly | UI/client state; no direct API named | P1 |
| US-11 | ux-admin-ops | Users table | Activate `Sort by Email` repeatedly | UI/client state; no direct API named | P1 |
| US-12 | ux-admin-ops | Users table | Activate `Sort by Role` repeatedly | UI/client state; no direct API named | P1 |
| US-13 | ux-admin-ops | Users table | Activate `Sort by Joined` repeatedly | UI/client state; no direct API named | P1 |
| US-14 | ux-admin-ops | User row email | Toggle Reveal/Mask email | UI/client state; no direct API named | P1 |
| US-15 | ux-admin-ops | Other user row | Activate `Edit` role | UI/client state; no direct API named | P1 |
| US-16 | ux-admin-ops | Role selector | Close without choosing | UI/client state; no direct API named | P1 |
| US-17 | ux-admin-ops | Role selector | Choose `User` or `Admin` | UI/client state; no direct API named | P1 |
| US-18 | ux-admin-ops | Change user role dialog | Cancel | /api/admin/users/:id/role | P1 |
| US-19 | ux-admin-ops | Change user role confirmation | Confirm `Change Role` | /api/admin/users/:id/role | P1 |
| US-20 | ux-admin-ops | Current admin row | Inspect self role/delete controls | UI/client state; no direct API named | P1 |
| US-21 | ux-admin-ops | Other user row | Activate `Delete` | UI/client state; no direct API named | P1 |
| US-22 | ux-admin-ops | Delete user dialog | Cancel | /api/admin/users/:id | P1 |
| US-23 | ux-admin-ops | Delete user confirmation | Confirm `Delete User` | /api/admin/users/:id | P1 |
| US-24 | ux-admin-ops | Users pagination | Activate Previous and Next at middle and edge pages | UI/client state; no direct API named | P1 |
| US-25 | ux-admin-ops | Users table | Swipe horizontally at 390/820 and reach Edit | UI/client state; no direct API named | P1 |
| LH-01 | ux-admin-ops | `/admin/linkhealth` | Initial load | UI/client state; no direct API named | P2 |
| LH-02 | ux-admin-ops | Link Health | Trigger failures in status/history/problem links/coverage, then `Retry` | UI/client state; no direct API named | P2 |
| LH-03 | ux-admin-ops | Link Health | Load before any scan completes | UI/client state; no direct API named | P2 |
| LH-04 | ux-admin-ops | Link Health | Inspect populated completed scan | UI/client state; no direct API named | P1 |
| LH-05 | ux-admin-ops | Link Health | Open any `Run Link Check`/`Run Check Now`/`Run full check` control | UI/client state; no direct API named | P1 |
| LH-06 | ux-admin-ops | Run Link Health confirmation | Cancel | /api/admin/link-health/run | P1 |
| LH-07 | ux-admin-ops | Run Link Health confirmation | Confirm `Run check` | /api/admin/link-health/run | P1 |
| LH-08 | ux-admin-ops | Link Health active scan | Observe pending/processing progress and polling | /api/admin/link-health/status | P1 |
| LH-09 | ux-admin-ops | Link Health active scan | Open `Cancel scan` | UI/client state; no direct API named | P1 |
| LH-10 | ux-admin-ops | Cancel scan dialog | Choose `Keep scanning` | /api/admin/link-health/jobs/:id | P1 |
| LH-11 | ux-admin-ops | Cancel scan confirmation | Confirm `Cancel scan` | UI/client state; no direct API named | P1 |
| LH-12 | ux-admin-ops | Link Health failed/cancelled scan | Inspect terminal reason and open `Run scan again` | UI/client state; no direct API named | P2 |
| LH-13 | ux-admin-ops | Link Health count tiles | Observe no-result state | UI/client state; no direct API named | P1 |
| LH-14 | ux-admin-ops | Link Health counts/status | Observe previous-completed snapshot and `degraded` status | UI/client state; no direct API named | P1 |
| LH-15 | ux-admin-ops | Member link reports | Choose `Open` status | /api/admin/link-reports?status=open | P1 |
| LH-16 | ux-admin-ops | Member link reports | Choose `Resolved` status | UI/client state; no direct API named | P1 |
| LH-17 | ux-admin-ops | Member link reports | Choose `Dismissed` status | UI/client state; no direct API named | P1 |
| LH-18 | ux-admin-ops | Member link reports | Exercise loading and error+Retry | UI/client state; no direct API named | P2 |
| LH-19 | ux-admin-ops | Member link reports | Load empty Open/Resolved/Dismissed lists | UI/client state; no direct API named | P2 |
| LH-20 | ux-admin-ops | Member link report row | Open resource title and external resource URL | UI/client state; no direct API named | P1 |
| LH-21 | ux-admin-ops | Open member link report | Activate `Resolve` | /api/admin/link-reports/:resourceId/:reporter | P1 |
| LH-22 | ux-admin-ops | Open member link report | Activate `Dismiss` | UI/client state; no direct API named | P1 |
| LH-23 | ux-admin-ops | Link Health Recent failures | Load with no failures, before a scan, and during a scan | UI/client state; no direct API named | P2 |
| LH-24 | ux-admin-ops | Link Health Recent failures | Open a populated resource title and external URL | UI/client state; no direct API named | P1 |
| LH-25 | ux-admin-ops | Link Health `More` | Toggle More/Less | UI/client state; no direct API named | P1 |
| LH-26 | ux-admin-ops | Link Health Summary | Activate `Run Check Now` | UI/client state; no direct API named | P1 |
| LH-27 | ux-admin-ops | Link Health Trends | Observe chart loading, populated tooltip/legend, and 390 below-fold layout | UI/client state; no direct API named | P2 |
| LH-28 | ux-admin-ops | Problem Links filter | Choose All Issues, Broken Links, Timeouts, Redirects, and Suspect | UI/client state; no direct API named | P2 |
| LH-29 | ux-admin-ops | Problem Links | Exercise loading, unavailable, and filtered-empty states | UI/client state; no direct API named | P2 |
| LH-30 | ux-admin-ops | Problem Links populated table | Scroll both axes and open resource/external links | UI/client state; no direct API named | P2 |
| LH-31 | ux-admin-ops | Member link reports | Inspect failed resolve/dismiss on non-production | UI/client state; no direct API named | P2 |
| LH-32 | ux-admin-ops | Link Health and reports | Complete keyboard, real-touch, reduced-motion, and horizontal/vertical sweep | UI/client state; no direct API named | P2 |
| DG-01 | ux-admin-ops | `/admin/digests` | Load delivery health | /api/admin/digests/health | P2 |
| DG-02 | ux-admin-ops | Digest delivery health | Activate `Retry` after initial failure | UI/client state; no direct API named | P2 |
| DG-03 | ux-admin-ops | Digest delivery health | Fail a poll after a good snapshot | UI/client state; no direct API named | P1 |
| DG-04 | ux-admin-ops | Digest delivery health | Activate `Refresh` | UI/client state; no direct API named | P1 |
| DG-05 | ux-admin-ops | Digest delivery health | Inspect populated transport, queue, totals, and failure codes | /api/admin/digests/health | P2 |
| DG-06 | ux-admin-ops | Digest jobs by channel/status | Load with no digest jobs | UI/client state; no direct API named | P2 |
| DG-07 | ux-admin-ops | Recent digest failures | Load with no recent failure codes | UI/client state; no direct API named | P2 |
| AU-01 | ux-admin-ops | `/admin#audit` | Load audit log | /api/admin/audit-logs?limit=25&offset=0 | P2 |
| AU-02 | ux-admin-ops | Audit log | Activate `Retry` after failure | UI/client state; no direct API named | P2 |
| AU-03 | ux-admin-ops | Audit log | Load with no matching entries | UI/client state; no direct API named | P2 |
| AU-04 | ux-admin-ops | Audit log | Inspect populated rows | UI/client state; no direct API named | P1 |
| AU-05 | ux-admin-ops | Audit header | Toggle audit tools | UI/client state; no direct API named | P1 |
| AU-06 | ux-admin-ops | Audit Resource ID filter | Enter blank or positive int4 ID and submit | UI/client state; no direct API named | P1 |
| AU-07 | ux-admin-ops | Audit Resource ID filter | Enter 0, nonnumeric, negative, or >int4 value | UI/client state; no direct API named | P1 |
| AU-08 | ux-admin-ops | Audit tools | Choose 25/50/100/200 rows and apply | UI/client state; no direct API named | P1 |
| AU-09 | ux-admin-ops | Audit tools | Activate Search button or Enter | /api/admin/audit-logs | P1 |
| AU-10 | ux-admin-ops | Audit active filter | Activate `Clear` | UI/client state; no direct API named | P2 |
| AU-11 | ux-admin-ops | Audit tools | Activate `Refresh` | UI/client state; no direct API named | P1 |
| AU-12 | ux-admin-ops | Audit pagination | Activate `Previous` | UI/client state; no direct API named | P1 |
| AU-13 | ux-admin-ops | Audit pagination | Activate `Next` | UI/client state; no direct API named | P1 |
| AU-14 | ux-admin-ops | Audit row | Activate row via click, Enter, or Space | UI/client state; no direct API named | P1 |
| AU-15 | ux-admin-ops | Audit row ID cell | Activate `View details for audit entry N` | UI/client state; no direct API named | P1 |
| AU-16 | ux-admin-ops | Audit entry dialog | Close via X/Escape | UI/client state; no direct API named | P1 |
| AU-17 | ux-admin-ops | Audit status chips | Inspect create/update/delete, auth.*, recommendation invalid, unknown, and degraded rows | UI/client state; no direct API named | P2 |
| AU-18 | ux-admin-ops | Contact submissions | Load inbox | /api/admin/contact-submissions?limit=20&offset=0 | P2 |
| AU-19 | ux-admin-ops | Contact submissions 404 | Activate `Retry` | UI/client state; no direct API named | P2 |
| AU-20 | ux-admin-ops | Contact submissions failure | Activate `Retry` after non-404 failure | UI/client state; no direct API named | P2 |
| AU-21 | ux-admin-ops | Contact submissions | Load successful empty inbox | UI/client state; no direct API named | P2 |
| AU-22 | ux-admin-ops | Contact submissions | Inspect populated inbox | UI/client state; no direct API named | P1 |
| AU-23 | ux-admin-ops | Contact submissions pagination | Activate Previous and Next | UI/client state; no direct API named | P1 |
| AU-24 | ux-admin-ops | Contact submission row | Open via click, Enter, or Space | UI/client state; no direct API named | P1 |
| AU-25 | ux-admin-ops | Contact submission detail | Toggle `Reveal/Mask reply-to email` | UI/client state; no direct API named | P1 |
| AU-26 | ux-admin-ops | Contact submission detail revealed email | Activate `mailto:` link | UI/client state; no direct API named | P1 |
| AU-27 | ux-admin-ops | Contact submission detail | Close via X/Escape | UI/client state; no direct API named | P1 |
