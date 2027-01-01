# Reflect report: awesome-list-site, 2026-11-02 to 2026-11-16 (run 2026-11-16-14d)

Advisory only. Nothing in the repo was edited. A human applies each change on a branch.

## Summary

- Range mined: 2026-11-02 to 2026-11-16, 402 top-level sessions and their subagent transcripts.
- Six lenses produced 49 findings: friction 10, conversation 10, guardrail 7, instruction 11, router 5, capability 6.
- Clustering turned them into 5 opportunities and dropped 34 findings.
- The opus validator kept 2 proposals and dropped 3.

| Surface | Improve | Create |
|---|---|---|
| instruction | 1 (3ohzb7) | 0 |
| skill | 1 (te4f81) | 0 |
| subagent | 0 | 0 |
| output-style | 0 | 0 |
| guardrail | 0 | 0 |

Top friction: chrome-devtools 60 s stalls (184 in 78 sessions) and QA-row cleanup rebuilt by hand (326 calls in 32 sessions). The top instruction gap is that the tracked rule "never the owner account" contradicts the route agents actually use.

Coverage caveats:
- Friction did not run the retry-loop or usage-cost passes.
- Conversation read 14 of the 160 sessions with owner prompts closely.
- Router did not cross-reference per-role corrections.
- All six lenses sampled (unexaminedRemain true).

## How to read this report

Each proposal section below is the tracker body as drafted, copied verbatim. The validator's corrections come first and take precedence over any number, citation or line reference in those bodies. Apply each diff with the corrections in place.

## Validator corrections (errata, applied over the bodies below)

## 3ohzb7 — keep Diff B only; drop Diff A
- Count: 56 direct owner logins in 11 sessions + 27 refresh-owner.sh calls (NOT "111 in 20").
- Citations that do NOT hold, remove: f84183a0 e1e89d7d (pasted ssh command, not a credential); d62dd71e 4af93a92 (scout summary).
- 82f7baa7 toolu_01KsHC6X: partial — ProofPunk T3 block is real but on a DATABASE_URL grep, not an owner login; describe accordingly.
- Held: 8ad9e093 abba1b4e, 8868e0f0 1605df08, 5c792597, 543e4b78, 8dc6c0d9 420834e2, bf07af10 dd74021c (content not printed).
- Reason Diff A dropped: its "stop and report" conflicts with the owner's never-blocked rule.

## te4f81 — keep, with corrections
Recounts: 326 qa-rows calls in 32 sessions (not 131 in 30); 184 chrome-devtools 60 s stalls in 78 sessions (not 252; ~3.1 h, not ~4 h); 27 snapshot-path denials (not 24).
Session fix: take_snapshot denial toolu_014PkpS7GkR1FCGrouJ1UYAe is in 74592e8a, not b9d3557a.
qa-cleanup.ts line refs: :34 QA_PREFIX and :35 QA_BACKUP_MAX_AGE_MS keep; :55-58 -> :67-70 (deleteBodySchema .strict()); :84-85 -> :221-222; :75-97 -> :87-101 (checkBackup; 409s at :93,:95,:98,:101); QA_CLEANUP_USER_IDS (:57-59,134-135,156-157) -> :73, :167, :211; :177 -> :230; never deletable :149-151 -> :201-202 (+ doc comment :16); :164-167 -> :233-235; delete route :209.
SKILL.md hunk headers: hunk 1 "@@ -131,3 +131,12 @@" -> "@@ -131,4 +131,14 @@"; hunk 2 "@@ -137,3 +146,4 @@" -> "@@ -137,3 +147,4 @@".
Held citations: 65b42e56 01Jq6xD1, b9d3557a 019JwjxgZ, d0a7afa2 01QgCELM, b686cf50 012pw1Po, 74592e8a 014PkpS7, f7dc80fa 01QiSwpv.
Open owner question: QA delete needs a backup <10 min old; standing approval covers one backup POST per deploy. Recommend extending to one backup POST per QA-cleanup batch.

