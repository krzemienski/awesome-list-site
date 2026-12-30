# p6-ops-a todo: rows whose width cells were written as bare UNVERIFIED (not driven) in the C22 lane files; drive the listed widths
| ID | cells to drive | note |
|---|---|---|
| JN-01 | 820+390 | `/admin/journeys`: Load journeys |
| JN-02 | 820+390 | Journeys list: Activate `Retry` after failure |
| JN-04 | 820+390 | Journeys list: Inspect populated journeys |
| JN-07 | 820+390 | Journey Steps dialog: Activate `Retry` after request failure |
| JN-08 | 820+390 | Journey Steps dialog offline: Activate `Retry` |
| JN-11 | 820+390 | Journey Steps dialog: Open `Add step` |
| JN-12 | 820+390 | Step editor: Edit `Title *`, including blank |
| JN-13 | 820+390 | Step editor: Edit `Description` |
| JN-14 | 820+390 | Step editor resource picker: Toggle `Pick resource`/`Change`/`Close picker` |
| JN-15 | 820+390 | Resource picker: Type a title search |
| JN-16 | 820+390 | Resource picker results: Choose a resource |
| JN-17 | 820+390 | Resource picker selected badge: Activate `Clear resource` |
| JN-18 | 820+390 | Resource picker: Exercise no-results, error, offline, and `Retry` |
| JN-19 | 820+390 | Step editor: Toggle `Mark this step as optional` |
| JN-21 | 820+390 | Step editor footer: Cancel Add/Edit |
| JN-24 | 820+390 | Linked journey resource: Activate resource link |
| JN-25 | 820+390 | Multi-resource step: Open remove-resource, cancel, or confirm removal |
| EN-01 | 820+390 | `/admin#enrichment` stats: Inspect Last enriched, Queue, and Avg cost |
| EN-02 | 820+390 | Enrichment jobs: Initial load |
| EN-03 | 820+390 | Enrichment jobs: Activate `Retry` after list failure |
| EN-05 | 820+390 | Enrichment jobs: Inspect populated table |
| EN-06 | 820+390 | Enrichment `Job controls & monitoring`: Expand/collapse details |
| EN-07 | 820+390 | Enrichment jobs: Toggle `Show all N jobs`/`Show fewer` |
| EN-09 | 820+390 | Job Control: Choose `All Resources` or `Unenriched Only` |
| EN-10 | 820 | Job Control: Enter batch size 1–50 |
| EN-11 | 1440+820+390 | Job Control: Enter blank, fractional, 0, negative, or >50 batch size |
| EN-12 | 820+390 | Job Control: Toggle advanced enrichment settings |
| EN-14 | 1440+820+390 | Advanced enrichment: Edit `Base URL` |
| EN-15 | 1440+820+390 | Advanced enrichment: Edit `Auth Token` |
| EN-16 | 820+390 | Start Enrichment confirmation: Cancel |
| EN-26 | 1440 | Enrichment job row: Open `Logs` |
| EN-27 | 820+390 | Enrichment Job Details: Load selected job |
| EN-28 | 820+390 | Enrichment Job Details: Activate `Retry` after detail failure |
| EN-31 | 820+390 | Agent Events: Expand/collapse a structured event and navigate by keyboard |
| RS-01 | 820 | `/admin#researcher` Brief step: Choose `Auto-generate at launch` |
| RS-02 | 1440+820+390 | Researcher Brief step: Choose `Write my own` |
| RS-03 | 820 | Custom brief: Activate `Start from a generated brief` |
| RS-04 | 820 | Custom brief: Edit `Research brief` |
| RS-05 | 1440+820+390 | Researcher Focus step: Choose category or `All categories` |
| RS-06 | 1440+820+390 | Researcher Limits: Edit `Stop after (discoveries)` |
| RS-07 | 1440+820+390 | Researcher Limits: Edit `Budget cap (USD)` |
| RS-08 | 1440+820+390 | Researcher Limits: Edit `Max turns` |
| RS-09 | 820+390 | Researcher Endpoint & model: Toggle advanced settings |
| RS-10 | 820+390 | Advanced researcher: Edit `Orchestrator model` |
| RS-11 | 820+390 | Advanced researcher: Edit `Scout model` |
| RS-12 | 820+390 | Advanced researcher: Edit `Base URL` |
| RS-13 | 820+390 | Advanced researcher: Edit `Auth token` |
| RS-14 | 820 | Advanced researcher plain HTTP: Toggle insecure-transport acknowledgement |
| RS-15 | 820+390 | Researcher config preview: Change overrides and observe resolution |
| RS-16 | 820+390 | Researcher config preview: Trigger `GET /api/researcher/config` failure |
| RS-17 | 820+390 | Researcher config preview: Inspect current populated/preflight-blocked summaries |
| RS-26 | 820+390 | Research run view missing ID: Open nonexistent `?jobId=N`, then `Start another run` |
| RS-27 | 820+390 | Research run view: Activate `Retry` after non-404 detail failure |
| RS-33 | 820 | Research run completed: Inspect completion outcome and review focus |
| RS-35 | 820+390 | Research run budget stopped: Activate `Relaunch with a higher cap` |
| RS-37 | 820+390 | Research run discoveries: Activate `Retry` after discovery-load failure |
| RS-38 | 820+390 | Research run discovery: Inspect populated item and open external URL |
| RS-42 | 820+390 | Ended research run: Activate `Done` or `Review later — go to job history` |
| RS-43 | 820+390 | Research run view: Activate `Start another run` |
| RS-44 | 820+390 | Research run details: Toggle raw event log and agent graph region |
| RS-45 | 820+390 | Research run detail tabs: Switch `Event log` and `Agent graph`; expand an event |
| RS-47 | 820+390 | `All pending discoveries & full job history`: Expand details and switch `Review Discoveries`/`Job History` |
| RS-52 | 820+390 | Research Job Details dialog: Inspect loading/error/populated discoveries/log/graph states and close |
| GH-01 | 820+390 | `/admin#github` repository card: Load `GET /api/config` |
| GH-02 | 820+390 | GitHub repository config: Activate `Retry` after config failure |
| GH-10 | 820 | GitHub `More`: Toggle More/Less |
| GH-11 | 820+390 | Target Repository editor: Enter valid `owner/repository` or GitHub URL |
| GH-12 | 820+390 | Target Repository editor: Enter invalid repository |
| GH-13 | 820+390 | Target Repository editor: Activate `Reset to configured repository` |
| GH-16 | 820+390 | GitHub Sync Status: Activate `Retry` after queue failure |
| GH-17 | 820+390 | GitHub Sync jobs history: Activate `Retry` after history failure |
| GH-18 | 820+390 | Last sync / history detail: Activate `View Commit on GitHub` |
| GH-19 | 820 | Sync jobs row: Open `Logs` |
| GH-20 | 1440+820+390 | Sync job details: Inspect partial/failed errors, then close |
| GH-22 | 820+390 | Sync jobs history: Inspect populated rows and More/Less full-list behavior |
