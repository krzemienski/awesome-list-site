# 30-day session digest, awesome.video, 2026-11-09 to 2026-12-09

Generated 2026-12-09T06:20Z by subagent a1353c5276f01a050 for session 85721f70 (Brief A, read-only). Baseline extended, not redone: `.local/audit/20261204T133210Z/retro/{RETRO-30D,lessons,facts,lg-status}.md` (window 11-04..12-04). New in this file: 12-04..12-09, recurrence after 12-04, asks checked against `prs.tsv`, the catalog (awesome-list content) section, and counts the retro lacked (questions asked, hook refusals).

## 0. Read this first: what the corpus really is

- `user-messages.tsv` has 1,757 rows from 300 sessions. **1,378 rows (78.4%) are not the owner**: 809 start "Another Claude session sent a message" and 569 are `<teammate-message>` relays (lead to worker briefs, worker reports, shutdown requests). Only 56 sessions contain any non-relay row.
- The owner's own words are about **110 distinct typed messages** (after dropping 23 `/plugin`, 23 `/reload-plugins`, `/clear`, `/compact`, `/exit`, 11 compaction summaries, and bare "go"/"1"/"2"), plus 120 slash-command launches and 57 "[Request interrupted by user]" rows (11 of them "for tool use", i.e. a rejected tool call).
- **The TSV misses owner messages typed while an agent was working** (`queue-operation` records in the transcripts). I extracted them: 35 non-relay entries, about 20 human ones, including three key quotes used below (11-23 "remove the permission request hooks", 11-23 "get rid of these permission hooks", 12-09 "Also remove this fucking check").
- It also misses sessions in other project dirs (ProofPunk run dirs: 76 sessions, `.local/audit` lanes: 24, `fix-contact-delete`: 12 owner messages on 11-12, including "keep going until 0 issues"). I read the owner-typed lines there; the 76+24 agent sessions were not mined.
- The 11-19 "remove the guards" message is in none of the extracts (retro says second-hand). The first first-hand evidence I found is 11-23.
- Rows dated 11-05..11-08 are before the stated window; they are used only as origin context and marked "pre-window".
- Counts below are hand-labelled unless marked "keyword". Session ids are the first 8 characters. No secrets, cookies or full emails appear; an account created by a test is called "a throwaway @example.com address".

## 1. Weekly timeline (172 merged PRs: W1 76, W2 56, W3 0, W4 38, W5 2)

