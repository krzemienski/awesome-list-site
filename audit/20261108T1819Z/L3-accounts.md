# L3 accounts created (run 20261108T1819Z)

| # | Clerk user id | email domain | created (UTC) | inbox controller | how |
|---|---|---|---|---|---|
| 1 | user_3LpzJmhpzGMEKWHavhBP9iKZTkG | example.com | 2026-11-08T19:22:08Z | nobody (no real inbox; address is qa-audit-20261108T1819Z-weak@...) | UNINTENDED: L3-02 weak-password step. The "abc" fill did not register, so the form submitted the strong test password and Clerk created the account with no email verification step. Display name derived from the email local part: qa-audit-20261108t1819z-weak. Counts as one of the two allowed accounts. |

Session id at creation: sess_3LpzJqvBsm7X4w1h7nVMzz077SO (member session, context L3-a).
Cleanup key: email local part starts with qa-audit-20261108T1819Z-.
| 2 | user_3Lpzwm3ifWqqxsMi4JKd6BHqtfl | fldubai.com (mail.tm) | 2026-11-08T19:27:17Z | this lane (mail.tm inbox created via api.mail.tm, password only in process memory, not written) | Intended L3-04 account. Address local part qa-audit-20261108t1819z-2. Sign-up at 1280 created the account immediately and landed on /?context=account with the welcome toast and onboarding card. |