## Dropped (for the report's "dropped in validation" section)
- senlyi: dead section confirmed (0/1,746 spawns used 'Wait for'), but re-issues followed turns ending in owner to-do lists; rules already in global CLAUDE.md + memory. Deletion-only hygiene acceptable.
- 94sryb: 11 real commands piped (4 ask, 7 pass, all as tabled); over 6,680 calls the hook would ask 64 times in 18 sessions, 0 denies; no non-QA prod row hit; cited db:push is sanctioned; citation slip toolu_01QGCGn8... belongs to df420bc6.
- 50prbk: step-1 block ran 98x, refused once (agent-written); no reset --hard in skill or over ssh; 101/251 merges already pin sha; no moved-head merge.

## Instruction: 3ohzb7 (IMPROVE, advisory), CLAUDE.md:83-87

Rationale: the one tracked auth rule contradicts the owner-sanctioned admin-cookie route, so it is ignored. Validator verdict: supported, **Diff B only**. Diff A is withdrawn because its "stop and report" step conflicts with the never-blocked rule. Corrected evidence: 56 direct owner logins in 11 sessions plus 27 refresh-script calls (not 111 in 20); f84183a0 e1e89d7d and d62dd71e 4af93a92 do not hold; 82f7baa7 toolu_01KsHC6X is partial.

<details><summary>Tracker body as drafted (verbatim)</summary>

# Proposal 3ohzb7: CLAUDE.md Production QA conventions (line 85), two alternative diffs

Surface: instruction (CLAUDE.md). Action: improve. Tier: advisory. No eval suite.
Touches only lines 83-87; lines 15-57 (propose-senlyi) are untouched, so the diffs do not collide.
If AGENTS.md is kept, mirror the same hunk at its line ~84.

## Rationale (one line)
The one tracked auth rule says "never the owner account", yet 111 owner-login commands ran in 20 sessions because the real route is only in memory, so the rule has to either name where audit-account access lives (A) or state the one allowed owner use (B). Both add the never-print-a-credential line.

## Diff A: audit accounts only
```diff
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -83,5 +83,6 @@
 ## Production QA conventions
 
-- Audits sign in with the audit admin and audit member accounts, never the owner account.
+- Audits sign in with the audit admin and audit member accounts, never the owner account, for browser journeys and API checks alike. Their sign-in details live outside the repo, in the audit cache directory under `~/.cache/awesome-audit` (do not copy them into the repo or chat). If they are missing or expired, stop and report it; a lane must not fall back to the owner login.
+- Never type, paste or print a password, cookie or full email in chat, prompts, commands, logs or evidence.
 - Any row a QA run creates has a title starting `[QA-qa-audit-<RUN_ID>]`, so `/api/admin/qa-rows` (`server/routes/domains/qa-cleanup.ts`) can find and delete it.
 - Deploys go through the `replit-deploy` skill, including its pre-publish schema check.
```
Net: +2 / -1.

## Diff B: owner account for one purpose only
```diff
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -83,5 +83,7 @@
 ## Production QA conventions
 
-- Audits sign in with the audit admin and audit member accounts, never the owner account.
+- Browser journeys and any QA row creation use the audit admin and audit member accounts, never the owner account.
+- The owner account has one allowed use: the lead mints a single admin cookie per batch via `/api/auth/admin-login` for API checks and every lane reuses it (cached under `~/.cache/awesome-audit`). The limit is 10 logins per 900 s shared by all agents, so wait out a 429 instead of retrying, and never click or call any Sign out control (prod Sign out revokes every owner session).
+- Never type, paste or print a password, cookie or full email in chat, prompts, commands, logs or evidence.
 - Any row a QA run creates has a title starting `[QA-qa-audit-<RUN_ID>]`, so `/api/admin/qa-rows` (`server/routes/domains/qa-cleanup.ts`) can find and delete it.
 - Deploys go through the `replit-deploy` skill, including its pre-publish schema check.
```
Net: +3 / -1.

## Recommendation and open question for the owner
Evidence favours B. The owner-cookie mint is what agents do in practice (111 commands, mint script rebuilt in 17 sessions), it is an API call with no UI, and it already respects the shared 10/900 s limit when done once per batch. A keeps a rule that has been ignored 111 times and leaves unsolved why agents prefer the owner route: audit-account sign-in is a browser flow whose selectors are re-derived each run, so API checks fall back to the owner. B also moves the owner-account use to one place (one mint, one reuse) instead of 55 logins in a single day (11-03).
Caveat the owner should decide: B's mint needs the owner password, which lives in the dotenv file, and ProofPunk T3 currently denies agent reads of it (82f7baa7 hit this; the owner approved reads by hand in 8868e0f0). This proposal adds NO prompt or deny on that read, per the 11-09 instruction, and B does not fix the approval cost; it only caps it at one mint per batch. OPEN QUESTION: A (audit accounts only, never owner) or B (owner for one cookie mint per batch)? If B, should the cached owner cookie and refresh script be the only sanctioned route so agents stop rebuilding the mint?

