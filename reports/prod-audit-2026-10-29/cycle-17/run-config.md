# run-config (full-ui-experience-audit, cycle 17)

- App: awesome.video (production, https://awesome.video)
- Platform: fullstack (Express + Vite/React 18, Clerk, Postgres)
- Mode: team (lead + 6 lanes; sonnet subagents)
- Threshold: zero-defects (0 FAIL; two consecutive clean passes C1, C2 on one frozen revision) — from plans/261103-0355-full-audit-cdp/PROMPT.md goal 2
- Max cycles: 10
- Denominator: reports/prod-audit-2026-10-26/INVENTORY.md (760 rows; member lane 81 rows owner-gated, no member account)
- Viewports: 1440x900, 820x1180, 390x844 (explicit numbers; deciding check at spec size)
- Coverage axes: light theme yes; dark theme not-supported as a user toggle in scope (no theme picker changes per owner rule); signed-out yes; owner/admin yes (shared cookie /tmp/c17r-cookie.hdr, never log in, never sign out); member no (no account, owner-gated D5); touch emulation: chrome-devtools emulate yes for signed-out lanes, agent-browser none (UNVERIFIED (touch) where acceptance needs it); screen reader not-supported by tools (UNVERIFIED (screen reader) where acceptance needs it); error/empty states yes (request abort before first navigation)
- Browser tooling: chrome-devtools MCP isolated contexts for signed-out lanes (overrides the skill's agent-browser-only rule per the owner brief); agent-browser named sessions for owner-cookie lanes
- Target-size rule: visible interactive elements only (skip .sr-only, aria-hidden, inline links in running text, overlay-covered card titles; never the sr-only shell breadcrumb); <24px fails unless WCAG spacing exception holds; at 820/390 buttons, pills, tabs, pagination and menu items need 44px; hover-only controls fail on touch widths
- Remediation: fix/c17-<id> worktrees, PR, independent reviewer, lead gates merged tree (tsc + build) and merges; each merged+verified batch ships via /replit-deploy, then prod re-check at 3 widths
- Lane rules: cycle-17/RULES.md
