# #649 runs (Lane F, for the lead's verdict)

Builds: main 51d3fb355 (port 5071, db r27_f_main) and 51d3fb355 + ef2fde904 merged without conflict (port 5073, db r27_f_pr), production builds, Chrome. No AI run: a research_jobs row inserted as "processing", then set to completed or failed by SQL, with one research_discoveries row, just after a list request. "List" = GET /api/researcher/discoveries (no jobId).

| Scene | main | PR |
|---|---|---|
| job completes, watched 25 s | list stays empty, 0 list requests | discovery shown, "Approve All (1)", 1 request |
| job fails with one discovery | empty, 0 requests | shown, 1 request |
| two jobs, only A ends (6 s) | empty, 0 | A shown, 1 request |
| then B ends (25 s) | only A, 0 requests after B | A and B, "Approve All (2)", 1 request |
| left for another admin tab, job ends, come back | empty | shown |
| no running job, discovery added, back to the admin tab | not shown | shown (reloads on return) |
| no running job, browser tab hidden and shown | not shown | not shown |
| job ends while browser tab hidden, 20 s after return | empty, 0 requests | shown, 1 request (0 while hidden) |
| nothing running, 60 s | 0 list requests (0 researcher requests at all) | same |
| a job running, 60 s | 6 list requests | 6 |

Browser-tab hiding was simulated (document.visibilityState overridden plus visibilitychange); headless Chrome does not hide tabs.

Files: 649-runs.json, 649-rerun-hiddenWhileRunning.json, 649-<main|pr>-<scene>.png.
