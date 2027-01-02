# #660 runs (Lane F, for the lead's verdict)

Builds: production builds of main 51d3fb355 (port 5071, db r27_f_main) and of 51d3fb355 + bed43e7c9 merged without conflict (port 5073, db r27_f_pr), both copies of the local catalog. Admin = local owner password sign-in. Chrome; WebKit 27.2 for the lists and clicks (its context got the local session cookie without the Secure flag, which WebKit will not send over http). Test rows are named "Q660 ...".

## Each level (Chrome and WebKit agree): shown number / Delete

| Used only by | main | PR | server asked directly (both) |
|---|---|---|---|
| pending | 0 / enabled | 0 / disabled, "1 resource still assigned (counting every status)" | 409 |
| rejected | 0 / enabled | 0 / disabled, same message | 409 |
| archived | 0 / enabled | 0 / disabled, same message | 409 |
| approved | 1 / disabled, "1 resource still assigned" | unchanged | 409 |
| empty | 0 / enabled, delete 200 | 0 / enabled, delete 200 | (deleted through the dialog) |

Same for category, subcategory and sub-subcategory. main: confirming Delete on the pending one gets 409 and a "Could not delete" toast. PR: a click on the disabled button opens no dialog. Only the refusal wording differs between the builds on the server.

- Bulk selection: none of these three tabs has it on either build (`bulkOperationsEnabled` is never passed), so the PR's bulk code paths cannot be reached here.
- Parent rows: a parent with published and unpublished resources shows the published number and the all-status number in the message (Chrome run: "4" shown, "12 resources still assigned (counting every status)").
- Same name under two parents (one resource, under parent A): both rows disabled on the PR with "1 resource still assigned (counting every status)", including the row that shows 0 and has none of its own; main leaves that row enabled and the server refuses (409). The message does not mention the other parent.

## A change while the page is open (subcategories; same on both builds except where said)

- A pending resource approved, another removed, a third level given a pending resource: no row changed after 15 s, after switching tab and back.
- The newly used level: Delete still enabled, confirm gets 409, and the row stays enabled after the refusal.
- PR only: the level whose pending resource was removed stays disabled until reload.
- After a reload all rows are right (PR) ; main shows the gained pending one as 0 / enabled again.

## Time of the three list requests (1,967 resources, 40 runs each, ms median / p90)

| request | main | PR |
|---|---|---|
| categories | 4.7 / 10.9 | 5.2 / 14.4 |
| subcategories | 4.0 / 9.4 | 4.8 / 10.8 |
| sub-subcategories | 3.8 / 5.5 | 4.4 / 5.0 |

The added grouped query takes 0.2 to 1.9 ms (explain analyze). Local database, not production.

Files: 660-{chromium,webkit}-rows.json, -server.json, -<side>-<tab>.png, -pending-refused.png, 660-stale.json, 660-<side>-stale-after-tab-switch.png, 660-timing.json.
