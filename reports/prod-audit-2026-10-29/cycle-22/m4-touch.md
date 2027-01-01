# C22 lane m4: member controls on REAL touch (layout is mine)

Method: Android 15 emulator, Chrome 124 (1080x2220, DPR 2.75, 393x704 CSS, `pointer:coarse` true). Every interaction was `adb shell input tap/swipe/text/keyevent`; eval was used only to read state and install a recorder. Tap mapping: physical = css*2.75 + (2156 - innerHeight*2.75), re-read before each tap (the Chrome toolbar collapses on scroll and shifts the offset; one early tap missed for that reason).
Revision: `d8dc0b2ce3eb7b14b6728f4398a7008c9264f7e3` (/api/version at 17:28Z and 17:37Z). Run 17:28Z to 17:38Z.
Touch proof: recorder logged `pointerdown` pointerType "touch", `touchstart`, `click` pointerType "touch", all isTrusted true, on every tapped control (sign-in fields, avatar, radios, buttons, tabs).
Sign-in: real Clerk form by touch + `adb input text`. First password attempt gave "Password is incorrect" (member.env had been changed by m0 at 11:31 local); re-read member.env, retry once, success. Role via /api/auth/user = `user`.
Owner session never touched. Sign out / Sign out all devices were never tapped (profile page has both near the tabs; every tab/dialog tap was hit-tested with elementFromPoint first).
Evidence: /Users/nick/Desktop/awesome-list-site/e2e-evidence/c22/member/m4/*.png

## Verdict: C6-MB-077 PASS (d8dc0b2c)
No FAIL. Observations below (keyboard covering dialog footers is expected Android behaviour; Back key hides it).

| Control | Activated by touch | Focus after | Target (CSS) | Soft keyboard | Write / undo |
|---|---|---|---|---|---|
| Account menu (avatar) open | yes (aria-expanded true) | n/a | trigger 44x44; items 215x44 | no | none |
| Account menu tap-outside close | yes | MAIN (not the trigger; observation) | n/a | no | none |
| /settings Home layout radio Curated | yes; server homeLayout=curated | the radio | label 272x79 | no | PUT; restored Index (rev 36) |
| Learning prefs: Choose preferences | yes | first radio (skill-beginner) | 161x44 | no | none |
| Learning pref radio Intermediate | yes | the radio | label 272x92 | no | with Save |
| Learning prefs Save (no topic/goal/format) | yes; blocked inline: "Choose at least one topic/goal/format" | Save button | 271x44 | no | none written |
| Learning prefs checkbox topic/goal/format, Save | yes; server saved (rev 37; also onboardingStatus=completed) | Save | label rows 272x48 | no | Reset button + confirm dialog (focus lands on Cancel) -> prefs null (rev 38), focus on Choose preferences |
| Notifications In-app updates toggle + Save choices | yes; PUT /api/notification-preferences 200, "Your choices are saved." | Save choices | label 272x64, Save 117x44 | no | On then Off, server inAppEnabled=false; email digest left off |
| Theme: accent Magenta, restore Crimson | yes; server accentId changed and restored (rev 39, 40) | the radio | 151x129 cards | no | restored |
| /onboarding option 2 + Continue + Back | yes; step 2 "What do you want to explore?" and back to step 1 with option kept | heading on step change | rows 280x92; Continue/Back 313x44 | no | step change PUTs prefs (in_progress, step 2); undone via Settings Reset (rev 42) |
| /contributions status filter | yes; Rejected (1) applied, then All statuses | trigger | trigger 280x44; options 272x44 | no | none |
| /contributions search field | yes; typed "zzzq" -> "No contributions match"; cleared | input | 280x44 | up; field stays visible above it, only the lower filters are covered | none |
| /bookmarks New collection -> Cancel | yes; dialog opened, focus on name input; Cancel closed | "New collection" button | 158x44; Cancel 312x44 | yes: covers Cancel and Create (visual viewport 382 vs Cancel bottom 481); first Cancel tap hit the keyboard, worked after Back key | no write |
| /profile tabs Favorites, Security, Overview | yes (aria-selected moves) | the tab | 44px tall | no | none |
| /profile Edit display name -> Cancel | yes; opened with focus on first-name input; Cancel closed | "Edit display name" button | 44x44; Cancel 311x44 | yes: covers Cancel and Save (Cancel y=503 vs viewport 382); worked after Back key | not saved |

Observations (not FAILs): (1) saving learning preferences also marks onboarding completed (rev 37). (2) The dialog footers (New collection, Edit name) sit under the Android keyboard until it is hidden; the Close X is above it. (3) `/api/user/notification-preferences` returns 404 on load (the page then uses `/api/notification-preferences`); a stray 404 request, no visible effect. (4) Tap-outside on the account menu leaves focus on MAIN.
Unverified: iOS Safari touch; email-digest on (refused by design: email unverified).
