# q3-ops todo: UNVERIFIED rows to drive with MOCK-BRIEF.md (widths 1440, 820, 390 unless noted)
| ID | how | note |
|---|---|---|
| EX-11 | mock an active link check job 999990 on Export; Cancel link check (DELETE /api/admin/link-health/jobs/999990 guarded + mocked) | |
| EX-22 | mock a stored validation result with valid + invalid summaries | |
| EX-23 | toggle Errors (N) | |
| EX-24 | toggle Warnings (N) | |
| EX-27 | mock a latest database backup with contents; Show / Hide contents (never Create backup) | |
| DB-14 | mock tableStats missing / [] and an upstream stats failure | |
| LH-03 | mock link-health status: no scan yet | |
| LH-08 | mock active scan 999990 pending -> processing | |
| LH-09 | open Cancel scan | |
| LH-10 | Keep scanning | |
| LH-11 | confirm Cancel scan: DELETE /api/admin/link-health/jobs/999990 guarded + mocked | |
| LH-12 | mock failed and cancelled terminal scans; open Run scan again, then Cancel (never confirm) | |
| LH-13 | mock no-result counts | |
| LH-14 | mock previous-completed snapshot + degraded status | |
| LH-20 | mock a member link report on a fake resource 999990; open title + external URL | |
| LH-21 | Resolve (guarded + mocked) | |
| LH-22 | Dismiss (guarded + mocked) | |
| LH-23 | mock recent failures empty: before a scan and during a scan | |
| AU-19 | mock GET /api/admin/contact-submissions 404; Retry | |
| AU-21 | mock contact inbox [] | |
| AU-23 | mock a 2-page contact list (fake ids); Previous / Next | |
| US-19 | mock users list with a fake user c22-mock-1; Change Role confirm (PUT /api/admin/users/c22-mock-1/role guarded + mocked) | never touch a real row |
| US-23 | fake user c22-mock-2; Delete User confirm (DELETE /api/admin/users/c22-mock-2 guarded + mocked) | never touch a real row |
