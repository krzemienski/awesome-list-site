# R-SESSIONS — previous implementations (run 20261118T2229Z)

Evidence is Claude Code JSONL under `~/.claude/projects/-Users-nick-Desktop-awesome-list-site/`. Parsed with `session-intent` `scripts/session_intent.py` (`scan_file` / `to_public`). Compact rows: `session-intent-since-20261108.json` in this directory (prompt text truncated to 800 chars; not a secret store).

`docs/audit/BUG_LEDGER.md` has **zero `LG-` IDs**. It stops at the C22 ledger (2026-11-05) and says transcripts were not read. `LG-001`–`LG-058` live in later sessions and in `docs/production-state-2026-11-13.md` (claim, LG-001–LG-050 only).

Severity is the suspected user impact. Status is transcript status, not a fresh production re-check. This lane did not open awesome.video.

## Transcript coverage

| Slice | Files | What was parsed | Gap |
|---|---|---|---|
| Main slug, mtime ≥ 2026-11-08 | 213 scanned, 237 session records (225 with a timestamp, 12 null-window duplicates or tool-only) | First prompt = stated intent; later prompts = steering | 287 older `*.jsonl` in the same slug were not parsed (~0.6 GB of the ~4.1 GB slug). Pre-2026-11-08 intent is UNVERIFIED here. |
| Sibling slugs (`--claude-worktrees-*`, `--proofpunk-runs-*`, `--local-audit-*`, cycle report dirs) | Inventoried only (many 0-byte auto-claude dirs; proofpunk 20261113 ~526 MB) | Not parsed | Subagent transcripts that lived only in a worktree slug are absent from the matrix. Alignment for those commits is INTENT-PARTIAL. |
| 2026-11-18 | 2 files | `9e6d5152` (ended 2026-11-17T18:48Z, ak-team boilerplate, 1 prompt) and `2119ee83` (run 20261117T0041Z, last event 2026-11-18T22:34:01Z) | No transcript of run `20261118T1855Z` or of this run `20261118T2229Z`. |
| Ledger vs sessions | `BUG_LEDGER.md` header | "Session transcripts were not needed." | Ledger rows are claims. They are not intent evidence. |

## 20261118T1855Z (history only, not proof)

Source: `.planning/runs/20261118T1855Z/execution-ledger.json` (a claim). No JSONL session id, no user prompt, no tool trace.

