# p7-ops-b todo: rows whose width cells were written as bare UNVERIFIED (not driven) in the C22 lane files; drive the listed widths
| ID | cells to drive | note |
|---|---|---|
| RW-01 | 820 | `/admin#research`: Load research notes |
| RW-02 | 820+390 | Research workspace: Activate `Retry` after notes failure |
| RW-04 | 820+390 | Research workspace: Inspect populated notes |
| RW-05 | 820+390 | Research note: Open note |
| RW-06 | 1440+820+390 | Research note dialog: Load selected job detail |
| RW-07 | 820+390 | Research note dialog: Activate `Retry` after detail failure |
| RW-08 | 820+390 | Research note dialog: Activate `Review candidates for job #N` |
| RW-09 | 820+390 | Research note dialog: Close via X/Escape |
| EX-01 | 820 | `/admin#export` `Validation controls`: Expand/collapse details |
| EX-09 | 820+390 | Export link-check panel: Activate `Retry` after status failure |
| EX-10 | 820+390 | Export link-check panel: Activate `Open Link Health for problem links` |
| EX-12 | 820 | Export JSON Snapshot card: Activate `Download` |
| EX-13 | 820+390 | Export CSV card: Activate `Download` |
| EX-14 | 820+390 | Export README.md card: Activate `Generate` |
| EX-15 | 820+390 | Export OPML card: Activate `Download` |
| EX-16 | 820+390 | All four export cards: Exercise offline and live 5xx failures for JSON/CSV/Markdown/OPML |
| EX-17 | 820 | `Export history & validation results`: Expand/collapse details |
| EX-18 | 820+390 | Export history pagination: Activate `Previous exports` |
| EX-19 | 820+390 | Export history pagination: Activate `Next exports` |
| EX-21 | 820+390 | Validation Results: Load with no stored awesome-lint result |
| DB-01 | 820+390 | `/admin#database` stats: Observe loading and populated Tables/Rows/Disk/Migrations |
| DB-02 | 820 | Database `Database seeding`: Expand/collapse details |
| DB-07 | 1440+820+390 | Clear & Re-seed dialog: Type incorrect text, lowercase `reseed`, then exact `RESEED` |
| DB-13 | 820+390 | Database Tables panel: Inspect populated PostgreSQL table stats |
| US-01 | 820 | `/admin/users`: Load users |
| US-02 | 820+390 | Users table: Activate `Retry` after failure |
| US-03 | 820+390 | Users table: Load empty catalog and zero search matches |
| US-04 | 820+390 | Users table: Inspect populated rows |
| US-06 | 820 | Users search: Type email or name |
| US-07 | 820+390 | Users search: Activate `Clear user search` |
| US-08 | 820+390 | Users header: Activate `Export CSV` |
| US-09 | 820+390 | Users header: Inspect `Invite unavailable` disabled control |
| US-10 | 820+390 | Users table: Activate `Sort by Name` repeatedly |
| US-11 | 1440+820+390 | Users table: Activate `Sort by Email` repeatedly |
| US-12 | 1440+820+390 | Users table: Activate `Sort by Role` repeatedly |
| US-13 | 820 | Users table: Activate `Sort by Joined` repeatedly |
| US-14 | 820+390 | User row email: Toggle Reveal/Mask email |
| US-20 | 820+390 | Current admin row: Inspect self role/delete controls |
| US-24 | 820+390 | Users pagination: Activate Previous and Next at middle and edge pages |
| LH-01 | 820+390 | `/admin/linkhealth`: Initial load |
| LH-02 | 820+390 | Link Health: Trigger failures in status/history/problem links/coverage, then `Retry` |
| LH-04 | 820+390 | Link Health: Inspect populated completed scan |
| LH-15 | 820+390 | Member link reports: Choose `Open` status |
| LH-16 | 820+390 | Member link reports: Choose `Resolved` status |
| LH-17 | 820+390 | Member link reports: Choose `Dismissed` status |
| LH-18 | 820+390 | Member link reports: Exercise loading and error+Retry |
| LH-19 | 820+390 | Member link reports: Load empty Open/Resolved/Dismissed lists |
| LH-24 | 820+390 | Link Health Recent failures: Open a populated resource title and external URL |
| LH-25 | 820+390 | Link Health `More`: Toggle More/Less |
| LH-26 | 820 | Link Health Summary: Activate `Run Check Now` |
| LH-28 | 820 | Problem Links filter: Choose All Issues, Broken Links, Timeouts, Redirects, and Suspect |
| DG-01 | 820 | `/admin/digests`: Load delivery health |
| DG-02 | 820 | Digest delivery health: Activate `Retry` after initial failure |
| DG-03 | 820+390 | Digest delivery health: Fail a poll after a good snapshot |
| DG-04 | 820+390 | Digest delivery health: Activate `Refresh` |
| DG-05 | 820+390 | Digest delivery health: Inspect populated transport, queue, totals, and failure codes |
| DG-07 | 820+390 | Recent digest failures: Load with no recent failure codes |
| AU-02 | 820+390 | Audit log: Activate `Retry` after failure |
| AU-03 | 820+390 | Audit log: Load with no matching entries |
| AU-04 | 820+390 | Audit log: Inspect populated rows |
| AU-06 | 820 | Audit Resource ID filter: Enter blank or positive int4 ID and submit |
| AU-07 | 820+390 | Audit Resource ID filter: Enter 0, nonnumeric, negative, or >int4 value |
| AU-08 | 820+390 | Audit tools: Choose 25/50/100/200 rows and apply |
| AU-09 | 820+390 | Audit tools: Activate Search button or Enter |
| AU-10 | 820+390 | Audit active filter: Activate `Clear` |
| AU-11 | 820+390 | Audit tools: Activate `Refresh` |
| AU-12 | 820+390 | Audit pagination: Activate `Previous` |
| AU-13 | 1440+820+390 | Audit pagination: Activate `Next` |
| AU-20 | 820+390 | Contact submissions failure: Activate `Retry` after non-404 failure |
| AU-22 | 820+390 | Contact submissions: Inspect populated inbox |
| AU-25 | 820 | Contact submission detail: Toggle `Reveal/Mask reply-to email` |
| AU-26 | 1440+820+390 | Contact submission detail revealed email: Activate `mailto:` link |
