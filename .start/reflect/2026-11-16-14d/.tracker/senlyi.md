---
id: senlyi
name: instruction [improve] CLAUDE.md: replace dead Agent Comms with owner operating rules (conductor, keep going, no open rows, cap, models)
type: proposal
status: failed
dependsOn: []
---
PROPOSAL senlyi (tier: advisory) - instruction improve: CLAUDE.md Agent Comms -> "Agent runs", AGENTS.md -> pointer

RATIONALE: The tracked Agent Comms section (CLAUDE.md:15-57, 43 of 92 lines) prescribes a wait-for-x pipeline and "NEVER poll", which no session followed and which contradicts the owner's repeated "stay conductor, check in, never stop" rule; the owner's actual rules live only in memory. Replace it with 9 short rules; file goes 92 -> 60 lines (net -32). AGENTS.md (86 lines, 94% duplicate, cites nonexistent .Codex/settings.json) becomes a 3-line pointer (net -83).

OWNER CHOICE (cap): the rule line "At most 2 live agents at once (owner 2026-10-30)" is RECOMMENDED (project memory agent-model-preference.md quotes the owner: "only do 2 at a time"; 28 x 429 agent deaths came from back-to-back waves). ALTERNATIVE B, if the owner wants the global CLAUDE.md section 7 number, replace that one line with:
- At most 4 live agents at once, in waves; checkpoint each wave to disk before the next. After a 429, respawn fewer agents, not the same wave.
Recommend A because the project-specific, later, angrier owner statement wins over the generic global default, and 429 deaths happened at wider fan-out.

=== DIFF 1: CLAUDE.md (recommended, cap 2) ===
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -5,57 +5,25 @@
 - Do what has been asked; nothing more, nothing less
 - NEVER create files unless absolutely necessary — prefer editing existing files
 - NEVER create documentation files unless explicitly requested
-- NEVER save working files or tests to the repo root — use the existing directories (`client/`, `server/`, `shared/`, `scripts/`, `tests/`, `docs/`)
+- NEVER save working files or tests to the repo root — use the existing directories (`client/`, `server/`, `shared/`, `scripts/`, `docs/`)
 - ALWAYS read a file before editing it
 - NEVER commit secrets, credentials, or .env files
-- NEVER add a `Co-Authored-By` trailer to user commits unless this project's `.claude/settings.json` has `attribution.commit` set. The Claude Code Bash tool may suggest one in its default commit-message template — ignore it. `Co-Authored-By` is semantic authorship attribution under git/GitHub convention; the tool is the facilitator, not a co-author.
+- NEVER add a `Co-Authored-By` trailer to commits; ignore the one the Bash tool's commit template suggests.
 - Keep files under 500 lines
 - Validate input at system boundaries
 
-## Agent Comms (SendMessage-First Coordination)
+## Agent runs
 
-Named agents coordinate via `SendMessage`, not polling or shared state.
+- The lead is a conductor: it plans, briefs, merges, deploys and verifies. While any agent is running, stay present: check in about every 10 minutes, read progress, correct drift with `SendMessage`, restart stalled agents. Never end a turn with agents running or rows open.
+- Check-in loops for running agents are allowed. Ops-watch, self-heal and CI monitors are not.
+- "Blocked" means the next route was tried first (SSH to awesome-replit, admin state, the Replit MCP, reverting your own change, an installed plugin). Report a blocker only with what you tried. No owner to-do lists for work an agent can reach.
+- Never report VERIFIED or done with a partial, unverified or NOT-RUN row open. A NOT-RUN cell with a reason is not a result: run it.
+- A call the owner delegates ("you choose", "use your defaults") is decided, recorded and acted on, not parked as a question.
+- At most 2 live agents at once (owner 2026-10-30). Finish a wave before the next; after a 429, respawn fewer agents, not the same wave.
+- Pass `model` on every spawn: workers and audit lanes `sonnet`; planners, verifiers, judges and critics `opus`; never Fable.
+- Name each agent and tell it who to `SendMessage`; it returns findings in its final message.
+- Search code with the Grep tool; if it is unavailable, use `rg` through Bash. Quote shell separators (`echo '---'`), never `=====`.
 
