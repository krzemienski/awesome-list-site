# C22-M member ledger (lead-created; one line per real write on the test member account)

| time (UTC) | lane | row | action | undone how/when |
|---|---|---|---|---|
| 2026-11-06T16:37Z | c22-m2 | C6-MB-048 | POST /api/resources: submitted resource id 190944 "[AUDIT] C22-M submission" (pending) at URL https://awesome.video/c22-m/submission (example.com is server-rejected as reserved) | pending: withdraw via C6-MB-043 |
| 2026-11-06T16:38Z | c22-m2 | C6-MB-043 | withdrew resource 190944 via UI Withdraw dialog (Keep pending verified first); repeat POST withdraw -> real 409 | UNDONE (status withdrawn; stays in private timeline; never approved) |
| 2026-11-06T16:40Z | c22-m2 | C6-MB-052/SEC | PUT /api/notification-preferences emailDigestEnabled=true (unverified email) accepted 200, emailOptedInAt set; timezone America/New_York | restore all defaults at end of notification rows (pending) |
| 16:37Z | m1 | C6-MB-003 | Display name changed from (empty first/last; shown as awesome-c22-member-ddcc8a) to "[AUDIT] C22-M Tester" | 16:41Z first name restored to "awesome-c22-member-ddcc8a"; the last name "C22-M Tester" CANNOT be cleared (blank last name is ignored by PATCH, see FAIL C6-MB-003) so name now reads "awesome-c22-member-ddcc8a C22-M Tester" - residue left on the member account |
| 2026-11-06T16:43Z | c22-m2 | C6-MB-052..056 | UI saves: in-app on, watch-next off, cadence monthly/tz Europe/Paris, pause 7d/resume, unsubscribe all, re-enable | UNDONE via PUT to defaults (email/in-app off, weekly, tz now "UTC" because the API rejects timezone null (400 validation_failed, original was null), sections on, not paused); emailOptedInAt/emailUnsubscribedAt/inAppOptedInAt timestamps remain set (cannot be cleared) |
| 16:42Z | m1 | C6-MB-033 | Started journey 10 "DRM & Content Protection" (user_journeys id 87) via POST /api/journeys/10/start | pending: undo needed after 035 (see below) |
| 16:28Z | m0 | step1 | Backend API (DEV Clerk instance) created user_3Lk04f1L1Qerzak3woKqLLCzu6n; useless on prod | 16:3xZ DELETEd via SSH ({"deleted":true}) |
| 16:31Z | m0 | step1 | mail.tm inbox awesome-c22-member-ddcc8a@fldubai.com created (201) | external; not removed |
| 16:32Z | m0 | step1 | Real sign-up form created prod member user_3Lk0O4nWTo2VnwbqvnFWyoCDyPo (no verification step) | shared test member; stays |
| 16:34Z | m0 | C6-MB-004 | Sign out, sign in, Sign out on every device (confirmed) | session only; signed in again |
| 16:35Z | m0 | C6-MB-001 | Guest-saved 190924/190896/190895 then merged on sign-in (3 POST /api/bookmarks) | 16:36Z DELETE x3, library 0 |
| 16:38Z | m0 | C6-MB-032 | Seeded guest localStorage with 50 ids; sign-in merged 50 bookmarks | 16:40Z DELETE x50, library 0 |
| 16:41Z | m0 | C6-MB-014/015 | Requested deletion (deletionRequestedAt set), then withdrew | UNDONE 16:41Z (deletionRequestedAt null) |
| 2026-11-06T16:44Z | c22-m2 | C6-MB-066..070 | Onboarding completed through UI: PUT /api/user/preferences (intermediate, topics Community&Events+Encoding&Codecs, goals fundamentals+streaming, formats videos+articles, time weekly session) | undo via Reset learning preferences in /settings (DELETE) at C6-MB-062 |
| 2026-11-06T16:45Z | c22-m2 | C6-MB-060..062 | learning prefs edited+saved (advanced, +Media Tools, +tools, daily), homeLayout curated->index, then Reset preferences confirmed | UNDONE: DELETE via Reset, member back to preferences:null, homeLayout index |
| 2026-11-06T16:46Z | c22-m2 | C6-MB-064 | theme account write via /settings/theme: Geist+Cyan then Editorial+Crimson (PUT /api/user/preferences theme) | RESTORED visually to defaults; server theme is now {editorial,crimson} instead of null (Reset preferences does not need to be re-run; null cannot be re-set from UI) |
| 16:47Z | m1 | C6-MB-034 | Started journey 6 "Video Streaming Fundamentals" from detail page | NOT UNDONE: no un-enrol/reset control exists in UI; journeys 10 (0/6, steps all marked then undone via UI) and 6 remain enrolled |
| 16:47Z | c22-m2 | C6-MB-074 | created API key "[AUDIT] C22-M key" (id b7240e48-b069-4b96-a601-bf64ca33dfc0) via /profile?tab=security, used on GET /api/public/me (200) and /api/public/resources (200), then Revoke | UNDONE: revoked via UI Revoke key dialog |
| 16:47Z | c22-m2 | C6-MB-081 | POST /api/recommendations/feedback {resourceId 190840, clicked} -> stored as 'helpful'; POST /api/interactions {190840, view} -> interaction id 913 (append-only) | NOT UNDONE: no delete route exists for either (interaction row 913 and feedback row on resource 190840 stay on the member account; harmless) |
| 16:47Z | m1 | C6-MB-008 setup | Favorited resources 185180 ("A Brief History of Video Coding") and 184940 ("Ant Media Server Tutorials") via category-page heart buttons | pending (undone in the 008 row) |
| 16:48Z | m1 | C6-MB-009 setup | Bookmarked 184940 with note "[AUDIT] C22-M note one" via Add Bookmark dialog (POST /api/bookmarks/184940) | pending |
| 16:44Z | m0 | C6-MB-001/004/014/015 @390 | 2-item guest merge (toast), wrong-password sign-in, deletion request+withdraw | bookmarks DELETEd 16:45Z; deletion withdrawn |
| 16:46Z | m0 | C6-MB-032 @390 | Seeded 50 guest ids, signed in, merged 50 bookmarks (190848-190896, 190924) | 16:5xZ DELETE x50; m1's 184940 left untouched |
| 16:51Z | m1 | C6-MB-008 | Added/removed favorites 185180 + 184940 several times (incl. offline failure) | 16:53Z all removed, favorites=0 |
| 16:53Z | c22-m2 | C6-MB-080 | favorited MediaMTX card on /tag/hls (POST favorites), clicked Add bookmark (opened Add Bookmark dialog, closed with Escape, nothing saved) | UNDONE: favorite removed via card button; favorites=[]; the one bookmark present (Ant Media, id 184940) is not mine |
| 16:54Z | m1 | C6-MB-012 | Created API key "[AUDIT] C22-M key m1" (prefix av_0488f, 90-day expiry); called GET /api/public/me with it once (200) | pending: revoke in 013 |
| 16:57Z | m1 | C6-MB-013 | Revoked keys "[AUDIT] C22-M key m1" (av_0488f..., then 401 on /api/public/me) and "[AUDIT] C22-M key m1b" (30-day) | 16:57Z both REVOKED; revoked rows remain in list (no delete) |
| 16:58Z | m1 | C6-MB-016 setup | Bookmarked 5 more resources (intro-learning category) w/o notes; library = 6 bookmarks | removed in 030 cleanup |
| 16:58Z | m1 | C6-MB-018 | Created collections 195 "[AUDIT] C22-M Alpha" and 196 "DISCARD" (196 was my mis-click on Create instead of Cancel; unlabelled) | pending: delete in 022 |
| 2026-11-06T16:59Z | c22-m3 | C6-MB-050/051/056 | Enabled In-app updates via /settings Save choices (so hourly digest job can create a real inbox notification from m1-enrolled journey 10 step) | UNDONE 17:27Z in-app off; digest job created inbox item id 14 (journey step) at 17:23:36Z, opened (marked read 17:24Z), cannot be deleted |
| 2026-11-06T17:01Z | c22-m3 | C6-MB-074 | created API key "[AUDIT] C22-M3 key" via /profile?tab=security; used once on /api/public/me; used 200, revoked via UI, re-call 401 "API key has been revoked" | UNDONE (REVOKED) |
| 2026-11-06T17:02Z | c22-m3 | C6-MB-080 @390 | Bookmark MediaMTX tag card (id 190342) with note "[AUDIT] C22-M3 note" via card Add bookmark dialog | UNDONE 17:03Z via card Remove bookmark (bookmarks back to m1 set only) |
| 2026-11-06T17:04Z | c22-m3 | C6-MB-066..073 @390 | Walked onboarding at 390 (autosaves in_progress draft to /api/user/preferences), offline Save refused, then online Save preferences | UNDONE 17:09Z via Reset learning preferences (preferences:null) |
| 2026-11-06T17:06Z | c22-m3 | C6-MB-060 @390 | home layout radio click to Curated while skill edit unsaved, then back to Index | UNDONE: layout set back to Index, learning prefs (advanced/daily) saved then Reset 17:09Z -> preferences null |
| 2026-11-06T17:12Z | c22-m3 | C6-MB-052..055 @390 | /settings notifications at 390: email stays off; cadence biweekly, Pause 7 days, Resume now, Save choices (in-app left ON for 050/051 digest wait) | cadence restored to weekly 17:14Z, pause resumed; in-app turned OFF 17:27Z (UNDONE) |
| 16:58Z | m1 | C6-MB-018/019/020 | Collections: created 195 "[AUDIT] C22-M Alpha", 196 "[AUDIT] C22-M Bravo" (renamed from stray "DISCARD"), reordered up/down, archived+restored Bravo | pending: delete both in 022 |
| 17:00Z | m1 | C6-MB-021 | Published Bravo share link (slug o4FHa6x...) ; guest session m1g loaded it (200, 6 items, no notes leaked); 17:09Z Unpublish -> link 404 | 17:09Z unpublished |
| 17:02Z | m1 | C6-MB-025/026 | Bulk status -> watch-next on 6 bookmarks; bulk move 6 bookmarks Alpha->Bravo | pending: removed with bookmarks at the end |
| 17:10Z | m1 | C6-MB-027 | Bulk added then removed personal tag "[AUDIT] C22-M tag" on 6 bookmarks | 17:10Z removed, personalTags=[] |
| 17:12Z | m1 | C6-MB-029/030 | Notes set/cleared on 184838; card archive/restore; fav add/remove 184838; removed bookmark 184940 | 184940 gone (removed); 5 bookmarks remain: removed in final cleanup |
| 17:16Z | m1 | C6-MB-022 | Deleted collections 196 (Bravo, 5 bookmarks, bookmarks preserved) and 195 (Alpha) via confirm dialog | done: collections=0 |
| 17:17Z | m1 | C6-MB-009/030/031 cleanup | Removed all remaining bookmarks (184838,184877,184840,185224,185180) via card Remove bookmark | done: library empty, favorites 0, bookmark notes/tags gone with them |
| 17:18Z | m0 | C6-MB-004 | revoked all member sessions (token exposure in a lane transcript): signed in, Sign out on every device confirmed; /api/auth/user false at 17:18:37Z | session-only; m1/m3 re-sign in |
| 17:22Z | m1 | C6-MB-037/038/039 | Recommendation feedback on NextPlayer(helpful, not_for_me), multiflux(already_known), pAV0NE(hidden) incl. Undo + Restore | 17:25Z all cleared; only m2's Jellyplay 'helpful' remains (not mine) |
| 17:21Z | m1 | C6-MB-007/040 | Saved learning preferences (Intermediate / Players & Clients / build-video-apps / library / flexible); ONE real paid refresh POST /api/recommendations?limit=10&refresh=true at 17:21:42Z | prefs reset in the final cleanup step; refresh not undoable (append-only) |
| 17:24Z | m1 | C6-MB-040 | Reset learning preferences via Settings > Reset | done (preferences back to null/defaults; revision advanced) |
| 17:26Z | c22-m3 | SEC retest d8dc0b2c | UI Email digest on + Save choices -> refused "Verify your email address before turning on email digests."; server email stays false | nothing written |
| 17:26Z | c22-m3 | C6-MB-060 retest d8dc0b2c | skill edit unsaved + Home layout click | layout toggled back to index; nothing saved; learning prefs null |
| 17:28Z | m0 | C6-MB-042/044 | Submitted resource 190945 "[AUDIT] C22-M rejected-state" (pending) via /submit | admin rejects it; not withdrawn (rejected-state check) |
| 17:34Z | m0 | password reset | Forgot password -> emailed code -> new MEMBER_PASSWORD set (member.env; old one kept as MEMBER_PASSWORD_PREV); "Sign out of all other devices" unchecked so other lanes keep sessions | old password now rejected |
| 17:29Z | m0 | C6-MB-042/044 | 190945 rejected by admin (lead); member-side view only, no write | residue, never public |
| 17:40Z | m0 | password reset | removed MEMBER_PASSWORD_PREV (old password) from member.env | done |
| 17:30Z | m4 | C6-MB-077 | Settings Home layout Curated (real touch) | restored Index at 17:30Z (rev 36) |
| 17:32Z | m4 | C6-MB-077 | Learning prefs saved (Intermediate / Community & Events / learn-fundamentals / video / flexible), onboarding marked completed | Reset preferences at 17:32Z -> null (rev 38) |
| 17:32Z | m4 | C6-MB-077 | Notifications In-app updates on + Save choices | In-app off + Save choices at 17:33Z; email digest stayed off |
| 17:33Z | m4 | C6-MB-077 | Theme accent Magenta | restored Crimson at 17:33Z (rev 40) |
| 17:34Z | m4 | C6-MB-077 | Onboarding forward one step (PUT prefs in_progress, step 2) then Back | Settings Reset preferences at 17:38Z -> null (rev 42) |
| 17:45-17:50Z | m0 | C6-MB-003 | Name edits via the profile dialog: first cleared, both cleared (rejected inline, no request), restored; stray intermediate value first="[AUDIT" from an interrupted run, overwritten | FINAL name "[AUDIT]" "C22 Member" (restored 17:50Z); earlier PATCH probe of firstName "" also overwritten |
| 18:07Z | c22-m5 | C6-MB-042 | Edit suggestion #142 on resource 190924 (libgav1): description + " [AUDIT] C22-M" (pending) via Suggest Edit dialog | to withdraw from /contributions at end of row |
| 2026-11-06T18:08Z | lead | C6-MB-042 | admin PUT /api/admin/resources/190924 {title:"libgav1"} (unchanged) to bump updatedAt for edit #142 superseded state; content hash a28f94d6ef15 before = after | no content change; edit #142 to be withdrawn by m5 |
| 18:08Z | c22-m5 | C6-MB-044 | Submitted 11 resources "[AUDIT] C22-M page-1..11" ids 190946-190956 (Community & Events, https://awesome.video/c22-m/page-N, pending) via the same POST /api/resources the form sends | WITHDRAW all 11 at end of row (admin pendingApprovals must return to 23) |
| 18:09Z | c22-m5 | C6-MB-044 | Withdrew 190946-190956 (all 11 returned 200, listing shows withdrawn) | done |
| 18:20Z | c22-m5 | C6-MB-055 | One real PUT /api/notification-preferences (Save choices, unchanged values, after clearing the mock) -> "Your choices are saved." | no net change: in-app off, email off, weekly |
| 18:22Z | c22-m5 | C6-MB-042 | Edit #142 on resource 190924 became SUPERSEDED (18:07:59Z) after an admin touched the resource; terminal state, canWithdraw=false so no withdraw call possible | nothing pending; lead to confirm admin pendingEdits=0 and pendingApprovals=23 |
| 2026-11-06T18:24Z | lead | C6-MB-042 | admin rejected [AUDIT] edit #142 (superseded, member cannot withdraw) | pendingEdits back to 0; 190924 content unchanged |
| 18:40Z | c22-m5 | C6-MB-051 | none (in-page mock only; read-all never sent) | n/a |
| 20:06Z | c22-m6 | C6-MB-057 | Bookmarked resource 190924 (libgav1) and set queue status Watch next (digest content) | to remove at end of row (Archive/delete bookmark) |
| 20:16Z | c22-m6 | C6-MB-057/#275 | Settings > Notifications: Email digest ON, cadence Weekly, Save choices (email already verified in Clerk via m0 password reset); emailOptedInAt 2026-11-06T20:16:08Z | digest unsubscribe via the emailed link turns it off |
