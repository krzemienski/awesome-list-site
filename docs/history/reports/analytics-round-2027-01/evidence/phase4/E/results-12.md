# Lane E results

| id | grade | cause | PR | head | evidence | live check |
|---|---|---|---|---|---|---|
| E1 | REPRODUCED, fixed | NotificationPreferencesCard saveQuickAction never restored the form on failure | #624 | 43929993e | E1-before.*, E1-after.* | block PATCH /api/notification-preferences, press Unsubscribe all (sign-in) |
| H2 | REPRODUCED, fixed (admin path; member path not driven) | duplicate check ran outside the editWithinLimit lock; admins took none | #628 | 9553fbaf8 | H2-before.txt, H2-after.txt | two identical POST edits at once: one 201, one 409 (sign-in) |
| E5 | REPRODUCED, fixed | itemCount counts all memberships; the list hides unapproved and archived | #630 | c060c31ba | E5-before.*, E5-after.* | archive a bookmark in a collection; count follows (sign-in) |
| H3 | REPRODUCED (signed-in), fixed; guest not reproduced | followRestoredControl ignored wheel and touch | #635 | 8cffd435a | H3-before*.*, H3-after.* | remove, Undo on a slow network, scroll (sign-in) |
| E6 | bug | one full tag list rolled back the whole bulk add (CollectionRepository.bulkUpdate) | #639 | 32e46d5dd | E6-before.*, E6-after.*, E6-after-single.png | bulk-add a tag to a full and an empty bookmark: the empty one is tagged |
| E9 | REPRODUCED, fixed | streak days cut with setHours on the server (user-features.ts) | #642 | ec4ad86ef | E9-before.*, E9-after.* | GET /api/user/progress?timeZone= with two zones (sign-in) |
| H23 | (a) REPRODUCED, fixed; (b) NOT REPRODUCED (no duplicate child names) | onError marked whatever the select held | #645 | bf3a9684d | H23-before-3.*, H23-after.*, H23-neighbor.* (H23-before, -before-2 are failed setups) | local only (needs a refused category) |
| E10 | NOT a separate bug once E5 (#630) is merged | E5 derives the counts from bookmarks, which already sync across tabs | none | - | E10-on-E5-3.* (E10-on-E5.*, -2 are failed setups) | after #630 ships: two tabs, remove in one, counts follow |
| E1 (rework) | both verifier findings REPRODUCED, fixed | refetched values ignored while dirty; isError hid a loaded form | #624 | 2e3ff5183 | E1r-before.txt, E1r-before-3.txt (-2 is a failed readout), E1r-after.*, E1r-neighbors*.txt | as E1 |
| E4 | REPRODUCED, fixed | only step removal re-read completion | #651 | 4138dacfc | E4-before.*, E4-after.txt, E4-after-2* | local only |
| E-500 | REPRODUCED, fixed | empty step update reached drizzle set({}) | #655 | 0be664906 | EN2-before.txt, EN2-after.txt | PATCH a step with {} answers 400 (admin) |
| E-N1 | REPRODUCED, fixed | completedAt rewritten on every complete write | #658 | 2cdcecf50 | E-N1-before.txt, E-N1-after.txt | tick an optional step after finishing (sign-in) |
| D-N1 | REPRODUCED, fixed | gate asked only about users.email, written once | #676 | 9e0f5af57 | D-N1-before-3.*, D-N1-after*.*, D-N1-limits.txt (D-N1-before, -before-2 are misses) | audit member still passes the gate; changed address local only |
| H19 | OPEN, not reproduced | by code: useAuth.ts effect keeps private searches when the session ends | none | - | sheet.md | - |

Development Clerk user created for D-N1: deleted (0 match <REDACTED>). Local member rows in r27_e_dn1: deleted.

| id | grade | cause | PR | head | evidence | live check |
|---|---|---|---|---|---|---|
| H19 | REPRODUCED, fixed (replaces the OPEN row above) | only the signing-out tab cleared private searches | #680 | 01317fa87 | H19-before*.*, H19-after*.* | no sign-out on production: version plus a search surviving reload |

H19 development members (first, second): Clerk users deleted (0 match), local rows deleted.