## Evidence (carried over verbatim from the opportunity, plus what I verified)
- Instruction F3: 111 owner-login commands in 20 sessions (11-03: 55, 11-05: 26, 11-06: 13, then 3-4/day to 11-15), e.g. 8ad9e093 uuid abba1b4e-56a9-40b7-ad4a-3f24492594da, 8868e0f0 uuid 1605df08-0490-4a91-9091-8d4e2105fbbc, d62dd71e uuid 4af93a92-a1ef-4e80-bdf0-2479ad040bfc; audit-account use appears in 109 sessions with no pointer to where the credentials live.
- Friction 4: 82f7baa7 toolu_01KsHC6XCSmWkGaPBWkoAxJL (ProofPunk blocked the dotenv read, 11 times).
- Conversation C5: 8868e0f0 uuid 5c792597 and 543e4b78 (owner approving dotenv reads); 8dc6c0d9 uuid 420834e2 ("you run it" after the agent asked the owner to refresh the cookie). C10: bf07af10 uuid dd74021c (credential typed as a prompt, redacted), 44124a44, and f84183a0 uuid e1e89d7d.
- Capability finding 5: mint rebuilt in 17 sessions (8ad9e093 toolu_01WKSJ3vC5T2QLTtxuKaVxgW, bf07af10 toolu_01U6ADWZATJNixhVQnQYE7B8).
- Memory (read-only context): prod-access-routes.md (owner session via dotenv password -> admin-login cookie; 2026-11-03 update says ProofPunk T3 denies the dotenv read), admin-login-rate-limit.md (10 per 900 s, shared), never-click-sign-out-in-audits.md.

## Citations I opened myself (6 checked: 5 hold, 1 does not)
1. 8ad9e093 uuid abba1b4e: HOLDS. Assistant Bash, 2026-11-03T09:44Z, sources the dotenv file and POSTs to /api/auth/admin-login (cookie jar /tmp/c17r-cookie). The same record carries tool_use id toolu_01WKSJ3vC5T2QLTtxuKaVxgW, so capability finding 5 holds for this session.
2. 8868e0f0 uuid 1605df08: HOLDS. Assistant Bash, 2026-11-03T01:16Z, reads the owner password from the dotenv file and curls admin-login. 8868e0f0 uuid 5c792597 is the owner's user message "go ahead, approve the dotenv read when it asks" (2026-11-03T01:15Z, dotenv filename paraphrased): C5 holds.
3. 82f7baa7 toolu_01KsHC6X: HOLDS. The tool_result is "PreToolUse:Bash hook error: ProofPunk T3 secrets: ... holds credentials, which no agent reads..." (is_error true). I confirmed this one block, not the count of 11.
4. bf07af10 toolu_01U6ADWZ: HOLDS. Bash writes ~/.cache/awesome-audit/refresh-owner.sh, a script that renews the owner admin session and reads the owner password from the dotenv file. This shows the owner re-mint script lives only under ~/.cache.
5. d62dd71e uuid 4af93a92: DOES NOT HOLD as an owner login. That record (2026-11-15T23:14Z) is a ProofPunk scout result heredoc by a sonnet agent; the only "admin-login" text in the session is inside that summary, not a login command. Drop d62dd71e from the example list; it is the weakest citation. The 111 total itself I did not recount.
6. Not opened: 8dc6c0d9 uuid 420834e2, bf07af10 uuid dd74021c, 44124a44, f84183a0 uuid e1e89d7d, 543e4b78.

</details>

## Skill: te4f81 (IMPROVE, advisory), .claude/skills/verify/SKILL.md + new references/audit-recipes.md

Rationale: audit lanes rebuild the anchors, QA-cleanup, admin-session, touch-Chrome and chrome-devtools recipes every cycle, and the verify skill holds none of them. Validator verdict: supported, with the corrections listed in the errata (counts, qa-cleanup.ts line references, SKILL.md hunk headers, session 74592e8a).

