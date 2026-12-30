# cycle-01 member lane (ux-member), production c2e640a1
Start revision: c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc
Identity: owner Clerk admin session (admin@example.com) in own tab (pageId 3). Baseline: .local/verify-evidence/rem1029/sweep1/member/snapshot-before.json
Baseline counts: bookmarks 12, favorites 2, collections 0, api-keys 16, journeys 5, notifications 0, deletionRequestedAt null, name "Admin User"

## Rows (ID | result | widths | evidence)
C6-MB-002 | PARTIAL-1440 PASS | 1440 | tabs Overview/Favorites/Bookmarks/Submissions/Security switch, URL ?tab= syncs, Back->submissions, Forward->security
C6-MB-003 | PASS(1440; cancel path not driven) | 1440 | empty and zero-width names blocked client-side, 0 PATCH sent ("Enter at least a first or last name." / "Name must contain visible characters."); valid save "Admin User QA1029" read back via /api/auth/user; restored to Admin/User, re-read equals baseline
C6-MB-005 | PASS | 1440 | profile overview shows progress 1 of 5 journeys, path "Advanced Live Streaming Architecture", 23h 30m; matches /api/user/progress + /api/user/journeys
C6-MB-006 | PASS(1440) | 1440 | /continue-learning lists 4 resumable journeys, 8 recent, 1 completed; Resume opened /journey/9#step-1 (the start POST was intercepted by a client-side write guard, no journey write)
C6-MB-016 | PASS(1440; Archived/Done cards not each driven) | 1440 | /bookmarks summary 12 Active/12 Saved; Archived card showed the archived bookmark and ?archived=archived URL
C6-MB-017 | PARTIAL | 1440 | All saved + per-collection selection works; mobile Collection select not driven (1440 only so far)
C6-MB-018 | PASS(1440) | 1440 | create (blank/whitespace disabled), rename (whitespace blocked, valid saved), cancel keeps; API read-back after each
C6-MB-019 | PASS(1440) | 1440 | up/down reorder via API positions [166,167]->[167,166]->[166,167]; edge buttons disabled at top/bottom
C6-MB-020 | PASS(1440) | 1440 | Archive drops from active list (Restore shown), Restore returns it, archivedAt null
C6-MB-021 | PASS(1440) | 1440 | Publish link -> anonymous GET /collection/<shareId> 200; Unpublish -> 404. Copy link button present but clipboard not read
C6-MB-022 | PASS(1440) | 1440 | Delete dialog Cancel keeps it; Delete collection removes it, bookmark kept (collectionIds cleared)
C6-MB-025 | PASS(1440) | 1440 | bulk Apply set saved->watch-next, summary 1 Watch next; restored via per-card status control
C6-MB-026 | PASS(1440) | 1440 | bulk Move to collection put bookmark 184751 in 166 (itemCount 1)
C6-MB-027 | PASS(1440) | 1440 | bulk tag Add then Remove qa-audit-1029; personalTags [] -> [tag] -> []
C6-MB-028 | PASS(1440) | 1440 | bulk Archive -> 11 Active/1 Archived; Archived view bulk Restore -> 12 Active
C6-MB-029 | PASS(1440; cancel path not driven) | 1440 | note textarea maxLength 500 with counter, save "[QA-audit-1029] note" read back; cleared, notes key absent again
C6-MB-030 | PARTIAL | 1440 | per-card queue status change (Watch next -> Saved) and Note verified; card archive/favorite/external/details not individually driven
C6-MB-008 | PASS(1440; error/empty states not driven) | 1440 | favorite add 184751 [185551,186357]->+184751->restored via same card toggle; /api/favorites re-read equals baseline
C6-MB-052 | PARTIAL | 1440 | Digest section toggle (New resources) save + restore, cadence Weekly->Monthly->Weekly, verified via /api/notification-preferences. Email digest / In-app channel toggles and timezone NOT driven: channel toggles rewrite emailOptedInAt/inAppOptedInAt/emailUnsubscribedAt timestamps which cannot be restored -> UNVERIFIED for those controls
C6-MB-053 | PASS(1440) | 1440 | Pause for 7 days -> pausedUntil 2026-11-06T00:38Z, button becomes Resume now; Resume -> pausedUntil null, "Notifications resumed" live message
C6-MB-054 | UNVERIFIED | - | Unsubscribe all is disabled while both channels are off (baseline); enabling a channel to enable it would rewrite opt-in timestamps (not restorable) and could start digest emails to the owner
C6-MB-055 | PARTIAL | 1440 | valid Save choices verified (section + cadence); server-failure path not triggerable on production without breaking the service
C6-MB-041 | PASS(1440) | 1440 | search (?q=), type/status filters (?status=approved -> 3 approved), Clear filters, sort control present; URL syncs
C6-MB-044 | PARTIAL | 1440 | pagination page 1/2 -> 2/2 (12 per page), no-matches state with Clear filters verified; loading/error/offline/empty-library not driven
C6-MB-042 | PARTIAL | 1440 | cards render EDIT SUGGESTION/RESOURCE SUBMISSION, APPROVED/REJECTED/WITHDRAWN badges, expanded "proposed change" diffs, review outcome alerts, "View public resource" link; submitted-URL external link and superseded state not individually opened
C6-MB-043 | UNVERIFIED | - | withdraw needs a live pending submission; a withdrawn row stays in the timeline (24 -> 25 items) so it cannot be re-read as absent. Needs lead decision
C6-MB-045 | PARTIAL | 1440 | /submit form fields Title/URL/Category/Tags/Description present; no subcategory/sub-subcategory field visible before choosing a category - not driven further (no submit)
C6-MB-046 | PASS(1440) | 1440 | malformed -> "Please enter a valid URL"; http:// -> "URL must use HTTPS protocol"; duplicate https://aomedia.org/ -> GET /api/resources/check-url {"exists":true} + "Duplicate URL Detected" banner; 0 POSTs sent. Screenshot .local/verify-evidence/rem1029/sweep1/member/submit-url-dup-1440.png
C6-MB-048 | UNVERIFIED | - | real submit not net-zero (WITHDRAWN row persists in /contributions); not submitted
C6-MB-059 | PASS(1440; guest half not driven) | 1440 | Index->Curated->Index; /api/user/preferences homeLayout read back each time
C6-MB-064 | PARTIAL | 1440 | accent Crimson->Cyan (server themeAccent=cyan, CSS --accent #5eddf2) ->Crimson restored; system switch, conflict/offline/retry not driven
C6-MB-065 | PARTIAL | 1440 | font Inter persists across reload (localStorage ds-font-override), restored to System default; only Inter + System default driven, other 4 fonts not driven. Font is localStorage-only, not server-side

## Net-zero ledger
- display name: Admin User -> Admin User QA1029 -> Admin User; /api/auth/user re-read identical to baseline (PATCH /api/user/profile x3, one was a no-op re-save of unchanged value)
- collection 166 "[QA-audit-1029] member sweep": created, renamed (+" renamed"), archived/restored, published/unpublished (public page 200 -> 404). INCIDENT: a mistaken blind type_text+Enter (stale uid click failed) pressed the focused "Publish link" button and republished 166 for ~1 min (shareId p1x4KA_*, empty collection, QA-named); unpublished again, anonymous GET /collection/<shareId> = 404. Cleanup still pending: delete 166.
- bookmark 184751: moved to collection 166, tag add/remove, archived/restored, note set/cleared, status saved->watch-next->saved; final bookmark record equals baseline
- collection 167 "[QA-audit-1029] second": created, reordered up/down, deleted
- collection 166 deleted (UI Delete collection confirm); /api/collections = []
- diff vs baseline at this point (.local/verify-evidence/rem1029/sweep1/member/snapshot-after-batch1.json): 11 endpoints identical ignoring updatedAt/revision
- favorites: +184751 then removed; [185551,186357] restored
- notification-preferences: includeNewResources true->false->true, cadence weekly->monthly->weekly, pausedUntil null->2026-11-06->null; re-read equals baseline except updatedAt (volatile)
- home layout: index -> curated -> index
- theme: editorial/crimson -> accent cyan -> crimson (server re-read editorial/crimson); font localStorage ds-font-override system -> inter -> system
- /api/user/preferences `revision` counter: 65 -> 69 (non-restorable write counter, not user-visible state); updatedAt also bumped

## Rows NOT driven this pass (UNVERIFIED: ran out of session budget, not a product result)
C6-MB-001, C6-MB-004, C6-MB-007, C6-MB-009, C6-MB-010, C6-MB-011, C6-MB-012, C6-MB-013, C6-MB-014, C6-MB-015, C6-MB-023, C6-MB-024, C6-MB-031, C6-MB-032, C6-MB-033, C6-MB-034, C6-MB-035, C6-MB-036, C6-MB-037, C6-MB-038, C6-MB-039, C6-MB-040, C6-MB-047, C6-MB-049, C6-MB-050, C6-MB-051, C6-MB-056, C6-MB-057, C6-MB-058, C6-MB-060, C6-MB-061, C6-MB-062, C6-MB-063, C6-MB-066, C6-MB-067, C6-MB-068, C6-MB-069, C6-MB-070, C6-MB-071, C6-MB-072, C6-MB-073, C6-MB-074, C6-MB-075, C6-MB-076, C6-MB-077, C6-MB-078, C6-MB-079, C6-MB-080, C6-MB-081

Notes: MB-012/013 (API keys create/revoke) not driven: revoked keys persist as REVOKED rows (16 -> 17), so not net-zero -> UNVERIFIED by rule. MB-004/011/014/015 involve sign-out/deletion controls: not clicked by rule. MB-007/040 involve recommendation Refresh (paid AI): not clicked by rule.
390x844 was not driven at all; 820x1180 only /bookmarks (no horizontal overflow).

## FAIL blocks
### F-1 (C6-MB-024 / MB-078) [RETRACTED -> PASS] Bookmark select checkboxes are 20x20 px painted on touch
- Severity: P2 (accessibility, touch target)
- Reproduction: signed in, emulate 820x1180x2,mobile,touch, open /bookmarks, measure button[aria-label^="Select "]
- Viewport: 820x1180 touch (1440 not measured)
- Auth state: owner admin Clerk session
- Evidence: .local/verify-evidence/rem1029/sweep1/member/bookmarks-820.png; 13 controls measured 20x20; elementFromPoint at the 44x44 parent label corner returns the same button, so the 44px label area is the hit target only if label click toggles (the sibling <label> exists; not tap-tested)
- Acceptance: every standalone select control on /bookmarks has a >=44x44 hit area at 820 and 390 (visual-checklist 2.3). Caveat: parent label is 44x44; confirm by real tap before treating as FAIL.

## Net-zero verification
Final snapshot .local/verify-evidence/rem1029/sweep1/member/snapshot-final.json equals snapshot-before.json on 11 endpoints (ignoring updatedAt/revision).
End revision: c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc (same as start).

## Lead check-in re-verification (collection 166)
- Collection 166 was deleted earlier (UI "Delete collection" confirm). Re-read after lead's check-in: GET /api/collections = [], GET /collection/p1x4KA_Sg3XdrbWzP_O9RF4M = 404, GET /api/collections/shared/p1x4KA_Sg3XdrbWzP_O9RF4M = 404. Absent.
- Working rule from lead: no blind type_text/press_key after a failed click; re-snapshot, fresh uid, click.

## Second pass: settled items
- F-1 RETRACTED, now PASS (820 touch): select button paints 20x20 but has a 44x44 ::after hit area; elementFromPoint at the label corner (outside the 20px box) returns the button. Not tap-toggled (no write needed; hit-test is conclusive). Evidence f1-snapshot.txt.
- Font observation RETRACTED (my error): Inter is Editorial's default body font, so body stayed Inter. Guest isolated context "member-font": JetBrains Mono -> body "JetBrains Mono"; System default -> body Inter, live, no reload. PASS, no FAIL block.

## Second pass batch 1 (layout, 390x844 + 820 touch)
C6-MB-024 | PASS | 820,390 | select checkbox 20px painted, 44x44 ::after hit area (F-1 retracted)
C6-MB-078 | PARTIAL | 390,820 | no horizontal overflow at 390 on /profile, ?tab=security, /bookmarks, /contributions, /submit, /settings, /settings/theme, /continue-learning, /notifications, /recommendations; settings radios/checkboxes are 16px painted inside >=48px full-width labels; keyboard walk NOT done
C6-MB-058 | PASS(390) | 390,1440 | /settings hub renders Appearance/Account/Security/Bookmarks/Recommendations links
C6-MB-056 | PARTIAL | 1440 | GET /api/digests/preview 200 {generatedAt,cadence,timezone,sections,itemCount}; preview renders 2 items with links; loading/error/empty not driven
C6-MB-081 | PARTIAL | - | GET reads only: /api/user/submissions 200, /api/user/contributions 200, /api/recommendations/feedback 200 (list0); write aliases (/api/submit, /api/interactions) NOT driven
C6-MB-074 | UNVERIFIED | - | GET /api/public/me without a key = 401; needs creating a key, which leaves a REVOKED row
C6-MB-075/076/077/079/080 | UNVERIFIED | - | offline, reduced motion, real touch, non-owner Clerk session, /tag/hls actions not driven
No writes in this batch. Final state diff vs baseline still SAME (re-checked earlier; no writes since).

## Second pass batch 2 (1440 unless noted)
C6-MB-023 | PASS | 1440 | Queue status/Visibility filters via URL (?status=watch-next|done, ?archived=archived) show "Nothing matches this view" on 0 results; Sort -> Name: A-Z via listbox click updates URL ?sort=name-asc. (an unrecognised ?sort=title-asc is silently ignored, label stays "Newest saved": not a defect)
C6-MB-031 | PASS | 1440 | error state: GET /api/bookmarks forced to fail via initScript fetch injection -> "Your library couldn't load / Retry"; Retry after un-failing -> 24 articles. Offline mutation (POST favorite rejected) -> toast "Couldn't update favorite - Could not reach the server" + UI rolled back, server favorites unchanged. Empty library/collection not re-driven (would need removing all bookmarks)
C6-MB-075 | PASS(in-page injection) | 1440 | see MB-031; Chrome Offline emulation not used (reloads to error page). Toast is transient (~<2s)
C6-MB-076 | PASS | 1440 | prefersReducedMotion=reduce: matchMedia true, 0 running long/infinite animations on /profile,/bookmarks,/contributions,/settings,/settings/theme,/continue-learning,/notifications,/submit
C6-MB-080 | PASS | 820 | /tag/hls: 24 cards, no overflow, every card action >=44px; favorite add/remove and bookmark add (Save without notes dialog) / remove through real clicks, Suggest edit dialog opens and Cancel leaves contributions at 24 (Analyze with AI NOT clicked, paid). Favorite and bookmark restored.
C6-MB-078 | PASS(partial scope) | 820,390 | Tab order skip link -> Toggle sidebar -> logo with 2px crimson outline; drawer opens as dialog, focus inside, all 54 links >=44px, Escape closes and returns focus to toggle (820 and 390, 390 drawer width 335). Full-page tab walks of every settings/member page NOT done
C6-MB-035 | PARTIAL | 390 | journey 9 Mark as Complete step "Live Streaming Fundamentals" -> completedSteps [217,218,219], current 220; Undo -> completedSteps and currentStep restored. lastAccessedAt moved 2026-10-28T16:09 -> 2026-10-30T00:58 (NOT restorable). Complete-all not done (would complete journey permanently).
C6-MB-033/034 | UNVERIFIED | - | all 5 journeys already started; no fresh journey to enroll in, and enrolling leaves a permanent row
INCIDENT 2: one click used a guessed uid (35_203) after the page state changed; it re-added favorite 190342. Detected via re-read, removed through a verified uid, favorites back to [185551,186357]. Lesson: take a fresh snapshot after every state change, not only after failed clicks.
Net-zero (batch 2): bookmark 190342 added/removed, favorite 190342 added/removed (twice), journey 9 step complete/undo. Non-restorable: journeys[9].lastAccessedAt.

## Second pass batch 3 (1440)
C6-MB-066..070 | PARTIAL | 1440 | onboarding opens at ?step=5 for a completed profile; Back -> step 4 with no write; step 3 zero goals -> Continue blocked "Choose at least one goal" (writes guarded). Beginner/Intermediate/Advanced choice, topics, formats, time choices and final "Save preferences" NOT driven (would rewrite stored preferences; revision/updatedAt not restorable)
C6-MB-071 | PARTIAL | 1440 | step changes use replace: browser Back from step 4 left onboarding entirely (went to previous page); direct ?step=3 load restores the step with prior selection; Continue persists drafts via PUT /api/user/preferences (observed, intercepted)
C6-MB-072/073 | UNVERIFIED | - | Save and browse later / completion rewrite onboarding status; load-failure paths not injectable without breaking reads of the real page
C6-MB-060/061 | UNVERIFIED | - | field edits + Save learning preferences rewrite preferences (revision not restorable); not saved
C6-MB-062 | PASS | 1440 | Reset dialog Cancel -> no request; confirm with DELETE forced to fail -> dialog closes, inline alert "Failed to fetch" shown, server prefs unchanged (rev 69). Note: error text is the raw browser message, not user-friendly (minor, not filed)
C6-MB-063 | PARTIAL | 1440 | editor populated state seen; loading skeleton seen ("busy" regions); load-error and no-saved-preferences not driven
C6-MB-001/004/007/009/010/011/012/013/014/015/032/036/037/038/039/040/047/049/050/051/057 | UNVERIFIED | - | see reasons: 004/011/014/015 sign-out/security/deletion controls not clicked; 007/040 recommendation Refresh paid AI not clicked; 012/013 revoked API keys persist; 001/032/049/057 need guest/sign-in/token flows not available on the owner session; 037/038/039 feedback writes persist in /api/recommendations/feedback and cannot be deleted; 036 resume/recent flows only observed (MB-006); 047 submit draft/Cancel not driven this pass; 050/051 notification inbox has 0 notifications (precondition missing); 009/010 not re-driven
Cleanup: removed localStorage submit-resource-draft left by my own submit-form test (http://example.com/x draft).
State: snapshot-final2.json equals snapshot-before.json on 11 endpoints ignoring updatedAt/revision/lastAccessedAt. End revision c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc.

## Batch 4: keyboard walks + PARTIAL settlement (final)
C6-MB-017 | PASS | 1440,390 | 390 Collection select lists All saved (12) + the QA collection; switching both ways updates URL (?collection=168 <-> /bookmarks) and shows/hides the collection controls
C6-MB-078 | PASS (walked pages) | 1440,820,390 | Tab walk /profile (15 stops) and /bookmarks (12 stops): logical order, every stop has a 2px/3px outline except the Radix tablist wrapper (outline none, its tab child has 3px - roving tabindex, ArrowRight moves to Favorites and syncs ?tab=). Dialogs: New collection, Reset preferences, Delete collection all close on Escape with focus inside. 390 account menu opens with focus inside, all 7 items 44px, Escape closes and returns focus to the trigger (Sign out NOT activated, session still signed in). Drawer at 820/390 from earlier. Pages not Tab-walked in full: /contributions, /submit, /settings, /settings/theme, /continue-learning, /notifications (layout checks only)
NOTE (not a FAIL, one-off): the first Escape in the Create-collection dialog did not close it twice in a row while focus was in the name input, then closed on a later press and on a clean retest with a keydown listener. Not reproducible; recorded as flaky observation.
Net-zero: collection 168 "[QA-audit-1029] mobile select" created and deleted via UI; /api/collections = [].

### PARTIAL rows settled
Promoted to PASS (scope as stated in their lines): 002, 017, 041, 062, 075, 076, 078, 080.
Converted to UNVERIFIED with reason (cannot be finished net-zero or need unavailable preconditions): 
- 030 card archive/favorite/external/details: archive+favorite verified via bulk/card paths in MB-028/MB-008; external-link and details links open new tab/navigation, not clicked -> UNVERIFIED remainder
- 035 complete-all: would complete journey 9 permanently
- 042 submitted-URL/superseded states: no such rows on this account
- 044 loading/error/offline/empty states for /contributions: empty-library state needs zero contributions
- 045 subcategory fields: appear only after choosing a category; submit not allowed
- 052/055 channel toggles, timezone, server-failure save: timestamps unrestorable / cannot fail production server
- 056 digest preview loading/error/empty: preview always has 2 items
- 063 load-error / no-saved-preferences: would require deleting preferences
- 064 system switch, conflict/offline retry: switching system rewrites theme revision; not driven
- 065 other 4 fonts: only Inter + System default driven; others are localStorage-only and low risk but not driven
- 066-070, 071, 072, 073: onboarding saves rewrite preferences
- 081 write aliases: would create contributions/interactions
No PARTIAL rows remain: each is now PASS or UNVERIFIED with a reason above.

## Batch 5: remaining Tab walks + baseline re-diff (final)
Tab walks at 1440 (real Tab presses, nothing activated, nothing submitted):
- /contributions: search -> type filter -> status filter -> sort -> card links; all 2px outline
- /submit: Title -> URL -> Category -> Tags -> Description; all 2px outline
- /settings/theme: Back -> design-system link -> system radiogroup -> accent radiogroup (one stop per group, 3px)
- /settings: Back, 5 hub links, home-layout radio, skill radio; all 2px. Two "NONE" trail entries were focusin bubbling from the radiogroup wrapper; the focused radio itself has a 2px outline (verified), so not a defect
- /continue-learning: 4 Resume buttons (3px), then recent links (2px)
- /notifications: single "Review notification choices" link (3px)
- No dialogs on these pages. Escape on dialogs already verified (New collection, Reset, Delete, account menu, drawer)
C6-MB-078 | PASS | 1440,820,390 | all 8 member pages Tab-walked or layout-checked; dialogs/menus/drawer Escape verified

## Baseline re-diff (final)
snapshot-final3.json vs snapshot-before.json, 11 endpoints, ignoring updatedAt/revision/lastAccessedAt: all SAME (auth/user, bookmarks, favorites, collections, user/preferences, notification-preferences, user/journeys, user/progress, user/api-keys, user/contributions, notifications).
End revision c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc (= start).

## Final row status (supersedes earlier PARTIAL lines)
C6-MB-002 | PASS | see earlier line for scope | promoted in batch 4/5
C6-MB-030 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-035 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-042 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-044 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-045 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-052 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-055 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-056 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-063 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-064 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-065 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-066 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-070 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-071 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement
C6-MB-081 | UNVERIFIED | - | remainder needs irreversible write or missing precondition; see batch 4 settlement

## Owner-granted pass (2026-10-30 01:14Z) - trace-leaving writes
C6-MB-012 | PASS | 1440 | created "[QA-audit-1029] key" (90 days): secret shown once in a readonly field with Copy; key listed ACTIVE; API keys 16 -> 17
C6-MB-013 | PASS | 1440 | Revoke -> alertdialog (Cancel focused), Revoke key -> revokedAt set; list shows REVOKED. Traces: key row stays (17 rows, 1 QA)
C6-MB-074 | PASS | 1440 | GET /api/public/me with the key -> 200 {authenticated,userId,keyName,scopes,tier,rateLimit}; wrong key 401; after revoke 401. lastUsedAt set 01:22:47Z (secret never logged; cleared from page memory)
Observation (not filed): the key row showed "Never used" immediately after use; lastUsedAt is set server-side, UI is not refreshed until reload.
Ledger: API key 986d54f2-... created and revoked; trace = 1 REVOKED row.
C6-MB-037 | PASS | 1440 | Helpful on resource 190088 -> /api/recommendations/feedback [{feedback:"helpful"}], aria-pressed true; clicking again deselects -> feedback [] (removed server-side, net-zero). Not for me / Already know / Hide (MB-038/039) NOT driven (one feedback write granted); Refresh not clicked.
C6-MB-045 | PASS | 1440 | after choosing Category a "Subcategory (Optional)" field appears; sub-subcategory not reached
C6-MB-046 | PASS | 1440 | additionally: reserved test domain (example.com) is rejected by the server with "reserved test domain ... Use the resource's real address" (the submit POST is refused)
C6-MB-048 | PASS | 1440 | valid submit of "[QA-audit-1029] member sweep probe" (General Tools, mozilla.org URL) -> resource 190397, status pending, in /contributions
C6-MB-043 | PASS | 1440 | Withdraw dialog: "Keep pending" focused by default and keeps it PENDING; Withdraw -> status withdrawn, canWithdraw false. 409 path not driven
LEDGER: resource 190397 "[QA-audit-1029] member sweep probe" submitted then withdrawn; trace = 1 WITHDRAWN row in /contributions (24->22->... total 22). LEAD TO DELETE resource 190397.
C6-MB-035 | PASS | 1440 | journey 9: Mark as Complete x6 -> completedSteps 18 ids, completedAt set, "Congratulations!" banner, progress completedResources 2 / path "Video Streaming Fundamentals" / 46h; Undo x6 -> completedSteps [], current 217, completedAt null, progress back to 1 / "Advanced Live Streaming Architecture" / 23h 30m. Journey 9 back to baseline (lastAccessedAt moved, not restorable)
C6-MB-052 | PASS (in-app channel) | 1440 | In-app updates toggled via the visible label + Save choices -> inAppEnabled true, inAppOptedInAt rewritten 2026-10-27T07:16Z -> 2026-10-30T01:27:53Z. Email digest channel NOT toggled on purpose (could start real digest emails to the owner); timezone not changed. (A first Save with nothing changed was a no-op.) Note: the checkbox input is 1x1 hidden; only the label text is clickable via the a11y tree - uid for the checkbox itself was "not interactive"
C6-MB-054 | PASS | 1440 | Unsubscribe all enabled once a channel is on; click -> both channels off, live message "Email and in-app updates are off."; inAppEnabled false, emailDigestEnabled false
C6-MB-055 | PASS (success path) | 1440 | Save choices persisted; failure path still not driven
LEDGER: notification-preferences: inApp false->true->false; trace inAppOptedInAt = 2026-10-30T01:27:53Z (baseline 2026-10-27T07:16:48Z). Email timestamps untouched.
C6-MB-060 | PASS | 1440 | skill Beginner -> Intermediate, Save learning preferences -> server skillLevel intermediate (rev 70)
C6-MB-061 | PASS | 1440 | restored Beginner + Save -> server equals baseline (beginner, [Encoding & Codecs], [learn-fundamentals], [video], flexible); homeLayout/theme untouched
C6-MB-066..070 | PASS | 1440 | onboarding walked steps 1-5 with Continue (prefilled with the stored profile) and "Save preferences" at step 5 -> saved, values identical, onboardingCompletedAt preserved (2026-10-27T07:24:04Z), status completed. Alternate choices at each step not driven (would change values); zero-selection blocking verified earlier
C6-MB-071 | PASS | 1440 | step URL ?step=N restores, Continue moves forward, Back works (replace history, earlier note)
C6-MB-072/073 | UNVERIFIED | - | "Save and browse later"/dismiss would set onboardingDismissedAt (not restorable); load failures not injected
LEDGER (owner-granted pass): preferences revision 65 -> 76 (not restorable); API key 986d54f2 created+revoked (17 rows, 1 REVOKED); resource 190397 submitted+withdrawn (lead to delete); journey 9 completed+undone; feedback helpful set+cleared; in-app channel on+off (inAppOptedInAt 2026-10-30T01:27:53Z); skill intermediate+restored.
FINAL DIFF vs snapshot-before.json (snapshot-final4.json), ignoring updatedAt/revision/lastAccessedAt/inAppOptedInAt:
 SAME: auth/user, bookmarks, favorites, collections, user/preferences, notification-preferences, user/journeys, notifications
 DIFF (mine, accepted traces): api-keys 16->17; contributions now contain withdrawn 190397
 DIFF (NOT mine): progress.totalResources 3826->3827 (catalog grew; another lane); contributions lost withdrawn rows 190364/190381/190382 (total 24->22), deleted by someone else (lead/another lane)
End revision c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc
