# p8-content-member (lane c22-p8)

Format: `| ID | 1440 | 820 | 390 | Verdict (rev <8>) | method + evidence |`. Owner session (agent-browser session p8-content-member), net-zero writes. Evidence: /Users/nick/Desktop/awesome-list-site/e2e-evidence/c22/p8-content-member/. Radix selects driven by focus + Enter + paced ArrowUp/ArrowDown + Enter (rapid key presses are dropped).

| ID | 1440 | 820 | 390 | Verdict (rev 8a45cbe2) | method + evidence |
|---|---|---|---|---|---|
| RM-09 | see earlier | PASS | pending | PASS@820 (00:0xZ) | innerWidth 820, filters panel opened via "Show filters and tools". Typed "libgav1" in "Search by title or URL..." + Search button -> 1 row "libgav1" (heading "Resources (1 of 1)"). RM-09-820.png |
| RM-17 | pending | PASS | pending | PASS@820 | innerWidth 820. Search button click -> 1 row; fill again + Enter key -> 1 row "libgav1", both submit paths work. |
| RM-18 | see earlier | PASS | pending | PASS@820 | innerWidth 820. After search, "Clear filters" button replaces Search; click -> input empty, 25 rows. |
| RM-11 | see earlier | PASS | pending | PASS@820 | innerWidth 820. Status Pending -> 21 rows all PENDING; Rejected -> 25 all REJECTED; Withdrawn -> 25 all WITHDRAWN; Approved -> 25 all APPROVED (`status=approved`); All Status -> request `?page=1&limit=25` with no status param, heading "Resources (25 of 4,300)" (total across statuses vs 4,100 approved). RM-11-820.png |
| RM-12 | see earlier | PASS | pending | PASS@820 | innerWidth 820. Newest first -> request has no sort param (default), first row "libgav1". |
| RM-13 | pending | PASS | pending | PASS@820 | innerWidth 820. Oldest first -> `sort=oldest`, first row "MPEG Standards Documentation". |
| RM-14 | pending | PASS | pending | PASS@820 | innerWidth 820. Title A-Z -> `sort=name-asc`, first "100-4K (BVI-1004K) Test Sequence Dataset", last "A Comprehensive Guide To Develop A Live Video & On-demand Video Streaming App". |
| RM-15 | pending | PASS | pending | PASS@820 | innerWidth 820. Title Z-A -> `sort=name-desc`, first "µStreamer (ustreamer)", last "Your DRM Can Watch You Too: Privacy Implications...". |
| RM-16 | see earlier | PASS | pending | PASS@820 | innerWidth 820. "★ Featured only" aria-pressed=true -> `featured=true`, 8 rows all featured; toggle off -> aria-pressed=false, 25 rows. |
| RM-10 | see earlier | PASS | pending | PASS@820 | innerWidth 820. All 9 categories stepped via keyboard: Community & Events, Encoding & Codecs, General Tools, Infrastructure & Delivery, Intro & Learning, Media Tools, Players & Clients, Protocols & Transport, Standards & Industry each -> 25 rows of only that category (`category=...&status=approved`); back to All Categories -> `?status=approved`, 5 categories mixed. RM-10-820.png |
| RM-39 | PASS (lead re-drive) | PASS | pending | PASS@820 | innerWidth 820. Rows per page combobox: Enter, ArrowDown, Enter -> "50 / page", 50 rows, "Showing 1 - 50 of 4,100 resources", `limit=50`; again -> "100 / page", 100 rows, `limit=100`; ArrowUp x2 restore -> "25 / page", 25 rows. (25 is the default and the restore.) The earlier keyboard failure was un-paced key presses. RM-39-820.png |

