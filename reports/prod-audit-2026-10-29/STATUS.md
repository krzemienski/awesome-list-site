# Production remediation status — updated 2026-11-07T16:45Z (cycle 23)

## Revisions

- origin/main and live `/api/version`: `60e07dcf7b238c8acefd5a627aecd453bc1339c5`. This was read at the start (14:58Z) and at the end of the link lane (16:42:38Z), and it did not change. `/api/health/ready`: 200.
- Prior run (2026-10-29..11-06, cycles 1-22) proved its rows on revisions up to `0692f2eb`. About 170 PRs have shipped since, so every earlier PASS is treated as stale and is being re-proven on `60e07dcf`.

## Counts (fresh, on 60e07dcf)

| Set | Total | PASS | FAIL | BLOCKED | UNVERIFIED |
|---|---|---|---|---|---|
| BUG-001..050 | 50 | 44 | 6 (BUG-022, 024, 025, 027, 030, 048: URL lands on the wrong page) | 0 | 0 |
| NEW-001..036 | 36 | 0 | 0 | 0 | 36 (not yet driven; the browser is now available) |
| NEW-037..047 (found in cycle 23) | 11 | 0 | 9 open (037-043, 045, 047) | 0 | 2 low candidates (044, 046) |
| Candidate NEWs from BUG-006/007/010 caveats | 3 | 0 | 0 | 0 | 3 (not yet numbered or triaged) |
| Inventory rows | 760 | 0 | 0 | 0 | 760 |
| HTTP contracts (live spec) | 202 | 36 | 0 | 0 | 166 (162 need an admin session, 4 writes not sent) |

Of the 44 BUG passes, three are link-only (BUG-029, 037, 045). The link lands, but the title or description is wrong; NEW-041, NEW-043 and NEW-045 track those defects.

Consecutive clean sweeps: 0 of 2. Cycle 23 found defects, so it cannot count as a clean sweep.

## Blockers and owner actions

1. **The 9 open catalog defects need production PUTs by the owner.** Agents cannot read `.env`, and proposed link replacements are never applied by the agent. Every proposed URL and retitle is in `cycle-23/links-browser.md`, with a curl status and a browser-landing screenshot for each replacement.
2. Only the lead's chrome-devtools connection reaches the owner's Chrome. Subagent connections time out, and each new connection appears to need its own owner "Allow". Full sweeps (760 rows × 3 widths) therefore depend on the lead's single connection, or on the owner approving a separate Chrome for agents.
3. `npm run test:unit` does not exist (EXIT=1; removed in b4040bfe, owner rule).
4. Contract count: the goal says 196; the live spec has 202. All 202 are kept.
5. The shared main clone's working tree holds other sessions' uncommitted files.
6. Rows for paid production AI, owner Sign out and vendor dashboards need the owner.

## Carried over from the 2026-10-29 status

- Resource removals, secret changes, schema diffs at publish and production writes outside the guardrail list need owner confirmation.
- Never sign out the shared owner session.
- Out of scope: backlog #76/#77/#78/#84/#85, stale-branch deletion, PR #27, new features, unrelated redesigns.
