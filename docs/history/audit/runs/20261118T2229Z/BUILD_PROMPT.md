# Forged execution prompt

<task>Find, fix, deploy and re-prove awesome.video product defects from real production analytics and an exhaustive real-browser interaction matrix; ship only measured, owner-approved improvements and finish with cleaned QA state and reconciled documentation.</task>

<context>Run 20261118T2229Z targets only https://awesome.video. Source and live revision at dispatch are 3fffa03fb611d610dcf9aeec216c8e1de6bc9f50. PostHog project 109428 is authenticated but consent-biased; first-party traffic supplies volume. The run starts from FINDINGS.md and the 115-row/323-cell matrix. Existing unrelated dirty files and prior run ledgers are user-owned. No staging, test suites, CI or recurring automation exist or may be added.</context>

<skills_to_activate>implement; session-intent; prompt-forge; validation-plan; end-user-testing; functional-validation; functional-only-validation; agent-browser; qa-lane; replit-deploy; root-cause-debugging on unproven work; read-only PostHog query/error/replay/vitals/funnel skills; ak:docs update after the audit.</skills_to_activate>

<mcp_tools>PostHog exec for read-only analysis and the single requested dashboard; chrome-devtools only as the one-try browser fallback; agent-browser on isolated system-Chrome sessions as default; GitHub CLI/API for PR evidence; real API curl for non-UI contracts and deploy facts.</mcp_tools>

<sequential_thinking>1. Preserve the approved criteria verbatim. 2. Start each lane with analytics-flagged and recently changed surfaces. 3. Reproduce before fixing and cite exact source lines. 4. Fix only confirmed root causes in disjoint worktrees. 5. Drive the same journey after the fix and again after deployment. 6. Serialize merges/deploys and shared writes. 7. On failure, attempt once, root-cause at most three hypotheses, split into a smaller provable task, then escalate only a human authorization decision. 8. Grade only from personally reviewed artifacts.</sequential_thinking>

<todos>Maintain the run-specific execution ledger: T0 discovery; T1 full matrix; T2 fixes/residue; T3 merge/deploy/reverification; T4 measured improvements/dashboard; T5 final matrix/two-hour observation/cleanup/report; T6 documentation reconciliation. Each task starts only after its dependencies are PROVEN and closes only with its recorded artifact.</todos>

<authorization>Authorized: read-only analytics/GitHub/source inspection; production browser journeys; QA writes solely as audit admin/member with titles [QA-qa-audit-20261118T2229Z]; fixes, PRs, reviewed merges and deploys in batches; one dashboard without alerts/subscriptions. Require explicit point-of-risk owner approval for paid researcher/AI calls, seed/reseed, destructive schema, non-QA deletion, uncertain residue removal, or roles outside audit accounts. Never sign out any account, create API keys, create onboarding/journey progress without approval, expose credentials/cookies/full emails, or use the owner browser account.</authorization>

<constraints>Never use mocks, stubs, fake endpoints, route interception, test files, or runner output as end-user proof. Never infer PASS from HTTP 200, a build, a subagent summary, or a merged PR. Keep touched source files under 500 lines; run npm run build and touched-file ESLint without new errors. One driver per browser session; at most two working agents plus one reviewer; workers Sonnet, planners/verifiers Opus, with model on every spawn. Production deploys follow origin/main:.claude/skills/replit-deploy/SKILL.md exactly. No self-healing, auto-repair, watchdog redeploy, CI, harness scripts, scheduled scouts, loops or alerts.</constraints>

<output_contract>First and authoritative: .planning/runs/20261118T2229Z/execution-ledger.json. Also maintain docs/history/audit/runs/20261118T2229Z/PROGRESS.md, FINDINGS.md, BUILD_PROMPT.md, DECISIONS.md, lanes/R-INVENTORY/matrix.md, lane evidence/results, per-deploy evidence, and improvement register. Update docs/audit/BUG_LEDGER.md and CHANGELOG.md for shipped work. Produce docs/production-state-2026-11-18.md and a final docs PR reconciling every impacted authority surface. Leave zero current-run deletable QA rows and cite the final API list.</output_contract>

<validation>Every matrix cell is driven at 390, 768 and 1280 (or its declared single API/SSR cell) with fresh screenshot, accessibility snapshot, console/network and live-SHA evidence. Every bug has real before/after proof and a reviewed PR, then verified-prod re-drive on the deployed SHA. Final proof requires /api/version == origin/main, readiness 200, no app-origin PostHog issue after the final deploy across at least two hours, no human 5xx in traffic_hourly after it, every residue hit classified, #77 proven or fixed, zero current-run QA rows, the complete report and a validated documentation route. Unexecuted steps are UNVERIFIED or NEEDS_YOU with exact prerequisites.</validation>

<success_metrics>
1. Every interaction-matrix cell passes in production at 390, 768 and 1280 px, with keyboard and focus checks, a clean console and no unexpected 4xx or 5xx responses. Evidence links are in the report's matrix.
2. Every LG- entry opened in this run is verified-prod, or is listed as blocked with what was tried and exactly what is needed. No P0 or P1 entry is left open.
3. /api/version equals origin/main and /api/health/ready returns 200 on the final deploy.
4. PostHog error tracking shows no app-origin issue group with an occurrence after the final deploy timestamp, checked over at least 2 hours of real traffic. Extension and third-party noise is classified with grouping-noisy-errors and listed separately.
5. traffic_hourly shows no 5xx for human-class traffic after the final deploy.
6. Every residue hit is either removed or kept with its product resilience reason recorded. The repo contains no CI workflow, auto-repair job or harness script, and none was added.
7. Issue #77 is closed with evidence or has a merged fix.
8. Zero [QA-qa-audit-20261118T2229Z] rows remain, confirmed by the API.
9. The production state report starts with the outcome, then covers the analytics findings and queries, matrix, fixes by PR and deploy, architecture changes and rationale, improvement table with baselines/targets/dashboard, and remaining gaps.
</success_metrics>

<example>Input: a search-filter cell is reported to jump at 768. Execute: open the current production search URL at 768, keyboard-apply a category, capture the visible before/after state, accessibility snapshot, console/network and CLS attribution. Output: if reproduced, an LG entry with exact source cause and a minimal fix; otherwise a current-SHA PASS citing the fresh artifacts. Never copy the old 0.7092 observation forward as either a current PASS or FAIL.</example>
