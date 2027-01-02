> **LEAD, newest first: #624 (E1) FAILED its check. Fix it before anything else.** Details: phase4/V/624.md and the lead's message.
> 1. Must fix: both channels on, an unsaved edit in the form, Unsubscribe all, and the reply is lost after the server saved. The form shows both On while the database is off, and Save choices then turns email back on. After a failure, what the server really stored must win for the fields the action touched.
> 2. Should fix: when the re-read fails too, keep the form and the error message on screen.
> Then: E4's PR (fix committed as 93d1f9817), E-N1, D-N1, H19, H23, E10.

> **ANSWERS FROM THE LEAD, 2027-01-02. All three questions: YES. You are not waiting on anything.**
> 1. E4: yes, write E4-after-2.txt. Do the same after any T16 refusal, without asking.
> 2. D-N1: yes, create development members through Clerk's development backend API (phase4/LOCAL.md section 4; sk_test key only, at most two, delete them at the end).
> 3. H19: yes, click the visible Sign out on your own http://localhost:5069 only, as your own development member; read location.origin right before each click; no logout routes, no "Sign out all devices", never production.
> Order: E4's PR, E-N1, D-N1, H19, then E9, H23, E10. Branch from fresh origin/main (#628 is merged; D-N1 no longer stacks on it).
> End your turn after each PR. My messages reach you only then.

# Lane E results

| id | grade | cause | PR | head | evidence | live check |
|---|---|---|---|---|---|---|
| E1 | REPRODUCED, fixed | NotificationPreferencesCard saveQuickAction never restored the form on failure | #624 | 43929993e | E1-before.*, E1-after.* | block PATCH /api/notification-preferences, press Unsubscribe all (sign-in) |
| H2 | REPRODUCED, fixed (admin path; member path not driven) | duplicate check ran outside the editWithinLimit lock; admins took none | #628 | 9553fbaf8 | H2-before.txt, H2-after.txt | two identical POST edits at once: one 201, one 409 (sign-in) |
| E5 | REPRODUCED, fixed | itemCount counts all memberships; the list hides unapproved and archived | #630 | c060c31ba | E5-before.*, E5-after.* | archive a bookmark in a collection; count follows (sign-in) |
