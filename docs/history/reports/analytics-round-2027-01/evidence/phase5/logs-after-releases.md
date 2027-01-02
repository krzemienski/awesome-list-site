# Production warnings and errors since the releases began (Lane F, read only)

**No new fault found.**

## Periods and method
- Round: 2027-01-02 05:25:00 to 09:48:07Z (4.4 h, releases 1 to 27).
- Before: 01:01:53 to 05:25:00Z, same length, one server instance, no release. Also the same clock hours on 01-01, and 12-27 00:00 to 01-02 05:25 (149 h).
- `GET /api/admin/logs`, level=warn, paged with `nextUntil`; info level for the two 4.4 h periods. 0 failed reads, 0 torn lines, no cut hour.
- Lines from 100 s before to 30 s after a release was first seen live are counted apart (25 lines).
- Log lines carry no user and no user agent, so our QA cannot be separated by UA or account. It is attributed below by time and route only.

## Rates
| | round | before |
|---|---|---|
| HTTP lines (info and up) | 5,690 | 3,408 |
| 4xx | 290 (5%) | 990 (29%) |
| 5xx | **0** | 10 |
| warn and error lines | 138 | 341 |
| server instances | 41 | 1 |

## More frequent than before
**1. Enrichment database failures (74 lines: 55 warn retries + 15 errors, plus 4 in restart windows).** First 05:46:34Z, release 2. Messages "Enrichment database operation failed" and "Enrichment takeover check failed; the next check runs in 30 seconds" (cause: connection timeout).
- All come from 8 instances that served **no HTTP request**: a second instance that a publish starts and that lives about 4 to 5 minutes (releases 1, 2, 3, 4, 5, 16, 17, 26). The instances that served traffic logged none.
- Not new: 96 such warn and error lines were on 12-27 to 12-31, mostly from instances with no other warnings. Cause not proven; an idle instance being paused fits (same family as the known database timeouts, D-N2).
- More lines today because there were 27 publishes. No visitor request is involved.

## Seen in the round and not in the equal period before
| kind | count | first, release live | reading |
|---|---|---|---|
| `POST /api/resources/:n/edits` 409 | 2 | 06:22:19, 5 | our check of #628 and #637 (time) |
| admin resource and edit writes 409, and "Error approving edit: Merge conflict" | 3 | 06:22:23, 5 | our checks of #637 and #644 (time); the refusals are the expected ones |
| `PATCH /api/admin/journeys/:slug/steps/:n` 400 | 1 | 08:40:46, 21 | our check of #655: the new refusal |
| `PATCH /api/admin/link-reports` 409 | 1 | 08:46:26, 22 | our check of #652: the new refusal |
| `GET /api/resources/:n` 404 | part of 2 | 08:46:27, 22 | our public read of the hidden test resource (time) |
| `GET /api/admin/stats` 403 | 1 | 08:11:11, 16 | at the time of the sign-in check after release 16 |
| Database pool error and client error, `ETIMEDOUT` | 1 each | 06:31:33, 6 | single; 0 in the week before. Watch, no route failed |
| `GET /api/contact/config` 404 | 1 | 09:26:35, 25 | no such route in the code; a guessed address |
| Database query failed (select, timeout) | 2, plus 2 at restarts | 06:17:31, 5 | known kind: 18 in the week before |

## Less frequent or unchanged
410 on removed resources (13 against 38), `GET /api/resources` 400 (2 against 22), 404 on resources, dead-link reports (2 against 8, one of them our known false report for `/resource/185059`), 405 and 404 probes for `/`, `/xmlrpc.php`, `/.env`.
The repeated-parameter and `%00` 400s in the release windows are our checks of #621 and #622.