## 390 cells (rev 8a45cbe2, 00:12Z; innerWidth 390, doc scrollWidth 384; controls behind "Show filters and tools", each 258x44 at x=43)
| ID | 1440 | 820 | 390 | Verdict (rev 8a45cbe2) | method + evidence |
|---|---|---|---|---|---|
| RM-09 | see earlier | see above | PASS | PASS@390 | "libgav1" in "Search by title or URL..." + Search -> `sort=newest&search=libgav1&status=approved` 200, 1 row. RM-09-390.png |
| RM-17 | pending | see above | PASS | PASS@390 | Search button and Enter key both submit (1 row "libgav1"). |
| RM-18 | see earlier | see above | PASS | PASS@390 | "Clear filters" (258x44, sits at y=941, below the 844 fold under the consent banner, so the first ref click missed = harness; clicked at 390x1400 viewport, width still 390) -> input empty, 25 rows. |
| RM-11 | see earlier | see above | PASS | PASS@390 | Pending 21 all PENDING; Rejected 25 all REJECTED; Withdrawn 25 all WITHDRAWN; All Status -> request with no status param, "Resources (25 of 4,300)"; Approved -> 25 APPROVED, "(25 of 4,100)". RM-11-390.png |
| RM-12 | see earlier | see above | PASS | PASS@390 | Newest first -> no sort param, first "libgav1". |
| RM-13 | pending | see above | PASS | PASS@390 | Oldest first -> `sort=oldest`, first "MPEG Standards Documentation". |
| RM-14 | pending | see above | PASS | PASS@390 | Title A-Z -> `sort=name-asc`, first "100-4K (BVI-1004K) Test Sequence Dataset". |
| RM-15 | pending | see above | PASS | PASS@390 | Title Z-A -> `sort=name-desc`, first "µStreamer (ustreamer)". |
| RM-16 | see earlier | see above | PASS | PASS@390 | Featured only aria-pressed=true -> `featured=true`, 8 rows; off -> aria-pressed=false, 25 rows. (390x1400 viewport to reach the button.) |
| RM-10 | see earlier | see above | PASS | PASS@390 | All 9 categories each -> 25 rows of only that category; All Categories -> 5 categories mixed, `?status=approved`. RM-10-390.png |
| RM-39 | PASS (lead) | see above | PASS | PASS@390 | Rows per page Enter/ArrowDown/Enter -> "50 / page" 50 rows "Showing 1 - 50 of 4,100"; "100 / page" 100 rows; restored "25 / page". Reached via 390x1400 viewport. RM-39-390.png |

## 1440 cells (rev 8a45cbe2, 00:15Z; innerWidth 1440)
| ID | 1440 | 820 | 390 | Verdict (rev 8a45cbe2) | method + evidence |
|---|---|---|---|---|---|
| RM-13 | PASS | see above | see above | PASS@1440,820,390 | Oldest first -> `sort=oldest`, first "MPEG Standards Documentation", last "AVPlayer", 25 rows. |
| RM-14 | PASS | see above | see above | PASS@1440,820,390 | Title A-Z -> `sort=name-asc`, first "100-4K (BVI-1004K) Test Sequence Dataset". |
| RM-15 | PASS | see above | see above | PASS@1440,820,390 | Title Z-A -> `sort=name-desc`, first "µStreamer (ustreamer)", last "Your DRM Can Watch You Too...". RM-15-1440.png |
| RM-17 | PASS | see above | see above | PASS@1440,820,390 | Search button -> `sort=newest&search=libgav1&status=approved` 200, 1 row; Enter key path -> 1 row; Clear filters -> input empty, 25 rows. |
| RM-09/10/11/12/16/18/39 | see earlier | PASS | PASS | PASS@1440,820,390 | 1440 already PASS in earlier lane files; 820 and 390 cells are in the tables above. |

## Account menu (rev 8a45cbe2, 00:17Z)
| ID | 1440 | 820 | 390 | Verdict (rev 8a45cbe2) | method + evidence |
|---|---|---|---|---|---|
| C6-PC-007 | see earlier (PASS@1440) | PASS | PASS | PASS@1440,820,390 (non-admin conditional-Admin absence UNVERIFIED: no member account on prod, sign-up owner-skipped) | Owner/admin account. Button "Admin, account menu" aria-expanded=true opens 7 menuitems: Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out; each 214x44, elementFromPoint hits the item. 820: menu x..y rows 126..399. 390: menu x=151..365, inside viewport, doc scrollWidth 384. Clicked each by snapshot ref and read location: Profile->/profile, Bookmarks->/bookmarks, Notifications->/notifications, Settings->/settings, Theme Settings->/settings/theme, Admin->/admin at both widths. Sign out NOT clicked (rule). PC-007-820.png, PC-007-390.png |