<details><summary>Tracker body as drafted (verbatim)</summary>

# Proposal te4f81: improve .claude/skills/verify (SKILL.md + new references/audit-recipes.md)

Tier: advisory (judgment-heavy, procedural doc; no evals/evals.json exists).
Rationale: audit lanes re-derive anchors, QA cleanup, session mint, touch Chrome and chrome-devtools traps every cycle (hours of dead wait); SKILL.md gets a 9-line index, the detail goes to one on-demand reference.

Correction to the opportunity text: DELETE /api/admin/qa-rows/:table/:id requires BOTH `expectedTitle` and `backupSha256` (strict zod body, server/routes/domains/qa-cleanup.ts:55-58, 84-85); backup must be newest and < 10 min old (qa-cleanup.ts:35, 75-97). The findings only recorded `{expectedTitle}`. The recipe below uses the real shape.

## Diff 1: .claude/skills/verify/SKILL.md (+10 -0)

```diff
@@ -131,3 +131,12 @@
 - Evidence under `.local/verify-evidence/` is never deleted by cleanup.
 
+## Audit recipes
+
+Procedures lanes kept re-deriving. Full text in `references/audit-recipes.md`; read only the section you need.
+- §1 Anchor facts: origin/main vs `/api/version`, `/api/health/ready`, open PRs, owner probe, `/api/admin/logs` paging.
+- §2 QA rows: list, delete (needs `expectedTitle` and a fresh `backupSha256`), ledger, literal-path `rm`.
+- §3 Admin session: mint once, probe, reuse; which account follows CLAUDE.md's QA conventions; audit sign-in selectors.
+- §4 Touch-emulating system Chrome for agent-browser, and the bundled-Chrome 149 key flood.
+- §5 chrome-devtools and shell traps: 60 s connection stalls, `take_snapshot` path denial, `wait_for` shape, zsh command variables.
+- §6 Where evidence is written and read.
+
 ## Map
 
@@ -137,3 +146,4 @@
 - `references/visual-checklist.md`: what correct looks like per width, read-only checks and their traps, red flags, visual false positives. §0 lists docs that disagree with the shipped CSS; trust the CSS.
 - `references/drive-recipe.md`: launch facts, doctor table, readiness, every stable handle, network endpoints per feature, seed-data gaps, cleanup and isolation.
+- `references/audit-recipes.md`: anchors, QA-row cleanup, admin session, touch Chrome, tool traps, evidence root.
 
```

## New file: .claude/skills/verify/references/audit-recipes.md (full content, ~85 lines)

```markdown
# Audit recipes: commands lanes kept retyping

Every command is one statement. The worktree guard rejects long compound commands (`cd` chains, shell functions, loops): run them one per Bash call and carry values between calls by pasting them. Never print a cookie, a password or a full email.

## 1. Anchor facts (read-only)

1. `git fetch -q origin`
2. `git rev-parse origin/main`
3. `curl -s https://awesome.video/api/version` gives `{"revision":"<full sha>"}`
4. `curl -s -o /dev/null -w '%{http_code}' https://awesome.video/api/health/ready` must print 200
5. `gh pr list --state open --json number,title,headRefName`
6. Owner probe: `curl -s -o /dev/null -w '%{http_code}' -H @<cookie-header-file> https://awesome.video/api/admin/stats` prints 200; 401 means re-mint (§3)

Compare step 2 with step 3 as full shas. Equal and step 4 = 200 is the deploy-done predicate in CLAUDE.md. Different: report both, never call production current. If you must compare a short sha, use `git rev-parse --short origin/main` and prefix-match.

Logs: `GET /api/admin/logs?since=-30m&level=error&limit=500` returns entries under `.records` and is cut at about 160 objects. Page with `until=<nextUntil>` from the previous response, or a count reads as a false 0.

## 2. QA rows (server/routes/domains/qa-cleanup.ts)

Caller must be an admin whose user id is in env `QA_CLEANUP_USER_IDS` (qa-cleanup.ts:57-59, 134-135, 156-157). The member audit account must be in that list too, or deleting its rows is refused with 403 "Row does not belong to a QA cleanup account" (:177).

