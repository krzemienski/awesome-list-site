# C22 lane m1: member profile, library, journeys, recommendations (rows C6-MB-002 to C6-MB-040)

Driver: real member `user_3Lk0O4nWTo2VnwbqvnFWyoCDyPo` (role `user`, confirmed by `/api/auth/user`), own agent-browser session `m1`, guest session `m1g` for the share link. Production https://awesome.video, driven 16:33Z to 17:30Z on 2026-11-06.
Evidence screenshots: `/Users/nick/Desktop/awesome-list-site/e2e-evidence/c22/member/m1/` (file names carry the row id).
Skipped as instructed (lane m0): C6-MB-001, 004, 014, 015.

## Revision stamps
Production redeployed twice while I worked. `curl /api/version`:
- `92a8662001dea1ff196972dafbc118f9e7afd9b8` until about 17:01Z (rows 002 to 013, 033 to 035)
- `7e12d9c993a435c35a00208d9c00d19104345aea` from about 17:01Z to 17:24Z (rows 016 to 031, 037 to 040, 007)
- `d8dc0b2ce3eb7b14b6728f4398a7008c9264f7e3` from about 17:25Z (row 036 and the final state check)
The revision in the verdict column is the one live when the row was driven.

## Verdicts

Legend: `ok` = exercised and worked; `layout` = only checked that the page and its controls load, fit, and have no horizontal scroll at that width (not every action repeated); `-` = not exercised.

