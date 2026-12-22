# Finish awesome.video in production

Written December 22, 2026 (UTC). Replaces the December 19 plans and the archived tasks that followed them.

## Prompt

Finish the four outcomes below on https://awesome.video and leave them working. Work from GitHub `main`. Done means production shows the result, not that a task merged, a preview worked or a PR opened.

**Work autonomously.** Starting a task authorizes the external actions its plan names. Do not ask again for those, for access or for facts you can look up. Use the owner admin API sign-in (`OWNER_PASSWORD`) for production reads and admin actions. Never print credentials. If one item is blocked, record it and continue with the rest. Ask only when an action is outside the plan and cannot be undone, or when only the owner can do it.

**Rules**
- All AI goes through the owner's configured endpoint and models.
- Approvals are recorded in the admin panel, never by CI.
- Keep contributor credit. Never force-push. Edit upstream `contents.json`; `README.md` is generated from it.
- Verify in the real app and API. Add no test suites or checking scripts.
- One heavy job at a time. A Publish kills running jobs, so publish before enrichment and not during it.
- Before every Publish, apply migrations to development and compare both schemas. Publish makes production match development.

## Where things stand

| Outcome | Observed December 22 (UTC) | Finished when |
|---|---|---|
| Contribution preview | Production returns 500: `contribution_checkpoints` is missing. Development is repaired and returns 200 with 170 PRs. | Production returns 200 |
| Daily review | Last digest covers December 18. The schedule fires, but GitHub skips the job because it was never configured. The replacement needs no setup and goes live with Publish 2. | A scheduled run saves that day's digest |
| Contributions | 72 website submissions, 170 open PRs (10 conflicting), 6 research finds | Every item has a recorded decision |
| Enrichment | 40 of 4,176 approved resources name Haiku 5.5; 306 are marked enriched by any model | Every approved resource has a current receipt |
| README | 2,283 entries. December 21 comparison: 2,122 match, 2,054 only on the site, 161 only upstream | A fresh comparison proposes no change |

## Order and publishes

1. **Publish 1, live December 22.** Restores the missing table. The two schemas otherwise match.
2. **Daily review and contribution decisions**, in parallel. The review change needs **Publish 2**.
3. **Enrichment**, after Publish 2 and the decisions. No publishes while it runs.
4. **README and final check**, after enrichment. No publish unless the check finds an app defect; that would be **Publish 3**.

## Why this kept stalling

- The table was created in production but never in development. A later Publish most likely removed it, because Publish copies development's schema. The production journal still lists the migration, so a restart does not recreate it. The release instructions said to skip this step and are now corrected.
- Plans treated each routine step as a separate approval, and the daily review waited for a secret nobody had been asked to enter.
- Samples, merged tasks and open PRs were reported as progress while production stayed unchanged.