- Title prefix is `[QA-` with the bracket (`QA_PREFIX`, :34). Write rows as `[QA-qa-audit-<RUN_ID>] <what>`. A bare `qa-audit-<RUN_ID>-` is invisible to the route.
- List: `GET /api/admin/qa-rows` returns `{prefix, counts, rows:{resources, resource_edits, bookmark_collections, user_bookmarks, resource_audit_log}}`; each row has `deletable`. Audit-log and bookmark rows are never deletable (:149-151).
- Delete one row: `DELETE /api/admin/qa-rows/<table>/<id>`, `<table>` is `resources`, `resource_edits` or `bookmark_collections`, header `Origin: https://awesome.video`, JSON body exactly `{"expectedTitle":"<stored title>","backupSha256":"<64 hex>"}` (:55-58; extra keys are rejected). `resource_edits` are deletable only when the edited resource's title starts with `[QA-`.
- `backupSha256` must equal the dump sha256 of the newest database backup, and that backup must have completed less than 10 minutes ago (:75-97; 409 otherwise). Read it from `GET /api/admin/database-backups` (newest first; field names are `completedAt` and `dump.sha256` in the server type, confirm in the response). If none is fresh, taking one is a POST that the owner's standing approval covers only inside a deploy (replit-deploy step 5.3b): ask the owner, do not take one yourself.
- A resource that other users bookmarked, favorited, edited or reported is refused with the per-table counts (:164-167). Report it; do not clear their rows.
- Procedure: GET the list; keep only rows whose title starts with this run's prefix; before each DELETE re-read the row and save it as JSON under the evidence root (Cleanup rule above); DELETE with the stored title; GET again and check the counts dropped by exactly the deleted ids; write each id into the `created-rows.md` ledger as `<table> <id> <title> deleted <status>`.
- Remove evidence files with a literal path: `rm /abs/path/file.txt`. The built-in "Dangerous rm operation" check denies `rm "$D/$f.txt"` because an empty variable could widen it (f7dc80fa toolu_01QiSwpvpqer1qu1nj65TnNV). Do not work around the denial by scripting; use literal paths or leave the file.

## 3. Admin session: mint once, probe, reuse

Which account: follow the QA conventions in the project CLAUDE.md (audit admin and audit member accounts for audits). Use the owner session only when the owner authorized it for the run (Production section above). The mechanics are the same.

- Owner route (authorized runs only): the lead does one `POST /api/auth/admin-login` with the Origin header and a body file; follow Production for building the body and cookie header file (mode 600, jar line prefix `#HttpOnly_` stripped, never printed). Workers get only the header file path.
- Probe before use: `curl -s -o /dev/null -w '%{http_code}' -H @<cookie-header-file> https://awesome.video/api/admin/stats`. 200 reuse; 401 re-mint once. The session lasts 12 hours.
- Budget: `/api/auth/admin-login` allows 10 attempts per 900 s, shared by every agent. Log in once per batch and reuse. On a 429 wait it out; a 429 is not a FAIL row.
- Audit-account browser sign-in (Clerk, production): open `/sign-in`, `fill` `#identifier-field`, click Continue with a DOM `.click()` (uids go stale), `fill` `#password-field`, submit; read the credential once and pass it only as the fill value. Confirm with `evaluate_script` `async()=>(await (await fetch('/api/auth/user')).json())` showing the expected `role`. Selectors are from sessions cd5871f9, f05acd13, b676aab6 and were not re-run by the proposer; if one misses, take a fresh snapshot instead of guessing.
- Never click Sign out, and never sign out the owner.

## 4. Touch-emulating system Chrome for agent-browser

`agent-browser set device` and the blink flags alone leave a fine pointer, so lanes silently test touch layouts with a mouse. Measured 2026-11-16 on Chrome 157.0.8103.79 (b686cf50 toolu_012pw1Poog5DLhpVwfTnHp2o): with `--touch-events=enabled` the page reports `pointer:coarse` true, `hover:none` true, `ontouchstart` true; `navigator.maxTouchPoints` stays 0.

