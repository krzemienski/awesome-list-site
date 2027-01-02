# Proof behind the 37 "LIVE, CONFIRMED" rows of phase4/LEDGER.md (Lane E, 2027-01-02, reading only)

Totals: OK 25, WEAK 5, WRONG 1, author (not judged) 6 = 37.

"Capture" is in phase5/, "before" in phase4/<lane>/ unless a path says otherwise. For all 31 judged rows `git merge-base --is-ancestor <merge> <revision>` answered yes (row 16: revision taken from sibling files, see there).
"summary" = the capture is hand-written prose with results, not raw output or a screenshot. "prod before" = the before was taken on production.

| Row | Verdict | Capture (revision) | Before | Note |
|---|---|---|---|---|
| 1 | OK | release-1-live.txt (9c7f59491) | D/2-3-before-local.txt, D/2-journeys-before-seeded.txt | raw |
| 2 | OK | release-1-live.txt (9c7f59491) | D/2-3-before-local.txt | raw |
| 3 | OK | release-2-623-live.txt + correction (5945f5266) | D/D-3-before-requests.txt | summary; control request shows the recorder worked |
| 4 | author | release-6-live.txt | - | #624 |
| 5 | OK | release-3-625-live.txt (820334d9c) | F/F-7-before.txt | summary, signed out |
| 7 | WEAK | release-6-live.txt (f63ad8934) | C/E12-before.png | Capture asserts the approval date without showing it. The before shows "0 items" and nothing records which recently approved older resource should have been there |
| 8 | author | release-6-live.txt | - | #628 |
| 10 | author | release-6-live.txt | - | #630 |
| 12 | OK | release-5-live.txt (2db9b6473) | F/viewed-after-accept-before-run2.txt | summary; GA only |
| 13 | WEAK | release-7-live.txt (80abd8262) | D/E16-before.txt (another list) | Shows 915 to add against 913 for "base", but does not name the two recovered entries, quote a warning, or say where and at what revision base ran |
| 14 | OK | release-10-live.txt (3187fda63) | F/H4-before.txt | summary; share sheet replaced in the page |
| 15 | author | release-10-live.txt | - | #635 |
| 16 | WEAK | part2-20270102T084558Z-636-backup.txt (none) | D/D-N3-before-3.txt | The capture records no revision. Sibling files of the same run record b83c5fb04, which contains 841a4baf3 |
| 17 | OK | release-6-live.txt (f63ad8934) | A/E3-before.txt | summary |
| 18 | OK | release-4-live.txt (c3450910a) | C/C-N1-before.csv | summary |
| 19 | author | release-8-live.txt | - | #639 |
| 20 | OK | release-6-live.txt (f63ad8934) | F/B2-before.txt | summary |
| 21 | OK | release-5-live.txt (2db9b6473) | C/C-N2-before.png | summary |
| 23 | OK | release-4-live.txt (c3450910a) | D/D-N5-before.txt (prod before) | summary |
| 24 | OK | release-6-live.txt (f63ad8934) | A/E2-before.txt | summary |
| 27 | WEAK | release-8-live.txt (4b984e394) | F/B2-before.txt | Shows the resource read and the search read. The row also claims the related read, which was not failed on production |
| 28 | OK | release-9-live.txt (435b28562) | D/D-N4-before-prod.txt (prod before) | summary |
| 30 | OK | after-650-650.txt (cc6b61f81) | phase5/before-650-650.txt (prod before) | raw |
| 32 | OK | part2-20270102T084558Z-rows.txt (b83c5fb04) | A/H13-before.txt | raw; the second action is answered 409 |
| 35 | author | after-655-prod.txt | - | #655 |
| 38 | WEAK | release-11-live.txt (2c90096f0) | B/H18-before.json | Shows the tag view only. The row also claims the error card, which was not exercised on production |
| 39 | OK | after-659-662-659.txt (558505a2c) | phase5/before-659-662-659-run2.txt (prod before) | raw |
| 40 | WRONG | part2-20270102T084558Z-rows.txt (b83c5fb04); after-660-prod.txt (no revision) | A/H5-before.txt | The bug is Delete being offered. Neither capture shows a Delete control or a topic whose only resources are unpublished; they show the all-status count rising. Count this as live with limited proof |
| 41 | OK | after-661.txt (ce45cfb51) | phase5/before-661.txt (prod before) | raw |
| 42 | OK | after-659-662-662.txt (558505a2c) | phase5/before-659-662-662-run3.txt (prod before) | raw |
| 44 | OK | after-664-run2.txt (baf2bb39b) | phase5/before-664-run2.txt (prod before) | raw |
| 45 | OK | part2-20270102T084558Z-665.txt (b83c5fb04) | F/H24-before-run4.txt | raw |
| 48 | OK | after-670-webkit.txt (83a82dde7) | B/webkit/prod-optional-webkit-1.json (prod before) | raw, WebKit; the before file records no revision |
| 49 | OK | after-671.txt (ce45cfb51) | phase5/before-671.txt (prod before) | raw, Chrome only |
| 50 | OK | after-673-prod.txt (558505a2c) | phase5/before-673-prod.txt (prod before) | raw |
| 51 | OK | after-675.txt (ce45cfb51) | phase5/before-675.txt (prod before) | raw. The report's figures differ: production shows the field at 343 px before the notice (561 after it on the old build, 343 on the new), not 266 px |
| 54 | OK | after-679-webkit.txt (9313812b6) | phase5/before-679-webkit.txt (prod before) | raw, WebKit, Share button only |

Of the 25 OK rows, 11 rest on a summary capture (3, 5, 12, 14, 17, 18, 20, 21, 23, 24, 28). Their observations are specific, but a reader cannot re-check them against raw output.
