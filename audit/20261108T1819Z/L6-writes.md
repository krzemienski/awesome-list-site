# L6 production writes (run 20261108T1819Z)

| time (UTC) | what | id | how |
|---|---|---|---|
| see below | Researcher run launched via admin UI wizard | job #110 | prompt "qa-audit-20261108T1819Z: find one open-source HLS packager", maxBudgetUsd 0.25, maxTurns 3, confirmed in dialog "$0.25 cap, 3 turns" |

Invalid-budget probes (0, -5, abc): UI blocked 0 and -5 with no POST; in-page POST /api/researcher/start returned 400 for 0, -5, "abc" with no jobId. No run created by them (run count stayed 109 until #110).

Also: sign-in as audit admin creates an auth.login audit row; Decline clicked on the analytics banner.
Discoveries from #110: (filled in below)

## Outcome of job #110
- Final status: failed (errorMessage "Reached maximum number of turns (3)"), started 19:39:40Z, completed 19:41:37Z
- Cost 0.2127 USD (costBasis reported), turnsUsed 4 vs maxTurns 3, maxBudgetUsd 0.25
- Discoveries: none created (totalDiscoveries 0, duplicatesSkipped 1). Nothing to approve or reject.
- Event stream: GET /api/researcher/jobs/110/events polled, 11+ events seen live.

## Notes
- End-of-lane GET /api/version returned one transient HTTP 500 (Replit "Server Error" page), then 200 on retry 20s later with the same revision bfd08f7a. Possible brief blip; not reproduced on home page (200).
- Start and end SHA: bfd08f7a90680da0133d2af1c7dd23218c430806 both times.