| ID | 1440 | 820 | 390 | Verdict (rev) | method + evidence |
|---|---|---|---|---|---|
| C6-MB-002 | ok | ok | ok | PASS (92a8662) | Clicked Overview/Favorites/Bookmarks/Submissions/Security: URL gets `?tab=`, aria-selected follows, Back/Forward walk the tab history. At 390 the tab row wraps to two rows below the 844px fold: clicks only land after the tab is scrolled into view (harness limit, not a site bug). mb002-820.png, mb002-390-tabs.png |
| C6-MB-003 | FAIL | layout | FAIL | **FAIL** (92a8662) | See FAIL-1 and FAIL-2 below. Empty and zero-width names are rejected with inline text ("Enter at least a first or last name.", "Name must contain visible characters."), cancel and Esc keep the old name, a valid name saves and focus returns to the Edit button. Dialog fits at 820 and 390. mb003-*.png |
| C6-MB-005 | ok | layout | layout | PASS (92a8662) | Empty member: "0 completed of 0 started". After a completed journey: "1 completed of 1 started", 11h 0m. Mid-journey: "Current Learning Path: DRM & Content Protection", estimated time 1h 50m. `/api/user/progress` agrees. Observation OBS-1 (streak). mb005-overview-complete-1440.png |
| C6-MB-006 | ok | ok | ok | PASS (92a8662) | View dashboard goes to `/continue-learning`; Resume goes to `/journey/10#step-2`; recent resource goes to `/resource/184838`; suggested journey goes to `/journey/7`; Explore journeys works from the empty state. All three widths, no horizontal scroll. One transient "Error: Server Error" at 390, see OBS-5. mb036-1440.png |
| C6-MB-007 | ok | layout | layout | PASS (7e12d9c) | Cards: View resource opens the external URL in a new tab (`rel=noopener noreferrer`), "Why this?" explains the pick, Helpful/Not for me/Already know/Hide work, "Hidden and dismissed recommendations (n)" appears only when something is hidden and Restore works. THE ONE PAID REFRESH: POST `/api/recommendations?limit=10&refresh=true` at **17:21:42Z**; results then matched the just-saved preference (Players & Clients titles). Not verified: a busy/loading indicator (sampled every 4 s, the button label never changed) and the refresh toast (gone by my first sample). mb007-refreshed-1440.png, mb007-why-1440.png |
| C6-MB-008 | ok | ok | ok | PASS (92a8662) | Heart on category cards, Remove on the Favorites tab, empty state "No favorites yet", offline add gives toast "Couldn't update favorite" and the control reverts. Title link `/resource/184940`, external link `target=_blank`. mb008-*.png |
| C6-MB-009 | ok | ok | ok | PASS (92a8662) | Profile Bookmarks tab: note edit (UI and API agree), Cancel keeps old note, offline Save keeps dialog open with "Couldn't update bookmark", keyboard-opened dialogs return focus to the trigger on Esc, Cancel and Save, empty state "No bookmarks yet". Remove covered under 030. mb009-*.png |
| C6-MB-010 | ok | ok | ok | PASS (92a8662) | Submissions tab shows the impact counters; "Open contribution dashboard" goes to `/contributions` ("Your contributions"). `/api/user/contributions?limit=1` returns 200. mb010-1440.png |
| C6-MB-011 | ok | ok | ok | PASS (92a8662) | "Manage account security" opens the real Clerk account modal (Profile and Security tabs, password, active devices). Esc closes it and focus returns to the button. Modal fits at 820 and 390. Shows the primary email as "Unverified". mb011-*.png |
| C6-MB-012 | ok | layout | layout | PASS (92a8662) | Create disabled for blank name; created "[AUDIT] C22-M key m1" (prefix `av_0488f`, 90 days) and "key m1b" (30 days: "Expires in about 1 month"). Secret shown once in a read-only field, Copy gives "Copied", "I've saved it" dismisses it, reload never shows it again. One call `GET /api/public/me` with the key returned 200 (`keyName` matched), same call without a key 401. |
| C6-MB-013 | ok | layout | layout | PASS (92a8662) | Cancel keeps the key active; offline Revoke shows an inline error in the dialog ("Couldn't revoke the key ... The key is still ...") and the key stays active; online Revoke marks it REVOKED. Revoked key replayed against `/api/public/me`: **401**. Both of my keys revoked, revoked rows stay listed. mb013-*.png |
| C6-MB-016 | ok | layout | layout | PASS (7e12d9c) | Saved 3, Watch next 1, In progress 1, Done 1 matched the API; each summary card sets `?status=` and shows 3/1/1/1; Archived 0 gave "No matches"; Active returned 6. Cards have no aria-pressed state (OBS-6). mb016-1440.png |
| C6-MB-017 | ok | layout | ok | PASS (7e12d9c) | All saved, Alpha, Bravo set `?collection=` and filter cards. At 820 and 390 the sidebar is replaced by a "Collection" select ("All saved (5)", per-collection counts); choosing Bravo at 390 filtered to 5 cards. mb017-*.png |
| C6-MB-018 | ok | layout | ok | PASS (7e12d9c) | Create disabled when blank; Cancel creates nothing and focus returns to "New collection"; Rename Save disabled when blank, valid rename updates heading and focus returns to Rename. Dialog fits at 390. (A stray "DISCARD" collection was my own mis-click, see ledger.) |
| C6-MB-019 | ok | layout | ok | PASS (7e12d9c) | Move up/down sends `PUT /api/collections/reorder {"orderedIds":[...]}`, order survives reload, first-up and last-down buttons are disabled. Same at 390. mb019-1440.png |
| C6-MB-020 | ok | layout | layout | PASS (7e12d9c) | Archive moves Bravo to "Archived" with a Restore button; Restore returns it with its position, toast "restored". mb020-archived-1440.png |
| C6-MB-021 | ok | ok | ok | PASS (7e12d9c) | Publish link created `/collection/<slug>`, Copy link puts exactly that URL on the clipboard. Opened in signed-out session `m1g`: h1 "[AUDIT] C22-M Bravo", 6 resources, no notes or queue data leaked, no horizontal scroll at 1440/820/390. After Unpublish: same URL gives "Page Not Found", `/api/public/collections/<slug>` 404. Unpublished 17:09Z. mb021-guest-*.png |
| C6-MB-022 | ok | layout | layout | PASS (7e12d9c) | Confirm dialog says bookmarks and notes stay saved. Cancel keeps the collection; confirm deleted Bravo (5 bookmarks): 5 bookmarks remained with empty `collectionIds`. Then deleted Alpha. mb022-*.png |
| C6-MB-023 | ok | layout | layout | PASS (7e12d9c) | Queue status (All/Saved/Watch next/In progress/Done), Visibility (Active/Archived), Sort (Newest/Oldest/Name A-Z/Name Z-A/Category) each change the list and the URL (`?sort=&status=&archived=`); A-Z is case-insensitive; the state survives reload. "No matches" offers "Clear filters". |
| C6-MB-024 | ok | layout | ok | PASS (7e12d9c) | Select all shown selects 6, deselecting one gives 5 and unticks select-all, ticking again gives 6, ticking again gives 0. Selection clears on filter change and reload. There is no separate "Clear" button; toggling select-all is the clear. At 390 the bulk bar buttons are 44px tall; the 20px checkbox sits in a 141x44 label. mb024-*.png |
| C6-MB-025 | ok | layout | layout | PASS (7e12d9c) | `POST /api/bookmarks/bulk {"action":{"type":"status","status":"watch-next"}}` for 6 ids, toast "Queue status updated", selection cleared. Offline Apply: toast "Couldn't update your library / Nothing was changed", selection kept. mb025-offline-1440.png |
| C6-MB-026 | ok | layout | layout | PASS (7e12d9c) | Move to Alpha and Alpha to Bravo (`{"type":"move","destinationCollectionId":..,"sourceCollectionId":..}`): counts Alpha 6/0 then 0/6; items leave the source view. The destination list includes the collection being viewed (OBS-7). mb026-1440.png |
| C6-MB-027 | ok | layout | layout | PASS (7e12d9c) | Add disabled for blank; Add of "[AUDIT] C22-M tag" tagged all 6 (`personalTags`), Remove cleared them, toasts "Tag added"/"Tag removed". The tag is not shown anywhere in the UI (OBS-4). |
| C6-MB-028 | ok | layout | layout | PASS (7e12d9c) | Bulk Archive of all 6: summary "0 Active ... 6 Archived", Active view shows "No matches"; in the Archived view the bulk bar offers Restore and brought all 6 back. mb028-*.png |
| C6-MB-029 | ok | layout | layout | PASS (7e12d9c) | Note dialog is capped at 500 (typing 520 chars kept 500, counter 500/500). Save shows the note on the card (`POST /api/bookmarks/184838 {"notes":..}`), Cancel keeps the old note, clearing with real keystrokes saves `{"notes":""}` and removes it. mb029-*.png |
| C6-MB-030 | ok | layout | layout | PASS (7e12d9c) | Per-card queue status select, Archive/Restore (`PATCH .../state {"archived":true}`), title and "View details" go to `/resource/184838`, external link `target=_blank`, favorite add/remove from the card, Remove bookmark ("Removed from bookmarks"). |
| C6-MB-031 | ok | layout | layout | PASS except loading (7e12d9c) | Empty library ("Your learning library is empty", Explore resources), empty collection (instructions to move bookmarks in), no matches (Clear filters), offline client navigation to `/bookmarks` ("You're offline", Retry; Retry offline stays, Retry online loads 5 cards). Load failure: **server path simulated: request to `/api/bookmarks` aborted with `agent-browser network route --abort`**, since a real 5xx cannot be forced; shows "Your library couldn't load / Retry". NOT VERIFIED: the loading skeleton (no throttle available). Filter changes are client-side, so being offline while filtering does not error. mb031-*.png |
| C6-MB-033 | ok | layout | layout | PASS (92a8662) | From `/journeys` clicked "Start Journey: DRM & Content Protection": `POST /api/journeys/10/start`, toast "Journey Started!", lands on `/journey/10#step-1`, `/api/user/journeys` shows the enrolment. mb033-after-start-1440.png |
| C6-MB-034 | ok | layout | layout | PASS (92a8662) | Journey 6 detail page showed "Start Journey"; click gave "Journey Started!" and an enrolment with 0 steps. No un-enrol exists (OBS-3). |
| C6-MB-035 | ok | layout | ok | PASS (92a8662) | Marked all 6 steps done (each display step maps to 3 step rows): 17% ... 100%, "Congratulations!", `completedAt` set; profile and continue-learning show it completed. Undid every step: completedAt cleared, 0 of 6. At 390 mark and undo verified too. mb035-complete-1440.png |
| C6-MB-036 | ok | ok | ok | PASS (92a8662/d8dc0b2) | Active journeys with "Next logical step" and Resume, Recent resources (opened resource listed with relative time), Suggested journeys (View journey). All links resolve at three widths. One transient "Error: Server Error" at 390 during a deploy (OBS-5). |
| C6-MB-037 | ok | ok | ok | PASS (7e12d9c) | Helpful on: `PUT /api/recommendations/190117/feedback {"feedback":"helpful"}`, aria-pressed true; off: `{"feedback":null}`. Offline: pressed state restored and toast "Feedback wasn't saved / Your previous choice was restored." |
| C6-MB-038 | ok | - | - | PASS (7e12d9c) | Not for me and Already know this removed the cards with toast + Undo; after reload both stayed out of the list and sit under "Hidden and dismissed recommendations (2)". Run at 1440 only. mb038-applied-1440.png |
| C6-MB-039 | ok | ok | ok | PASS (7e12d9c) | Hide shows "Recommendation hidden" with Undo; Undo clears the `hidden` feedback at once; Hide then reload then Restore from the hidden section clears it and toasts "It can appear the next time recommendations are refreshed"; after a reload the card is back. Hide + Undo repeated at 820 and 390. |
| C6-MB-040 | ok | - | - | PASS (7e12d9c) | Settings > Learning preferences "Choose preferences": saved Intermediate / Players & Clients / Build video applications / Libraries and SDKs (`PUT /api/user/preferences`, `expectedRevision` honoured), profile label became "Using your saved learning profile", the paid refresh returned player titles. Reset dialog: Cancel keeps, confirm returns `preferences:null`. |

