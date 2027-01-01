# Reflect run 2026-11-16-14d — shared mining brief

Run "2026-11-16-14d" — Mine the last 14 days of awesome-list-site sessions for advisory fixes to the
verify/replit-deploy skills, CLAUDE.md/AGENTS.md, and project guardrails.
Date range: last 14 days (2026-11-02T00:00Z to 2026-11-16T23:59Z). Working dir /Users/nick/Desktop/awesome-list-site,
timezone America/New_York, language English.

TASK  = node /Users/nick/.claude/plugins/cache/the-startup/start/4.0.0/scripts/task.js
HOME  = /Users/nick/Desktop/awesome-list-site/.start/reflect/2026-11-16-14d
Every tracker command is `$TASK <verb> ... --home $HOME` (use the literal paths above).

## Where the data is
Session transcripts are JSONL under /Users/nick/.claude/projects/-Users-nick-Desktop-awesome-list-site/
- top-level sessions: `<session-uuid>.jsonl` (many are 20-60 MB; NEVER cat or Read a whole file)
- subagent transcripts (walk these too): `<session-uuid>/subagents/agent-<id>.jsonl`, role in `agent-<id>.meta.json`
- Shell reads of this archive work in this session (the lead verified it). Stream with `python3 -I`, `jq`, or `rg`;
  use the Read tool only with offset/limit on a small slice. Filter records by ISO `timestamp` to the range.
- Shared index (built by the lead, use it to pick sessions): HOME/session-index.tsv
  columns: session, first_ts, last_ts, kb, user_prompts, assistant_recs, tool_errors, interrupts, subagents, models, first_prompt.
  402 sessions, 160 with typed owner prompts, 1060 tool errors, 58 interrupts. Many "user" prompts are
  teammate messages, cron check-ins or hook feedback, not the owner typing; say which when it matters.
- EXCLUDE the session running this reflect (started 2026-11-16 ~19:38 local, first prompt contains "/start:reflect").
- Background context, NOT evidence: the owner's project memory index
  /Users/nick/.claude/projects/-Users-nick-Desktop-awesome-list-site/memory/MEMORY.md and
  memory/owner-14-day-lessons.md (an earlier 10-25..11-07 review). A lesson that lives only in memory
  (out of scope for fixes) but is still violated in the logs is a strong finding: the fix is to move it
  into a tracked surface. Say so when you see it.

## Tag each finding with the surface a fix would touch (this repo has no plugins/ dir)
- instruction: improve or simplify /Users/nick/Desktop/awesome-list-site/CLAUDE.md or AGENTS.md (remove dead/contradicted rules, sharpen ambiguous ones)
- skill: improve .claude/skills/verify/** or .claude/skills/replit-deploy/** (tracked project skills), or create a new .claude/skills/<name>/SKILL.md for recurring manual work
- agent: create a new project subagent .claude/agents/<name>.md for recurring specialized delegated work (none exist yet)
- guardrail: permission rule or hook in a new tracked .claude/settings.json (does not exist yet; settings.local.json is untracked and out of scope), or an Always/Never rule in CLAUDE.md
- (out of scope: anything under ~/.claude/, global output styles, other projects)
Name the single best surface per finding and whether it is **improve** (existing artifact at fault) or **create** (gap).

## Record block
Every finding cites its source: the session file and record (`<session>.jsonl uuid=…` or `tool_use_id=…`)
and, where the fix points at code, the repo `file:line`. Count, don't narrate. Store findings inline in your
tracker task, never in a new file:
  $TASK update <taskId> --home $HOME --body-file /dev/stdin <<'FINDINGS'
  …cited markdown findings…
  FINDINGS
Then:  $TASK update <taskId> --home $HOME --status passed
Then confirm with `$TASK read <taskId> --home $HOME` that the body landed.

## Hard constraints
- Diagnose only. Do not propose fixes, do not edit any repo file, no git commands that change state.
- No browser, no network calls to production, no Sign out, never open dotenv or credential files.
- Never print passwords, tokens, cookies or full emails; write <REDACTED> if a record contains one.
- Helper scripts go only under /Users/nick/.claude/jobs/e0b44258/tmp/<lens>/ (never /tmp, never the repo).
- zsh shell: quote expansions, no unquoted `=word`, use `bash -c` or python for control flow.
- Return value (your final message, at most 3500 characters): a JSON line
  {"freshFindings": N, "examinedSessions": ["<8-char ids>"...], "unexaminedRemain": true|false}
  followed by the top findings, one line each: count · surface · improve|create · claim · one citation.
  This is the lead's backup if the tracker write fails.
