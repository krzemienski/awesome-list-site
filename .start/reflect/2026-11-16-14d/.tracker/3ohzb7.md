---
id: 3ohzb7
name: instruction [improve] CLAUDE.md:85: resolve audit-account vs owner-account contradiction (two readings)
type: proposal
status: passed
dependsOn: []
---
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