## FAIL repros

**FAIL-1 (C6-MB-003): clearing a prefilled name shows a false "Name updated" success and nothing changes.**
Page `/profile`, 1440 and 390, member with name "[AUDIT] C22-M Tester". Click "Edit display name" (dialog prefilled "[AUDIT]" / "C22-M Tester"), clear both fields with the keyboard or `fill ""`, click Save. Observed: dialog closes, toast "Name updated / Your display name has been saved.", one `PATCH /api/user/profile` is sent, and `/api/auth/user` still returns the old name after reload. Expected: the same inline "Enter at least a first or last name." that appears on an empty-to-empty save, or an actual change. Screenshot mb003-empty-save-closes-1440.png.

**FAIL-2 (C6-MB-003): the last name cannot be cleared.**
Same dialog, set first name to a new value and leave last name blank, Save. Observed: name becomes "<new first> C22-M Tester", i.e. the old last name is kept. Expected: blank last name removes it (first name alone is valid per the dialog text). Impact in this audit: the member name could not be restored to its original state.

## Observations (not scored)
- OBS-1: profile header streak card shows "1d / Consecutive days signed in" while `/api/user/progress` returns `streakDays: 0` and the overview shows no streak; the two use different definitions.
- OBS-2: name editor prefill splits the full name at the first space ("[AUDIT]" / "C22-M Tester"), so users with a one-word first name and multi-word last name see it re-split.
- OBS-3: no way to leave or reset a journey in the UI; enrolments (journeys 10 and 6) cannot be undone by a member.
- OBS-4: personal tags added by Bulk tags are stored but never displayed anywhere in the library or on cards, so the Remove action has nothing visible to confirm.
- OBS-5: one "Error: Server Error" page on `/continue-learning` at 390 (1 of 3 loads at 17:25Z), not reproducible in 7 later loads; production revision changed to d8dc0b2 at that minute, so likely a deploy rollover.
- OBS-6: summary cards (Active/Saved/...) have no `aria-pressed`/current state for the active filter.
- OBS-7: in a collection view, "Move to collection" still lists the collection being viewed as a destination.
- OBS-8: Clerk modal shows the member's primary email as "Unverified" although sign-in worked.

