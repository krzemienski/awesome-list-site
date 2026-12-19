# Daily contribution review

Admin → Approvals → **Preview queue** reads the current site and GitHub without saving a run. **Run now** creates a fresh private digest immediately, even if today's scheduled run already succeeded. Each intentional click has a separate request ID; retries of that request do not create a second digest. Neither operation moderates content. The account bell and Approvals history are the private admin channel. No email, AI calls or GitHub writes are involved.

Website approval publishes to the catalog. Rejection reasons are contributor-visible. Deferral keeps the item pending. PR decisions are internal only. Use **Recent decisions and PR handoff** → **Review README** → **Preview contributions** to inspect an approved item against the current upstream branch before explicitly proposing changes. Link probes only read public HTTPS destinations, with bounded response size, time and count. Unavailable or skipped checks require judgment.

## Idle wake-up

The production app checks for missing runs on active instances after startup and on the hour. Idle instances require the external workflow in `.github/workflows/contribution-review.yml` on the scheduler repository's default branch. It runs without checkout or repository permissions. Leave it disabled unless the owner approves a free runner with no paid overage. Configure:

- A dedicated random `CONTRIBUTION_REVIEW_SECRET` (at least 32 characters) in both the app's secrets and GitHub Actions secrets. Never reuse an admin key.
- GitHub Actions variable `REVIEW_SITE_ORIGIN` set to the canonical HTTPS app origin, no trailing slash or redirect. Only trusted administrators should be able to change the destination or workflow.
- After confirming free execution, set `REVIEW_FREE_RUNNER_APPROVED` to `true`. Unset it to stop external deliveries. Removing the app secret disables the endpoint; rotate both copies together.

The trigger can only request the latest due review. 13:00 and 14:00 UTC cover daylight and standard time; the app computes 09:00 using the New York calendar. The earlier winter wake-up may recover yesterday but cannot consume today's slot. A 15:37 UTC retry covers interruptions. Runner delays are possible. The next invocation coalesces missed days into one current backlog review, not fictional historical snapshots. An unfinished claim expires after ten minutes. Repeated successful triggers return 204 without another digest. The audit log holds claims, outcomes and attributed decisions; there is no new migration. If the database or site itself is down, check the workflow result; the app can only display overdue status after recovery.

## Optional AI review design

[On-demand contribution advice](CONTRIBUTION-AI-REVIEW.md) is a proposal only. Neither scheduled nor manual reviews authorize AI spending.
