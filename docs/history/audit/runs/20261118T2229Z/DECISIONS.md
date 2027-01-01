# Run decisions, versions and data caveats

## Fixed execution decisions

- Use `docs/audit/BUG_LEDGER.md` and its next available `LG-` ids as the bug ledger of record; the pasted `audit/ledger.md` convention is not used.
- Use run folder `docs/history/audit/runs/20261118T2229Z/` for reports and sanitized evidence. Use a run-specific `.planning/runs/20261118T2229Z/execution-ledger.json` so the pre-existing generic ledger remains untouched.
- Drive production through real browser sessions named `av-20261118T2229Z-<lane>`, with `X-Audit-Run` headers and fresh screenshots, accessibility snapshots, console and network evidence. HTTP status alone never proves a UI interaction.
- Serialize merges, deploys, shared admin writes, BUG_LEDGER/CHANGELOG/PROGRESS/report updates. Parallel lanes have disjoint output directories and fix worktrees.
- Do not add test suites, CI, harness scripts, alerts, scheduled scouts, loops, or other recurring automation. Browser evidence capture is run-scoped audit output, not a committed test harness.
- Keep offline Retry, chunk/stylesheet recovery, public-cache invalidation, SSR deadline, one-time boot cleanup, backups, and manual link-health Apply as product resilience/data protection. Only evidence-classified agent/ops automation is removable; uncertain classification needs owner approval.

## Rejected alternatives

- Reusing the 2026-11-13 or earlier same-day audit screenshots as current proof: rejected because every criterion requires fresh evidence on this run's stamped production revision.
- Treating merged PRs as production verification: rejected; fixes require `/api/version` deployment proof plus a re-driven user journey.
- Treating PostHog volume as all visitor volume: rejected because consent and webdriver suppression bias it. PostHog supplies error shapes, replays, funnels and vitals; `traffic_hourly` and Replit Analytics supply broader volume.
- Running seed/reseed, paid researcher launches, non-QA deletes, or destructive schema changes without explicit owner approval: rejected by the authorization boundary.

## Pinned implementation versions (package-lock.json)

| Library | Locked version |
|---|---:|
| `@clerk/react` | 6.18.1 |
| `@clerk/express` | 2.1.83 |
| `@tanstack/react-query` | 5.104.5 |
| `drizzle-orm` | 0.45.4 |
| `vite` | 7.3.7 |
| `posthog-js` | 1.438.21 |
| `web-vitals` | 6.2.3 |

Before a fix touches one of these libraries, read the corresponding current official documentation and record the chosen/rejected pattern in its ledger entry.

## Data-source caveats

- PostHog project `109428` is authenticated and configured for `https://awesome.video`, UTC. Its data is consent-biased and excludes automated audit browsers; it is not a complete traffic denominator.
- `traffic_hourly` stores only aggregate hour × template × class × status counts, flushes every five minutes, and therefore has no per-user/path/query detail.
- Audit browsers report `navigator.webdriver=true`; do not judge analytics delivery without the explicitly scoped webdriver override. Never override it for ordinary product cells.
- Replit/Umami is cookie-free and has different consent semantics from GA4/Mixpanel/PostHog/Amplitude. Decline and audit suppression disable it through `umami.disabled`.
- No staging environment exists. Only production is driven; seed/reseed is never run.
- No Replit MCP publish tools are connected in this session. This blocks only the actual publish action unless authentication becomes available; it does not block discovery, browser audit, fixes, build, review, or merge preparation.