## Collections (owner account, own QA collections 193/194, rev 8a45cbe2, 00:3xZ)
| ID | 1440 | 820 | 390 | Verdict (rev 8a45cbe2) | method + evidence |
|---|---|---|---|---|---|
| C6-MB-017 | PASS | see earlier (PASS@820, PASS@390) | see earlier | PASS@1440 | innerWidth 1440. Owner had 0 collections; created `[AUDIT] C22 p8-content-member-1/-2` (ids 193/194, ledgered). Sidebar "All saved 12" -> 12 bookmark cards, URL no query. Individual collection button -> `?collection=193`, 0 cards, "This collection is empty". Mobile Collection select is n/a at 1440 (sidebar list serves it); driven at 820 too: select All saved (12)/member-1 (0)/member-2 (1) -> `?collection=193` empty state. MB-017-1440.png |
| C6-MB-019 | PASS | PASS | see earlier (PASS@390) | PASS@1440,820 | 1440: positions [193@0,194@1]; first item "Move up" disabled, last item "Move down" disabled; Move member-2 up -> PUT /api/collections/reorder 200, API [194@0,193@1], buttons flip (194 up disabled, 193 down disabled); Move member-2 down -> back to [193@0,194@1]. 820 (innerWidth 820; sidebar list hidden, only the selected collection's 111x44 / 130x44 move buttons show): member-1 up disabled (edge); member-1 down -> [194@0,193@1] and down now disabled (edge); up -> [193@0,194@1]. MB-019-1440.png, MB-019-820.png |
| C6-MB-026 | PASS | PASS | see earlier (PASS@390) | PASS@1440,820 | Bulk bar after ticking "Select AMD Advanced Media Acceleration (AMA) SDK" (bookmark 184847, baseline collectionIds []): "Move" disabled until a destination is chosen. 1440: choose member-2 (Radix Select, focus+Enter+ArrowDown+Enter) -> Move -> POST /api/bookmarks/bulk 200, 184847 collectionIds [194], collection 194 itemCount 1. 820: choose member-1 via Home+Enter -> Move -> collectionIds [194,193], 193 itemCount 1. Restored by deleting both collections: 12 bookmarks all saved/archivedAt null, none with collectionIds, favorites [185551,186357], collections 0. MB-026-1440.png, MB-026-820.png |

## Withdrawal
| ID | 1440 | 820 | 390 | Verdict (rev 8a45cbe2) | method + evidence |
|---|---|---|---|---|---|
| C6-MB-043 | PASS | see earlier (PASS@820, PASS@390) | see earlier | PASS@1440 (409 path: client handling PASS, server path produced by a real stale-tab race, not simulated) | Owner account (non-admin path UNVERIFIED: no member acct). Submitted own pending QA item via /submit (`[AUDIT] C22 p8-content-member-1`, POST /api/resources 201, id 190941, canWithdraw true). /contributions at 1440 (viewport raised to 1440x1400 only to reach the below-fold button; the dialog measured 512 wide, buttons 44 high): Withdraw opens "Withdraw this contribution? “…” will leave the moderation queue but stay in your private timeline as Withdrawn. This can't be undone." with Keep pending / Withdraw. Keep pending -> dialog closes, status still pending, canWithdraw true. Withdraw -> POST /api/user/contributions/resource/190941/withdraw 200, status withdrawn, card shows WITHDRAWN. 409: opened a second tab on the same page before withdrawing; after tab 1 withdrew, tab 2 (stale, button still rendered) Withdraw -> same POST returned 409 and a toast "This contribution has already changed — Its latest moderation state is now shown in your timeline."; the card refreshed to WITHDRAWN and the button disappeared. No raw error text. Cleanup: DELETE /api/admin/resources/190941 200, public GET 404, gone from /api/user/contributions. MB-043-1440.png, MB-043-409-1440.png |
