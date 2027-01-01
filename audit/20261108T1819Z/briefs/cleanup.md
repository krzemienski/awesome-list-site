# Wave 4 cleanup: delete every qa-audit row this run created (production)
Goal (owner brief, finish line): 0 qa-audit rows remain. The brief allows deleting rows that carry the qa-audit- prefix, and only those. Any row without the prefix needs owner confirmation, so do not touch it.

Precondition: `curl -s https://awesome.video/api/version` returns ff4d51bf…. Record it at the start and at the end.
Account: the audit ADMIN only. Credentials are in ~/.cache/awesome-audit/audit-admin.env. Read the password once with the Read tool and pass it only as the chrome-devtools fill value. Never echo it, write it, or repeat it.
Method: use the chrome-devtools MCP in your own new isolated page. Before signing in, set localStorage analytics-consent=denied and umami.disabled=1. Use the admin UI, or `fetch` from the signed-in admin page via evaluate_script with header `Origin: https://awesome.video`. One call at a time, no /tmp scripts. Never click any Sign out control.

## Before every delete
GET the row and confirm its title or email carries the QA marker below. If it doesn't, SKIP the row and report it. Log each action in /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/cleanup-log.md (time, target, check result, action, response status, read-back).

## Targets
1. Resources. Titles must start with "[QA-qa-audit-20261108T1819Z]". Ids: 190995, 191002, 191003, 191004, 191005, 191006, 191007, 191008, 191009, plus any other row that GET /api/admin/qa-rows lists with that exact prefix. Delete each with DELETE /api/admin/resources/:id. Read back: GET /api/admin/resources/:id gives 404, and the public /api/resources/:id gives 404.
2. Edit suggestion 159. It sits on real resource 190957 and was submitted by QA account user_3Lpzwm3ifWqqxsMi4JKd6BHqtfl. If it is still pending, reject it with POST /api/admin/resource-edits/159/reject and reason "QA audit row, run 20261108T1819Z". Read back status rejected. Do NOT approve it, and do not touch resource 190957 itself.
3. QA user accounts, created by this run, emails starting "qa-audit-20261108t1819z":
   - user_3LpzJmhpzGMEKWHavhBP9iKZTkG
   - user_3Lpzwm3ifWqqxsMi4JKd6BHqtfl
   Check the email first. Delete each with DELETE /api/admin/users/:id, which also removes the Clerk identity. Read back: GET /api/admin/users/:id gives 404.
   NEVER delete these standing audit accounts:
   - the audit admin (awesome-tier2-admin-…)
   - the audit member (awesome-c22-member-…)
4. Do NOT delete these:
   - research job 111 (no delete route; it is a QA-prompt run, record it as remaining-by-design);
   - journey_progress row 95 (no completed steps; no delete route; record it);
   - audit-log rows (append-only by design);
   - user_interactions view rows.

## Final count (the finish-line evidence)
GET /api/admin/qa-rows. Save its JSON (the counts object and the rows) to /Users/nick/Desktop/awesome-list-site/e2e-evidence/20261108T1819Z/cleanup/qa-rows-after.json. Report the count per table. Expected: resources 0, resource_edits 0 or only rejected ones, bookmark_collections 0. Audit-log rows that mention [QA- stay by design; report their count separately.
Also GET /api/admin/users?search=qa-audit (or the equivalent filter). Expect no qa-audit accounts.

Reply with: every action and its result, the per-table counts after cleanup, anything skipped and why, and the SHA at start and end.