## Ledger state: all writes undone? Yes, with two residues
Final reads from the member's session at 17:27Z: `/api/bookmarks` `[]`, `/api/favorites` `[]`, `/api/collections?includeArchived=true` `[]`, `/api/user/preferences` `preferences:null`, my API keys all REVOKED (rows stay listed), feedback list holds only m2's Jellyplay "helpful".
Residues that the UI offers no way to undo:
1. Display name now "awesome-c22-member-ddcc8a C22-M Tester" (FAIL-2; original had empty first/last name).
2. Journeys 10 (DRM, 0 of 6 steps) and 6 (0 steps) remain enrolled (OBS-3).
3. The paid refresh and interaction/recommendation history are append-only.
Entries are in `member-ledger.md` (rows with `m1`).

## Process notes
- The member session was dropped twice (about 16:35Z and 17:19Z, probably another lane signing the member out everywhere). I signed in again through the real form both times and redid the affected steps.
- Slip: while logging requests with a patched `fetch` I printed a short-lived Clerk session token (body of a `/tokens` POST) into my own tool output twice. It is not in any file under the evidence directory (grep for the JWT prefix returned nothing) and is a few-minute credential; flagging so the lead can decide whether to sign the member out everywhere. I also took and deleted one screenshot that showed an API key secret (key since revoked).
- The `[AUDIT] C22-M key m1` secret was read in-page only; only its prefix `av_0488f` is recorded.
- A stray collection "DISCARD" (id 196) was created by my own mis-click on a stale element ref; it was renamed and deleted.
- Not mine: other lanes also wrote to this member while I ran (50 bookmarks at 16:46Z, an API key "[AUDIT] C22-M key", a Jellyplay feedback), so counts in my rows were taken from my own actions, not an empty baseline.
