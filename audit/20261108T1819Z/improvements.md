# Improvements chosen from PostHog (run 20261108T1819Z)

Source: s3-analytics.md, PostHog project 109428 over the 30 days before 2026-11-08. Dashboard: https://us.posthog.com/project/109428/dashboard/2322078.

Sample sizes are small. PostHog loads only after a visitor clicks Allow on the consent banner, so a "target met" claim needs at least the baseline n after the change ships. Until then it reads INCONCLUSIVE, not met.

| ID | Metric | Baseline (n) | Target | Query | Status |
|---|---|---|---|---|---|
| I-01 | Home → category conversion, home-led journeys | 19.15% (47 home visitors, 9 reached a category) | ≥ 25% | s3 Q2 funnel, insight HYxjz9pL | Not started. Needs a product change to how home routes into categories. |
| I-02 | `/resource/:id` mobile INP p75 | 344 ms (n 21); LCP p75 2327 ms (n 20) | INP < 200 ms; LCP < 2500 ms (already met) | s3 Q8 `$web_vitals` `quantileIf(0.75)` by viewport class and page | Not started. Profile the mobile detail page first. |
| I-03 | Home CLS p75 | 0.116 desktop (n 28) / 0.121 mobile (n 23) | < 0.1 on both | s3 Q8 | Re-measure first. The baseline straddles the #232/#233 CLS deploys, so it may already be fixed. |

Each item gets a ledger entry when it ships: the change, the PR, the deployed SHA, and the after-number from the same query.
