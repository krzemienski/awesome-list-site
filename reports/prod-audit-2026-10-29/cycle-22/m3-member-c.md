# c22-m3 member rows C6-MB-041..081 (except 049): widths, partials and unverified rows
Revisions: 7e12d9c9 (everything except the 050/051 inbox, SEC retest and 060 retest) and d8dc0b2c (those three, after the deploy). Layout of this file is mine.
Method: agent-browser session m3 (real sign-in form, role "user"; re-signed in once after m0's sign-out-everywhere), guest session m3g for 059. Evidence: e2e-evidence/c22/member/m3/. Writes ledgered in member-ledger.md and undone.

| ID | 1440 | 820 | 390 | Verdict (rev) | method + evidence |
|---|---|---|---|---|---|
| 041 | m2 | no overflow | yes | PASS (7e12d9c9) | search no-match (?q=zzzznomatch) and match at 390, MB-041-390-*.png; 7 member pages sweep sw 384/390, 814/820 |
| 042 | m2 | - | - | PARTIAL | withdrawn card seen at 390 (type, status, url, category, tags, "Withdrawn by you before review"). Rejected/superseded/edit-change states UNVERIFIED: need an admin action on the member's submission |
| 043 | m2 | - | - | PASS@1440 (m2) | not redone |
| 044 | m2 | yes | yes | PARTIAL | no-matches + Clear filters (44px) PASS at 390/820, MB-044-nomatch-*.png. Pagination UNVERIFIED: PAGE_SIZE=12 (client/src/pages/Contributions.tsx:138), needs 13 submissions, brief allows ONE. Offline see 075 |
| 045 | m2 | - | - | PASS@1440 (m2) | not redone |
| 046 | m2 | - | yes | PASS | malformed -> "Please enter a valid URL"; http -> "URL must use HTTPS protocol" at 390, MB-046-390.png |
| 047 | m2 | - | yes | PASS | draft restored after reload at 390; Cancel dialog fits, Keep editing/Discard 44px; Keep keeps /submit; Discard -> / and draft null. MB-047-dialog-390.png. Focus after Keep landed on the page container div, not the Cancel button (minor, not a fail) |
| 048 | m2 | - | - | PASS@1440 (m2) | no new submission made (brief: one) |
| 050 | m3 | yes | yes | PASS (d8dc0b2c) | real in-app item: enabled In-app updates; the hourly digest job created inbox item id 14 "DRM Fundamentals / Next in DRM & Content Protection" (journey_step) at 17:23:36Z. Populated inbox at 1440/820/390: no overflow, Mark all read, Continue journey, Mark read all 44px. Continue journey opened /journey/10#step-1 and marked it read (readAt 17:24:38Z). Only the journey_step kind seen; new_resource and watch_next kinds UNVERIFIED (watch-next needs a bookmark queue state, new resources need a recent category match) |
| 051 | - | - | yes | PARTIAL | after opening: "All caught up" state at 390, no overflow. Mark read button gone because opening already marked it read. Mark all read on 2+ unread, loading and mutation-failure states UNVERIFIED (only one item ever arrived) |
| 052 | m2 | - | yes | PASS | 390: cadence biweekly saved ("Your choices are saved."), read back biweekly then weekly. native select #digest-cadence is 44px |
| 053 | m2 | - | yes | PASS | 390: Pause 7 days -> pausedUntil 2026-11-13, "Paused until 11/13/2026."; Resume now -> null |
| 054 | m2 | - | - | PASS@1440 (m2) | not redone |
| 055 | m2 | - | yes | PARTIAL | 390 success "Your choices are saved." Server failure path UNVERIFIED (not producible) |
| 056 | yes | yes | yes | PASS (7e12d9c9) | populated preview via the member's real journey 10 enrolment: "Continue your journey / DRM Fundamentals / Next in DRM & Content Protection", 1 item, link /journey/10#step-1 opens. MB-056-populated-{1440,820,390}.png. The New resources section stays empty (needs preferred categories, member has none). Loading/error UNVERIFIED |
| 057 | - | - | yes | UNVERIFIED (real link) | invalid token /unsubscribe/digest/<junk> at 390: "Link unavailable ... invalid or expired", Open Settings link, no overflow (MB-057-invalid-390.png). No member-reachable "send preview email" route exists (routes are /api/digests/preview JSON only, server/api/notifications.ts) and email digests must stay off, so a real token link cannot be made. Valid/used paths UNVERIFIED |
| SEC | - | - | - | PASS (d8dc0b2c) | retest of m2's FAIL: Email digest on + Save choices -> "Verify your email address before turning on email digests."; /api/notification-preferences keeps emailDigestEnabled false. SEC-digest-optin-d8dc0b2c.png |
| 058 | m2 | no overflow | no overflow | PASS | /settings hub overflow and target sweep at 820/390 |
| 059 | m3g | yes | yes | PASS (7e12d9c9) | guest home: Hand-picked highlights + Categories, no overflow at 3 widths. Guest /settings Home layout Curated -> localStorage awesome-video-home-layout=curated, home shows Hand-picked / Nine domains / Fresh from the index; set back to index. MB-059-guest-*.png |
| 060 | m2 | - | yes | FAIL on 7e12d9c9, PASS on d8dc0b2c | 390 repro on 7e12d9c9: unsaved skill Advanced, click Curated -> skill snapped back to Beginner (MB-060-repro-390.png). On d8dc0b2c the unsaved Advanced edit survives the Home layout click (MB-060-d8dc0b2c.png) |
| 061 | m2 | - | yes | PASS | 390: Save learning preferences persisted advanced/daily (API read back) |
| 062 | m2 | - | yes | PASS | 390: dialog fits, Cancel 44 / Reset 44, Cancel leaves data, Reset -> preferences null, focus lands on "Choose preferences" |
| 063 | m2 | - | yes | PARTIAL | error: offline client-nav to /settings (390) -> "We couldn't load your learning preferences. You're offline..." with 44px Retry and Try again; Retry recovers after reconnect. Real non-offline load error and loading skeleton UNVERIFIED: agent-browser `network route --abort` did not block fetches (200 returned) and the chrome-devtools browser timed out connecting, so no throttling profile was available |
| 064 | m2 | - | - | PASS@1440 (m2) | not redone |
| 065 | m2 | - | - | PASS@1440 (m2) | not redone |
| 066-069 | m2 | - | yes | PASS | 390 walk: skill, topics (Media Tools, Players), goals, formats steps advance; no overflow |
| 070 | m2 | - | yes | PASS | 390: offline Save -> "Could not reach the server..." and step stays on 5; online Save -> "Your learning profile is ready", stored completed/weekly. MB-070-*.png |
| 071 | m2 | - | - | PASS@1440 (m2) | not redone |
| 072 | m2 | - | - | PASS@1440 (m2) | not redone |
| 073 | - | - | yes | PARTIAL | save failure: offline save at 390 shows the error alert (above). Preference/category load failure UNVERIFIED: only reachable offline, and the onboarding page client-navigated offline rendered step 1 (cached data), not an error |
| 074 | m2 | - | - | PASS (revoked-key re-call) | new key "[AUDIT] C22-M3 key": /api/public/me 200 (keyName, tier standard, 1000/h); Revoke dialog -> REVOKED; same key again -> 401 "Unauthorized: API key has been revoked". An unknown key gives 401 "Invalid API key". MB-074-revoked-1440.png. Docs page not driven |
| 075/076/078/079 | m2 | - | - | not redone | m2 verdicts stand |
| 077 | - | - | - | UNVERIFIED | the chrome-devtools MCP browser never connected (new_page and list_pages both timed out at 60 s, three tries). agent-browser `set device "iPhone 14"` set the UA and 390 width but navigator.maxTouchPoints stayed 0 and (pointer:coarse) false, so it is not touch emulation. No member-only control was tapped; pointerType NOT recorded |
| 080 | m2 | yes | yes | PASS | /tag/hls: 24 cards, card actions 44x44 at 390 and 820, no overflow. Real click Add bookmark -> dialog fits (358x568), Escape returns focus to the card button; Save with notes -> bookmark 190342 with note stored, button flips to Remove bookmark; Save without notes also saved; Remove bookmark -> toast "Removed from bookmarks", bookmarks back to the original 6. Focus after a confirmed save/remove lands on the card's toggle button. Suggest edit not driven |

## 44px target notes (390 and 820, all member pages swept)
No horizontal overflow anywhere (scrollWidth 384/390 and 814/820, the 6px is the scrollbar gutter). Elements under 44px: the sr-only "Home" breadcrumb (hidden shell breadcrumb, not a target, see memory), the footer "Privacy Policy" link in the analytics-consent banner (79x24 at 390, 93x24 at 820; below 44px, WCAG 2.5.8 AA minimum is 24px so it passes that, not the 44px house target), and 16px radios/checkboxes on /settings and /onboarding whose labels are 262x52 to 270x92 and carry the hit area (a click on the label works).

## Ledger state
All m3 writes undone: in-app updates off, cadence weekly, pause cleared, learning prefs null, home layout index, submit draft cleared, API key revoked, tag-card bookmark removed. Residue: digest job inbox item id 14 (read), emailOptedIn/inAppOptedIn timestamps, preferences revision counter. m3 submitted nothing.