1. `mktemp -d /tmp/touch-XXXX` prints the profile dir; paste it below.
2. Run in the background: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port=9341 --user-data-dir=<profile dir> --touch-events=enabled --blink-settings=primaryPointerType=2,primaryHoverType=1,availablePointerTypes=2,availableHoverTypes=1 about:blank`. Pick a port no other lane uses and record the PID.
3. `AGENT_BROWSER_SESSION=<name> agent-browser --cdp 9341 open <url>`, then one short foreground `agent-browser --cdp 9341 eval "matchMedia('(pointer: coarse)').matches"` must print true before any touch finding.
4. Stop only your PID, then `rm -rf /tmp/touch-<literal suffix>` with the literal path.

Plain agent-browser against system Chrome: `AGENT_BROWSER_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`. Do not use the bundled Chrome 149: it repeats keydowns after Enter or Escape (about 5,000 a second) and fakes stuck selects and dialogs. Re-drive any "keyboard stuck" finding in system Chrome with a window keydown counter before filing.

agent-browser shell rules: the session comes from `AGENT_BROWSER_SESSION=<name>` (`--session` is an unknown command); never store `agent-browser --session x` in a zsh variable (zsh does not word-split: "command not found: agent-browser --session m5"); run one short eval at a time in the foreground and read each result.

## 5. chrome-devtools traps

- `new_page` and `list_pages` can fail with `Tool "list_pages" timed out after 60000ms waiting for the browser connection to be established. The connection attempt will be retried automatically on the next tool call.` Retry once. A second stall: stop and report BLOCKED with the page you needed; ten blind retries cost 10 minutes (8868e0f0 subagents). 252 such stalls were about 4 hours of waiting in 14 days.
- `take_snapshot {filePath}` and screenshot paths must be inside the workspace roots: `Access denied: path "/tmp/c20c-snap.txt" (canonical: "/private/tmp/c20c-snap.txt") is not within any of the configured workspace roots` (74592e8a toolu_014PkpS7GkR1FCGrouJ1UYAe). Use an absolute path under `.local/verify-evidence/<run-id>/`.
- `wait_for` takes `text` as a JSON array of strings and `pageId`: `{"pageId":9,"text":["Enrichment queue"],"timeout":20000}`. An unquoted value (`"text": Enrichment queue`) fails with "input that could not be parsed as JSON".

## 6. Evidence root

The lead's brief names one evidence root (`.local/verify-evidence/<run-id>/`, `e2e-evidence/<run>/` or `.claude/evidence/<session_id>/`). Write and read by the absolute path, in the checkout the brief names; a path written in one worktree is a "File does not exist" in another. Before reading a file a teammate wrote, `ls` its absolute path.
```

## Evidence (carried over verbatim from the opportunity)
- Capability D / finding 5: owner mint in 17 sessions (8ad9e093 toolu_01WKSJ3vC5T2QLTtxuKaVxgW, 1feb91c4 toolu_01Hwt8STBB44qGPnxnEdgXA5, f6366832 toolu_01WtxWWt1wReQkup9cYoAsud); audit sign-in selectors re-guessed (f05acd13 toolu_016JxP9EAJRk9NMYd3teU9nj, b676aab6 toolu_01QcYfqBUca776tT7zJtuwtf).
- Finding 3 anchors: 8dc6c0d9 toolu_01JtUfuwjRWkcSRdkNfN3TZn, df420bc6 toolu_01VjwwnnuvVxRdDmo3YY7rLY, b9d3557a toolu_01We8QpttAy3YVpjCshGyhxk.
- Finding 4 QA cleanup: 30 sessions, 131 calls; d0a7afa2 toolu_01QgCELMq8pMsdv4xyKDC8SZ, b94b9b44 toolu_01L8YcLU6wGLKZwM2yxbdmAe, 90433f9b toolu_01B3x7V4iDBToLou5uCE3534, b9d3557a toolu_019JwjxgZZktscLG3F41zV2P (QA_CLEANUP_USER_IDS), 65b42e56 toolu_01Jq6xD1tWEcNR67SEjftWrp (bracket prefix).
- Finding 6 touch Chrome: 254138d2 toolu_01HjhXw1XPt3dfmpSkQfemUf, 8cf6942a toolu_01DqT8kkrW7KqpW3cq6PfChx, b686cf50 toolu_012pw1Poog5DLhpVwfTnHp2o; git grep touch-events over tracked skills = 0.
- Friction 8: 252 chrome-devtools timeouts (about 4 h dead wait; 8868e0f0 sub x10), 24 take_snapshot path denials (b9d3557a x11; toolu_014PkpS7GkR1FCGrouJ1UYAe), 20 wait_for InputValidationError. Friction 2: f7dc80fa toolu_01QiSwpvpqer1qu1nj65TnNV (rm denial). Friction 9: 40 "File does not exist" on evidence paths (b686cf50 x10). Friction 10: 447 Bash exit-code failures, mostly agent-browser pipelines, 3x "command not found: agent-browser --session m5". Friction 1: worktree guard rejects compound commands (1bcdfc9e toolu_018XjZnFnDPMyg9STAasbtVG).

