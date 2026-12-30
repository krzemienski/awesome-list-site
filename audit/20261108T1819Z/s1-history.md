# S1: session history miner (run 20261108T1819Z)

Lane S1, read-only. Corpus: 318 Claude Code transcripts (290 + 22 + 7 files modified since 2026-10-25 across the main, prod-primary and prod-ops project dirs; b9d3557a excluded). 44 of them carry owner-typed prompts, the rest are lane/teammate sessions whose last assistant message I read. No file was loaded whole (line streaming only). No production contact, no .env read. Credentials are redacted below.

Reconciliation sources read first: `ledger-entries.md` (46 lines), `s2-github.md`, and for older history `docs/audit/BUG_LEDGER.md` (708 lines, includes C22 rows), `reports/prod-audit-2026-10-29/{STATUS,findings-table,links-applied,cycle-23/RESULTS}.md`, `.claude/worktrees/prod-primary/reports/prod-primary-2026-11-07{,b}/PROGRESS.md` and `lanes/*.findings.jsonl`.

Counts: section 1 = 14 NOT COVERED + 13 covered; section 2 = 9; section 3 = 5 paths; section 4 = 14 directives.

Session ids are the first 8 characters. Key owner sessions: 16713673 (10-29..30 audit), 8868e0f0 / b41918c5 (11-03 C17/C18), 1feb91c4 (11-05 C20), 8dc6c0d9 (11-05..06 C22), bf07af10 (11-06..07 prod-ops), f7694044 + aa4033d2 (11-07 prod-primary / Goal A), 62a26225 (11-07 formal check), 1bcdfc9e (11-07 deploy).

## 1. Bugs reported in production, NOT COVERED first

None of these has a row in `ledger-entries.md`, a mention in `s2-github.md`, or a merged PR in #333-#344. "Still true on main" means I confirmed it by `git show origin/main:<file>` only; production state is unknown to this lane.

