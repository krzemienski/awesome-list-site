# L5 production writes (run 20261108T1819Z), account: audit admin, sha bfd08f7a (start and end)

All writes are on QA rows. Times UTC.

| # | Time | Write | Before | After | Undone |
|---|---|---|---|---|---|
| 1 | 19:51:24 | Create resource 190996 `[QA-qa-audit-20261108T1819Z] L5 approve probe` (admin Add form) | absent | pending | deleted at 19:54:28 |
| 2 | 19:51:52 | Create resource 190997 `... L5 reject probe` | absent | pending | deleted 19:54:15 |
| 3 | 19:52:04 | Approve 190996 | pending | approved (public count 4063->4064) | unapproved at #6, then rejected, then deleted |
| 4 | 19:52:26 | Reject 190997 with reason | pending | rejected | deleted |
| 5 | 19:52:49 | API POST unapprove 190997 (expected 409) | rejected | rejected, 409 'Resource is not approved', warn logged | no state change |
| 6 | 19:52:54 | API POST unapprove 190996 | approved | pending | later rejected, deleted |
| 7 | 19:53:12 | Create resource 190998 `... L5 bulk probe` | absent | pending | deleted 19:54:03 |
| 8 | 19:53:22 | Bulk reject 190996 + 190998 | pending, pending | rejected, rejected | deleted |
| 9 | 19:53:49 | Edit 190998 title (+EDITED) and description | original | edited | deleted |
| 10 | 19:54:03-28 | Delete 190998, 190997, 190996 (UI confirm) | rejected x3 | gone (API read-back: only 190995 remains) | final state |
| 11 | 19:55:14 | Create subcategory 2367 `qa-audit-20261108T1819Z-tax` under Community & Events | absent | present | deleted |
| 12 | 19:55:27 | Rename 2367 to `...-tax-renamed` | tax | tax-renamed | deleted |
| 13 | 19:55:37 | Delete 2367 | present | gone (99 subcategories) | final state |
| 14 | 19:56:26 | Role user_3Lpzwm3ifWqqxsMi4JKd6BHqtfl (qa-audit-20261108t1819z-2@fldubai.com) user -> admin | user | admin | reverted |
| 15 | 19:56:39 | Same user admin -> user | admin | user | final state (read-back: user) |
| 16 | 19:57:28-55 | Export downloads (json, csv, opml) via Export tab buttons, plus my read-only fetches of the same endpoints | none | audit rows 30190-30199 (database/resources/categories.exported) | audit rows are append-only, cannot be undone |

Side effects not requested: sign-in wrote auth.login audit rows 30171, 30172; resource create/approve/reject/delete wrote audit rows 30173-30187.
Not touched: 190995 (L4), edit 159, user_3LpzJmhpzGMEKWHavhBP9iKZTkG, any non-QA row. Seed and re-seed were cancelled; no seed request was sent.
Credential handling note: the audit admin password could not be entered without being read, so it appeared once in this lane's tool transcript (Bash read, then form fill). It is a test account in ~/.cache/awesome-audit; rotate if the transcript is shared.

## L5b writes (account awesome-tier2-admin-e30275, sha bfd08f7a start and end)
| # | Write | Before | After | Undone |
|---|---|---|---|---|
| 17 | Create resource 190999 `[QA-qa-audit-20261108T1819Z] L5b bulk 1` (admin Add form) | absent | pending | deleted |
| 18 | Create resource 191000 `... L5b bulk 2` | absent | pending | deleted |
| 19 | Bulk approve 190999 + 191000 (Approvals, confirm 'Approve 2') | pending, pending | approved, approved (count 4063->4065) | deleted |
| 20 | Delete 191000 then 190999 (UI confirm) | approved | gone (admin search 0 rows; public 404) | final state |
Credential note: the audit admin password appeared in this lane's transcript (Bash read, then fill), as in L5. Rotate if shared.

## L5c / prove-336 writes (account awesome-tier2-admin-e30275, sha d9a90bd4 start and end)
| # | Write | Before | After | Undone |
|---|---|---|---|---|
| 21 | Create resource 191001 `[QA-qa-audit-20261108T1819Z] L5c toolbar` (admin Add form, url https://qa-audit-20261108t1819z-5e.github.io/) ~20:14Z | absent | pending | deleted |
| 22 | Delete 191001 (UI confirm) 20:14:41Z read-back | pending | gone (admin search no match, public 404, pending list clear) | final state |
Credential note: the audit admin password appeared in this lane's transcript (file read, then fill), as in L5 and L5b. Rotate if shared.
