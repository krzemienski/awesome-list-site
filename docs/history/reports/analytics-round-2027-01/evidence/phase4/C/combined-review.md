# This round's fixes read as one change

Result: no fault found where two fixes disturb each other. No PR.

Range: `git diff 68bf81287..aea5cf267` (client, shared, server; 76 files), then
`aea5cf267..b83c5fb04` (#652, #678), which landed during the review. Docs were not reviewed.
`npm run build` passes on b83c5fb04 (it runs `tsc`).

Only the first row was run live. Every other row is a code reading: no suspicion in it
survived the reading, so there was nothing to reproduce.

| Area | PRs | Checked how | Result |
|---|---|---|---|
| Admin editor's changed-since-opened check against the worked-out provider | #644, #648 | Live, local production build of b83c5fb04 | Nothing found, see below |
| Suggestion conflicts against provider, duplicate check | #637, #648, #628 | Read | Nothing found. The dialog does not edit provider; `old` comes from the stored row |
| Journey routes and progress | #651, #655, #658 | Read | Nothing found. Progress writes take the journey lock before reading steps, so a step added at the same time cannot be overwritten |
| Analytics: failed reads, left page, one timing event, views, shares, sign-up | #625, #632, #634, #640, #647, #654, #671 | Read | Nothing found. Numeric query-key parts that would mislabel a route exist only on admin reads, which are not reported |
| Streak time zone against the reporting changes | #642, #640, #647 | Read | Nothing found. Only Profile uses the progress key; `docs/ANALYTICS.md` limits `api_performance` to the default query function |
| Route errors, search palette, home wait | #657, #659, #662 | Read | Nothing found |
| Resource page | #625, #632, #665 | Read | Nothing found |
| Sign-in form | #656, #661, #675 | Read the diff | Nothing found |
| Exports and heavy work | #636, #638, #641, #668, #681 | Read | Nothing found. Link scans hold the heavy-work slot for the catalog read only; backups use `pg_dump` |
| Link health, link reports, research runs | #626, #631, #646, #649, #652, #673, #678 | Read | Nothing found. A repeat report still reopens a handled one |
| Topic delete, user paging, digests, bookmarks, notifications, import, topic guides, sidebar | other PRs | Read | Nothing found |

## Live run: editor save on a resource shown as GitHub, stored as unknown

Local server, own database copy, local admin, Chrome (Playwright).

- Table row, edit description, save: PUT 200, `expected.provider = unknown`.
- Deep link `?resourceId=20`, toggle Featured inside the dialog, edit, save: PUT 200.
- Reopen the same row and save again: PUT 200.
- After each: stored provider still `unknown`, public API says `github`.

Not covered: `/api/admin/database-export` and the catalog export read several tables
without one transaction, and #636 lets a GitHub import run beside them. I did not try to
reproduce a mixed export; #636 chose that sharing.