-```
-Lead (you) ←→ architect ←→ developer ←→ tester ←→ reviewer
-              (named agents message each other directly)
-```
-
-### Spawning a Coordinated Team
-
-```javascript
-// ALL agents in ONE message, each knows WHO to message next
-Agent({ prompt: "Research the codebase. SendMessage findings to 'architect'.",
-  name: "researcher", run_in_background: true })
-Agent({ prompt: "Wait for 'researcher'. Design solution. SendMessage to 'coder'.",
-  name: "architect", run_in_background: true })
-Agent({ prompt: "Wait for 'architect'. Implement it. SendMessage to 'tester'.",
-  name: "coder", run_in_background: true })
-Agent({ prompt: "Wait for 'coder'. Run /verify on coder's work. SendMessage results to 'reviewer'.",
-  name: "tester", run_in_background: true })
-Agent({ prompt: "Wait for 'tester'. Review code quality and security.",
-  name: "reviewer", run_in_background: true })
-
-// Kick off the pipeline
-SendMessage({ to: "researcher", summary: "Start", message: "[task context]" })
-```
-
-### Patterns
-
-| Pattern | Flow | Use When |
-|---------|------|----------|
-| **Pipeline** | A → B → C → D | Sequential dependencies (feature dev) |
-| **Fan-out** | Lead → A, B, C → Lead | Independent parallel work (research) |
-| **Supervisor** | Lead ↔ workers | Ongoing coordination (complex refactor) |
-
-### Rules
-
-- ALWAYS name agents — `name: "role"` makes them addressable
-- ALWAYS include comms instructions in prompts — who to message, what to send
-- Spawn ALL agents in ONE message with `run_in_background: true`
-- After spawning: STOP, tell user what's running, wait for results
-- NEVER poll status — agents message back or complete automatically
-
 ## Build & Test
 
 - There are no test suites (owner rule, removed in b4040bfe; see replit.md). Verify changes in the real running app and API.

=== DIFF 2: AGENTS.md (pointer) ===
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -1,86 +1,3 @@
 # awesome-list-site — Codex Configuration
 
-## Rules
-
-- Do what has been asked; nothing more, nothing less
-- NEVER create files unless absolutely necessary — prefer editing existing files
-- NEVER create documentation files unless explicitly requested
-- NEVER save working files or tests to the repo root — use the existing directories (`client/`, `server/`, `shared/`, `scripts/`, `tests/`, `docs/`)
-- ALWAYS read a file before editing it
-- NEVER commit secrets, credentials, or .env files
-- NEVER add a `Co-Authored-By` trailer to user commits unless this project's `.Codex/settings.json` has `attribution.commit` set. The Codex Bash tool may suggest one in its default commit-message template — ignore it. `Co-Authored-By` is semantic authorship attribution under git/GitHub convention; the tool is the facilitator, not a co-author.
-- Keep files under 500 lines
-- Validate input at system boundaries
-
-## Agent Comms (SendMessage-First Coordination)
-
-Named agents coordinate via `SendMessage`, not polling or shared state.
-
-```
-Lead (you) ←→ architect ←→ developer ←→ tester ←→ reviewer
-              (named agents message each other directly)
-```
-
-### Spawning a Coordinated Team
-
-```javascript
-// ALL agents in ONE message, each knows WHO to message next
-Agent({ prompt: "Research the codebase. SendMessage findings to 'architect'.",
-  name: "researcher", run_in_background: true })
-Agent({ prompt: "Wait for 'researcher'. Design solution. SendMessage to 'coder'.",
-  name: "architect", run_in_background: true })
-Agent({ prompt: "Wait for 'architect'. Implement it. SendMessage to 'tester'.",
-  name: "coder", run_in_background: true })
-Agent({ prompt: "Wait for 'coder'. Run /verify on coder's work. SendMessage results to 'reviewer'.",
-  name: "tester", run_in_background: true })
-Agent({ prompt: "Wait for 'tester'. Review code quality and security.",
-  name: "reviewer", run_in_background: true })
-
-// Kick off the pipeline
-SendMessage({ to: "researcher", summary: "Start", message: "[task context]" })
-```
-
-### Patterns
-
-| Pattern | Flow | Use When |
-|---------|------|----------|
-| **Pipeline** | A → B → C → D | Sequential dependencies (feature dev) |
-| **Fan-out** | Lead → A, B, C → Lead | Independent parallel work (research) |
-| **Supervisor** | Lead ↔ workers | Ongoing coordination (complex refactor) |
-
-### Rules
-
-- ALWAYS name agents — `name: "role"` makes them addressable
-- ALWAYS include comms instructions in prompts — who to message, what to send
-- Spawn ALL agents in ONE message with `run_in_background: true`
-- After spawning: STOP, tell user what's running, wait for results
-- NEVER poll status — agents message back or complete automatically
-
-## Build & Test
-
-- There are no test suites (owner rule, removed in b4040bfe; see replit.md). Verify changes in the real running app and API.
-- ALWAYS verify build succeeds before committing
-
-```bash
-npm run build
-```
-
-Gates per change: `npm run build` (it runs `tsc --noEmit` and `npm run lint:guards` before bundling) and `npx eslint <touched files>`. Whole-repo `eslint .` fails on ~4.4k pre-existing type-strictness errors (and on gitignored `.claude/worktrees`), so lint only what you touch.
-
-### Rule table
-
-Each rule names what enforces it. When a correction repeats a rule whose enforcer says "nothing", raise it to a check in the same change.
-
-| Rule | Enforced by |
-|---|---|
-| Code that fails the typecheck never ships. esbuild strips types, so a missing method used to bundle cleanly and crash at runtime. | `tsc --noEmit` inside `npm run build`, which `scripts/publish-build.sh` runs |
-| The nav tree has one producer (`HomeNavRepository`) and one type (`shared/catalog-nav.ts`). Every node carries `totalResourceCount`: display it, never re-sum. Corpus-tree counts and the non-category README names come only from `shared/catalog-counts.ts` (`corpusTotalCount`, `countNestedGroups`, `isRealCategory`). | `tsc` (producer and consumers share `CatalogNav`; nav nodes have no `resources`) and `npm run lint:guards` inside `npm run build` |
-| User rows leave the API only through the `sanitizeUser` whitelist (`server/validation/inputs.ts`), never as raw `User` objects with `password`. | Nothing automatic: both user routes use it today. Treat a new user-returning route as a review item |
-
-An exception to a guard goes on the offending line with a reason, an expiry date and the approving human: `// eslint-disable-next-line no-restricted-syntax -- <reason>; expires YYYY-MM-DD; approved by <name>`.
-
-## Production QA conventions
-
-- Audits sign in with the audit admin and audit member accounts, never the owner account.
-- Any row a QA run creates has a title starting `[QA-qa-audit-<RUN_ID>]`, so `/api/admin/qa-rows` (`server/routes/domains/qa-cleanup.ts`) can find and delete it.
-- Deploys go through the `replit-deploy` skill, including its pre-publish schema check.
+Follow `CLAUDE.md` in this directory: it is the single source of rules, build gates, QA conventions and deploy steps. Edit rules there, not here.