| Id | Defect | Session / date | Coverage | Evidence |
|---|---|---|---|---|
| H-01 | **9 catalog rows lead to the wrong destination or carry wrong text; owner PUTs never done.** NEW-037 (res 189190), 038 (185146), 039 (189072), 040 (185901), 042 (185213) wrong destination; 041 (189116), 043 (189556), 045 (186049) wrong title/description; 047 (184890) generic SRT page. Low: 044 (185777, ISO edition withdrawn), 046 (189107, 301 to codecs.wiki, title names old host). Six of the 2026-10-30 "fixed" link edits fail on prod. Replacement URL for each is proposed with a curl status and a browser-landing screenshot. | aa4033d2, 2026-11-07 | NOT COVERED. Ledger has only R-CONTENT-SLUG-TITLE. S2-19 covers only the Akamai 403 trio (BUG-010/018/019). | `reports/prod-audit-2026-10-29/cycle-23/RESULTS.md:39-49`, `cycle-23/links-browser.md`, `findings-table.md` rows BUG-022/024/025/027/029/030/037/045/048, `links-applied.md` (BUG-021 and 027 were PUT 409 conflicts; 025/026/037 skipped "before!=plan") |
| H-02 | **A link-health scan saturates the DB.** Scan job 15 (apply mode, 10:55:20Z 11-07) made readiness time out on 4 of 6 probes 10:57-11:06Z, 20 slow UPDATEs up to 4.2 s, and the scheduled backup failed at 11:05:17Z. Link scans are scheduled (#248) and `.replit:114` sets `LINK_HEALTH_REMEDIATION="apply"`, so each scan also rewrites live URLs unattended (5 rewrites applied by job 15, all judged correct). Cause is inferred (scan write phase), not proven. | f7694044, 2026-11-07 | NOT COVERED as a cause. Ledger R-D2 only says the backup threw before `createDatabaseBackup`; B4/B14 in s2 are pool sizing. This is the likely trigger of D2. | prod-primary 11-07b `PROGRESS.md` lines 109-112, 134 (`BUG-lead-1`, signature `sys-link-scan-saturates-db-readiness-timeouts`); evidence under gitignored `e2e-evidence/prod-primary-2026-11-07/lead/` (not on disk in the main clone) |
| H-03 | **`https://www.awesome.video/` redirect loop.** Cloudflare answers 301 with `location: awesome.video` (no scheme, no path); browsers treat it as relative, so every www URL loops (curl -L, 10 redirects). App's own www redirect (`server/index.ts:288`) is correct and never sees the traffic. Fix is a Cloudflare rule (wrangler was OAuth-signed in), parked for owner approval. Memory "ignore cf.awesome.video" is a different host; www needs a one-line curl re-check. | f7694044, 2026-11-07 09:58Z | NOT COVERED | prod-primary 11-07b `PROGRESS.md:80` |
| H-04 | **Enrichment job races (TLA+ model, two real bugs, unfixed).** (1) A cancel on another instance lets a new run overlap the old one for up to 10 s (low). (2) A reclaimed run comes back: the `processing` write and the final `completed` write only guard `cancelled`, so a run reclaimed as `failed` after a 45 s heartbeat stall can write `processing` (two active jobs) and then `completed` over the reclaim. Still true on main: `server/ai/enrichmentService.ts` writes `status:'processing'` unguarded near :306 and `completed` at the end (read via `git show origin/main`). Research jobs and the GitHub sync queue use the same liveness design and were NOT modelled. | 62a26225, 2026-11-07 | NOT COVERED. R-284c3 is only the watchdog log line. | Model + check in `.claude/worktrees/formal-verify` on branch `formal/verification-skill` (untracked): `scripts/formal/enrichment-jobs/{EnrichmentJobs.tla,check.sh,anchors.mjs}`, `.claude/skills/enrichment-jobs/SKILL.md`. Modelled fix: every worker status write lands only while the row is `pending`/`processing`. |
| H-05 | **Re-seed has no server-side guard.** The UI guards "Clear & Re-seed", but `POST /api/admin/seed-database` accepts `clearExisting` from any admin request (`server/routes/domains/export-link-health.ts:1254-1262`, still on main). Rated major by the 11-07 admin-ops and safety lanes. | f7694044, 2026-11-07 | NOT COVERED | prod-primary 11-07b `PROGRESS.md:95`, `lanes/t-admin-ops.md`, `lanes/safety.md` |
| H-06 | **Journey detail API returns 2-3 rows per step number** (journeys 7/9/10: 18 rows, 6: 13, 8: 14; stepCount 6). Visitor page shows 6 steps; progress click stores 2 row ids ("1 of 6" after one click). Downgraded to minor, never fixed or ledgered. | f7694044, 2026-11-07 09:4xZ | NOT COVERED | prod-primary 11-07b `PROGRESS.md:63,70`, `lanes/t-member-account.md` |
| H-07 | **GA4 page views counted about twice**: every SPA navigation sends a second `page_view` with `ae=a` (Enhanced Measurement "history change") 3-5 s after the app's own. Property setting, not app code (app sets `send_page_view:false`, `client/src/lib/analytics.ts:139`). Owner decision on GA4 Enhanced Measurement. | f7694044, 2026-11-07 09:4xZ | NOT COVERED (s3-analytics reads PostHog only) | prod-primary 11-07b `PROGRESS.md:64`, `lanes/t-telemetry.md` |
| H-08 | **Amplitude flush on Decline reproduced on 60e07dcf** (after #244 "drop Amplitude events enriched after withdrawal"). Needs a fresh network capture on bfd08f7a, since #340 only changes Umami. | f7694044, 2026-11-07 | NOT COVERED (R-CONSENT-REPLIT is Replit/Umami only) | `lanes/t-telemetry.md`, `PROGRESS.md:34` |
| H-09 | **Stale session cookie still answers 200 for ~60-95 s after sign-out** (stateless token; 200 at +5 s, 401 at +95 s). Minor, probably an accepted Clerk trade-off. | f7694044 / 92e31b29, 2026-11-07 | NOT COVERED | `lanes/t-auth.findings.jsonl` (signature `auth-session-jwt-accepted-until-expiry-after-signout`) |
| H-10 | **Dead-link telemetry double fire**: two identical `POST /api/telemetry/dead-link` 0.76 s apart on one 404. Minor. | f7694044, 2026-11-07 | NOT COVERED | `lanes/t-telemetry.findings.jsonl` (`dead-link-telemetry-double-fire`) |
| H-11 | **Admin follow-ups recorded as NOTE and never ticketed:** RS-16 researcher config-load failure has no Retry; GH-02 heading says "Repository not configured" while the config request is failing; Link Health list shows 259 rows unpaginated; RW-08 focus lands on body after full navigation; C22-RM-BULK409 (bulk approve/reject 409 gives only a short-lived toast, dialog stays, path never produced). | 8dc6c0d9, 2026-11-05/06 | NOT COVERED | `docs/audit/BUG_LEDGER.md` rows C22-OPS-NOTES, C22-RM-BULK409 |
| H-12 | **Small cosmetics from 11-07 pr-verify-b2:** admin row checkboxes are 16x16 px; `/api/recommendations` response header is `private` where #229 claimed otherwise; PR #134 desktop compact toggle is dead code (admin CSS forces 44 px). Admin Pending Edits `break-all` (D13) is the same class and is in s2 (D13). | f7694044, 2026-11-07 09:5xZ | NOT COVERED | `PROGRESS.md:72,90`, `lanes/pr-verify-a.findings.jsonl` (BUG-pr-verify-a-1) |
| H-13 | **Credential in chat.** The owner typed a password-like string in plain text at 2026-11-07T01:38Z in session bf07af10 (value <REDACTED>). The session advised rotating it and recorded no rotation. Also the 11-06 member lane (c22-m0, session 8dc6c0d9) printed a Clerk DEV `sk_test_` secret key prefix into its report (<REDACTED>). Both live in transcripts. | bf07af10 / 8dc6c0d9, 2026-11-07 / 11-06 | NOT COVERED (ledger has R-CRED-AUDIT-ADMIN, R-CRED-MAILTM and R-L3-ACCT for this run only) | Ask the owner whether that string is a live password and whether the DEV Clerk key should be rotated |
| H-14 | **Orphans from the 11-06 member attempt:** Clerk DEV-instance user `user_3Lk04f1L1Qerzak3woKqLLCzu6n` (created via Backend API, useless for prod) and a prod `sign_up` attempt record for an `audit-c22-member@example.com` address (unverified). Neither was deleted. | 8dc6c0d9, 2026-11-06 | NOT COVERED | c22-m0 report in session 8dc6c0d9 (evidence `e2e-evidence/c22/member/m0/`) |

### Already covered (for the cross-check; ledger/PR cited)

| Id | Defect (session, date) | Covered by |
|---|---|---|
| C-01 | 86 human-class 5xx / shed bursts (D14, bf07af10 11-07) | R-336, PR #338 |
| C-02 | Archived duplicates answer 410 (B5/B6) | R-337, PR #341 |
| C-03 | Scheduled backup failed 11:05Z/12:35Z with no cause (D2) | R-D2, PR #339 (cause: see H-02) |
| C-04 | Clerk card off-centre/clipped at 390 (BUG-t-auth-1, ADM-4) | R-SIGNIN-390, PR #344 (S2-03) |
| C-05 | New-member dead ends: digest save 400, no onboarding, no Sign up (D-1/D-2/D-4) | PR #334 (S2-02, UNVERIFIED on prod) |
| C-06 | Paid Claude call on every signed-in page load (D1, BUG-t-member-account-1) | PR #321 (S2-05) |
| C-07 | Sidebar/footer layout shift: CLS 0.157-0.31 (D4/D15, disc-browse-route-footer-cls) | PRs #327 #331 #333 (S2-01) |
| C-08 | Orphan watchdog 1.6% connect-timeout failures (B16, F-LOGS-6) | R-284c3, PR #342 (S2-22) |
| C-09 | Onboarding draft survives server reset (D9, BUG-t-member-account-2) | s2 D9 / S2-07, open |
| C-10 | Admin guard says "session expired" on a failed check (BUG-t-auth-2) | PR #321 (D6) |
| C-11 | Audit-tab banner always "filter is still applied"; export card pop-in (D10) | S2-11 |
| C-12 | Akamai Access Denied on Adobe/O'Reilly links (BUG-010/018/019) | S2-19 |
| C-13 | Validation results lost on restart (C22-EX-VALSTORE) | PR #274 (merged), BUG_LEDGER C22 |

Everything else I met in last messages that reads like a defect (C22 rows MB-055, SH-14, SC-24, RS-34, MB-075, RM-CLEAR, EX-09, MB-PROFILE-LINK, LH-CHUNK, AU-19, EX-24/27, EN-24/25, EX-08, LH-32; C18 BUG-001..047; C19-C21 palette/toast/privacy rows) is marked FIXED-VERIFIED with a prod SHA in `docs/audit/BUG_LEDGER.md` and is not repeated here. Withdrawn false positives (not defects): AX-008 arrow keys, C22-MB-NAME, C22-RM-39, C22-RM-URL, stored-url typo `publicaions` (it is EBU's live slug), mock-key "palette placeholder" at 390.

## 2. Fixes claimed but never verified on production

| Id | Claim | Session / date | Gap |
|---|---|---|---|
| U-01 | #334 new-member journey fixed | 11-07/08 | Never run on prod (S2-02); needs a real non-admin member (memory `real-member-account-required`; prod Clerk rejects `+` subaddresses and `424242` only works for `+clerk_test`, so an inbox is required) |
| U-02 | Error toasts announce assertive (#246, C21-AX-016n) | 8dc6c0d9, 11-05 | Success toast confirmed polite; error toast assertive "UNVERIFIED" |
| U-03 | Plain "Seed Database" partial and failure toasts (reseed rename) | a4fb05b9, 11-06 | Only the three "Clear & Re-seed" titles and plain "ok" were read; the plain Seed partial/failure titles unverified |
| U-04 | Cancel confirm on a real researcher job | 412d0842, 10-25 | Run ended in <4 s; later covered for enrichment by C22-EN-24, researcher cancel only via guarded mock (RS-31) |
| U-05 | Orphan watchdog retry (#284/#342) under a real connect timeout | 11-07 | Not provokable; look for WARN-then-success in `/api/admin/logs?q=watchdog` (S2-22) |
| U-06 | Log retention beyond 48 h and `nextUntil` paging (#322, D12) | 11-07 | "fixed-unverified until a log older than 48 h exists" (S2-14) |
| U-07 | Lane-reported PASS counts after c23 | aa4033d2, 11-07 | `reports/prod-audit-2026-10-29/STATUS.md`: NEW-001..036 "not driven" at 60e07dcf, 166 of 202 HTTP contracts only guest-guard checked, clean sweeps 0 of 2. The two-sweep goal is still open |
| U-08 | Cycle 23 link replacements applied by agent (10-30) | 16713673, 10-30 | 6 of the PUT edits failed the c23 browser landing; see H-01 |
| U-09 | #318 count + Retry focus deployed 60e07dcf | 26920bfa, 11-07 | Retry focus checked on a local copy only at deploy time; C22 later verified the retry-focus class, but #318's own Retry behaviour was never read on prod; signed-in/admin pages not checked at that deploy |

## 3. Most recent coverage map or matrix (path only)

1. `/Users/nick/Desktop/awesome-list-site/.claude/worktrees/prod-primary/reports/prod-primary-2026-11-07b/lanes/coverage.md` (latest function-by-function map; behaviour map target in `PROGRESS.md` RESUME POINT; its synth-matrix and `remainder.tsv` (322 open cells) were not found on disk)
2. `origin/ops/prod-ops-2026-11-07:reports/prod-ops-2026-11-07/APPROVAL.md` section 3 (matrix totals) and `lanes/function-map.md`
3. `/Users/nick/Desktop/awesome-list-site/e2e-evidence/c20/matrix.tsv` (BUG-001..047 per-row status)
4. `/Users/nick/Desktop/awesome-list-site/docs/audit/COVERAGE.md` and `/Users/nick/Desktop/awesome-list-site/docs/audit/BUG_LEDGER.md` (708 lines, C22 section at the end; modified in the working tree)
5. `/Users/nick/Desktop/awesome-list-site/reports/prod-audit-2026-10-29/findings-table.md` and `STATUS.md` (BUG-001..050, NEW-001..047)

## 4. Owner directives or decisions not already in MEMORY.md

All dated; "session" is where I read them. Items already captured in memory (sonnet subagents, no Fable, no crons/self-heal, never click Sign out, never `cookies get`, agent does pushes, owner delegates B5/B8 content calls, NOT-RUN is never done) are omitted.

1. **Goal A (owner set the `/goal` twice, aa4033d2, 11-07):** zero outstanding acceptance obligations; BUG-001..050 and every NEW-NNN need personally read prod evidence; two consecutive complete sweeps on one unchanged `/api/version` revision with zero defects and zero app console errors; widths 1440x900, 820x1180 touch, 390x844 touch; stop at 40 turns, 10 cycles, $30 or the same finding reopening twice; report BLOCKED/INCOMPLETE, never ACHIEVED, when blocked.
2. **Production proof method (same goal):** chrome-devtools MCP one call at a time plus single curl reads; no scripts or harnesses; links need curl plus a real browser landing; VideoHelp retries at least 1 h apart.
3. **Paid AI budget on prod is $0** (researcher launch, enrichment, AI edit analysis, recommendations refresh). Four cells (F-ARES-07 x3, F-MCON-03) wait on an owner budget answer that I found no reply to. Signed-in Home/profile/recommendations/advanced used to auto-call Claude (H-06 lineage, fixed by #321).
4. **Production writes limited to** QA rows named `qa-audit-<date>-<lane>-<n>` (deleted and read back) and net-zero changes. Never on prod: seed/re-seed, restore, link-health remediation apply, GitHub sync export, digest send, role changes on non-audit accounts, direct DB writes, `publish_app`, `update_app_using_prompt`. (11-03, 8868e0f0: "only delete the QA test rows you create".)
5. **Proposed link replacements are never applied by an agent; the owner runs the PUTs** (aa4033d2, 11-07). This conflicts with memory `prod-access-routes` (PUT allowed) and with the 10-30 practice in `links-applied.md`; the later, narrower instruction wins until the owner says otherwise. Treat H-01 as needing an explicit yes.
6. **Never select, navigate or close the owner's Chrome tabs** (page 1 `/admin#enrichment`, page 2 GitHub); use only your own isolated context. The lead's chrome-devtools connection is the only one that reaches the owner's Chrome; subagent connections time out.
7. **QA contexts set** `localStorage umami.disabled=1` and `analytics-consent=denied`; admin non-GETs need `Origin: https://awesome.video`; admin create can land `approved` and public, so send `status:"pending"`; prod member submit rejects reserved hosts (example.com), use `https://awesome.video/qa-audit-<date>-<lane>-<n>`. Pick a taxonomy parent by value read-back before Create (C22-QA-2362 slip).
8. **11-07 prod-primary run (f7694044):** Phase 5 `APPROVAL.md` is a hard stop (11 sections, no commits/pushes/merges/PRs before approval); finish line "every behaviour in the map green" (pass/fail with evidence file; only paid or forbidden cells may stay open, each with code cited and a question for the owner). Later "merge all work from all PRs and /replit-deploy" (1bcdfc9e, 18:13Z) lifted the hold for merged work.
9. **11-06 (8dc6c0d9): "you decide on all, and yes to the .env that should be a mirror of what's in Replit, and yes you need a non-admin test member"** and "make check-in every 60s". The 60 s check-in conflicts with CLAUDE.md's ~10 min and the later "no crons" memory; the check-in cadence for this run should be the lead's loop, not a cron.
10. **11-06: "don't worry about the android emulator, use chrome-devtools"** for touch rows (device emulation counts for touch evidence in this project).
11. **11-07 (bf07af10):** "publish + promote, keep admin" (audit account promoted to admin; recorded in #312, residual in #315 B5), "you choose", "handle B8 the same way", "apply all of them". These cover content calls only for the B5/B8 queues.
12. **11-03 (b41918c5/8868e0f0):** "ensure you are deploying to production with /replit-deploy"; "keep going autonomously ... never stop while teammates are alive"; "only do 2 at a time" (10-30, 16713673) is the agent cap, also in `owner-14-day-lessons`.
13. **Facts that decide verification:** prod runs a Clerk PRODUCTION instance (`clerk.awesome.video`, proxy `/api/__clerk`); the `CLERK_SECRET_KEY` on `awesome-replit` is the DEV instance, so users created through it do not exist on prod; the instance rejects any `+` subaddress; sign-up needs a real inbox (mail.tm worked in this run: R-L3-ACCT).
14. **Index gap:** `memory/real-member-account-required.md` exists but `MEMORY.md` has no line for it. Add `- [Real member account required](real-member-account-required.md)` when memory is next edited (this lane did not edit memory).

## Method notes

- Extracted user-typed string prompts and the last assistant text per session (sidechains skipped) in memory only; the temporary cache was deleted afterwards. No script files were written.
- 318 files, 2,066 user prompts; keyword hits drove the read, then each candidate was checked against the repo ledgers and `origin/main` code.
- Not done: no prod curl (brief), so H-03 and every "still true" is code- or history-based. Prod-primary `APPROVAL.md` and `synth-matrix.md` are not in any tree I could read; their findings came from `PROGRESS.md` and lane jsonl.
