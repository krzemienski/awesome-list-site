# December 19 release handoff — owner republished, browser check pending

The main workspace owner is the sole release coordinator. No parallel
release or heavy job. Timing is delegated; use the first safe window, not
a fixed clock reservation. This record does not authorize a fork publish.

At 12:20 UTC, fetched GitHub `main` and `https://awesome.video/api/version`
matched exactly at `353602202a331e2ad131ea40b2c7b818ea93324b`. Readiness
returned HTTP 200 (`ready`). This replaced `5958f7f410ecc6db87f7075baf496b1828a174b5`.
No further release is scheduled here.

The published runtime matches the built `84ac6c403` candidate (only docs
and asset metadata changed). It had 372 touched-file lint errors vs. 369
on the previous base. The fork-only corrections built and matched all 369
baseline diagnostics after line shifts; these corrections are not live.
The release removes web-process catch-up, shares the New York daily
slot with manual catch-up, and adds retry times and revision-specific
checkpoints. Migration 0063 is journaled and uses CREATE TABLE IF NOT EXISTS.

Authenticated admin API reads showed zero active and zero queued heavy
operations on the responding instance, not a reservation across instances.
The new admin API `day` field returned December 18 before the 09:00 New York
cutoff. That review completed at 12:01:33 UTC after an earlier failure.
`overdue` was false, `next` was December 19 at 09:00 New York, and
`configured` was false. Neither scheduled delivery nor recovery from a
live rate limit was proven. The production Approvals browser reached
sign-in only. The retained audit browser identity was unavailable here;
owner API access does not establish browser access.

## Sequential windows

1. **Main only:** owner republished. Recheck active work immediately before
   any future restart; wait for work to finish, never cancel it.
2. **Verification only:** recheck the exact live target and readiness,
   then confirm authenticated Approvals shows the due day and Catch up now.
   Verify pause/retry evidence when present without forcing quota exhaustion.
   Stop on mismatch. No downstream window is open until these checks pass.
3. **Daily review:** free runner only, no paid overage. One 09:00 New York
   digest including weekends; recovery attempts at 15:37, 18:37 and 22:37
   UTC share the same slot. Private admin bell and Approvals only.
4. **Backlog, then research:** full admin moderation scope, not read-only.
   Model spending has no owner-imposed per-model cap for this work. Keep
   existing safety controls; neither approval starts work or authorizes
   outbound messages, shared pushes or destructive writes. Admit one job
   at a time, outside scheduled activity, rechecking for conflicts each time.
