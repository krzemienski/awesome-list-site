# m6: C6-MB-057 Digest unsubscribe link (IN PROGRESS; layout is mine)
Rev 6cb1a93e. Member user_3Lk0O4nWTo2VnwbqvnFWyoCDyPo, session m6.

## Done so far
- Clerk email: window.Clerk.user.primaryEmailAddress.verification.status = "verified" (strategy reset_password_email_code, from m0's password reset). No separate verify step needed.
- Content: bookmarked resource 190924 (libgav1), queue status Watch next (selectWatchNext picks it). Ledgered.
- #275 positive path: Settings > Notifications, Email digest ON, Weekly (shortest), Save choices. First click on Save (real ref click) showed no response; the DOM-click Save sent PUT + GET /api/notification-preferences and read-back gave emailDigestEnabled true, emailOptedInAt 2026-11-06T20:16:08Z. HTTP status not captured (response body read via follow-up GET). Possible OBSERVATION: first Save produced no visible toast/request; unconfirmed.
- Evidence: e2e-evidence/c22/member/m6/settings-*.png

## Expected timing (code)
digestScheduler runs hourly (RUN_EVERY_MS 3600000, first 15 s after server start). enqueueDueDigestJobs: lastEmailDigestAt null => isDue; job queued on next tick, processed in same cycle. Expect email by ~21:16Z at latest (20:16Z + 1 h).
Poll: background mail.tm check every 60 s, 90 min cap (ends ~21:46Z).

## Pending
Email receipt, unsubscribe at 1440/390, second visit, /settings recheck, cleanup.
