# Wave 4 cleanup log (SHA start/end ff4d51bf5a8336703c317ec874ee542e032ed601)
| time (UTC) | target | check | action | status | read-back |
|---|---|---|---|---|---|
| 22:51:09 | resources 191004-191009 | absent from qa-rows; admin GET is 405 (DELETE/PUT only) | none, already deleted by final-L5 | - | public 404 per lead |
| 22:51:24 | resource 190995 | title "[QA-qa-audit-20261108T1819Z] valid submission probe" | DELETE | 200 | public 404, gone from qa-rows |
| 22:51:25 | resource 191002 | title "...final-L4 submit" | DELETE | 200 | public 404, gone from qa-rows |
| 22:51:26 | resource 191003 | title "...invalid url probe" | DELETE | 200 | public 404, gone from qa-rows |
| 22:51 | edit suggestion 159 | not in resource-edits lists (all/pending/rejected empty), GET 404, qa-rows resource_edits 0 | none, nothing to reject | - | resource 190957 public 200, untouched |
| 22:51:39 | user_3LpzJmhpzGMEKWHavhBP9iKZTkG | email qa-audit-20261108t1819z-weak@example.com | DELETE | 200 (clerkIdentity deleted) | absent from full user scan |
| 22:51:40 | user_3Lpzwm3ifWqqxsMi4JKd6BHqtfl | email qa-audit-20261108t1819z-2@fldubai.com | DELETE | 200 (clerkIdentity deleted) | absent from full user scan |
| skipped | user_3LNNopG37anWRQuTQTJksblOzC7 krzemienski+qa-audit-2026-10-29@gmail.com | lacks run marker 20261108t1819z | SKIP | - | reported |
| by design | research job 111, journey_progress 95, audit-log rows (500), user_interactions | no delete route / append-only | none | - | - |
