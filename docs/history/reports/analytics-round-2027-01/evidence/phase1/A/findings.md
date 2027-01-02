# Lane A: shipped work (read-only)

Anchors: origin/main 30b7b9b3b (#620); production 68bf81287 (#618). "Live" = `git merge-base --is-ancestor <merge sha> 68bf81287`.
The one-line behavior change is the PR title. Runtime = the merge diff touches client/server/shared/migrations/public or package files. Date is the UTC merge date.

Counts (#504-#620 plus PRs below #504 merged since 2026-12-01): {'live': 125, 'merged not live': 1, 'closed': 3, 'runtime': 118, 'docs': 8}
#504-#620: 117 PRs, 114 merged (113 live, #620 not live, docs only), 3 closed unmerged, 0 open, 0 are issues.
Merged below #504 since 12-01: 12 (476, 489, 490, 494, 496-503), all live. #619 (e9088fa4f) is live.
Commits also reached main without a PR (example f257e4368), so the table is not the whole history.

## Open PRs and issues
- Open PRs: none.
- #77 QA cleanup: route live; only rows with no delete path remain. Needs an owner decision, not code.
- #281 backups: scheduler and retention exist (server/jobs/backupScheduler.ts, #614 item 17). Two good days and a production restore drill: not checked.
- #283 logs: crash and SIGTERM handlers exist (server/ops/processHandlers.ts:85-105). The Axiom finish line waits on the owner's token; parked by the owner on 2026-11-13.
- #302: server/routes.ts is 421 lines and logSink re-checks flushAt (server/lib/logSink.ts:143). The 200-object query cap and prune relist were not checked.

## Unmerged branches (product code, tips since 2026-11-28)
- pp/20261209-021020-7a8c/integration-r4 (b9d49edf3, 24 commits, 25 product files; also L7, L7-fixed, integration*, field-2026-12/0,2,4,5): NOT merged. chunk-recovery.ts, hidden-tab-check.ts, SearchZeroState.tsx, serverTiming.ts, crawlerClassifier.ts, resourceSearchFallback.ts are absent from origin/main; events chunk_reload_recovered, server_ms, non_resource_matches do not exist there. Some goals were later solved differently (#579, #581, #594). Owned by the open ProofPunk run.
- field-2026-12/3-phone-onward-rail-hold-until-2026-12-31 (f42488736): not merged; its hold date has passed. A product change, not a bug.
- optional/related-pool-cold-ttfb(-alias) (bf20a3cb8): performance work, not merged (server/services/relatedPool.ts absent).
- analytics/2, /3, /5: squash-merged as #521, #520, #522.
- task/signin-leftovers: #564, replaced by #569. fix/keyboard-focus-after-back, fix/analytics-no-ad-requests: superseded by #594 (focus-after-Back returned in #612).
- cursor/github-import-relink-title-conflict-1dc2: covered by #615/#616 (claims logic in server/github/importMatch.ts planRelinks).
- Not examined: branches older than 2026-11-28, uncommitted changes in worktrees.

## Owner rejected or retired (do not propose again)
- Tests, validation scripts, drift/pixel/perf gates (replit.md:84; CLAUDE.md).
- Hooks, confirmation prompts, other gates (AGENTS.md:28, :37).
- Crons, self-heal, CI monitors (owner memory 2026-11-07). Routine per-publish backup (AGENTS.md:93).
- Home category buttons (docs/ANALYTICS.md:427, retired December 2026).
- Enrichment shared spending limit in production (#601); enrichment runs that stop after ten (docs/PRODUCTION-COMPLETION.md:16).
- Axiom sink: parked (issue #283). cf.awesome.video: ignore.
- Accepted as is (owner, 2026-12-27): Replit's own page views carry the full address (docs/ANALYTICS.md "Replit" section).
- Deliberate, though review comments object: an empty tag list is a person's choice (server/ai/enrichmentSave.ts:129); a whitespace-only note is no note (user-features.ts); keepAliveTimeout 620 s (server/index.ts); import ignores trailing-slash/full-stop formatting (server/github/syncService.ts:140-160).

## Review findings
271 review threads on #530-#620 are unresolved on GitHub (prs-full.jsonl). Most were never marked, so "unresolved" does not mean "unfixed". I read code for about 20; the rest are UNVERIFIED. Raw: prs-full.jsonl (ends in a 502 error page after the last needed page; PRs 49-620 parse), pr-notfixed-sections.txt.

### Suspects that still hold at origin/main (all read in code only)
1. Members: two identical suggested edits sent at once can both be saved. Duplicate check runs before and outside the lock (server/routes/domains/catalog-contributions.ts ~1287-1305; server/lib/submissionGroups.ts:82-100). Expected one 409. From #534.
2. Measurement/privacy: an error event recorded before a consent refusal can upload just after it (#614 "Stays open"; not located in code).
3. Admins: Back across admin sections with a confirm dialog open at 390 can land at the bottom (#594 "Known and left"; not re-run).
4. Members: slow restore after Undo, then scroll, jumps back (#584 body). May be changed by later scroll work; not re-checked.
5. Members: sign-out in one tab leaves another tab's saved contribution searches in its sessionStorage (client/src/hooks/useAuth.ts:24-33, lib/private-search.ts:46). Low. From #596.
6. Admins: bulk approve refuses more than 5000 pending finds (server/routes/domains/ai-jobs.ts:54). Theoretical: the queue was empty (#599).
7. Imported text: stray space before punctuation followed by a quote or bracket (#593 closing comment; 1 of 4,267 entries). Cosmetic.

Checked and NOT holding: #534 limit lock exists; #535 verify despite blockers (catalogDiff.ts:219); #551 report only on approved (ResourceDetail.tsx:981); #568 archive.org refusal (linkChecker.ts); #593 sign-in, drawer focus, ".NET" (on main); #596 legacy ?q= rewritten in a layout effect (Contributions.tsx:437-444); #608 notification states and #605/#607 (#614 items 1, 2, 5); #614 two-finger scroll (#619); #618 list order (titleHolds docstring, importMatch.ts:270+).

## Per-PR table
| PR | Status | Merge SHA | Date | Kind | Change |
|---|---|---|---|---|---|
| 476 | merged, live | 41ccc6151 | 2026-12-01 | docs/tooling | Verify publish inputs and simplify routine releases |
| 489 | merged, live | f02f32e20 | 2026-12-01 | runtime | Reflect saved cookie preferences in other open tabs |
| 490 | merged, live | 16785853e | 2026-12-01 | runtime | Announce unavailable home filter counts instead of loading |
| 494 | merged, live | e245a7819 | 2026-12-01 | runtime | feat(analytics): tag internal QA traffic in Amplitude |
| 496 | merged, live | 31d97842f | 2026-12-01 | runtime | fix(resource): put More like this after the description on phones |
| 497 | merged, live | 3edcb11a1 | 2026-12-01 | runtime | feat(consent): anonymous consent-outcome counter and compact phone banner |
| 498 | merged, live | c741fbedd | 2026-12-01 | runtime | fix(client): survive translator-mutated DOM on route changes |
| 499 | merged, live | 5d6c4670d | 2026-12-01 | runtime | fix(home): show and announce filter results after a chip tap on phones |
| 500 | merged, live | cd807a9a1 | 2026-12-01 | runtime | fix(resource): give removed resources a way back into the catalog |
| 501 | merged, live | c6858d345 | 2026-12-01 | runtime | fix(routes): redirect plural URL shapes and clamp /tag ?page= (A3, A4) |
| 502 | merged, live | c8d5afb4b | 2026-12-01 | runtime | docs: drop retired test/validation references; openapi 503 headers |
| 503 | merged, live | 80d24c71c | 2026-12-01 | runtime | fix(browse): keep public pages usable when site storage is blocked |
| 504 | merged, live | 1d41b4a2a | 2026-12-01 | runtime | feat(analytics): page_type on web vitals, reason on page_not_found, safe detail on site_error |
| 505 | merged, live | 8d0978e30 | 2026-12-01 | runtime | fix(analytics): keep Decline from throwing when site storage is blocked |
| 506 | merged, live | 2f2d3e837 | 2026-12-01 | runtime | fix(deps): move off vite 7.3.7 and cross-spawn 7.0.6 so Replit can publish |
| 507 | merged, live | 9b0f74057 | 2026-12-02 | docs/tooling | docs: add lane rules from the Dec 2026 usage review |
| 508 | merged, live | d0f3dac0f | 2026-12-02 | runtime | fix(resource): give the 410 removed-resource page its own title and kicker |
| 509 | merged, live | fe192fc9f | 2026-12-03 | runtime | fix(auth): say site storage is blocked instead of timing out into a false network card |
| 510 | merged, live | c35fc743f | 2026-12-03 | runtime | docs(resource): say the 410 page has its own head in the not-found comment |
| 511 | merged, live | 6a18f3d3b | 2026-12-03 | runtime | fix(auth): name sign-up on the storage card, show it only while Clerk is not loaded |
| 512 | merged, live | 726c4a593 | 2026-12-03 | runtime | fix(consent): 44px Details target and no layout shift on banner close |
| 513 | merged, live | 772437c4e | 2026-12-03 | runtime | fix(auth): return focus to the rejected field on the Clerk sign-up and sign-in cards |
| 514 | merged, live | 0cd078b40 | 2026-12-03 | runtime | fix(auth): do not start the Clerk runtime when site storage is blocked |
| 515 | merged, live | e149858ae | 2026-12-03 | runtime | fix(researcher): store the orchestrator turns a run actually used |
| 516 | merged, live | cb254cef1 | 2026-12-03 | runtime | fix(consent): keep an Escape dismissal for the rest of the session |
| 517 | merged, live | 305edffdd | 2026-12-03 | runtime | fix(telemetry): attribute dead links reached by in-app navigation to the page that linked them |
| 518 | merged, live | 1d409f82c | 2026-12-03 | runtime | fix(seo): redirect nested category links that use legacy double-hyphen slugs |
| 519 | merged, live | 0d922208b | 2026-12-04 | runtime | fix(perf): resource page LCP is the server paragraph; no font preloads on first paint |
| 520 | merged, live | f1848db51 | 2026-12-04 | runtime | feat(home): link the four largest categories under the home search field — later RETIRED: HomeTopCategories deleted by f257e4368 (2026-12-22) |
| 521 | merged, live | 20e0b4674 | 2026-12-04 | runtime | fix(resource): rank related resources once, on the server — client-side re-sort removal completed by #582 |
| 522 | merged, live | 0093039ad | 2026-12-04 | runtime | feat(search): title matches first, matching category links above results |
| 523 | merged, live | a8865a263 | 2026-12-04 | runtime | fix(perf): defer the Opening resource toast out of the outbound-link tap |
| 524 | merged, live | 2b544a28a | 2026-12-04 | docs/tooling | docs(report): land the December analytics report (evidence archived) |
| 525 | merged, live | c5d46b26a | 2026-12-04 | runtime | perf(bundle): keep zod out of the entry chunk |
| 526 | merged, live | dd773ed6c | 2026-12-04 | runtime | feat(tags): suggest the closest real tag on an unknown tag page |
| 527 | merged, live | f360e05e7 | 2026-12-04 | docs/tooling | docs(report): add run 3 of the December analytics report |
| 528 | merged, live | 8c214f534 | 2026-12-04 | runtime | perf(resource): stop loading zod on the resource and home pages |
| 529 | merged, live | 0b2b943af | 2026-12-09 | docs/tooling | chore: remove the prod-write-guard hook and add agent coordination rules |
| 530 | merged, live | 077998e2c | 2026-12-09 | runtime | refactor: keep zod off tag and category pages; delete the dead write-guard hook; take over silent agents |
| 531 | merged, live | 2ef3419cc | 2026-12-09 | docs/tooling | docs: 30-day review, live verification, gap list and remediation prompt |
| 532 | merged, live | 422edc7d6 | 2026-12-27 | runtime | fix: keep removed tags removed after enrichment |
| 533 | merged, live | 882417efe | 2026-12-27 | runtime | fix: show real account totals on the admin overview |
| 534 | merged, live | 0150318aa | 2026-12-27 | runtime | fix: limit suggested edits to three in seven days |
| 535 | merged, live | ad15637ea | 2026-12-27 | runtime | fix: let exact README matches with a shared title count as represented |
| 536 | merged, live | 0ff2ba07c | 2026-12-27 | runtime | fix: count only undecided contributions in the review digest |
| 537 | merged, live | e163d65f3 | 2026-12-27 | runtime | fix: answer 410 again for removed resource pages |
| 538 | merged, live | 2f7e0b738 | 2026-12-27 | runtime | fix: treat unpublished resources as missing in edit and feedback routes |
| 539 | merged, live | b4aa1012f | 2026-12-27 | runtime | fix: mark only one admin section as open |
| 540 | merged, live | 24dafd04e | 2026-12-27 | runtime | fix: mark AI costs as estimates and end cancelled runs as cancelled |
| 541 | merged, live | 1a10cde7d | 2026-12-27 | runtime | fix: record why a GitHub sync job failed |
| 542 | merged, live | 1054625b9 | 2026-12-27 | runtime | fix: say when AI analysis is unavailable and don't count refused links |
| 543 | merged, live | 766d2b00c | 2026-12-27 | runtime | fix: count only links that end at a different address as redirects |
| 544 | merged, live | 7541d1ee0 | 2026-12-27 | runtime | fix: keep the full account of a research run |
| 545 | merged, live | 47af6b28c | 2026-12-27 | runtime | fix: make the approval queues readable on phones |
| 546 | merged, live | 65d981f64 | 2026-12-27 | runtime | fix: show a refused category on its own field |
| 547 | merged, live | 9400d0ed0 | 2026-12-27 | runtime | fix: four small gaps found while checking the last releases |
| 548 | merged, live | 5cbc485d2 | 2026-12-27 | runtime | fix: open Google and the other providers after a failed sign-in |
| 549 | merged, live | 3fcd57cec | 2026-12-27 | runtime | fix: open the resource when its card image is clicked |
| 550 | merged, live | aa06e1bc6 | 2026-12-27 | runtime | fix: say the connection failed when sign-in cannot reach the service |
| 551 | merged, live | 452a94300 | 2026-12-27 | runtime | fix: offer Report broken link on published resources only |
| 552 | merged, live | f785c7333 | 2026-12-27 | runtime | fix: draw the sidebar focus ring around the visible row |
| 553 | merged, live | bcd1f52f4 | 2026-12-27 | runtime | fix: keep typed search words out of Replit Analytics events |
| 554 | merged, live | 082cef64c | 2026-12-27 | runtime | fix: keep keyboard focus in the list after a link report is handled |
| 555 | merged, live | 417cffe61 | 2026-12-27 | runtime | fix: find rejection reasons in the audit log and drop replaced links from Link Health |
| 556 | merged, live | 3c52b1a89 | 2026-12-27 | runtime | fix: stop the page crashing after the weekly limit notice |
| 557 | merged, live | 68027b928 | 2026-12-27 | runtime | fix: confirm a paid enrichment run and name what admin dialogs act on |
| 558 | merged, live | ada0fdf0e | 2026-12-27 | runtime | fix: name a listed address typed with http and retire the old success card |
| 559 | merged, live | 9771e2024 | 2026-12-27 | runtime | Say in the privacy policy that the page counter records search words |
| 560 | merged, live | 97b4f324b | 2026-12-27 | runtime | fix: export the site's own wording to the GitHub list |
| 561 | merged, live | cd2f73f5f | 2026-12-27 | runtime | fix: keep focus on the page after withdrawing a filtered contribution |
| 562 | merged, live | ac77af9fe | 2026-12-27 | runtime | fix: bookmark focus, closer page suggestions and a removable Kind filter |
| 563 | merged, live | 53159e8ad | 2026-12-27 | runtime | fix: correct contents links for repeated headings in the list export |
| 564 | closed unmerged: replaced by #569 | - | - | - | fix: clearer sign-in messages and steady focus on the sign-in pages |
| 565 | merged, live | c151920fe | 2026-12-27 | runtime | fix: uncut tag rows, a steady disclosure arrow and folded revoked keys |
| 566 | merged, live | 56854db05 | 2026-12-27 | runtime | fix: log no referrer for a missing page reached by Back or Forward |
| 567 | merged, live | 2816dbee3 | 2026-12-27 | runtime | fix: public list filter by real topics, documented 410 and part numbers in tag names |
| 568 | merged, live | e3c8fe262 | 2026-12-27 | runtime | fix: old category addresses with capitals, share card logo and false archive alarms |
| 569 | merged, live | 3fd440884 | 2026-12-27 | runtime | fix: clearer sign-in messages and steady focus on the sign-in pages |
| 570 | merged, live | 3029217a6 | 2026-12-27 | runtime | fix(admin): one name per research outcome and steady focus in run history |
| 571 | merged, live | 03eb359f7 | 2026-12-27 | runtime | fix: Back stays on the site, focus after offline recovery, and three tag names |
| 572 | merged, live | 2ac04ff9b | 2026-12-27 | runtime | fix: toasts give focus back, Share cancel does nothing, whole cover pictures, readable tags |
| 573 | merged, live | d49a5db1e | 2026-12-27 | runtime | fix: close the audit trail of interrupted research runs and three small admin gaps |
| 574 | merged, live | a111b39ec | 2026-12-27 | runtime | fix: home and tag pages no longer jump when their data arrives |
| 575 | merged, live | dc93de050 | 2026-12-28 | runtime | fix: admin topic counts, delete refusals and search words on the privacy page |
| 576 | merged, live | 422708305 | 2026-12-28 | runtime | fix(admin): research notes and jobs table name every outcome the same way |
| 577 | merged, live | ccd37f9be | 2026-12-28 | runtime | fix: everything the full checklist run found |
| 578 | merged, live | 506edf972 | 2026-12-30 | runtime | feat(enrichment): refuse a run that could pass the limit all runs share — limit RETIRED in production by #601 (env removed; code stays dormant) |
| 579 | merged, live | 83fb06bb7 | 2026-12-28 | runtime | Name the column in site error details |
| 580 | merged, live | 2a809deb1 | 2026-12-28 | runtime | Keep single-page SEO wording out of the initial JavaScript |
| 581 | merged, live | b6dfb4dae | 2026-12-28 | runtime | Reload a page once per build after a deploy |
| 582 | merged, live | afb0085c3 | 2026-12-28 | runtime | Link the closest collection from a resource, and order related items only on the server |
| 583 | merged, live | a820b2b18 | 2026-12-28 | runtime | Load the missing-page suggestion code with the missing page |
| 584 | merged, live | 98be837b7 | 2026-12-28 | runtime | fix: what the second full checklist run found |
| 585 | merged, live | 7632df50c | 2026-12-29 | runtime | fix: search, tags, notes and admin messages found by the full check |
| 586 | merged, live | d81b79e67 | 2026-12-29 | runtime | fix: keyboard focus, messages, search typos and admin lists found by the full check |
| 587 | merged, live | ff43bde58 | 2026-12-29 | runtime | fix: messages that stay put, calmer approvals and offline search |
| 588 | merged, live | f56d03bf4 | 2026-12-29 | runtime | fix: approvals focus, messages after dialogs, and offline explanations |
| 589 | merged, live | 7f838a014 | 2026-12-30 | runtime | fix(enrichment): close gaps in the limit all runs share — same shared limit, dormant after #601 |
| 590 | merged, live | 471bb43ba | 2026-12-30 | runtime | fix: keep the place after Cancel, clear messages with reduced motion, offline sign-up |
| 591 | merged, live | ba268c8ae | 2026-12-30 | runtime | fix(listing): return to the same place after a filter and write more video terms in capitals |
| 592 | closed unmerged: main was rewritten without the "wip" commit instead | - | - | - | Revert "wip" |
| 593 | closed unmerged: superseded by #594 | - | - | - | fix: no advertising request, joined words, sign-in and weekly limit messages, focus in menu search and More |
| 594 | merged, live | 32690a525 | 2026-12-31 | runtime | fix: Back keeps its place, everyday search phrases find results, admin More buttons stay on screen |
| 595 | merged, live | 0198afbaf | 2026-12-31 | runtime | fix: show sign-in and submit refusals that were off screen on phones |
| 596 | merged, live | 3b70150ac | 2026-12-31 | runtime | fix(privacy): keep the contributions search out of the page address |
| 597 | merged, live | 6052ddd06 | 2026-12-31 | docs/tooling | docs: December 31 results of the 49 tasks |
| 598 | merged, live | 95d321b67 | 2026-12-31 | runtime | fix(link-health): show the time the next scan will really start |
| 599 | merged, live | 2ae08e593 | 2026-12-31 | runtime | fix(research): approve only the finds that were listed when confirming |
| 600 | merged, live | b4054df64 | 2026-12-31 | runtime | fix(admin): say what really happened when the server is busy, offline or an export fails |
| 601 | merged, live | 14bc4eacc | 2026-12-31 | runtime | feat(enrichment): lift the limit all runs share |
| 602 | merged, live | 5d070ded7 | 2026-12-31 | runtime | fix(github): do not count the list's own formatting as import changes |
| 603 | merged, live | b2d2d1ad6 | 2026-12-31 | runtime | fix(link-health): keep hidden links out of the broken count after a cancelled scan |
| 604 | merged, live | 4fb914425 | 2027-01-01 | runtime | perf(cache): keep every resolved page in the cache by storing it compressed |
| 605 | merged, live | 0f954131f | 2027-01-01 | runtime | fix(consent): start analytics in the other open tabs when it is allowed again |
| 606 | merged, live | cabc4d2b3 | 2027-01-01 | runtime | fix(admin): keep focus and table columns visible in the admin panel |
| 607 | merged, live | 9cf0d2e7d | 2027-01-01 | runtime | fix(search): results first, Retry offline, no phone keyboard, better order for longer searches |
| 608 | merged, live | 521b501a4 | 2027-01-01 | runtime | fix: four small page faults (contact, settings, notifications, about) |
| 609 | merged, live | 4c07be1dd | 2027-01-01 | runtime | fix: tag names, export file names, .NET spacing and micro-sign order |
| 610 | merged, live | 1c5f39361 | 2027-01-01 | runtime | fix(listing): keep the page where it is after removing a filter chip |
| 611 | merged, live | f99ca2e5f | 2027-01-01 | runtime | fix(admin): restore the scroll position on Back between admin tabs |
| 612 | merged, live | 8dc495095 | 2027-01-01 | runtime | fix(a11y): return focus to the used link after Back, also for tags, pages and mouse use |
| 613 | merged, live | 6b0e0fd73 | 2027-01-01 | runtime | fix(advanced): keep the page still while recommendations load |
| 614 | merged, live | 58961195d | 2027-01-01 | runtime | fix: finish the open review findings of #604 to #613 (20 items) |
| 615 | merged, live | 5001522ef | 2027-01-01 | runtime | fix(github): show link path and query changes in the import preview |
| 616 | merged, live | 4557a41af | 2027-01-01 | runtime | fix(github): keep each resource with the list entry that names it |
| 617 | merged, live | 767d00215 | 2027-01-01 | runtime | fix(github): apply held-back renames and keep edits made while an import runs |
| 618 | merged, live | 68bf81287 | 2027-01-01 | runtime | fix(github): keep the notes of a queued import and show them in the sync panel |
| 619 | merged, live | e9088fa4f | 2027-01-01 | runtime | fix(nav): a second finger's scroll also stops the restore after Back |
| 620 | merged, NOT live | 30b7b9b3b | 2027-01-02 | docs/tooling | docs(replit-deploy): cover slow and failed Replit builds and hanging SSH calls |
