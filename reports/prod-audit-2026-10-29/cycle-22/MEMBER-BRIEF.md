# C22-M member lanes: shared rules (lead-written; layout is mine)

Goal: drive member auth and every member row (rows-member.md, 82 rows) on production https://awesome.video
with a REAL non-admin member account. Up to now these rows were driven as the admin owner or on mocks; that
does not prove members can use the site.

## The test member (created by lane c22-m0)
- Name "[AUDIT] C22 Member", role `user`. The email is a real, readable mail.tm inbox (no "+" in it), recorded in
  member.env as `MEMBER_EMAIL`.
- Production auth is the Clerk PRODUCTION instance (`clerk.awesome.video`, proxied at `/api/__clerk`). Codes are
  really emailed: read them from the mail.tm API (`POST https://api.mail.tm/token` with the inbox address and
  `MAILTM_PASSWORD`, then `GET https://api.mail.tm/messages` with the bearer token) and extract the 6-digit code.
  Print only the code, never the token or passwords. `424242` does NOT work on production.
  (The workspace CLERK_SECRET_KEY is the DEV instance; it cannot create or sign in production users.)
- Password: `~/.cache/awesome-audit/member.env` (chmod 600, lines `MEMBER_EMAIL=`, `MEMBER_PASSWORD=`, `MAILTM_PASSWORD=`).
  NEVER cat, echo or print it. Pass it straight into a fill, e.g.
  `agent-browser --session S fill <ref> "$(sed -n 's/^MEMBER_PASSWORD=//p' ~/.cache/awesome-audit/member.env)"`.
- Each lane signs the member in with its OWN agent-browser session (single-session mode is per browser, so
  parallel lanes are fine).

## Hard rules
- NEVER touch the owner/admin session: never load `~/.cache/awesome-audit/owner.hdr`, never use the admin login,
  never sign the owner out. Signing the MEMBER out (including "Sign out on every device") is allowed and is
  part of the test.
- Real writes ON THE MEMBER'S OWN ACCOUNT are allowed and expected: bookmarks, favorites, collections, notes,
  tags, preferences, notification settings, theme/font, onboarding, API keys, journey enrolment, feedback.
  Log each one in `cycle-22/member-ledger.md` (time, row, action, how it was undone). Undo it at the end of
  the row unless the row's next step needs it.
- Submissions: label every submitted resource title `[AUDIT] C22-M <row>` and use a URL under
  `https://example.com/c22-m/...`. Withdraw it (C6-MB-043) before the lane ends. Never approve anything.
- Never act on data that isn't the member's: no admin pages beyond confirming they are denied, and no
  requests against other users' ids.
- Authorization probes: a member request to an admin WRITE endpoint may only target nonexistent ids
  (999990+) or read-only routes. NEVER send a member request to seed-database, link-health/run,
  check-links, remediation/apply, github import/export, or any bulk/delete route, even to prove it is denied.
- Paid AI: at most ONE real recommendations refresh in the whole run (lane m1 owns it), logged with its time.
- No script or test files anywhere, including /tmp. Use absolute paths for screenshots, under
  `/Users/nick/Desktop/awesome-list-site/e2e-evidence/c22/member/<lane>/`.
- Stamp the revision on each row from `curl -s https://awesome.video/api/version`. Take timestamps from `date -u`.
- Widths: 1440 and 390 for every row; also 820 where a layout changes. agent-browser never scrolls, so use
  `scrollIntoView` or a DOM click for below-the-fold targets. Radix Select needs focus + Enter + Arrow.
- Verdict per row: PASS, FAIL (with a precise repro: page, control, action, observed vs expected) or
  UNVERIFIED (with the exact reason). Rows that still use a mock must say "server path simulated: in-page mock"
  and why a real path is impossible. Do not fix code.
- Results: `cycle-22/<lane>.md` with columns ID | 1440 | 820 | 390 | Verdict (rev) | method + evidence.
  SendMessage "team-lead" when done.
