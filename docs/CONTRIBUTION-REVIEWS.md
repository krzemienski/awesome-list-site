# Daily contribution review

Admin → Approvals → **Preview queue** reads the current site and GitHub without saving a run. Repeat it for fresh evidence. **Catch up now** retries the latest due review, sharing the scheduled run's New York date and lock. Before 09:00 this means yesterday; after delivery, further requests do not create another digest. Neither operation moderates content. The account bell and Approvals history are the private admin channel. Delivery means the digest was saved, not that someone read it. No email, AI calls or GitHub writes are involved.

Website approval publishes to the catalog. Rejection reasons are contributor-visible. Deferral keeps the item pending. PR decisions are internal only. Use **Recent decisions and PR handoff** → **Review README** → **Preview contributions** to inspect an approved item against the current upstream branch before explicitly proposing changes. Link probes only read public HTTPS destinations, with bounded response size, time and count. Unavailable or skipped checks require judgment.

## Idle wake-up

The only scheduler is `.github/workflows/contribution-review.yml` on the scheduler repository's default branch. It wakes the site over HTTPS daily at 09:00 America/New_York including weekends, without checkout or repository permissions. There is no web-process timer. Leave it disabled unless the owner approves a free runner with no paid overage. Configure:

- A dedicated random `CONTRIBUTION_REVIEW_SECRET` (at least 32 characters) in both the app's secrets and GitHub Actions secrets. Never reuse an admin key.
- GitHub Actions variable `REVIEW_SITE_ORIGIN` set to the canonical HTTPS app origin, no trailing slash or redirect. Only trusted administrators should be able to change the destination or workflow.
- After confirming free execution, set `REVIEW_FREE_RUNNER_APPROVED` to `true`. Unset it to stop external deliveries. Removing the app secret disables the endpoint; rotate both copies together.

The trigger can only request the latest due review. Runner delays are possible. The next invocation coalesces missed days into one current backlog review. An unfinished claim expires after ten minutes. The same workflow retries delivery errors and active leases; repeated successful triggers return 204 without another digest. The audit log holds claims, outcomes and attributed decisions; there is no new migration. If the database or site itself is down, check the workflow result; the app can only display overdue status after recovery.

Production verification: confirm there is only one enabled schedule and no legacy timers. A configured key alone does not prove activation. Observe a scheduled invocation with no visitor traffic, check the 204 result and the corresponding private digest in Approvals. Inspect submissions, edits, PR evidence and any README comparison link. Repeat catch-up and verify the same single completed digest remains, with no new decisions or PRs.
## Optional AI review design

[On-demand contribution advice](CONTRIBUTION-AI-REVIEW.md) is a proposal only. Neither scheduled nor manual reviews authorize AI spending.