### Week 1, 11-09..11-15 (PRs #350-#429, 76 merged; peak 28 on 11-13)
1. **Zero known defects, no self-heal layer.** Owner launched `/proofpunk:implement --auto` "Bring awesome.video to Zero Known Production Defects, Remove the Ops/Self-Healing Harness, and Use PostHog Data" (b9d3557a, 11-08 18:19). Run 20261108T1819Z closed with 212 PASS / 0 FAIL, owner-side items open. PRs: #350 (report), #353, #354, #356; harness removal #335 (11-08) then #381 (11-13, 100 files), docs #400.
2. **Crawler and database resilience.** #357 (crawler bursts no longer 503), #361-#363, #365, #373, #374, #382, #388, #389, #394, #396. 16 PRs match db/503/retry/jobs.
3. **Primary-function discovery, analytics and log triage** (omc team 3:executor, 11-10 c7bde805/62a6c9f1, 11-12 30106d35/924f6f2f). Owner approvals: "approved, run all six and delete the two QA rows" (11-10 21:03), "deploy it, don't wait on the verifier" (11-10 21:52), "approved, run all six and review the three submissions" (11-12 05:04). Fixes: #364/#368 Related lists never empty (11% of resource pages had none), #369/#371 /about layout shift, #372 vendor analytics only on prod host, #375-#379 audit cycle 1 (admin 16 files, visitor, member).
4. **Full 19-tab audit, run 20261113T0041Z** (ProofPunk, ledger LG-001..LG-059, 37 deploys). 48 PRs merged on 11-13 to 11-15: layout-shift (#384-#387, #395, #401, #402, #404, #422, #426), a11y/focus (#390, #391, #398, #399, #425), offline recovery (#405, #406), review-thread follow-ups (#409-#413, #420, #421). Owner: "keep going until 0 issues stop telling me whats next and just continue your workl endlessly" (11-12 20:20, b6bafe68).
5. **Not site work, but it consumed 11-08..11-10 owner time:** building a self-contained ProofPunk 7.1 prompt in `/Users/nick/proofpunk-v7` (b9d3557a, df420bc6; "make it self contained", 11-09 15:20). No PR in this repo.

### Week 2, 11-16..11-22 (PRs #430-#493, 56 merged)
1. **503 / Retry-After family from the cross-source trace** (c0450f9f, f6366832): #430-#438 (B-002..B-008, F-2). The owner extended scope four times on 11-16 (see class K9).
2. **UI audit cycles (fuxa, 11-16, b686cf50):** #439-#452 (admin cards never wrap 3+1, tile-count note, "log in" to "sign in" #443, email masking #448).
3. **Insights recommendations turned into rules and hooks:** brief 11-17 00:37 (9e6d5152/2119ee83) "Apply the Claude Code Insights recommendations, then run audit, fix, deploy loops until a full production pass has zero errors". PRs #453, #454 (hook-enforced checks), #455, #457-#463, #467, #468, #470 (app-owned sign-in behind `?form=custom`), #471 (outage and review findings, 36 files, 11-18). Run never reached zero errors (94 of 320 cells on afe007fd).
4. **Guard layer removed again:** #474 (11-19) "remove instructions for retired CI and validation harnesses"; owner asked for permission hooks to go on 11-23 (class K5).
5. **11-19 end-user fixes, #472-#488** (16 merged 11-19/20, #476 followed 12-01: filter chips, drafts, focus, auth destination); five publish attempts on 11-19, the last (9841b892, 23:48) never confirmed (approval timed out).
6. **Ten improvements, analytics-led (11-20):** #491, #492, #493 merged 11-20/21. The same prompt was started in three sessions that day (63a6a19d 10:36, e0863c3c 17:32, 8153cdc2 17:44) and in three more later (66ffdedd 11-23, cf9a3d68 and 3be09418 11-30).

### Week 3, 11-23..11-29 (0 PRs, no owner messages 11-24..11-29)
1. 11-23 66ffdedd: "start fresh" and the same discovery re-run; lanes A and B concluded "no defensible patch" (visitor volume too thin; consent banner covers Visit on iPhone). Owner: "the lanes already ran synthesise their results and continue" (twice, 22:25 and 22:30), "just ultrathink dont use seq thinking".
2. 11-23 queued: "remove the permission request hooks allow yolo" (19:41), "get rid of these permission hooks you can run anything always" (22:47).
3. Production stayed on bfc5a3b4 while main moved to 31c652dd (#491-#493 merged 11-20/21 and undeployed; facts.md says #486-#488 were also held): about 10 days, 11-20 to 11-30 21:48 (agent's own line: "Production is bfc5a3b4 and main is 31c652dd").

### Week 4, 11-30..12-06 (PRs #476, #489, #490, #494-#528; 38 merged)
1. **Amplitude-only run (11-30, cf9a3d68 then 3be09418):** owner interrupts the first session ("No, absolutely. Not you. Must take main..."), later "approve all" (11-30 23:19, 12-01 08:56). #494 (internal QA traffic tag), #495, #496, #497 (consent counter, new table, owner clicked Publish 12-01 12:25Z, "it's live now" 12:27).
2. **12-01 analytics team run (9d7e8137, 0050db3b):** #498-#505, #476 (release flow), then every publish failed from 14:13Z on the Replit package firewall (vite 7.3.7, cross-spawn 7.0.6) until #506. Owner pasted the npm 403 log (12-01 16:20, 16:31).
3. **12-02/03 fix rounds (ce3eb337, 65d56653):** #507-#518 (410 page title, storage-blocked sign-in, Clerk focus, consent Escape, researcher turns, dead-link referrer, nested slugs). Owner: "i dont care about a 2 hgour window i care abvout fixing bugs" (12-03 15:39), then 12 "keep going" messages in 14 hours.
4. **12-04:** #519 published 05:15Z (0d922208); #520-#524 merged and published (2b544a28, 15:18Z); then #525-#528 (zod out of entry chunk, tag suggestion, report). #525 shipped zod to the resource page; owner "investigate the resource page LCP regression" (20:15), "add the root cause to the report" (20:50), "add the prevention rule to CLAUDE.md" (20:52). Rule is at `CLAUDE.md:36`; fix #528.
5. **12-04 13:28 owner request:** redo the full functional audit, retrace sessions, summarize 30 days, list what still exists, return with the never-remediated work. Delivered as RETRO-30D.md in gitignored `.local/` (`.gitignore:162 /.local/`); audit stopped at 8 of 28 batches.
6. 12-04 20:55 `/insights`, 12-05 03:18 "commit this": the Insights rules branch `docs/insights-agent-rules` sat unmerged until 12-09.

### Week 5, 12-07..12-09 (PRs #529, #530)
1. **12-07 field readout** (Replit Analytics, 11-30..12-07; production serves 8c214f53): 2,077 visitors, 92% one-page visits, resource p75 TTFB about 1.6 s, p75 LCP 2.8 s to 3.2 s, 129 of 1,727 resource visits (7.5%) reached a second page, 17 of 64 searches had zero results, 20 site_error events in 17 visits.
2. **12-09 02:10 ProofPunk field remediation (062862fc).** Planner stalled 29 min (03:27), plan done 04:35, baseline verifier running; owner stopped all 8 background agents at 04:56 and restarted the run at 04:58 ("make sure that you're actually on the right branch ... working from main, not this other one").
3. **12-09 05:06..05:22:** owner dictated each git step ("merge main into docs/insights-agent-rules and resolve the conflicts", "push it and open a PR to main", "merge it"). #529 (remove `prod-write-guard`, add agent coordination rules). #530 (zod off tag/category pages, delete dead hook, take over silent agents). The heredoc prompt the owner hit came from the lead's own stash putting the committed `.claude/settings.json` back.
4. **05:26 "Stop asking me these things."; 05:30 `/pstack:correct`; 05:47 the request this digest serves.**
5. **State at 05:58Z** (`.proofpunk/runs/20261209-021020-7a8c/progress.md`): L2 builder running, L4 builder done (283e0c7a, local branch `field-2026-12/4-zero-result-search`, not on origin), L3/L1/L5 not started. origin/main 077998e2, live 8c214f53 (`curl /api/version` 06:0xZ), so #529/#530 are not deployed.

## 2. Correction classes (at least 2 occurrences)

Counts are owner messages in 11-08..12-09 unless stated. "After" = recurrence after the rule or PR named.

| # | Class | Owner msgs | Rule or PR that addressed it | Recurred after |
|---|---|---|---|---|
| K1 | Stopping early, recapping, waiting on a window | 33 "keep going" family (29 TSV + 4 other dir) | memory `no-next-step-recaps` 11-12, `bugs-over-observation-windows` 12-03, global CLAUDE.md §1 | yes: 11-12, 11-16, 11-20, 12-03 (12 in one session), then 12-09 in new form |
| K3 | Branch, worktree, merge and deploy state | 12 on 7 dates | memory `conductor-not-owner-todos`, `agent-does-git-pushes`; 51 worktrees removed 12-01 | yes: 11-09, 11-16, 11-17, 11-30, 12-01 x3, 12-04, 12-09 x4 |
| K4 | Skipping context, plan, skills ("slow down") | 8 | global CLAUDE.md §2 only | yes: 11-08, 11-09 x4, 11-30, 12-01, 12-09 |
| K2 | Asking the owner instead of acting; false "blocked" | 7 owner msgs; 44 distinct agent questions | memory `prod-access-routes`, `owner-authorizes-paid-ai-runs` (12-04) | yes: 11-08, 11-09 x2, 12-01, 12-04, 12-09 |
| K6 | Agent management (idle teammates, conductor, model, silent agents) | 6 + PR #530 | memory `shutdown-idle-teammates`, global CLAUDE.md §7; #530 12-09 | yes: 11-08, 11-12, 11-16, 12-01, 12-09 |
| K8 | Duplicate concurrent sessions, fresh vs resume | 6 owner msgs, 7 incidents | memory + `fresh-run` skill | yes: 11-15, 11-20, 11-23, 11-30, 12-04, 12-09 |
| K9 | Narrow fix, owner adds the sibling paths | 5 | landed: #434, #435, #438, #409-#413 | not after 11-16 |
| K5 | Gates, hooks, permission prompts, harness building | 4 (1 second-hand) + 3 pre-window | #335/#381 (11-13), #474 (11-19), #529/#530 (12-09) | yes: built 11-17 after the 11-07 ban; prompts again 12-09; two plugin hooks still active |
| K7 | Overclaiming "done" / regressions the owner finds | 2 explicit + 2 pre-window; 10 measured | memory `not-run-is-never-done`; `CLAUDE.md:36` zod rule (12-04) | yes: 11-13..11-17 (6 failed fixes), 12-04 (#525), 12-07 (LCP got worse) |
| K10 | Method instructions that flip (seq-thinking vs ultrathink, opus verifier) | 3 | none | n/a |
| K11 | Handoffs not executed ("synthesise", "take over") | 3 | #530 (12-09) | yes 11-23, 12-04, 12-09 |

### K1 Stopping early, recapping, waiting on a window (33)
- "keep going until 0 issues stop telling me whats next and just continue your workl endlessly" (2026-11-12 20:20, b6bafe68)
- "keep going autonomously you newd to never atop while teammates are alive you meed to play the role conductor and chekc in on thrm and guide them and ensure rhey are doijg correct ensure you arte deploying to productuiomn with /replit-deploy" (11-12 23:33, 924f6f2f; same text queued again 11-16 04:36, b686cf50)
- "i dont care about a 2 hgour window i care abvout fixing bugs" (12-03 15:39, 65d56653); "keep going, fix the rest of the open bugs" (12-03 18:59 and 20:13)
- Trigger: turns ending with a recap or "next" list, a report-and-wait after a lane result, parking six FAIL cells on a 2 h log window. Distribution of the 29 TSV messages: df420bc6 x4 (11-09/10), 30106d35 x2, 8153cdc2 x3 (11-20), 65d56653 x12 (12-03 18:59 to 12-04 12:42).
- After 12-04 the phrase stops and the owner says, 12-09 05:26 85721f70: "Stop asking me these things. Just move forward. You know how to figure all this stuff out. You're supposed to keep working... Why are we stuck in the original part?"

### K3 Branch, worktree, merge and deploy state (12)
- "why would you ever run a prompt from within a work tree? ... clean up work trees" (11-09 15:26, b9d3557a)
- "we want to make sure that we know what work is in what work tree, like stuff is supposed to be on main" (11-16 01:11, queued, c0450f9f)
- "Orient yourself to all the various PRs that are open, even the ones that are in draft from other sessions ... Get them all merged and redeployed ... you're sort of having this crazy worktrees and everything like that" (11-17 06:39, queued, 2119ee83)
- "Must take main and make sure that main gets the latest" (11-30 21:29, cf9a3d68); "FIRST CLEAN UP ALL THESE STALE WORKTREES AND ANY WORK THAT MIGHT NEED TO BE FINISHED" (12-01 12:47, 9d7e8137); "no you can pusdh to main" (12-01 13:32)
- "You need to make sure that you're actually on the right branch ... you should be working from main, not this other one" (12-09 04:58, 843449ee)
- Trigger: run state in worktrees, 4 `analytics/*` branches never PR'd 12-01 to 12-04, #491-#493 merged 11-20/21 but undeployed to 11-30, the Insights branch idle 12-05 to 12-09, the main checkout left on a feature branch with uncommitted edits, and an agent stash that restored the removed hook (12-09 05:17 admission "The prompt you hit was my fault").

### K4 Skipping context, plan, skills (8)
- "You still hadn't explored the code base. You still hadn't done the research. You hadn't invoked the appropriate skills, right? So slow down" (11-08 18:55, b9d3557a; sent three times: 18:55, 18:56, 20:34)
- "I just forced you to slow down, yet you're now actually already jumping ahead again." (11-09 01:10, b9d3557a)
- "slow down - take your time and amke sure you have a proper todo and plan and steps for everything" (12-01 13:31, 9d7e8137)
- Trigger: starting build work before reading code, skills and teammates' work; fan-out first, plan second. 12-09: the first field-remediation session ran 2 h 46 min (02:10 to 04:56) and dispatched no builder.

### K2 Asking the owner instead of acting; false "blocked" (7 owner messages)
- "remember you are never blocked always /pstack:figure-it-out" (11-08 18:46, b9d3557a)
- "Before you inherit the fucking Anthropic also in the current setting, so I've given you that numerous times, and you have that, and it's also in the environment variable numerous times. What the fuck?" (11-09 23:40, df420bc6)
- "Cloudflare MCD, right? I know I look up the documentation of the Cloudflare plugin and do all of it that way. Why do you do that?" (11-09 00:55, b9d3557a)
- "go with youe recommenned you arwe not blocked" (12-01 13:51, 9d7e8137); "You guys are, you absolutely have a permission to do so for paid runs" (12-04 13:28, 65d56653)
- Measured from transcripts: **61 `AskUserQuestion` calls (44 distinct) in 13 sessions**. By kind (distinct): 19 credential-file read approvals (11-16 x1, 11-17 x6, 12-01 x4, 12-02 x5, 12-03 x3), 6 "another session owns this job", 6 hook blocks, 4 production side effects of QA, 3 deploy gating, 2 design, 4 other. 43% of the questions were produced by the privacy hook, not by ambiguity.

### K6 Agent management (6 owner messages)
- "remember to shutdown idle teammates or keep them busy" (11-08 18:34, b9d3557a; also queued)
- "One thing we need to always ask when we do is your verifier and planner absolutely should be model opus." (11-09 23:43, df420bc6)
- "make sure you either shutdown and task ytour team mates" (12-01 13:33, queued, 9d7e8137)
- Trigger and measure: 483 `idle_notification` relays; 9 finished panes made every named Agent spawn fail with "fork failed: Device not configured" (11-16, memory `shutdown-idle-teammates`); a broad `pkill -f "node dist/index.js"` at 12-04 14:06 killed a reviewer's servers; the 12-09 progress log called agents "silent since 04:56Z" when the owner had stopped them (queue record: "8 background agents were stopped by the user").

### K8 Duplicate concurrent sessions, fresh vs resume (6 owner msgs, 7 incidents)
- "start the new request anyway, stop the old run" (11-15 23:10, f6366832); "start freshj actually" then `kill 4232` (11-20 17:34, e0863c3c); "start fresh" (11-23 19:42, 66ffdedd)
- "you are the owner why would i do that?" (11-30 21:39, cf9a3d68), after an agent asked the owner to push main while a peer session `amplitude-exec-20261130` ran the same job
- 12-04: agent asked "Another session (awesome-list-site-16) has already merged most of this brief ... How should this session proceed?" (f9eabba1 14:50); owner: "take over and deploy main now" (15:11)
- Trigger: the owner re-sent the same large prompt to new sessions (11-20 x3, 11-30 x2, 12-04 x2, 12-09 x2); the old run was alive or half-dead and the agent asked instead of deciding. The prompt "Find, approve, ship, and measure ten improvements" was launched in 6 sessions, 11-20 to 11-30.

### K9 Narrow fix, owner adds the siblings (5, all landed)
- "fix the listing and tag page 503 retry too" (11-16 00:50) -> #434; "fix the duplicate submission 503 too" (01:02) -> #435; "check pr comments on all" (01:18) -> #409-#413, #420, #421; "fix the F-2 follow-ups too" (01:30) -> #438 (all c0450f9f). 11-13 05:11 (queued, 65b42e56): "make sure that we read all the different comments that came from our source".
- Trigger: first PR fixed the reported path only. Retro D-9 shows #430/#434/#437 each left a Retry-After gap.

### K5 Gates, hooks, permission prompts, harness building (4; 3 more pre-window)
- Pre-window: "You don't need a fucking ops cron token ... no fucking crons and shit like that. All the stupid self-healing and CI related things, just focus on the core functionality and fixing bugs" (11-07 23:31, dc34fc30)
- "remove the permission request hooks allow yolo" (11-23 19:41, queued, 66ffdedd); "get rid of these permission hooks you can run anything always" (11-23 22:47, queued)
- "Also remove this fucking check. There should be no checks on these things like this. This is so fucking crazy that you keep doing this over and over again. And like there's all these gates." (12-09 05:09, queued, 85721f70, pasted prompt: "Hook PreToolUse:Bash requires confirmation ... heredoc")
- Second-hand: 11-19 "remove the guards" (retro facts.md A).
- Trigger and chain: owner banned infra 11-07; 11-17 brief produced hook-enforced checks (#453, #454, safe-effects, merge-guard, review-pin-guard, prod-write-guard hardening); owner ordered removal 11-19/11-23; `prod-write-guard` stayed registered on origin/main until #529 (12-09). `.claude/settings.json` on main is now `{}`.
- **Still active (checked 06:0xZ):** `ak-engineer@agentkit-local` enabled in `~/.claude/settings.json`; its `hooks.json` registers `scout-block.cjs` (line 113) and `privacy-block.cjs` (line 101). These caused most of the section 3 refusals.

### K7 Overclaiming "done" and regressions (2 explicit, 10 measured)
- "now you're telling me that things are fixed. And yet I bet you and I guarantee you that you haven't ... had any correct full understanding of the user interface, the actual analytics, the actual implementation" (11-09 01:04, b9d3557a)
- "Have you actually fucking done the research? ... Have you submitted a resource? ... make sure that everything functions before you get it, looks correct" (11-09 01:06)
- 12-04 20:15 "investigate the resource page LCP regression" (#525 had shipped zod to the resource page)
- Measured: 4 shipped regressions (#289, #385, #415 x2) and 6 failed fixes (#384/#385, #405, #390, #421, #430/#434/#437, #455) from retro facts.md D; #519 reported LCP 2.15 s in a throttled lab run, field p75 rose 2.8 s to 3.2 s in the 12-07 readout; 57 focus cells regraded UNVERIFIED on 12-04 14:50 because lanes marked PASS without checking focus.

### K10 and K11 (smaller)
- K10: "invoke your sequential thinking" (11-08 18:55) versus "just ultrathink dont use seq thinking" (11-23 22:29 and 22:30).
- K11: "the lanes already ran synthesise their results and continue" (11-23 22:25 and 22:30, 66ffdedd); "take over and deploy main now" (12-04 15:11, f9eabba1).

## 3. Where agents got stuck

| # | Pattern | Count | Dated examples |
|---|---|---|---|
| S1 | Hook and permission refusals | about 15 distinct incidents (8 on 11-17, 2 on 12-01, 2 on 12-02, 2 on 12-03, 1 on 12-09) plus 19 credential approvals | 11-17: 8 agents (review-453 safe-effects; lane-fp3 privacy-block x2; lane-fp6, fix-bug001, fix-bug004 x2, fix-p1, review-469b scout-block); 12-01 20:38 reviewer-1 #505 ("dist"); 12-01 20:47 84 member/admin rows with no way to sign in (privacy-block); 12-02 22:23 fix worker (`node_modules`) and 22:42 fix-1 (commit/push/PR refused on the word "build"); 12-03 00:33 reviewer-1 #510; 12-03 14:37 lane-L5a2 ("target"); 12-09 05:09 heredoc prompt (repo hook) |
| S2 | Stopping to ask | 61 calls, 44 distinct, 13 sessions | peak 12-01: 12, 12-02: 10, 12-03: 8, 11-17: 9 |
| S3 | Rewording past a block | 3 | 11-17 review-455b, review-461, the lead (memory `agents-reword-past-hook-blocks`); counter-examples that stopped correctly: fix-bug001, fix-bug004, reviewer-1 (#505), lane-L5a2 |
| S4 | False or avoidable "BLOCKED" | 82 keyword hits; examples | 11-16 lane-admin "BLOCKED-SIGNIN" (auth login timed out), then another lane "signed in on the 4th try by clicking Continue"; 12-02/03 L8-08 NEEDS_YOU "needs a paid run", owner 12-04 "you absolutely have a permission"; 12-01 "audit rows with no way" until the owner approved reads |
| S5 | Gateway, API, rate-limit | 5 | 11-17 04:04 lane-fp5 paused on a rate-limit window until about 04:13Z (the relay does not say which limit); 11-30 23:41 reviewer-496 "API Error: 500 ... lookup api.anthropic.com: no such host"; 12-09 planner stalled 29 min (03:27) and about 34 min of slow round trips (03:44 to 04:18); 12-09 05:20 `git fetch` hung 2 min |
| S6 | Stalled, silent or dead agents and runs | 6 | 11-12 04:29 ux-visitor-2 waiting on a stalled background command; 11-16 02:38 ProofPunk run 20261115-231135-f306 "dead since 6:36 PM" holding a push/deploy block; 12-01 20:30 "old session is gone"; 12-09 03:27 planner re-dispatched; 12-09 05:26 verifier "silent" was owner-stopped (misdiagnosis) |
| S7 | Browser-driver failures | 22 keyword relays | 11-12 17:22 and 17:29 `os error 35` (two evals on one daemon, then a long loop); 11-13/14 bundled Chrome 149 key flood; 11-16 chrome-devtools MCP `new_page` timed out at 60 s in at least 6 lane reports; 12-04 three worktree-isolated workers refused `agent-browser eval`, chrome-devtools EPERM on `DevToolsActivePort` (T-003/T-004 left unmeasured) |
| S8 | Verification that was not real | 7 | 11-17 03:35 lane-fp6: result file never written, message said it existed; 12-04 14:50 B07 focus cells regraded; #505 reviewed with no browser proof (hook), 12-01; #453 merged 8 s before REQUEST_CHANGES (11-17), #494 at 48 s (12-01), #522 at 54 s (12-04) against the 60 s rule; LG-039/042 500 path synthetic proof only |
| S9 | Deploy failures and gaps | 6 | 11-19 first `publish_app` never executed, 23:48 approval timed out (9841b892 unconfirmed); 12-01 `publish_app` refused for the `consent_hourly` schema change, owner published; 12-01 14:13Z firewall 403 on vite 7.3.7 until #506; 12-04 14:52 deploy held 19 min by a Replit Agent workspace-only commit 418b2247e, peer session a7 published while the lead stood down; #491-#493 (maybe #486-#488) undeployed about 10 days; #529/#530 undeployed 12-09 |
| S10 | Work left unmerged or outside the repo | 6 | 4 `analytics/*` branches 12-01 to 12-04 (landed #520-#524); `docs/insights-agent-rules` 12-05 to 12-09 (#529); `field-2026-12/4-zero-result-search` 283e0c7a local only; 30-day retro in gitignored `.local/`; 12-04 audit results in `.local/audit/20261204T133210Z`; QA residue with no delete path (E-04) |
| S11 | Hygiene | 4 | 11-16 pane exhaustion (9 panes); about 90 `/tmp` wrapper scripts 11-16/17; broad `pkill` 12-04 14:06; `agent-browser cookies get` printed Clerk cookies (memory) |
| S12 | Concurrent sessions on the same job | 7 incidents | see K8 |

Quantity note: S1 to S12 counts are lower bounds. They come from 600-character relay text and a keyword pass, not from the 76 + 24 uncovered agent sessions.

## 4. Asks that never landed

Status evidence is from `prs.tsv` (172 merged PRs, titles grepped for each topic), git on 2026-12-09, `/api/version`, and run files. "No PR found" means no title in `prs.tsv` matches and no branch exists on origin.

| # | Date, session | Verbatim ask | Status and evidence |
|---|---|---|---|
| N1 | 12-09 02:10, 062862fc | Field readout item 1: resource p75 TTFB about 1.6 s ("Fix what is still open from the first week of field data") | No PR. Run decision 04:27: cold route-meta miss ruled out (local cold p75 11.7 ms), "expected to end as a no-change report". Live 8c214f53 |
| N2 | 12-09 02:10 | Resource p75 LCP 2.8 s to 3.2 s | #528 and #530 (zod) partial; #530 not deployed (origin/main 077998e2, live 8c214f53). L2 builder running (progress.md 05:40Z). #519 had claimed 2.15 s on 12-04 |
| N3 | 12-09 02:10 | 129 of 1,727 resource visits (7.5%) reach a second page; Google second-page rate 22% to 17% | Shipped #496, #520, #521, #522, #526 (12-01 to 12-04); readout of 12-07 still shows the fall. L3 (phone placement) not started |
| N4 | 12-09 02:10 | 17 of 64 searches returned zero results | No PR. Branch `field-2026-12/4-zero-result-search` 283e0c7a, not on origin (`git ls-remote --heads origin 'field-2026-12/*'` empty). L4 lane verifier pending |
| N5 | 12-09 02:10 | 20 `site_error` in 17 visits; 6 are stale-tab chunk failures ("An automatic one-time reload would fix this") | No PR. `client/src/App.tsx:297` already claims "ONE automatic full reload", so the guard is not working in the field; L5 not started |
| N6 | 12-04 13:28, 65d56653 | "redo the entire functional audit again" | Run 20261204T133210Z `state.json` stage "redrive", 8 result files of 28 batches, 105 of 603 cells; last PROGRESS row 15:28Z. Not reported complete |
| N7 | 12-04 13:28 | "summarize ... the last 30 days ... what bugs were shipped, what bugs were found, what bugs still exist" | RETRO-30D.md exists but only in `.local/` (ignored). Owner asked again 12-09 05:47 |
| N8 | 12-04 13:28 | "return with an actual execution that's never remediated" (R-list) | R1-R5 merged (#520-#524). R6 paid researcher run (L8-08/L8-N01) not run despite authorization; T-003 re-measure raw JSON in `evidence/measure-visit-inp2/` with no verdict row; T-004 stopped by owner |
| N9 | 11-17 00:37, 9e6d5152 | "keep working until there are zero errors across production" | Run 20261117 never reached it; 20261118 94 of 320 cells; 20261201 ended 604 PASS, 2 FAIL (edge, not fixable in app), 3 UNVERIFIED, 1 NEEDS_YOU |
| N10 | 11-23 19:41 and 22:47, 66ffdedd (queued) | "remove the permission request hooks allow yolo" / "get rid of these permission hooks you can run anything always" | `prod-write-guard` removed only 12-09 (#529, #530). `ak-engineer` scout-block and privacy-block still enabled; after 11-23 there were 12 credential-read prompts (12-01 to 12-03) and 6 scout-block/privacy refusals (12-01 to 12-03) |
| N11 | 11-13 (LG-014) | Sign-up gives a usable account with no email verification (owner design question since 11-15) | Open. Clerk instance setting. QA created real production accounts on 12-02 20:47 (L4-04), 12-03 15:58 (#513 reviewer) and 12-03 16:49 (F5 re-check), each reported to the owner by AskUserQuestion |
| N12 | 11-17 (BUG-006/007) | "Fix every finding" (autopilot remediation mission) | Plain `/sign-in` still shows the prebuilt Clerk form without password autocomplete; fix only behind `?form=custom` (`AuthPages.tsx:67-71` on origin/main, #470) |
| N13 | 12-01 (LG-008/009 reopened) | DB idle-close events and homepage "not ready" shell | No PR for the cause; 12-04 00:04Z stall self-healed; mitigated by 503 plus retry only |
| N14 | 12-03 20:09, 65d56653 | Old researcher rows keep inflated `turnsUsed` (job 115 "3 of 2") | Needs a production write; display fixed for new rows (#515). Open |
| N15 | 12-04 (E-08, E-15) | LG-047 contact-inbox step-back and the LG-039/042 500 path never driven on production; `/tag/<slug>?page=9999` answers 200, clamp unconfirmed | Open, unverified |
| N16 | 11-08 to 11-10 | Catalog items from run 20261108T1819Z: 390 repo-name titles, 9 catalog link replacements, GA4 double page views, 2,959 of 4,059 resources untagged | No PR or data-run record. Enrichment coverage 1101/4058 (27.1%) still on 11-18 (`20261118T1855Z/PROGRESS.md:11`) |
| N17 | 11-10 18:14, 62a6c9f1 (finding) | GitHub sync "abandoned": last sync 07-20, 38 of 49 jobs failed; tab still offers "Sync now" | No PR to revive or remove it; #415/#418 only fixed the boot sweep |
| N18 | 11-05 10:24 (pre-window) vs 11-07 23:31 | Hourly/daily link check with automatic DB remediation, "we should never have a bug saying URL doesn't exist" | Contradicted by the 11-07 no-crons/no-self-heal order; #335/#381 removed automatic apply; remediation panel is "plan only", 144 REVIEW items on 11-10. Needs an owner-level reconciliation, not a code fix |
| N19 | 12-07 readout | Owner's three open questions (Google pages with fewest second clicks; did the 12-04 publish change external-link opens; leave after zero-result search) | Appendix A-D empty; brief C5 says write the exact owner query; none written yet |
| N20 | 11-20..11-30 and 12-09 | Merged-not-deployed windows ("merge and deploy when it's ready", 11-30 21:38; "deploy main with replit-deploy", 12-01 16:14) | #491-#493 (maybe #486-#488) about 10 days, deployed with the 11-30/12-01 releases; #529/#530 undeployed now (origin/main 077998e2 vs live 8c214f53) |

## 5. Awesome-list content work (the catalog, not the site code)

**Scope.** 4,058 resources, 9 categories, 99 subcategories, 32 third-level groups (retro RETRO-30D §1). The window contained almost no catalog-data work: the owner's asks were about the site; catalog state was read by audit lanes and decided in one-line approvals.

**What was asked**
- 11-05 10:24 (pre-window origin, 1feb91c4): AwesomeBot-style link checking "on a daily basis or maybe even an hourly basis" with automatic remediation; follow-ups "switch remediation to apply mode after deploy", "run the first production scan now", "yes, loosen the redirect rule", "yes, auto-update GitHub repo moves too".
- 11-07 (pre-window): "you choose" for 27 duplicate pairs (B5) and "handle B8 the same way" for the 24-item approvals queue (memory `owner-delegates-content-calls`); duplicates 301'd by #341 (11-08).
- 11-10 21:03 "approved, run all six and delete the two QA rows"; 11-12 05:04 "approved, run all six and review the three submissions"; 11-13 00:17 "delete them" (two QA contact messages); 11-17 07:24 "yes to the deletes".
- 12-04 13:28: paid researcher and enrichment runs authorized ("you absolutely have a permission").

**What was done**
- Related lists never empty (824 of 4,057 resources have no subcategory, 11% of pages had no Related): #364, #368, #432, #521.
- GitHub-sync liveness sweep fixes #415, #418; admin Researcher/Enrichment/GitHub layout and label fixes #395, #407, #424, #428, #429, #515.
- Cache reflects a catalog write within 30 s on every instance: #396. Removed resources return a 410 page: #500, #508. Route-shape and legacy-slug redirects: #501, #518. Closest-real-tag suggestion: #526. Home category links and title-first search: #520, #522.
- QA rows deleted through `/api/admin/qa-rows` (97 deletes 11-15/16, plus single rows 191016, 191337); owner-approved deletes on 11-13 and 11-17. 33 real submissions from 29 users all time (11-10).

**What is open**
- Tags/enrichment: 2,959 of 4,059 untagged on 11-10; 1101/4058 covered on 11-18; enrichment last completed 07-17, last five jobs cancelled. No run in the window.
- GitHub sync to `krzemienski/awesome-video`: last sync 07-20, 38 of 49 jobs failed (22 export, 16 import); "Both GitHub sync lists are empty" on 11-12 gate; no export or import ran 11-09..12-09 in any record I read. Only `[QA-...]` submit tests used that repo's issues URL (11-12).
- Researcher: Research tab shows 0 candidates for 4 briefs (11-10); L8-08 paid run never executed; old rows have inflated `turnsUsed`.
- Title quality: 390 repo-name/slug titles (down from 441 in July per memory `deploy-did-not-fix-count-family`), 9 destination fixes the owner was to PUT, duplicate clusters not re-counted since July.
- Link health: 144 REVIEW items (11-10); remediation is manual by design after the 11-07 order.
- Taxonomy: `/tag` clamp and plural redirects shipped (#501); empty-node and `?page=9999` behaviour unverified (N15).
- Traffic context for prioritising content: PostHog 11-10 showed about 700 pageviews from 430 people in 90 days; Replit Analytics for 11-30..12-07 shows 2,077 visitors, 94,000 crawler requests on resource pages. The admin traffic classes for 11-29..12-09 list "human" 64,194 against 70,824 bot resource documents, so most "human" is undeclared automation (run `decisions.md` 02:16Z).

## 6. Observations for the lead (inference, not evidence)

1. Every top class is documented in memory or CLAUDE.md and still recurred, so prose has not held. The only fixes that stuck were removals (#335, #381, #474, #529, #530).
2. Hook layers, not ambiguity, produced 43% of the questions and most refusals; two ak-engineer hooks remain.
3. Duplicate launches of one prompt are an owner habit and an agent weakness: decide ownership by the newest owner message and stop the older run without asking.
4. Deploy state is a recurring blind spot: always print origin/main versus `/api/version` in the first lines of a run.
5. Owner-facing results must be tracked files (the retro sat in `.local/`).

## 7. Unverified and limits

- Not mined: the 76 ProofPunk run sessions, the 24 audit-lane sessions, and relay text beyond 600 characters. Counts in section 3 are lower bounds.
- I did not query production beyond `GET /api/version`. All "open" catalog items are as of the dated file evidence, not live.
- The 11-19 "remove the guards" message was not found first-hand.
- Whether the one-time reload in `App.tsx:297` runs for the field's six chunk errors is unchecked.
- I did not verify that `ak-engineer` hooks fire in worker sessions on 12-09; enablement and `hooks.json` lines only.
