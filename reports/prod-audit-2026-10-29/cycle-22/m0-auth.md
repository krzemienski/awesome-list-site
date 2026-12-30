# C22 lane m0: member auth (file name and layout are mine; lane brief gave no template)

Member: user_3Lk0O4nWTo2VnwbqvnFWyoCDyPo, awesome-c22-member-ddcc8a@fldubai.com, role `user`, real Clerk PRODUCTION session.
Revision driven: 92a86620 (all rows below). Evidence: /Users/nick/Desktop/awesome-list-site/e2e-evidence/c22/member/m0/
Held until team-lead releases: password reset. Not yet run.

## Findings
- **FINDING (sign-up skips email verification):** the real sign-up form created a session at once, with no code step. Clerk reports `primaryEmailAddress.verification` null (prod verify_at_sign_up=false). Digest consequence not tested (m2 owns).
- Brief premise corrected: prod is a Clerk production instance (clerk.awesome.video); the Replit CLERK_SECRET_KEY is the DEV instance, so the Backend API fallback cannot make prod users. `+` addresses were rejected at first (422 form_param_format_invalid); a plain mail.tm address worked.

## Rows
| ID | 1440 | 820 | 390 | Verdict (rev) | method + evidence |
|---|---|---|---|---|---|
| sign-up form | PASS | n/a | n/a | PASS (92a86620) | Real form, plain address + password, session created. signup-step2-1440.png |
| C6-MB-079 | PASS | n/a | n/a (session is not layout-dependent) | PASS (92a86620) | /api/auth/user = member/role user before reload, after reload and in a new tab at /profile. mb079-newtab-profile-1440.png |
| SH-11 | PASS | not run | not run | PASS at 1440, 390 UNVERIFIED (92a86620) | /admin renders h1 "Admin Dashboard" + role=alert "doesn't have the admin role" + "Back to home →"; focus stays on BODY (no move to the alert). GET stats/users/link-health/status/link-reports = 403 each. PUT /api/admin/resources/999990 = 403, POST link-health/resources/999990/ignore = 403. PATCH same id = 405 (no PATCH route exists, so the brief's PATCH probe proves nothing; PUT is the real route). sh11-admin-1440.png |
| C6-PC-007 | PASS | not run | PASS | PASS (92a86620) | Menu items: Profile, Bookmarks, Notifications, Settings, Theme Settings, Sign out; no Admin entry. Opens only by real click (a JS .click() did not open the Radix menu). pc007-menu-1440.png, pc007-menu-390.png |
| C6-MB-004 | PASS | not run | UNVERIFIED | PASS at 1440 (92a86620) | Sign out -> /api/auth/user false, lands on /. Sign in with password (no code asked) works. "Sign out all devices": dialog opens, Cancel closes it and the session stays, confirm -> signed out. mb004-*.png |
| C6-MB-001 | PASS | not run | not run | PASS at 1440 (92a86620) | Guest saved 190924/190896/190895 through the UI; on sign-in localStorage emptied, server library = those 3. Removed afterwards. No merge toast was found by my text probe, so the message is UNVERIFIED. mb001-*.png |
| C6-MB-032 | PASS | not run | not run | PASS at 1440 (92a86620) | Cap read in code: GUEST_BOOKMARK_CAP = 50. localStorage `guest-bookmarks-v1` seeded with 50 real ids (writes nothing to the server): /bookmarks shows "You've reached the 50-save limit for this device. Your account library has no limit." Sign-in merged all 50 (took under about 2 min), store emptied. Merge message and offline step UNVERIFIED. mb032-*.png |
| C6-MB-049 | PASS | n/a | PASS | PASS (92a86620) | Signed in: /submit h1 "Add to the index" with form. Signed out (separate session m0g): same form read-only with "Login required to submit … Please log in to submit a resource." Pending/failing-auth and retry states UNVERIFIED. mb049-*.png |
| C6-MB-014 | PASS | not run | not run | PASS at 1440 (92a86620) | Code: POST /api/user/deletion-request only sets a pending marker (no grace-period deletion; a maintainer processes it); DELETE withdraws. Dialog opens, Cancel leaves deletionRequestedAt null, confirm sets it and the button becomes "Withdraw deletion request". mb014-*.png |
| C6-MB-015 | PASS | not run | not run | PASS at 1440 (92a86620) | Withdraw -> toast "Deletion request withdrawn. Your account will not be deleted."; deletionRequestedAt null, /api/auth/user still the member. mb015-after-withdraw-1440.png |
| Password reset | - | - | - | HELD (not run) | Waiting for release from team-lead (would change MEMBER_PASSWORD under m1/m2). |

Not driven: 820 for any row (no layout change noticed); 390 for MB-001/032/004/014/015.
Server paths are real in every row above (no mocks).

## Follow-up pass (16:43-16:52Z, rev 92a86620)
| ID | 390 | 820 | Verdict | method + evidence |
|---|---|---|---|---|
| SH-11 (focus) | PASS | n/a | PASS at 1440 and 390 | Row text is "Activate Back to home →". Activated for real on /admin as the member: lands on `/` with focus on the H1 at both widths. Focus staying on BODY right after the denial renders is ordinary page-load behaviour and is NOT a defect against this row (the row tests activation). Whether the alert should take focus is a separate a11y idea, not what the row asserts. |
| C6-PC-007 | PASS | PASS | PASS | Same 6 items at 820, no Admin. pc007-menu-820.png |
| C6-MB-004 | PASS | PASS | PASS | 390: plain Sign out lands on /, signs in again; sign-out-all dialog opens and Cancel keeps the session (no confirm, held). 820: dialog + Cancel. Wrong password shows "Password is incorrect. Try again, or use another method." (mb049-wrongpw-390.png). mb004-*-390/820.png |
| C6-MB-001 | PASS | n/a | PASS | 390: 2 guest saves merged on sign-in; toast "Your saves are in your library / 2 saved resources from this device are now in your account." (mb001-toast-390.png). Removed afterwards. |
| C6-MB-032 | PASS | n/a | PASS (offline step: see below) | 390: seeded 50, cap notice shown, sign-in merged 50, deleted all 50 (m1's 184940 untouched). mb032-guest-cap-390.png |
| C6-MB-032 offline | - | - | UNVERIFIED | With `set offline on`, Continue on the password step produced NO message at all: no alert, no toast, form unchanged (6 s wait, 2 tries; mb032-offline-signin-390.png). That silence is itself a candidate defect (no offline feedback on sign-in), but I never saw the app's own offline message, so I cannot call the row. Going back online and pressing Continue signed in and merged. |
| C6-MB-014/015 | PASS | PASS (dialog only) | PASS | 390: request -> pending, withdraw -> null, account intact. 820: dialog opens, Cancel. mb014-*-390/820.png |
| C6-MB-049 | PASS | PASS (signed in) | PASS | Failing auth: wrong password message above. Pending state (submit button disabled during a real submit): UNVERIFIED, reachable only by submitting a new resource, which was forbidden to keep the queue clean. |

## Offline sign-in silence: ruling (signed out, 1440, rev 92a86620)
Evidence: with `set offline on` (navigator.onLine false), Continue on the email step fires exactly one request, `POST /api/__clerk/v1/client/sign_ins` (Fetch), which never completes (no status in `network requests`). Console is empty; no `[role=alert]`/`[role=status]`; the form is unchanged (`Email address Use phone Password Continue`). mb032-offline-signin-1440.png. So the button sends; the fetch fails; nothing reports it.
Owner: Clerk's prebuilt `<SignIn>` (client/src/pages/AuthPages.tsx:60, routing="path"), wrapped only by ClerkSlot/StaleSessionGate. The site has no form of its own here (the only own form is `/sign-in?admin`), so the site does NOT swallow the error: Clerk's component shows no message for a network-level failure.
Site comparison: the app has offline copy elsewhere (client/src/lib/apiError.ts:103 "Could not reach the server. Please check your connection and try again."; App.tsx route-error offline handling), but none of it runs on /sign-in because Clerk's fetches bypass the app's API layer.
Ruling: NOT a FAIL under the "site's own form swallows the error" test. UNVERIFIED/OBSERVATION for MB-032 offline: Clerk's component gives no offline feedback. Candidate fix (lead's call): an app-level offline notice on /sign-in (navigator.onLine / online-offline events) around `<SignIn>`.

Session revoke 17:18:37Z: Sign out on every device confirmed; /api/auth/user isAuthenticated=false. Fixes #275/#276/#277 pending: prod still 7e12d9c9, waiting for d8dc0b2c.

## Fix checks on d8dc0b2c (17:25-17:35Z)
| Fix | Result | Evidence |
|---|---|---|
| #277 offline notice | PASS | /sign-in and /sign-up, signed out, 1440 and 390: online role=status empty; offline `set offline on` shows "Could not reach the server. Please check your connection and try again." (role=status); gone again after back online. 277-*-offline-{1440,390}.png |
| #275 digest for unverified email | PASS (API); UI path UNVERIFIED | PUT /api/notification-preferences with the full payload + emailDigestEnabled:true -> 400 "Verify your email address before turning on email digests."; read-back emailDigestEnabled=false (not saved). Note: the brief's bare `{"emailDigestEnabled":true}` returns 400 "Check your reminder settings and try again." (schema validation, also not saved), so the exact message needs the full payload. My UI toggle + Save attempt showed no readable error toast and nothing saved; I could not confirm the toggle state, so the UI message is unseen. 275-ui-digest.png |
| #276 layout keeps unsaved skill level | PASS (end state) | /settings -> Choose preferences, picked Advanced (unsaved), clicked Curated then Index: Advanced still checked, Index checked. I didn't re-read between the two clicks. Nothing saved; after reload layout = Index (original). |
No server writes remain (digest false, no prefs saved, layout Index).

## Rejected contribution rows (042/044), rev d8dc0b2c
Submitted 190945 "[AUDIT] C22-M rejected-state" (17:28Z); lead rejected it 17:29:00Z with reason "[AUDIT] C22 test: rejected-state check".
| Check | 1440 | 820 | 390 | Verdict | evidence |
|---|---|---|---|---|---|
| Rejected card state | PASS | PASS | PASS | PASS | Card shows badge REJECTED, "Status changed 1 minute ago", canWithdraw false, a red "Review outcome" box with the reason "[AUDIT] C22 test: rejected-state check" and "Not accepted after review." contrib-1440.png, contrib-rejected-{1440,820,390}.png |
| Status filter "Rejected (1)" | PASS | PASS | PASS | PASS | Options carry counts (Pending 0, Approved 0, Rejected 1, Withdrawn 1, Superseded 0). Selecting Rejected leaves 1 card. Observation: the list refreshes about 2-6 s after the label changes; for a moment the label says Rejected while "2 matching contributions" still shows both cards. Not asserted as a defect (transient). |
Correction: earlier 390/820 shots taken in this lane while `set viewport` was a no-op were discarded and redone at verified innerWidth (390/820/1440). SH-11 and MB-049 at true 390 re-run: Back to home 110x44, focus H1; guest /submit "Login required to submit"; #277 notice at 390 re-confirmed (sign-in and sign-up).

## Password reset (C6 password reset), rev d8dc0b2c, 1440
Sign-in -> Forgot password? -> "Reset your password" -> code emailed to the mail.tm inbox (arrived 17:34:33Z; code is in the subject, a 6-digit number) -> entered -> "Set new password" form with "Sign out of all other devices" CHECKED by default; I unchecked it so m1/m3 keep their sessions -> reset -> session created and landed on `/`. Then signed out: old password gives "Password is incorrect. Try again, or use another method."; new password signs in (user_3Lk0O4nWTo2VnwbqvnFWyoCDyPo, role user). Verdict PASS. New password is in member.env (old kept as MEMBER_PASSWORD_PREV). reset-step*.png

## C6-MB-003 name editor (#278), rev f345225d, 1440 and 390
| Check | 1440 | 390 | Verdict | evidence |
|---|---|---|---|---|
| Dialog prefills stored names | PASS | PASS | PASS | First/Last inputs showed the stored values (e.g. "awesome-c22-member-ddcc8a" / "C22-M Tester"; later "[AUDIT]" / "C22 Member"). mb003-dialog-{1440,390}.png |
| Clear first, keep last, Save | PASS | PASS | PASS | PATCH /api/user/profile 200; stored firstName null; heading and /api/auth/user name become the last name only ("C22-M Tester" / "C22 Member"). mb003-clearfirst-1440.png |
| Clear both, Save | PASS | PASS | PASS | Dialog stays open with inline "Enter at least a first or last name." (plus hint line); 0 requests to /api/user/profile. mb003-clearboth-{1440,390}.png |
| Restore | PASS | PASS | PASS | Final stored name "[AUDIT]" "C22 Member"; /api/auth/user name "[AUDIT] C22 Member". |
Harness note (not a site defect): `agent-browser fill e7 ""` does not update the React input state, so my first attempt saved the old value under a "Name updated" toast and looked like a no-op. Emptying the field with Backspace keystrokes works. One interrupted run briefly left firstName "[AUDIT" before I redid the steps.
