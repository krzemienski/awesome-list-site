# Reflect 2026-11-16-14d — propose brief (shared by all propose agents)

TASK = node /Users/nick/.claude/plugins/cache/the-startup/start/4.0.0/scripts/task.js
HOME = /Users/nick/Desktop/awesome-list-site/.start/reflect/2026-11-16-14d
Repo: /Users/nick/Desktop/awesome-list-site (timezone America/New_York). Read your opportunity first:
  $TASK read <yourTaskId> --home $HOME
It names one surface, the action (improve or create), the target path, and the cited evidence.
For any evidence you need beyond the proposal body, the mine findings are tracker tasks
ui682d friction, mg69yo conversation, p4cght guardrail, lpwsz7 instruction, gt9e50 router, 6r5z97 capability.
Session logs: /Users/nick/.claude/projects/-Users-nick-Desktop-awesome-list-site/<session>.jsonl (stream with python3 -I / rg; never read a whole file).

## Know the surface (this repo has no plugins/ dir)
- instruction — CLAUDE.md / AGENTS.md. Injected into every session. Read the target file in full first. A good edit removes or sharpens a rule; it does not just append. Prefer net-shorter.
- skill — .claude/skills/<name>/SKILL.md (+ references/, features/). Read the target skill in full and its references/ index, and the other tracked project skill (verify vs replit-deploy) for conventions: YAML frontmatter, constraints, numbered steps; detail not needed every run lives in references/ and is read on demand.
- guardrail — most deterministic first: (1) permission rule: deny/ask entry under "permissions" in /Users/nick/Desktop/awesome-list-site/.claude/settings.json (does not exist yet); (2) hook: an entry under "hooks" in that file running a command on PreToolUse; (3) an Always/Never line in CLAUDE.md. Read .claude/settings.local.json (untracked; read-only context for existing allow rules, never print any secret value) and check how the global hooks already behave so you do not duplicate them. Choose the narrowest matcher that stops the evidenced risk without blocking routine work. A hook script must be shown in full and must be written so it can be checked against the cited commands.

## Owner standing rules — the change must not contradict these
- No crons, ops-watch, self-heal or CI monitors (owner 2026-11-07). Check-in loops already mandated globally may be referred to but not expanded.
- At most 2 working agents at once (owner 2026-10-30, memory); workers on sonnet; planners/verifiers/judges on opus (owner 2026-11-09); never Fable.
- No new prompt or deny on reading the dotenv file (owner removed such a hook 11-09).
- Never click Sign out in prod; never print cookies or full emails.
- Project CLAUDE.md rules: no test suites; keep files under 500 lines; prefer editing existing files.
- Where the owner must choose (a stated open question), write both options as alternative diffs and say which you recommend and why, instead of choosing silently.

## Draft the change
- improve — read the target in full, then write a minimal unified diff against the current file (real line numbers, real context lines) addressing the evidenced problem and nothing more.
- create — write the full initial content of the new artifact, the minimum that meets the evidenced need.
Classify the tier: eval (target dir ships evals/evals.json — none do in this repo), bounded (small, structurally checkable), advisory (larger or judgment-heavy; every create, guardrail and instruction edit is advisory).

## Store the proposal inline — never in a repo file
Write the body to /Users/nick/.claude/jobs/e0b44258/tmp/propose/<taskId>.md (a privacy hook blocks Bash commands containing the literal dotenv filename; write "dotenv file" in prose) and then:
  $TASK update <taskId> --home $HOME --body-file /Users/nick/.claude/jobs/e0b44258/tmp/propose/<taskId>.md
The body must contain: the diff or new-artifact body; a one-line rationale; every evidence citation carried over verbatim (session 8-char prefix + uuid/tool_use_id) plus any you added; the tier. Read the task back to confirm.

## Constraints
Do not edit the real artifact or any repo file; no git state changes; no network; no browser. Helper files only under /Users/nick/.claude/jobs/e0b44258/tmp/propose/.
Final message (at most 3500 characters): a JSON line
{"target": "...", "targetKind": "instruction|skill|agent|guardrail", "action": "improve|create", "tier": "advisory|bounded|eval", "hasEvalSuite": false, "summary": "...", "diffWritten": true|false}
then the diff stat (lines added/removed) and any open question for the owner.