NOT TOUCHED (per brief): Deploy, Production QA conventions, Rule table, :85 owner-account line, "~4.4k eslint errors" count (:68, left for the hygiene owner; unverified here). Co-Authored-By line shortened: it cited a nonexistent .claude/settings.json (verified absent) and git history has 0 trailers (rg -c over last 189 commit bodies = 0 matches); the global git.md also forbids the trailer. tests/ dropped from :8 (verified: ls tests -> No such file or directory). Review-time check: the lead-present rule is stated once here and once in global section 7; kept here because the project file is the one agents in this repo read first and the tracked text currently says the opposite.

CITATIONS OPENED BY ME IN SESSION RECORDS (5 of 5 checked, all confirmed):
- 924f6f2f uuid 6295f60c (2026-11-12T23:33Z): "keep going autonomously you newd to never atop while teammates are alive you meed to play the role conductor and chekc in on thrm ... deploying ... with /replit-deploy" (confirms conductor re-paste dated 11-12, after memory existed)
- bf07af10 uuid aa4d5b95 (2026-11-07T01:51Z): "there is no reason why you should not be able to continue moving forward ... you as the conductor, always work and then work with the sub agents and your teammates" (confirms not-blocked + conductor)
- f7694044 uuid 4299f25b (2026-11-07T11:37Z): "THERE OS MEVER A MPT DONE WITH A REASON ALWAYUS /pstack:figure-it-out" (confirms NOT-RUN rule)
- 8868e0f0 uuid 99acc65f-81ad-46f5-8cf1-3ef90a86f1da (2026-11-03T01:17Z): assistant CronCreate */10 "Sweep 15 lead check-in ... message any stalled or drifting lane" (confirms check-in loop practice against :56-57 "NEVER poll")
- dc34fc30 uuid 5ba86848 (2026-11-07T23:31Z): "You don't need a fucking ops cron token ... there's going to be no fucking crons ... self-healing and CI related things ... you are not blocked" (confirms rule 2 wording: check-in loops ok, ops-watch/self-heal/CI monitors not)
Also verified: tests/ absent, .claude/settings.json absent, 0 Co-Authored-By trailers.

CARRIED, NOT RE-OPENED (from mine findings): 54 keep-going re-issues incl. 8dc6c0d9 uuid d7791547, 11d1ad08, c0450f9f uuid c697208e, 13d600e4, 7800e10b, 8664a701; 15 conductor re-pastes incl. b41918c5 uuid 2c2838fb, 8868e0f0 uuid 075240ad; 8+ "you are not blocked"; C7: 62a6c9f1 uuid 1ffdbd7c, df420bc6 uuid e403942a and 6d9db65c ("approve, use your defaults"); Guardrail F1: aa4033d2 15 spawns in 120 s on 11-07, f7694044 12; CronCreate 90 check-ins vs 0 "Wait for x" pipelines; I1 CronCreate 43 calls after 11-08 (b9d3557a uuid f5eafc99); Router F1: sonnet pp-verifier toolu_01MBM7c8feqXp5PcXbihik3R (b41918c5, ended ENOTFOUND, no verdict), df420bc6 toolu_01QGCGn8WWk7YQULSEiXqmQX; F4: 37 of 614 subagents ended on API 429/ENOTFOUND (73631166, bf24a621, ee76e4e1), 28 x 429 deaths from back-to-back waves; Friction 7: 41 "No such tool available: Grep" in 34 sessions (65b42e56 x4); friction 5: 52 zsh-pitfall-guard blocks on ===== echoes.