| Item | Source | Surface | Severity | Status |
|---|---|---|---|---|
| Scout-only ledger | `.planning/runs/20261118T1855Z/execution-ledger.json` | whole product | P2 | UNVERIFIED. `stage: scout`. T0 `running`. T1–T8 `pending`. `liveShaObserved: dabbb47c`. Nine success criteria (full matrix, every bug fixed and re-verified, PostHog clean for 2 h, #77 closed, zero `[QA-qa-audit-20261118T1855Z]` rows) have **no transcript evidence**. PROGRESS.md for this run says the same: stopped at scout; do not reuse as proof. |

## Previous-implementations matrix

Alignment: time window + branch `main` + file overlap where the parser recorded `files_touched` and `git commit` in Bash. Commit messages were not used as intent. "User" means a short prompt that is not a skill dump, stop-hook, or teammate envelope.

| Run (window) | Stated intent (first real user ask) | What the transcript shows was implemented | Alignment | Source |
|---|---|---|---|---|
| 20261108T1819Z (`b9d3557a`, 2026-11-08 18:07Z → 2026-11-09) | ProofPunk `--auto` orchestrator prompt: production audit, fix, redeploy until clean. User steering: "authenticatewd"; "yes to all three, use the column"; "published, keep going"; "Cloudflare MCD"; "How do you do a lot of history… Have you submitted a resource?"; "make it self contained"; "go". | Report `docs/history/audit/runs/20261108T1819Z/REPORT.md` is a **claim**: 16 PRs #335, #338–#349, #351–#353; 13 with prod proof; #342 watchdog line deployed but unobserved; #346/#348 code+TLA only; matrix 218 rows, 212 PASS, 5 CARRIED, 1 RECLASSIFIED, 0 FAIL. Session itself also drifts into proofpunk-v7 spec work (`/Users/nick/proofpunk-v7`), which is **outside** awesome.video. | INTENT-PARTIAL. Product rows match the audit brief. The v7 plugin edits exceed the awesome.video ask. Commit-message intent not used. Parser: 295 prompts, 28 `git commit` bash hits, 39 files. | `~/.claude/projects/-Users-nick-Desktop-awesome-list-site/b9d3557a-ff37-486b-a4ca-346b12daa942.jsonl` |
| 20261110 discovery (`62a6c9f1` 17:57Z, `9d12a43c` 22:22Z) | Team-skill discovery, then user: "deploy it, don't wait on the verifier"; "yes, fix F1". | Lanes wrote `.local/verify-evidence/discovery-20261110T1759Z/`. User overrode the wait. F1 post-boot backup fix was deployed (visitor check claimed 8/8 render, 0 console errors, live `e312f185`). | INTENT-MATCHED for the deploy override. Lane reports inside the transcript are agent claims. | `62a6c9f1-….jsonl`, `9d12a43c-93ad-4b61-808c-736df1d690a6.jsonl` |
| 20261111–12 discovery + orch1112 (`0aebaff4`, `30106d35`, `924f6f2f`) | ProofPunk primary-function discovery; user "2" then "go". Later team run; user "a, yes". Last prompt of `924f6f2f` starts a full functional audit and is **interrupted**. | Discovery fixes verified in-transcript by `verify-*` lanes (about-page CLS, related resources). `924f6f2f`: 100 prompts, 2 commit hits; the new audit prompt never ran (interrupted). | INTENT-PARTIAL. Discovery work matches. The interrupted audit prompt is intent with **no implementation** in that session. | `0aebaff4-….jsonl`, `30106d35-….jsonl`, `924f6f2f-2521-4e17-a8aa-1abd868a9f7e.jsonl` |
| 20261113T0041Z (`65b42e56`, 2026-11-13 00:39Z → 2026-11-15) | ProofPunk `--auto`: defect-free production, remove self-heal. User steering is "1" plus stop-hooks. | This is the LG-001–LG-058 factory. Final counted pass claims are in lane briefs inside `dc743ca6` / `05bbee80` / `9358d3a9` (see LG table). Session: 37 prompts, 8 commit hits, 101 files. | INTENT-MATCHED to the defect-free brief. Production proof level is per LG row, not uniform. | `65b42e56-72b3-45df-abfa-03734f3de999.jsonl` plus lane JSONL cited below |
| 20261115T2340Z (`c0450f9f`, 2026-11-15 23:36Z → 2026-11-16) | Poteto + skill-creation stack, then a live audit. User: "keep going until it's deployed and verified"; "fix the listing and tag page 503 retry too"; "fix the duplicate submission 503 too"; "check pr comments on all"; "fix the F-2 follow-ups too". | B-001…B-008 and F-2. Claimed live: `75ab1eba` (B-001–B-004), `f146a241` (B-006), `72de472b` (#435–#437), `0d7ba4d8` (#438). Independent review was in-session, not a separate human. | INTENT-MATCHED. "Deployed and verified" is the user's bar; the transcript asserts it. This lane did not re-drive production. | `c0450f9f-31a0-446f-83cd-e08752dcf347.jsonl` |
| 20261116T0240Z full UI (`b686cf50`, 2026-11-16 02:35Z → ~14:17Z) | `full-ui-experience-audit` skill (first prompt is the skill, not a typed product sentence). | Cycle 1: A03 + M01 via #439, claimed live `6a0748e3` and re-checked. Then confirmation passes A–H through `dabbb47c`. A01 (cookie banner covering Clerk) **withdrawn** as an agent-browser hidden-submit bug. Parser: 219 prompts, 33 commit hits, 75 files. | INTENT-MATCHED to the skill's audit-until-clean loop. Pass H is the latest coverage map (below). | `b686cf50-2abb-49cd-bd32-fd416730e1a2.jsonl` |
| 20261117T0041Z (`2119ee83`, 2026-11-17 00:40Z → **2026-11-18 22:34Z**) | ak-team skill, then the insights-driven audit. User: `! bash ~/.cache/awesome-audit/refresh-audit-sessions.sh`; "yes to the deletes"; "interegator"; **"merge #469 and deploy"** (transcript line ~21813). | Phase-1 hooks PR #453 merged `5a508aa6` (docs/hooks only; live stayed `dabbb47c`). Deploy 1 claimed live and verified at **`afe007fd`** (BUG-001/002 and D-4 re-save). #467 #468 #470 merged into `main` at `91249f25` but **not deployed** before the crash. #469 pushed to `623f9114`, reviewer still running, **not merged**. Last model output is `API Error: 503` at 2026-11-18T22:23:59Z and again 22:34:01Z. Deploy 2 was announced ("I'm running Deploy 2 now") and then the session died. | INTENT-PARTIAL. User asked to merge #469 and deploy. #469 was not merged. Deploy 2 completion is **UNVERIFIED** (no later `/api/version` line in this transcript). | `2119ee83-68a8-448f-a3b2-092b23ef4bb9.jsonl` |

## LG cross-walk

`BUG_LEDGER.md` ID column does not contain these IDs. Cross-reference is "not in ledger" unless an older alias is named.

### Claimed in `docs/production-state-2026-11-13.md` (doc is a claim; session `65b42e56` is the intent)

| ID | Surface | Severity | Status in that report (not re-checked here) | Ledger |
|---|---|---|---|---|
| LG-001 / LG-010 | public cache shed / 503 | P0 | Prod burst 300×200 under cap; saturated path not shown | not in BUG_LEDGER |
| LG-008 / LG-009 | DB connect timeout → Clerk 500 | P0 | Mitigated, **cause unproven**; builder asked ≥24 h | not in BUG_LEDGER. Same family as later D-2c / D-7 / #464 / #465 |
| LG-002 | cross-instance stale page ≤6 h | P1 | Local two-server only; prod had one instance | not in BUG_LEDGER |
| LG-003 | bad lookup cached 6 h | P1 | Local only | not in BUG_LEDGER |
| LG-031 | Clerk proxy 5xx invisible in admin logs | P2 | Stub only | not in BUG_LEDGER |
| LG-017 | in-memory pageview flush | P3 | Code review only | not in BUG_LEDGER |
| LG-040, LG-041, LG-045 | catalog stamp / boot sweep | P2 | Local Postgres clone; not exercised on prod | not in BUG_LEDGER |
| LG-046 (scheduler, pool) | backups, link scans, pool 503 | P1 | Code review; needs idle instance or dropped connection | not in BUG_LEDGER |
| LG-047 contact step-back | admin contact inbox | P2 | Not driven (needs 21 messages; form allows 5/hour) | not in BUG_LEDGER |
| LG-005, 007, 015, 025, 026, 028, 032 | various | — | Closed as intended or not a defect **inside the report** | not in BUG_LEDGER |
| LG-004, 012, 013, 016, 018–024, 027, 029, 030, 033–035, 037–039, 042, 043, 048–050 | admin CLS, a11y, submit, edit dialog, hero, Back, expired admin list | P1–P3 | Report says production re-drive on `911b5cc8` except where noted above | not in BUG_LEDGER |
| LG-006 / #77 | QA residue in tables with no QA delete path | P2 | Owner decision. #77 kept open | not in BUG_LEDGER. Same open item in 20261108 report and 20261118T1855Z criterion 14 |
| LG-014 | sign-up with no email code | P2 | Owner / Clerk production setting | not in BUG_LEDGER |
| LG-036 | "Turns 3 of 2" on budget stop | P3 | Needs another paid run. Cap ~$1. L8-02 and L6-07 paid step NEEDS_YOU | not in BUG_LEDGER. Later copy change is LG-056 |
| LG-044 | two Google Frontend 500s, 2026-11-14 07:10:24Z and 11:35:06Z | P1 | Environment. Owner must read Replit publish logs | not in BUG_LEDGER |
| Same-URL scroll (#370 thread) | Back/Forward | P2 | Per-entry ids dropped after regressions. Owner decision | not in BUG_LEDGER. Reopened as LG-051 |

### After the report (transcript briefs, still the 20261113 run)

| ID | Symptom (from the lane brief text) | Surface | Severity | Status in transcript | Ledger |
|---|---|---|---|---|---|
| LG-051 | Same-URL Back/Forward scroll | public nav | P2 | Brief orders a prod drive at 1280/768/390. Outcome of that drive is **not in the extracted window**. | not in BUG_LEDGER |
| LG-052 | Dropdown Escape scrolls the page | public menus | P2 | Brief: PR #425, counted pass on `b64619ab`. Pass/fail of the cell **not extracted**. | not in BUG_LEDGER |
| LG-053 | Similar/Related card height jump | resource | P2 | Brief: PR #426. Cell result **not extracted**. | not in BUG_LEDGER |
| LG-054 | `/advanced` tab labels break mid-word at 390 | member advanced | P3 | Brief: PR #427. Cell result **not extracted**. | not in BUG_LEDGER |
| LG-055 | Pooled DB connections dropped; one member 503 | member API | P1 | Transcript calls it environment, 2026-11-15T12:12:15Z. Not a product fix. | not in BUG_LEDGER. Same family as LG-009 |
| LG-056 | Budget-stopped research run labelled as if it continued | admin research | P3 | Brief: PR #428, copy "last turn cut off by the stop". Supersedes LG-036's wording; paid re-run still NEEDS_YOU in the Nov 13 report. | not in BUG_LEDGER |
| LG-057 | Long discovery badges overflow the card | admin discovery | P3 | Brief: PR #428 with LG-056. Cell result **not extracted**. | not in BUG_LEDGER |
| LG-058 | Research Job Details / Agent Log mid-word wrap | admin research | P3 | Brief: PR #429, counted pass on `561d293e` (B36, live 2026-11-15T16:34:20Z). Cell result **not extracted**. CHANGELOG in repo has **no LG-051–LG-058 entries** (changelog ends at the Nov 14 FINAL). | not in BUG_LEDGER |

PR numbers #425–#429 appear in GitHub search output already written by lane R-GITHUB (`docs/history/audit/runs/20261118T2229Z/lanes/R-GITHUB/raw/prs-merged-recent.json`). That file is another lane's claim; this lane did not call `gh`.

## Later bugs (no LG id)

| ID | Source | Surface | Severity | Status |
|---|---|---|---|---|
| B-001 | `c0450f9f` assistant text | public taxonomy QA rows | P1 | Claimed deleted; category URL 404 on `75ab1eba`. UNVERIFIED by this lane. |
| B-004 | same | live API (session does not restate the symptom in the sampled sentence) | P2 | Claimed checked on `75ab1eba`. |
| B-005 | same | QA category page | P2 | Claimed 404 after UI delete of rows 3842, 2411, 1287. |
| B-006 | same | injected 503 retry | P1 | User: "fix the listing and tag page 503 retry too". Claimed live `f146a241`, then re-tested. |
| B-007 | same, PR #435 | DB error status (EPIPE vs Postgres `severity`) | P1 | Merged `1d98d9c4` from reviewed `3a7b3e5f`; deployed in the `72de472b` batch per transcript. |
| B-008 | same, PR #437 | Retry-After parsing (`5.5`, `-1`) | P2 | Merged `e16648a1`; same deploy claim. |
| F-2 | same, user prompt + PR #438 | `server/db/errors.ts`: connection-class vs config-class (28, 3D000) | P1 | User asked to fix follow-ups. Claimed live `0d7ba4d8`. |
| A01 | `b686cf50` | `/sign-in` cookie banner vs Clerk | P2 | **Withdrawn.** Hidden first submit button; not a site defect. |
| A02 | same | approvals checkbox 16 px box | P3 | **Withdrawn** after 18 px offset taps still hit. |
| A03 | same, #439 `6a0748e3` | `/admin/resources` two search boxes | P3 | Claimed closed on prod at 1440/820/390. |
| M01 | same, #439 | member (paired with A03 in the re-check sentence) | P2 | Claimed closed on `6a0748e3`. Exact symptom is earlier in the transcript than the sampled window. |
| Guest bookmark merge | `c0450f9f` lane-member | member bookmarks | P2 | **UNVERIFIED.** Sign-out forbidden, so merge was not driven. |
| `onboardingStep` restore | same lane-member note | member onboarding | P2 | **UNVERIFIED** in that lane. Later D-4 is a different onboarding 400. |
| D-4 | `2119ee83` | `/onboarding` 400 after reopening a finished member and clearing step 4 | P1 | Reproduced. PR #457. Deploy 1 verifier claimed a re-save 200 on `afe007fd` (version 374→376). Full cold first-run not restated. |
| BUG-001 (this run's id, not ledger BUG-001) | `2119ee83` Deploy 1 table | Advanced footer links | P3 | Claimed PASS on `afe007fd`. **Name collision** with ledger BUG-001 (Clerk admin link, 2026-10-29). |
| BUG-002 (this run) | same | search | P2 | Claimed PASS on `afe007fd`. **Not** ledger BUG-002 (cookie dialog). |
| BUG-004 | same, #463 `fa381b09` → main `afe007fd` | slow sign-in form | P2 | Merged after APPROVE. Claimed inside Deploy 1. |
| BUG-006/007/008 | same | Clerk built-in sign-in a11y | P3 | **No code change.** Clerk JS 6.43.0 / UI 1.42.5. Drafts not filed (user did not say to file). |
| O-4 | same | 60 px right strip at 390 | P3 | Triage: **by design** (`layout.css`, `index.css`). Later contradicted by the user's back-to-top redesign (#467), which removes the reserved strip. #467 merged to `91249f25`, **not shown live** before the 503. |
| D-5 | same | `/advanced` counts stale 24–37 s | P3 | **Not a bug** per triage (`http-cache-policy.ts` 60 s). |
| D-1 | same, #466, folded into #469 | Back restores scroll 0 if scroll and click share a frame | P1 | Reproduced 3/3 on the failing timing; 0/11 on the naive timing. **Not merged.** #469 head `623f9114` had no new APPROVE when the user said "merge #469 and deploy". |
| D-2c | same, #465 → #469 | backup / log level on dropped DB | P1 | Local probes claimed. Not merged (inside #469). |
| D-7 | same, #464 → #469 | DB outage answered 500 and logged error immediately | P1 | Live outage tests in the fixer/reviewer scratch DBs claimed 44 s / 503. Not merged. One case (page+health together) failed until `623f9114`. |
| P-1 | same, #468 `0bdd4cd2` | mobile LCP; consent banner in the static shell | P2 | Merged to `91249f25`. Transcript: "nothing has shown it works yet" at PR open. Deploy 2 started, **no success line**. |
| #470 | same, `5ec434ab` merged `91249f25` | `/sign-in?form=custom` only | P2 | Custom form not the default. Reviewer LOW: focus after "Use a different email" can land on `body`. Not on the default sign-in. Not deployed in the transcript. |
| #453 / #454 | same | hooks + CLAUDE.md | — | Docs/hooks. Not a user-facing bug. Merged. |
| Deploy 2 | `2119ee83` last assistant lines before the 503s | production | P0 | **FAILED / unverified.** Announced for `91249f25` (#467, #468, #470). Next events are gateway 503s (2026-11-18T22:23:59Z, 22:34:01Z). No `/api/version` readback after the announcement. |
| #469 | user line ~21813 + assistant ~21903 | DB outage, D-1, D-2c, reflect docs | P1 | **NOT MERGED** in this transcript. Guard required an APPROVE on `623f9114` aged ≥60 s. Last verdict cited was REQUEST_CHANGES on `8799c0a1`. |

## Latest audit coverage map

Latest **finished** audit in transcripts: confirmation pass H of run 20261116T0240Z, session `b686cf50`, production SHA **`dabbb47c`** (lane `8cf6942a` / `cph-public` and `254138d2` / `cph-member-admin`, 2026-11-16 ~13:44Z–14:17Z).

`cph-public` (finding prefix, visitor): "screens ~60 (21 public pages × 3 widths + search/category/resource states) | interactions ~90 | findings 6 | BLOCKED: none". It also says G02 (public), G03 (1440 + 390 touch), TV01, TV02 PASS. The six finding bodies were not copied into this file (they sit in that session's evidence tree, not re-read line by line).

`cph-member-admin` (`254138d2`): 10 prompts, 75 files touched. A one-line DONE summary was not in the extracted sample. Treat its pass/fail counts as **UNVERIFIED** until that session's last report is quoted in full.

Named gaps, from the transcripts and the Nov 13 report (report gaps still apply unless a later session says it drove them):

| Gap | Why it is still a gap | Severity |
|---|---|---|
| Touch | Nov 13 report: agent-browser cannot emulate touch. Pass H claims a 390 touch check (G03) via a different lane; method not re-read. | P2 |
| Sign-out, role change, password reset completion, email-code completion | Forbidden or Clerk-hosted. Carried, not re-driven. | P2 |
| Paid researcher launch and "Analyze with AI" | AI cap. LG-036 / L8-02 / L6-07 NEEDS_YOU. | P2 |
| Cross-instance cache (LG-002, LG-040) | One serving instance. | P1 |
| Dropped-DB production path (LG-009, LG-055, D-7, D-2c) | Fixes after Deploy 1 sit in unmerged #469. | P1 |
| Default sign-in a11y (BUG-006/007/008) | No product fix. Custom form is opt-in `?form=custom` and was not deployed in-transcript. | P3 |
| Guest→member bookmark merge | Never driven (no sign-out). | P2 |
| #77 QA rows in append-only tables | Still an owner decision across 20261108, 20261113, and the 1855Z ledger. | P2 |
| Runs after pass H | 20261117T0041Z deployed only through `afe007fd` (claimed). `91249f25` and #469 have no production proof in the transcript. 20261118T1855Z never left scout. | P0 for "latest SHA unknown to this lane" |

## Fixes that failed or were never production-verified

1. **#175 then #177** (ledger NEW-037) and **#171 then #172** (NEW-035): ledger says the first PR was ineffective. Transcripts for those October sessions were **not** in the parsed window. Status: inherited claim, UNVERIFIED here.
2. **LG-034 first attempt #405** failed on production; #406 is the report's second attempt.
3. **#385** regressed admin CLS; later deploys #386–#387. Report claim.
4. **LG-042** was a regression of the LG-039 fix; #416. Report claim.
5. **LG-045** was a regression of #415; #418. Report claim.
6. **A01** looked like a product bug and was a tool bug (withdrawn).
7. **D-1 naive repro failed** (0/11) before the same-frame repro (3/3). A "could not reproduce" close would have been wrong.
8. **#469 outage rule** failed one live case until `623f9114`. Still unmerged at session death.
9. **Deploy 2** (`91249f25`) announced, then gateway 503. Unverified.
10. **#342, #346, #348, LG-002, LG-003, LG-031, LG-017, LG-040, LG-041, LG-045, LG-046 scheduler/pool, LG-047 step-back, LG-044, LG-036 paid step, LG-051–LG-054 and LG-057 cell results:** no production proof in the sources above.

## How to read this

- A row marked "claimed" or "report" is a claim until a later lane drives production.
- `session-intent-since-20261108.json` truncates prompts. Cite the JSONL path + session id, not that JSON, for a quote.
- No cookies, tokens, or full emails are in this file. Audit account names were not copied.
