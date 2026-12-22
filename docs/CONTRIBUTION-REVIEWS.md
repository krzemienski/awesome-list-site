# Daily contribution review

Admin → Approvals → **Preview queue** reads the current site and GitHub without saving a run. Repeat it for fresh evidence. **Catch up now** retries the latest due review, sharing the scheduled run's New York date and lock. Before 09:00 this means yesterday; after delivery, further requests do not create another digest. Neither operation moderates content. The account bell and Approvals history are the private admin channel. Delivery means the digest was saved, not that someone read it. No email, AI calls or GitHub writes are involved.

Website approval publishes to the catalog. Rejection reasons are contributor-visible. Deferral keeps the item pending. PR decisions are internal only. Use **Recent decisions and PR handoff** → **Review README** → **Preview contributions** to inspect an approved item against the current upstream branch before explicitly proposing changes. Link probes only read public HTTPS destinations, with bounded response size, time and count. Unavailable or skipped checks require judgment.

## Idle wake-up

The only scheduler is `.github/workflows/contribution-review.yml` on `main`. It wakes the site over HTTPS daily at 09:00 America/New_York including weekends, without a checkout. There is no web-process timer. Standard GitHub-hosted runners are free while this repository is public; if it becomes private, runs use the account's included minutes.

There is nothing to configure. Each attempt asks GitHub for a short-lived signed identity token (`id-token: write` is the job's only permission) and sends it in `X-GitHub-Identity`. The site checks GitHub's signature, issuer, audience, expiry, repository name and ID, `main` branch, workflow file and event (`schedule` or `workflow_dispatch`). Anything else gets 403. Renaming the workflow, repository or site address requires updating `authorized` in `server/jobs/contributionReviews.ts`. To stop deliveries, disable the workflow in GitHub's Actions tab.

The trigger can only request the latest due review. Runner delays are possible. The next invocation coalesces missed days into one current backlog review. An unfinished claim expires after ten minutes. The same workflow retries delivery errors and active leases, with recovery checks at 15:37, 18:37 and 22:37 UTC for longer pauses; repeated successful triggers return 204 without another digest. The audit log holds claims, outcomes and attributed decisions. If the database or site itself is down, check the workflow result; the app can only display overdue status after recovery.

Production verification: confirm there is only one enabled scheduler and no legacy timers. The panel shows the last automatic review it received. Observe a scheduled invocation with no visitor traffic, check the 204 result and the corresponding private digest in Approvals. Inspect submissions, edits, PR evidence and any README comparison link. Repeat catch-up and verify the same single completed digest remains, with no new decisions or PRs.

## Optional AI review design

[On-demand contribution advice](CONTRIBUTION-AI-REVIEW.md) is a proposal only. Neither scheduled nor manual reviews authorize AI spending.

## Rate limits and recovery

HTTP 429 means the review paused. Check the private status for the UTC retry time and saved count. Wait for the next delivery or use **Catch up now** after that time. The workflow does not hold a runner open waiting for quota. A 403 from the trigger means the identity checks above did not match; a 503 means check the private history. After changing the trigger, use **Run workflow** on `main` and confirm the due digest appears once, including after a second delivery.

The private `contribution_checkpoints` table stores the shared pause and verified file batches for up to seven days (expired entries are cleaned on the next scan). An interrupted batch is read again. Every attempt reloads the open PR list, upstream revision and catalog. A finished inventory with unavailable patches or README warnings produces one read-only **incomplete** digest for the day. Inspect the warnings in GitHub sync and refresh manually after resolution. Paused or failed runs do not satisfy the daily slot.
