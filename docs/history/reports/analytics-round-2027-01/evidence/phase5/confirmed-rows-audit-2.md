# The six rows Lane E did not judge because it wrote them (Lane A, 2027-01-02, reading only)

Totals: OK 4, WEAK 2, WRONG 0. Same rule as `confirmed-rows-audit.md`. Added to that file's 25 / 5 / 1, the 37 rows read: OK 29, WEAK 7, WRONG 1.
I wrote none of these six fixes. All six live captures are hand-written summaries or a single returned value, not screenshots. All six befores are local, none from production.
Ancestry checked with `git merge-base --is-ancestor <merge> <revision>`.

| Row | Verdict | Capture (revision) | Before | Note |
|---|---|---|---|---|
| 4 | WEAK | release-6-live.txt (f63ad8934) | phase4/E/E1-before.txt | #624. Shows "Unsubscribe all" with a failed write: digest stays on, retry message. The row also claims Pause and Resume, which were not pressed, and the report says "a retry works", which was not done on production |
| 8 | OK | release-6-live.txt (f63ad8934) | phase4/E/H2-before.txt ("201,201,201", 3 rows) | #628. 3 at once: 201, 409, 409, 1 row. The report's "5 at once: 1 row" is the local figure, not the live one |
| 10 | OK | release-6-live.txt (f63ad8934) | phase4/V/630.md (base 3 / 2), phase4/E/E5-before.txt | #630. Collection with one archived save reads 1 above 1 card; All saved 3 and 3. The three "before" figures differ by seed (live summary 2 above 1, report 3 above 1); the direction is the same |
| 15 | OK | release-10-live.txt (3187fda63) | phase4/E/H3-before-2.txt (807 to 2,773), phase4/V/635.md | #635. Wheel of 900 while the restore is delayed: 3270 before and after, focus not moved. Touch and scroll keys not tried live. The report's 807 / 2,773 / 1,298 are local figures |
| 19 | OK | release-8-live.txt (4b984e394) | phase4/E/E6-before.txt ("Nothing was changed", nothing tagged) | #639. 207: the other bookmark tagged, the full one refused with tag_limit |
| 35 | WEAK | after-655-prod.txt (no revision in it) | phase4/E/EN2-before.txt (500), phase4/V/journeys-base.txt | #655. 400, row unchanged. The capture records no revision (same standard as row 16). The sibling after-655-version.txt, written the same second, says 88e599eb7, which contains b0574aede. Only `{}` was sent; a body with unknown keys only was not |

## What would lift the two WEAK rows

- Row 4: press Pause and Resume with the writes failing, then one real retry, on the audit member (restore and compare the preferences).
- Row 35: repeat the empty PATCH and record `/api/version` in the same file (audit admin, no row changes).
