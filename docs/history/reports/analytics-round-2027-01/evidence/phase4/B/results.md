# Lane B results (worktree .claude/worktrees/r27-b, base 30b7b9b3b, port 5063)

No commit, branch push or PR yet: the Bug 1 commit command was refused by a permission denial and was not retried.
Bug 1 is on branch fix/r27-b1-initial-js; the H fixes sit uncommitted in the same worktree. Files do not overlap between Bug 1, H18, H26+H25 (both App.tsx) and H27.

| id | grade | result | cause | fix (uncommitted) | evidence |
|---|---|---|---|---|---|
| Bug 1 JS budget | - | fixed locally | unused sidebar tooltip; account menu in the entry | remove tooltip; load account menu on demand. 553,172 raw / 181,525 gz / 153,388 br (was 202,830 / 171,078 gz/br) | b1-menus-run1.json, b1-menus-edges.json, b1-menus-base.json, b1-breadcrumb-menu.json |
| H18 | Low | reproduced in part | Home.tsx kind-count wait also held tag views and the error card for 2 s | skip the wait for both. 2 s wait on the plain page is intended (layout shift). "Skeleton reappears" not reproduced | h-before2/h18.json, h-after/h18.json |
| H26 | Low | reproduced | App.tsx palette boundary keyed on path only; the shell closes the palette on path+query | boundary keyed on path+query | h-before2/h26.json, h-after/h26.json |
| H25 | Low | reproduced only with a later stylesheet failure (removed build): wrong "server isn't responding" card | App.tsx module flag carried from one offline chunk failure to the next | mark the failed error object. Reconnect-with-failing-refetch holding "You're offline" is intended | h-before2/h25b.json, h-after/h25b.json |
| H27 | Low | reproduced; recommend reject (no affected reader: crawlers load each page URL, which is correct) | SEOHead.tsx compares path only | small fix made, drop it if rejected: stale schema removed on page change | h-before/h27.json, h-after/h27.json |

Gates on the worktree: npm run build passes; eslint on touched files is not above base (App 5/5, SEOHead 10/10, Home 0/0; Bug 1 files lower or 0).
Menu matrix was run before the H edits; the menu code did not change after it.
The 1440 signed-in layout shift of 0.0011 is the same on unchanged main.

## Update: committed and open as PRs (this replaces the "no commit" note and the table's "uncommitted" above)
Rebased on main 9d33136f9. Initial JS on that main, no VITE vars: 199,545 gzip / 168,330 br.

| id | grade | PR | head SHA | initial JS gzip | evidence | live check |
|---|---|---|---|---|---|---|
| Bug 1 | - | #653 | def598629 | 181,468 (br 153,326) | b1-menus-*.json, b1-breadcrumb-menu.* | account menu by click and keyboard at 390 and 1440 |
| H18 | Low | #657 | b610528c6 | 199,555 | H18-before.json, H18-after.json | throttle kind counts, open a tag view from another page |
| H26 | Low | #659 | 3aaaa4f51 | 199,562 | H26-before.json, H26-after.json | block the search chunk, open search on ?page=2, Back |
| H25 | Low | #662 | f2a819ca8 | 199,578 | H25-before.json, H25-after.json, H25-after/h25c.json, H25-before-recovery/h25c.json | offline route loads after reconnect |
| H27 | Low | none | - | - | h-before/h27.json, h-after/h27.json | recommend reject; its 3-line change sits uncommitted in the worktree |

Later: #662 now branches onto #659 (merge commit b4ff82918, new head; merge #659 first), driven together in H25-H26-merged/. H27 rejected by the lead and its edit dropped from the worktree. Temporary clones deleted. The lead asked to keep the dev user until #653 is merged, but it had already been deleted when that message arrived; a verifier who needs one has to create it again by the BUILD.md route.

