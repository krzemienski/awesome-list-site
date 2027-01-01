# Run playbook, revised 2026-11-08T18:57:13Z, after the owner's correction ("slow down, explore, research, invoke skills, then act")
Governing brief: the ORIGINAL ("Zero Known Production Defects ..."). Owner standing rules win where they conflict (max 2 sonnet lanes; no crons/self-heal; cf.awesome.video out of scope).

## Where I went wrong
I skipped S1 and the Wave 0 ledger/baseline merge. I did no R3 doc research and wrote no R2 alternatives. I didn't read the code behind each defect myself. Then I jumped into Wave 3 fixes (B16 edit, the 503 fixer) and changed direction twice.

## Gate
No fix lane starts until its ledger entry has: root cause at file:line (read in full by the lead), the chosen fix, a rejected alternative, a versioned doc citation, and the matrix row that proves it.

## Flow
1. R5-lead: read package.json pins plus the code behind each Wave 0 candidate, in full. Write audit/20261108T1819Z/research/codepaths.md.
   Candidates: #336 503s, #337 410 to 301, #284 c3 watchdog, D2 backup cause, the /api/awesome-list/listing 404s, the stale /api/ops/* callers, the logSink drop (check whether real), the sign-up rageclick.
2. R3: context7 docs at the pinned versions. Write audit/20261108T1819Z/research/docs.md.
   Libraries: pg Pool, Express redirect, drizzle-kit migrations, TanStack Query, Clerk React.
3. Wave 0 merge: append to audit/ledger.md (one entry per finding, R2 chosen + rejected). Write baseline.md (metric, value, source query).
4. Wave 2, two lanes at a time: L1 (running), then L2, L3, L4, L5, L6. Load the project verify skill for browser work.
5. Present the per-defect fix plan. Then Wave 3: one fix lane per root cause in its own worktree. how/architect for the 503 and 301 designs. technical-writing + deslop before commit. The lead merges, then runs replit-deploy, then a re-verify lane.
6. Wave 4: QA-row cleanup (count, then delete with confirmation), final L1-L6 pass, PostHog re-read, CHANGELOG, REPORT.md, ledger pointer.
Reflect against the original brief at every wave boundary (audit/20261108T1819Z/REFLECT-vs-original.md).

## Parked
- B16 commit 0af1a909 on fix/284-watchdog-retry-outcome: pushed, no PR. Waits for steps 1-3.
- fix-f503 worktree: clean, no lane.