## Records I verified myself (session logs, this run)
- 65b42e56 toolu_01Jq6xD1tWEcNR67SEjftWrp: confirms `[QA-` prefix and that bare `qa-audit-<RUN_ID>-` is not found; matches qa-cleanup.ts:34.
- b9d3557a toolu_019JwjxgZZktscLG3F41zV2P: confirms QA_CLEANUP_USER_IDS must include the member audit account.
- 74592e8a toolu_014PkpS7GkR1FCGrouJ1UYAe (cited as b9d3557a-family): real error text confirmed. Note the id lives in session 74592e8a, not b9d3557a.
- d0a7afa2 toolu_01QgCELMq8pMsdv4xyKDC8SZ: real DELETE returned 200 and its body carried `backupSha256`, confirming the body needs both fields.
- b686cf50 toolu_012pw1Poog5DLhpVwfTnHp2o: touch recipe result coarse/hoverNone/ontouch true, tp 0.
- f7dc80fa toolu_01QiSwpvpqer1qu1nj65TnNV: rm denial on `rm "$D/$f.txt"` confirmed.
- wait_for InputValidationError: real raw input `{"pageId": 9, "text": Enrichment queue, ...}` (unquoted) from session agent-a2*; list_pages 60 s text from toolu_01XRbfgWueohRgZE5YaDTu56. Tool schema confirmed via ToolSearch (text is array, minItems 1).
Not verified: the Clerk selectors (§3), the `/api/admin/database-backups` response field names, the exact 60 s stall root cause.

## Open questions for the owner
1. Fresh backup for QA cleanup: the delete route needs a backup under 10 min old, but the standing backup approval covers only one POST per deploy. Options: (a) as drafted, lanes ask the owner each time; (b) extend the owner approval to one backup POST per QA-cleanup batch. Recommend (b), since cleanup is otherwise blocked every cycle.
2. Admin session account (owner vs audit): drafted §3 defers to CLAUDE.md QA conventions as instructed; sibling proposal 3ohzb7 decides. Existing SKILL.md Production lines 87-88 still describe both routes and are untouched.

</details>

## Dropped in validation

- **senlyi**: Section is dead (0 of 1,746 spawns used 'Wait for'; 316 CronCreate), but traced re-issues followed turns ending in owner to-do lists, not 'STOP after spawning'. Rules already in global CLAUDE.md and memory; re-issues continued after memory existed (11-12). A third copy not shown to reduce them. Deletion-only cleanup acceptable as hygiene.
- **94sryb**: No recurring mistake: every cited write hit an audit/QA row or got 401; cited db:push is the deploy skill's sanctioned step; local-push deny would have fired 0 times. Hook would have asked 64 times in 18 sessions, nearly all deliberate QA writes or delegated calls, and would pause unattended deploys.
- **50prbk**: Skill step-1 block ran 98 times, refused once (agent-written command). Skill has no reset --hard; none ran over ssh. 101 of 251 gh-api squash merges already pin sha; no moved-head merge shown. Harmless but no evidenced failure.
- Deferred by the 5-proposal cap (confirmed gaps, never drafted): a `prod-recheck` subagent (8 sessions) and a `pr-reviewer` subagent (16 sessions, 179 review spawns).

## Open questions for the owner

1. A QA-row delete needs a database backup less than 10 minutes old (`server/routes/domains/qa-cleanup.ts:35`, `:87-101`). The standing approval covers one backup POST per deploy. Should it extend to one backup POST per QA-cleanup batch? The te4f81 draft recommends yes.

## How to apply

This report is advisory. A human reviews each change and applies it on a branch, one proposal at a time. Neither target ships an `evals/evals.json`, so no eval suite gates these edits. Apply the errata before the diffs. The te4f81 hunk headers need the corrected counts, or `git apply --recount`. New artifacts, permission rules and hooks always need human review.
