# PR #676 recheck: FAIL at c28265c436791527a222ba8631c3297d3ca51ee5

Built as main 9313812b6 and the same main plus this PR. Port 5085, database r27_x_main, real members of the development Clerk instance, at most two at a time.
Captures: 676-4-recheck-main.txt, 676-5-recheck-head.txt, (settings capture kept locally).

Both earlier findings are fixed. The stated difference ("no longer holds its saved address, or never confirmed it") is the problem, in its second half. The direction was mine, and I had only noted that an unconfirmed address would be counted, without testing it.

## Finding: an address nobody confirmed now fills other people's places, and avoids the limit

- `server/clerkAuth.ts`, ensureDbUser: `users.email` is the session's email claim at the first request. It is not checked.
- `server/lib/clerkAccountLink.ts`, contributorAddresses: any confirmed primary then passes, and the rows are counted under the unconfirmed saved address.

On main such an account is refused (403) for good.

| Case, new resources and suggested edits alike | Main | PR |
|---|---|---|
| A. Saved address at example.net, never confirmed; own confirmed primary at example.org | 403 | 3 accepted, counted under example.net |
| A. Then a real, confirmed member at example.net | 201 | 429 |
| B. Four accounts in turn, each saved at another unconfirmed domain, all with the same one confirmed address | 0 accepted | 12 accepted, no end in sight |

A: anyone can use up another company's three places each week, without any access to that domain.
B: the count under the primary never fills, because the rows sit under the unconfirmed addresses. One mailbox is enough for any number. The limit of 3 per website still holds.
Also, as the PR says, reviewers see the saved address. On main that address was confirmed at the time of sending; here it can be somebody else's.

How I set it up: the development instance refuses an account without any confirmed address, so I gave the account a second confirmed address while the unconfirmed one was primary.

## The other half of the difference is acceptable

Someone who once confirmed the saved address and then gave it up: by the code, main already lets them send for that domain as long as they leave the old address in their Clerk account, since Clerk does not confirm it again. So they gain nothing for blocking colleagues.

## Possible fixes (not tested)

1. Recommended. When the saved address is not confirmed and the account has no submission or edit at all, save the confirmed primary as its address, and count under that. When it has rows, keep this PR's rule: never rewrite, count under both. With no rows nothing can move, so the first reset stays closed. Do the check for rows, the rewrite and the count inside the limit's lock, and read the saved address again there, or a held request can still give a fourth row. An address that another row already holds stays 403.
2. Smaller, partial: let the primary pass only for an account that already has a submission or edit. Somebody who changed address before their first contribution stays refused, as on main.

For any of them, please repeat cases A and B.

## What holds

- Reset in rounds, confirmed addresses: 3 in all after four accounts, for resources and for edits. First version: 12.
- Switching back and forth: one account stops at 3; two accounts end at 2 and 3, never past 3 under one sender.
- Held request (7 s before the lock): 429 when it gets there, 3 pending. Same for edits.
- Eight at once after a change: 3 accepted, 5 refused, for both.
- Clerk unreachable: 503 for both, nothing written, and both work once it is back.
- Unverified primary beside a confirmed address: 403, nothing written. No saved address: 403.
- Primary equal to an old moderator row's address: accepted under the member's own saved address, role stays user, no rights gained.
- users.email unchanged, no address audit rows, no address in the log or in answers to others.

Gates: build passes; eslint 0, 0, 102 as on main; server only; no schema change; applies cleanly to main 9313812b6.

UNVERIFIED: the sign-up form itself, production sign-up without confirming (setting and docs only), digests, the admin linking screen.

---

# Third version: PASS at 072531ae281086d2d93bb4c2ee334fa4fbb99fb6

Built as main b4a21439a and the same main plus this PR, in a worktree, database and port of their own, with production's contact setting. Captures: 676-7-narrow-rule.txt, 676-8-notice.txt, 676-9-notice-390.png.

- A and B: 403 `email_outdated` for resources and edits, nothing written; the real member of that domain can send; four accounts on one confirmed address get 0 accepted (12 before).
- Earning the state with an unconfirmed address: the /api/submit alias, six at once, an invalid edit, another member's row and the admin route all fail, nothing written. By the code, members create rows only through the two checked routes, and nothing rewrites the saved address.
- One rejected, withdrawn or approved row, or one rejected or withdrawn edit: passes, under the saved address.
- Only rows dated December 20 or December 27 23:59:59: 403. December 28 00:00:00: passes. The cutoff is right: the last publish before it, 6f3e7aa30 (December 27, 23:16 UTC), contains the check for both resources and edits.
- Original fault fixed: after one row, new primary and old address removed, 2 more accepted, then 429, for both kinds.
- Reset in rounds 3 in all; switching back and forth never past 3 per sender; held request 429; eight at once stop at 3; Clerk unreachable 503 and nothing written; unverified primary 403; no saved address 403; no rights from a moderator's old address; no address in the log or in other people's answers.
- Notice on the submit form, Chrome and WebKit, 1440 and 390: in view, read out as an alert, no sideways scrolling, entries kept. The contact form opens by keyboard and gives focus back. The settings link opens a new tab on the right panel, where Clerk offers to add an address. Sending again shows one notice.
- Gates: build passes, ESLint 0, 0, 0, 102 as on main. First load with production's setting 194,422 gzip (main 194,426). Without the contact setting it is 29 bytes more. No schema change.

Note, not a failure: an admin skips the check, so an admin with an unconfirmed address who sends something and is later made an ordinary member counts as "already contributed" (shown, case E). It needs the owner to promote that account first, and gives at most that one domain's 3 places.

UNVERIFIED: the notice inside the suggest-edit dialog (same component; I only read the code and Lane E's picture), a production sign-up without confirming, digests, admin linking.

First attempt at the notice failed because my build lacked the contact setting; the repeat with it is the result above.

Note on the picture 676-9: at 390 the existing "Draft restored" message covers part of the notice while it shows. It appears there because my script had left a draft from the run before; the message is not part of this PR.
