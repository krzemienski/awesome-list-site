---
name: 2026-11-16-14d
description: Mine the last 14 days of awesome-list-site sessions for advisory fixes to the verify/replit-deploy skills, CLAUDE.md/AGENTS.md, and project guardrails
status: done   # draft | approved | in-progress | review | done
dateRange:
  since: 2026-11-02
  until: 2026-11-16
  label: last 14 days
logRoot: /Users/nick/.claude/projects/-Users-nick-Desktop-awesome-list-site/
angles:
  - friction
  - conversation
  - router
  - capability
  - guardrail
  - instruction
---

# Reflect: awesome-list-site, last 14 days

Reviews the 401 top-level sessions and 352 subagent transcripts (3.2 GB) written between 2026-11-02 and
2026-11-16, covering prod audit cycles 1-22, deploys and the guard/ratchet work. The goal is to find
harness changes that stop recurring friction: false "blocked" claims, early stops, overclaiming, agent
over-provisioning, and audit-harness traps. The 2026-11-07-7d run stalled with no report, so this run
does not deduplicate against it.

## Signal lenses (parallel mine streams)

- friction: tool errors, user corrections, retries, cost
- conversation: inefficient dialogue (sampled sessions)
- router: over- or under-provisioned models per role
- capability: recurring manual work that no skill or subagent owns (create)
- guardrail: recurring mistakes and dangerous operations (permission rule, hook or rule)
- instruction: dead, contradicted or bloated CLAUDE.md / AGENTS.md rules

## Target scope

The project harness that git tracks, since this repo has no `plugins/` directory:

- Skills: `.claude/skills/verify/**`, `.claude/skills/replit-deploy/**`, or a new project skill
- Baseline instructions: `CLAUDE.md`, `AGENTS.md`
- Guardrails: a new tracked `.claude/settings.json` (permissions or hooks), or a CLAUDE.md Always/Never rule

Out of scope: `~/.claude/**` and `.claude/settings.local.json`, which is untracked.
**Advisory**: proposals only, applied by a human on a branch.

## Tracker

- `.start/reflect/2026-11-16-14d/.tracker/`
- Report: `.start/reflect/2026-11-16-14d/report.md`
