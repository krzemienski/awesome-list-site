---
name: 2026-11-07-7d
description: Mine the last 7 days of awesome-list-site sessions for harness fixes to the verify/deploy skills, CLAUDE.md/AGENTS.md, and project guardrails
status: in-progress   # draft | approved | in-progress | review | done
dateRange:
  since: 2026-10-31
  until: 2026-11-07
  label: last 7 days
logRoot: /Users/nick/.claude/projects/-Users-nick-Desktop-awesome-list-site/
angles:
  - friction
  - conversation
  - router
  - capability
  - guardrail
  - instruction
---

# Reflect: awesome-list-site, last 7 days

Reviews the 193 top-level session logs (about 900 MB, with subagent logs in per-session subdirectories) for
this project from 2026-10-31 through 2026-11-07. In that window most work was the prod audit and
remediation campaign: lanes driving awesome.video, verify and replit-deploy runs, and ProofPunk and OMC
autonomous runs. The run looks for recurring friction, owner corrections, and unguarded risky operations
that a change to the project harness would prevent.

## Signal lenses (parallel mine streams)

- friction — tool errors, user interrupts and rejections, retry loops, expensive turns
- conversation — inefficient dialogue that leaves no structured trace (samples sessions)
- router — over- or under-provisioned models per role
- capability — recurring manual multi-step work no skill or subagent owns (→ create)
- guardrail — recurring mistakes and unguarded dangerous ops (→ permission rule / hook / rule)
- instruction — dead, ignored, bloated, or ambiguous CLAUDE.md / AGENTS.md rules

## Target scope

Project harness, git-tracked only:

- Skills — `.claude/skills/verify/` (SKILL.md + `features/`, `references/`), `.claude/skills/replit-deploy/`, or a **new skill**
- Subagents — none tracked today (a project `.claude/agents/` would be **create**)
- Output styles — none tracked
- Baseline instruction — project `CLAUDE.md`, `AGENTS.md`
- Guardrails — project `.claude/settings.json` does not exist (permission rule / hook = **create**), or an Always/Never rule in `CLAUDE.md`

Out of scope: `~/.claude/` (global CLAUDE.md, rules, memory, plugins) and other projects' logs.
**Advisory**: proposals only; nothing is edited.

## Tracker

- Location: `.start/reflect/2026-11-07-7d/.tracker/`
- Graph: `node /Users/nick/.claude/plugins/cache/the-startup/start/4.0.0/scripts/task.js graph --home .start/reflect/2026-11-07-7d`

The proposals report is written to `report.md` in this directory once the run completes.
