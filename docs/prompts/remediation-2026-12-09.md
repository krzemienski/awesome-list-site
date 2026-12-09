# awesome.video: build the ledger, fix the open gaps, release each fix, prove it live

Run this in a new Claude Code session at `/Users/nick/Desktop/awesome-list-site`, as a plain prompt or with `/proofpunk:implement --auto docs/prompts/remediation-2026-12-09.md`.

## Context

awesome.video is a catalog of video-engineering resources. The repository is React 18 + Vite on the client, Express + Drizzle + Postgres on the server, Clerk for auth, deployed on Replit Autoscale from GitHub `main` through the `replit-deploy` skill. On 2026-12-09 a review checked 30 days of fixes (172 PRs) against the live site and wrote the result to `docs/history/reports/30-day-review-2026-12-09/REPORT.md`. Read that file first, in full: section 4 is your work list (gaps G01–G23), section 5 is what went wrong before, and section 6 is the harness you build.

The owner's standing complaints, which shape every rule below: runs stop before the work is done; work sits on branches and is not deployed; agents ask instead of acting; agents build gates, hooks and crons the owner removed; results land in gitignored folders nobody reads; fixes are claimed without proof on the live site.

## Goal

Every gap in REPORT.md section 4 ends in one of two states, recorded in a tracked ledger on `main`: `live <sha>` (fixed, released, and re-checked on https://awesome.video), or `closed <reason>` with the evidence that no code change is possible or that the owner must decide. The session ends when no ledger row is `open` or `fixing`, or when the only rows left need the owner, each with what you tried.

## Step 1: anchors and ownership (first ten minutes)

Print these, each read by a command, before anything else: `git rev-parse origin/main`, `curl -s https://awesome.video/api/version`, `curl -s -o /dev/null -w '%{http_code}' https://awesome.video/api/health/ready`, `gh pr list --state open`, and the content of `.proofpunk/current` with that run's `status` file.

ProofPunk run `20261209-021020-7a8c` owns the field-readout items (G21: C20 TTFB, C21 resource LCP, C22 phone onward links, C23 zero-result search, C24 site_error) and their branches `field-2026-12/*` and `pp/20261209-021020-7a8c/integration`. If its transcript or run files changed in the last 20 minutes, it is alive: leave those items and branches to it and do everything else. If it has been silent longer, take it over as its orchestrator (pp-orchestrate "Resuming": write your session id into its `status`, continue from `next`) and finish it as part of this run. Do not ask the owner which; decide from the timestamps and say what you decided in one line.

## Step 2: build the harness (one PR, then release)

The owner has removed every hook, confirmation gate, cron and CI monitor and does not want any back, so the harness is files and a procedure:

1. Create `docs/state/LEDGER.md`: one table row per gap G01–G23 from REPORT.md section 4, with columns id, gap, evidence, status (`open`, `fixing <branch>`, `merged <sha>`, `live <sha>`, `closed <reason>`), PR, last checked (UTC). This file becomes the one place that says what is open. Every later PR that fixes a gap updates its row in the same PR.
2. Turn `prod-check-server.tsv` and `prod-check-browser.tsv` from the report folder into the standing live re-check list at `.claude/skills/defect-loop/recheck-rows.md`: one row per check with the PR, the action, the expected observation and the width. It is a checklist an agent drives, not a script that grades.
3. Update `.claude/skills/defect-loop/SKILL.md` so its procedure reads the ledger first, re-checks only the affected rows after each release, and writes verdicts back to the ledger. Keep the file under 500 lines.
4. Add one line to `CLAUDE.md` and `AGENTS.md` under "Agent runs": "Open work lives in `docs/state/LEDGER.md`; read it first and update it in the PR that changes a row's status."

Merge that PR and release it (`replit-deploy`). This release also ships G01 (#529, #530 are merged and not live).

## Step 3: fix the gaps, highest visitor impact first

Work in this order unless evidence on the live site changes it; record any reordering with its reason in the ledger:

1. G02 search filter chip shifts results on phones (390 px); G04 contact dialog footer button not reachable by a pointer click.
2. G09 links that build `/resource/null` and `/tag/video.j` (find the producer from the logs and the code, then fix it); G05 `/og-image.png` reading the whole catalog for a count.
3. G08 plain `/sign-in` should use the app-owned form with correct `autocomplete` (the form exists behind `?form=custom`, #470); G03 search palette category matches (decide from #522's intent whether the palette should list matching categories above results like `/search`; if yes, build it; if no, close with the reason); G11 accessible names that do not start with the visible label.
4. G07 add a `Server-Timing` header to public HTML responses (app time, queue wait, cache hit or miss, cold instance) so field TTFB can be split; skip it if the field run has already built it. G06 trace the database connection drops from `/api/admin/logs` (GET, page with `until=nextUntil`) and fix the cause if it is in the app. G10 category-page shell hold of ~4 s on the throttled phone profile.
5. G12 analytics routing gaps; G20 drive the audit rows that never ran (lanes B08–B28 of `.local/audit/20261204T133210Z/matrix.json`: search, submit, member, admin, researcher, mobile) and add each FAIL to the ledger.
6. Content (the awesome list itself): G14 bring the GitHub README in `krzemienski/awesome-video` back in line with the approved catalog through the app's GitHub sync, and find why 38 of 49 sync jobs failed; G16 repo-name and truncated titles and duplicate-title groups; G15 provider, format and skill level unknown on every resource (enrichment run); G17 pending submissions older than 14 days; G18 broken links; G13 old researcher rows with inflated `turnsUsed`.
7. G22 stale remote branches: delete only branches whose commits are already in `main` or whose PR merged or closed, and list the rest in the ledger. G23 dead `.ssr-h1` CSS after the field run's L2 ships.

For each gap: reproduce it on the live site first and save the evidence; fix the root cause in a worktree made from fresh `origin/main`; open a PR; run `npm run build` and `npx eslint -f json` on the touched files and compare the error count with `origin/main` (not with zero); merge; release with `replit-deploy` right away (two fixes ready at the same moment may share one release, but never hold one back); re-check that row on the live site at the widths it names; set the ledger row to `live <sha>`. If the fix does not move the live observation, say "not fixed", reopen the row, and try a different cause.

## Rules and why

- Act instead of asking. Every decision the gap list leaves open is yours: choose the reading most likely to help visitors, record it in the ledger row with its reason, and continue. The owner reads the ledger; a question mid-run costs them a round trip and stopped earlier runs.
- Keep going until the ledger is done. A turn that ends on a recap or a "next steps" list is a stop the owner has to undo. End a turn only while agents are running (their completion notice brings you back) or when the ledger has no open row.
- Add no hooks, confirmation prompts, crons, `/loop` check-ins, CI monitors or self-repair jobs. The owner removed them several times. Check in on agents when they report back. If a user-level hook blocks a command, treat it as a correction: fix the command, never reword around it.
- Prove on the live site. A local build or a passing script proves syntax, not behaviour. A row is `live` only after you, or a separate verifier agent, drove it on https://awesome.video at the revision `/api/version` reports, with a screenshot or response saved under `.claude/evidence/<session id>/`.
- A different agent verifies than the one that built. Workers run on `sonnet`; planners, verifiers and judges on `opus`; never Fable. At most 2 working agents at once, each in its own worktree with its own ports and its own database clone (`createdb -T awesome_analytics_ws <name>`). Browser checks run in non-isolated agents, because worktree agents cannot run `agent-browser eval`.
- Production writes: catalog content calls and paid researcher or enrichment runs are delegated to you (owner, 2026-11-07 and 2026-12-04). Before each batch of content writes take one database backup (`POST /api/admin/database-backups`, owner header from `~/.cache/awesome-audit/owner.hdr`, `Origin: https://awesome.video`), then read every changed row back. Schema changes go through the Replit Publishing pane (`replit-deploy` says how). Never click or call Sign out; never print a cookie, token, password or full email.
- A local production server needs `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY` and `SESSION_SECRET` exported from `.env` inside the same `bash -c` that starts it (never printed); without them every `/api` route returns 500. Never export `NEON_DATABASE_URL` or `PROD_*` keys locally.
- The shell is zsh: put loops and control flow in `bash -c '…'` or `python3`, quote URLs that contain `?`, `*` or `==`, and never rely on unquoted word-splitting.
- Write results to tracked files: the ledger, and a run report at `docs/history/reports/remediation-<date>/REPORT.md`. Nothing that the owner needs to read goes only in `.local/` or `/tmp`.

## Done

The final message, and the run report, lead with: origin/main SHA and live `/api/version` (equal), `/api/health/ready` 200, the ledger counts (`live`, `closed`, `open`), one line per gap with its PR, release SHA and live evidence path, and the items that need the owner with what you tried for each.
