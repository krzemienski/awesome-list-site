# c22-m2 member rows C6-MB-041..081 (except 049) on production, real non-admin member (role user)
Revisions driven: 92a86620 (all rows except tag-card/keyboard tail) and 7e12d9c9 (080 tag cards, session check, after the deploy; no member code changed). Widths: 1440 driven for everything; 390 and 820 only where noted. Not every row was driven at all three widths; gaps are stated per row.
Method: agent-browser --session m2, real sign-in form (email+password), /api/auth/user role "user". Session was dropped once at 16:34:34Z by lane m0's sign-out-everywhere; re-signed in, no writes lost. Evidence: e2e-evidence/c22/member/m2/. Writes ledgered in member-ledger.md.
Submission id 190944 "[AUDIT] C22-M submission": created pending, WITHDRAWN (status withdrawn). Never approved. DEVIATION: example.com URL is server-rejected (reserved test domain), so URL was https://awesome.video/c22-m/submission.

| ID | 1440 | 820 | 390 | Verdict | method + evidence |
|---|---|---|---|---|---|
| 041 | yes | - | shot only | PASS@1440 | search (no match / match), status+type filters, sort options, Clear filters; URL ?q&status&type. 390: no overflow (384/390), MB-041-390.png. 820 not driven |
| 042 | partial | - | - | PARTIAL | submitted card shows type/status/url/category/tags; edit-change expand, rejected/superseded states UNVERIFIED (member has none, none creatable without admin) |
| 043 | yes | - | - | PASS@1440 | Withdraw dialog: Keep pending leaves pending; Withdraw -> withdrawn (API+UI); repeat POST -> real 409 "already withdrawn". MB-043-*.png |
| 044 | yes (empty/no-match) | - | - | PARTIAL | no-matches state PASS; pagination, loading, error UNVERIFIED (1 item). Offline see 075 |
| 045 | yes | - | - | PASS@1440 | title/URL/category/subcategory/tags/description edited; draft restored after re-auth |
| 046 | yes | - | - | PASS@1440 | malformed -> "Please enter a valid URL"; http -> "must use HTTPS"; localhost/10.x -> "valid hostname"; github.com/video-dev/hls.js -> "Duplicate URL Detected" (check-url exists:true); example.com -> server "reserved test domain" (MB-046-reserved-1440.png) |
| 047 | yes | - | - | PASS@1440 | draft survives reload (localStorage submit-resource-draft); Cancel -> "Discard your unsaved submission?"; Keep editing keeps; Discard clears draft, goes to /. Cross-tab not driven |
| 048 | yes | - | - | PASS@1440 | real POST /api/resources, "Submission Successful", View your contributions link, item pending in /contributions |
| 050 | yes | - | - | PARTIAL | empty inbox only (no notification exists, in-app enabling gave none); per-kind open / Mark read UNVERIFIED |
| 051 | - | - | - | UNVERIFIED | no unread items to mark; empty state seen only |
| 052 | yes | - | - | PASS@1440 | in-app, Watch next, cadence (native select -> monthly), timezone Europe/Paris saved; read back via API. MB-052-saved-1440.png |
| 053 | yes | - | - | PASS@1440 | Pause 7 days -> pausedUntil +7d, "Paused until 11/13/2026"; Resume now -> null |
| 054 | yes | - | - | PASS@1440 | Unsubscribe all -> both false, message shown; re-enable via Save |
| 055 | yes (success) | - | - | PARTIAL | "Your choices are saved". Server-failure path UNVERIFIED (not forced). Offline save -> "Could not reach the server..." (see 075) |
| 056 | yes | - | - | PARTIAL | /api/digests/preview 200, UI "0 items / No saved content matches"; populated preview and error UNVERIFIED |
| 057 | - | - | - | UNVERIFIED | mail.tm inbox only holds the "New device signed in" mail; no digest email exists (weekly, no send triggered), so the real unsubscribe link could not be exercised |
| SEC | yes | - | - | **FAIL** | Member with UNVERIFIED email: UI Save choices with Email digest ON and PUT /api/notification-preferences emailDigestEnabled:true -> 200, emailOptedInAt set. Server accepts digest opt-in without verified email (digestService.ts only checks email exists). Restored to off |
| 058 | yes | - | - | PASS@1440 | Appearance->/settings/theme, Account->/profile, Security->/profile?tab=security, Bookmarks, Recommendations all open |
| 059 | member only | - | - | PARTIAL | Index/Curated saved as member (homeLayout curated then index). Guest variant not driven |
| 060 | yes | - | - | **FAIL** | /settings: edit learning fields (e.g. select Beginner, unsaved) then click Home layout radio (saves immediately) -> unsaved skill level silently reverts to saved value, no warning. Repro done twice (first run Save then showed old values with "Learning preferences saved" toast after Curated click) |
| 061 | yes | - | - | PASS@1440 | Save learning preferences alone persists skill/topics/formats/time (API read back advanced, +Media Tools, +tool, daily) |
| 062 | yes | - | - | PASS@1440 | Reset dialog: Cancel leaves data; Reset preferences -> preferences:null. Failure path UNVERIFIED |
| 063 | yes | - | - | PARTIAL | "No learning preferences saved" empty state + editor seen; loading/error UNVERIFIED |
| 064 | yes (real writes, no mock) | - | - | PASS@1440 | Geist+Cyan then Editorial+Crimson persisted via PUT /api/user/preferences, survive reload. Conflict/offline retry UNVERIFIED. Note: server theme now {editorial,crimson}, cannot be nulled |
| 065 | yes | - | - | PASS@1440 | all 5 fonts + System default apply (body font-family), localStorage ds-font-override only, no server write (revision unchanged) |
| 066 | yes | - | - | PASS@1440 | /onboarding step 1, chose Intermediate, Continue |
| 067 | yes | - | - | PASS@1440 | zero topics -> "Choose at least one topic"; two topics continue |
| 068 | yes | - | - | PASS@1440 | zero goals -> "Choose at least one goal"; two goals continue |
| 069 | yes | - | - | PASS@1440 | zero formats -> "Choose at least one format"; two formats continue |
| 070 | yes | - | - | PASS@1440 | step 5 save -> "Your learning profile is ready"; stored: intermediate, 2 topics, goals learn-fundamentals+improve-streaming, video+article, onboardingStatus completed. (first run saved "flexible" because my ref click missed; second run saved weekly) |
| 071 | yes | - | - | PASS@1440 | Continue/Back keep choices; browser Back/Forward move steps with choices; reload mid-flow keeps step and choices |
| 072 | yes | - | - | PASS@1440 | revisit completed onboarding reopens at step 5 with saved values; re-completing saves; "Save and browse later" -> / with completed state untouched. Skip on a fresh (non-completed) member not driven, member was already completed |
| 073 | - | - | - | UNVERIFIED | no real load/save failure producible; only offline (see 075) |
| 074 | yes | - | - | PASS@1440 (revoked-key use UNVERIFIED) | created key via /profile?tab=security, secret shown once; Bearer -> /api/public/me 200 (keyName, tier standard, 1000/h), /api/public/resources 200 private,no-store; no key / bad key -> 401; UI "Last used"; Revoke dialog -> REVOKED. Did not re-call after revoke. Docs page not driven |
| 075 | yes | - | yes | PASS | set offline on: member write (Save choices) -> "Could not reach the server. Please check your connection and try again."; nothing changed; back online Save works. Offline client nav to /bookmarks (390) -> "You're offline ... Retry"; Retry loads after reconnect. MB-075-*.png |
| 076 | yes | - | yes | PASS | set media reduced-motion: matchMedia true; 0 running animations, no horizontal overflow on profile, bookmarks, settings, settings/theme, notifications, contributions, recommendations, continue-learning, onboarding, submit at 1440 and 390 |
| 077 | - | - | - | UNVERIFIED | not redone: would need a second browser (chrome-devtools touch emulation) signed in as member; earlier admin-lane touch result stands for shared controls; member-only controls not touch-driven |
| 078 | - | 820 yes | 390 yes | PASS | real Tab x45 on settings, contributions, notifications, submit, onboarding at 820 and 390: 0 stops without visible focus ring (profile, bookmarks, recommendations, continue-learning not walked) |
| 079 | yes | - | - | PASS | real Clerk production sign-in (email+password) as role user; session dropped by sign-out-everywhere and recovered by signing in again; API role "user" |
| 080 | - | - | 390 | PARTIAL | /tag/hls at 390: no overflow, 24 cards, card actions 44x44 (Suggest edit, favorite, bookmark). Real favorite add (favorites=1) and remove (back to 0) PASS; Add bookmark opens "Add Bookmark" dialog (not driven to save, closed with Escape); Suggest edit not driven. 820 not driven |
| 081 | yes | - | - | PASS@1440 | via member fetch: GET /api/user/submissions 200 (withdrawn item); DELETE /api/user/submissions/190944 -> 409 already withdrawn, /999990 -> 404; POST /api/submit {} and partial -> 400 validation_failed; POST /api/recommendations/feedback bad -> 400, valid clicked -> 200 (stored as "helpful"); POST /api/interactions bad -> 400, view -> 201 id 913; GET feedback lists it. Legacy DELETE success path not run (already withdrawn) |

## FAIL repros
1. SEC digest opt-in without verified email: /settings Notifications, Email digest on, Save choices (or PUT /api/notification-preferences {emailDigestEnabled:true,...}) as unverified member -> 200 and emailOptedInAt set. Expected rejection.
2. /settings Home layout radio saves immediately and discards unsaved learning-preference edits: change Skill level (do not Save), click Index/Curated -> skill level snaps back to saved value.

## Ledger state
All writes undone except non-reversible residue: notification timezone now "UTC" (API rejects null), theme server value {editorial,crimson} (was null), emailOptedInAt/emailUnsubscribedAt/inAppOptedInAt timestamps, interaction row 913 and recommendation feedback on resource 190840 (no delete routes). Submission 190944 withdrawn; API key revoked; favorite removed; preferences reset to null.