## Item 1: recovery after a release (release-recovery/; driver restarts a real server on a newer build)
Old release = main plus #653, #657, #659, #662. Routes, Back, Forward, a second release, same-address double release: one reload each, no loop (release.json). Loaded palette and account menu keep working. Submit draft survives (run2/).
Fixed: query typed into a still-loading palette was lost. PR #669, head d0142640f, +189 bytes gzip (palette-m/ before, palette-f/ after).
Not fixed, reported: lazy edit form recovers with one reload but the press is lost and scroll returns to top (run2/); #653 account menu pressed before its file loads goes to sign-in after a release (release.json accountMenuNotYetLoaded); home search box text is lost if the palette file fails (release.json homeTextWhenPaletteFails). The last two need a press within seconds of page load.
New dev user <REDACTED> (<REDACTED>), kept for the #653 verifier; delete it and its local rows after #653 merges.

[Detail withheld: a fault that is still open.]

## #653 WebKit/Firefox round
- #653 head d0c8cf701 (pushed, contains #670 head 70eb9dbc9; merge #670 first). Matrix 124/124 in WebKit 27.2, Chrome, Firefox 157; member, badge, sign-out (localhost), icon rail checked. Initial JS 199,595 -> 181,605 gzip, 168,290 -> 153,437 br (vs main 2c90096f0).
- #670: optional chunks never retried in WebKit on production; fixed and driven in three engines.
- Limits: real Safari, real touch, screen reader UNVERIFIED.
- Evidence: phase4/B/webkit/. Local notification rows seeded for the badge check were deleted. Dev user kept until #653 merges.

## Admin items
- H34: real on production (scan #142: 16 archived links described as removed/moved). PR fix/r27-h34-unlisted-links, evidence phase4/B/admin/. Local seed rows and admin role restored.

[Detail withheld: a fault that is still open.]

## T59 / T60 (approvals queue at 320 px): not a fault, no PR
baf2bb39b build, two pending rows from one website (local). At 320, 390, 768 px the table wrapper scrollWidth equals its width (278/278, 348/348, 686/686), nothing ends past it, the group label fits. Screenshots admin/T59-queue-{320,390,768}.png. Local rows deleted, role back to user, server stopped.

[Detail withheld: a fault that is still open.]

[Detail withheld: a fault that is still open.]

## T63 (Edit dialog, chosen subcategory deleted in another tab): NOT REPRODUCED, no PR
main 51d3fb355, local. Delete 200, Save 400, dialog stays, focus on the Subcategory select, message under it. admin/T63.json, admin/T63-after-save.png. Temporary rows removed, role back to user.

## T147 (research note opened offline, then reconnected): NO HARM, no PR
The offline message is role=alert. On reconnect a role=status "Loading research details…" is inserted already holding its text (some screen readers skip that), stays for the load (1.5 s here, delayed on purpose), then the details replace it; focus stays on a button in the dialog. admin/T147-run2.json, admin/T147-{offline,loading,loaded}.png. Speech UNVERIFIED (no screen reader run).

## #653 reduced to the tooltip removal (head 65d964d44, pushed) - onefile/
One-file build (manualChunks) tried and not committed: 15 route pages import the file; dropping only it left Category, Categories and Submit unopenable in WebKit (onefile/onlymenu-onefile-*.json).
Fallback: account menu back as on main. Initial JS main 88e599eb7 610,888/199,611/168,422 -> 602,497/196,959/166,519.
Menu after a dropped connection: 3 engines x 1440/390 x out/in, all items incl. Sign out (fb-*.jsonl). Seven routes in WebKit: same as main (cmp-main-*, cmp-fallback-*).
[Detail withheld: a fault that is still open.]

## First-load gap and web-vitals (branch perf/r27-first-load-deferred, 2799e65fd) - vitals/
Gap = VITE_* analytics values (same 276 modules; code dropped without them). Dummy-value build: 619,699/202,824/171,063 vs production 620,623/203,248/171,518.
web-vitals deferred: 610,993/199,786/168,457; with #653 602,596/197,154/166,538. Same vitals as main in 3 engines; dropped file harmless.
Rejected: moving the Amplitude/PostHog/Mixpanel wrappers out (Submit and resource pages import them: a failed file would block those routes).
