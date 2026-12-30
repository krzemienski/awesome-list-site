# S5-3 admin shell, queues, users, journeys (sweep 5)
Lane: S2-3. Start revision 839fc79f (curl /api/version at 06:07Z). Earlier partial pass on 5b9a9df2 is in s5-admin-queues.5b9a9df2-notes.md (notes only).
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence.

## Run on 839fc79f
SH-01 | PASS | 1440 | 839fc79f | Header "Admin" link (46x24) from / lands on /admin (real click).
SH-02 | PASS | 1440, 820, 390 | 839fc79f | LEAD RECLASSIFIED 07:00Z: sidebar shown on browse pages only by design (layout.css:19, MainLayout.tsx:220, since b190c8fe 2026-09-14); sidebar Admin link 202x44 on / and 299x44 in the 390 drawer, lands on /admin; /settings reaches admin via header link (SH-01) and account menu (SH-03). Original measurement: querySelectorAll([data-testid=nav-admin]) has one instance per page. /settings at 1440 and 820: display flex but rect 0,0,0,0 (ancestor .av-sidebar-shell is display:none), so no visible sidebar Admin link; "/" at 1440: rect 68,719,202,44; "/" at 820: rect 28,683,202,44; 390 drawer 299x44. All visible ones land on /admin. Cycle-04 recorded a 44px sidebar link on /settings, so this is a regression on /settings (seen on 5b9a9df2 and 839fc79f). Lead to confirm severity: the settings layout may intentionally omit the sidebar.
SH-03 | PASS | 1440 | 839fc79f | Account menu lists Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out (44px each); real click on Admin lands on /admin.
SH-04 | UNVERIFIED | - | 839fc79f | Sign out revokes all owner sessions; forbidden by the brief.
SH-05 | PASS | 1440 | 839fc79f | Owner password via the /sign-in?admin form lands on /admin "Operations dashboard" (login at 06:0xZ).
SH-06 | PASS | 1440 | 839fc79f | Wrong password: "Incorrect password.", focus stays on #admin-password.
SH-07 | UNVERIFIED | - | 839fc79f | Admin-login limit is 10 per 900s shared by every agent; triggering it would lock the owner session out.
SH-08 | PASS | 1440 | 839fc79f | Offline submit: "Couldn't reach the server. Check your connection and try again."; focus stays in the field.
SH-09 | PASS | 1440 | 839fc79f | /api/auth/user never resolving: "Verifying access" shown, no admin content.
SH-10 | PASS | 1440 | 839fc79f | Signed-out /admin goes to /sign-in; "Sign in to continue" goes to /sign-in?redirect_url=%2Fadmin.
SH-11 | PASS | 1440 | 839fc79f | INJECTED role user: "doesn't have the admin role"; Back to home lands on /.
SH-12 | PASS | 1440 | 839fc79f | INJECTED 401: "session has expired"; Sign in to continue goes to /sign-in?redirect_url=%2Fadmin%23overview.
SH-13 | PASS | 1440 | 839fc79f | stats never resolving: "Loading admin dashboard".
SH-14 | PASS | 1440 | 839fc79f | stats 500: "Couldn't load the admin dashboard" + Retry 44px; Retry restores "Operations dashboard".
SH-15 | PASS | 1440 | 839fc79f | /admin/nonsense-xyz renders Page Not Found.
SH-16 | PASS | 1440 | 839fc79f | All 15 canonical sections plus aliases link-health, github-sync, sub-subcategories, sub-subcats select the right tab.
SH-17 | PASS | 1440 | 839fc79f | Hash users>audit>export; Back gives audit then users; Forward gives audit; ?tab=edits opens Edits.
SH-18 | PASS | 390 | 839fc79f | Real click on "Scroll tabs left/right" (44x45): scrollLeft 0>156>286, left arrow after first scroll, left click returns to 156; no page overflow 384/384. Synthetic .click() did not scroll (automation artefact).
SH-19 | PASS | 390 | 839fc79f | Right arrow 44x45; consecutive real clicks scroll 156, 286.
SH-20 | PASS | 1440 | 839fc79f | Arrows move focus and selection, End goes to Research, Home to Overview; Enter/Space keep the tab.
SH-21 | PASS | 1440 | 839fc79f | Overview tab: #overview, 44px.
SH-22 | PASS | 1440 | 839fc79f | Approvals tab: #approvals.
SH-23 | PASS | 1440 | 839fc79f | Edits tab: #edits.
SH-24 | PASS | 1440 | 839fc79f | Enrichment tab: #enrichment.
SH-25 | PASS | 1440 | 839fc79f | Researcher tab: #researcher.
SH-26 | PASS | 1440 | 839fc79f | Export tab: #export.
SH-27 | PASS | 1440 | 839fc79f | Database tab: #database.
SH-28 | PASS | 1440 | 839fc79f | Resources tab: #resources.
SH-29 | PASS | 1440 | 839fc79f | Categories tab: #categories.
SH-30 | PASS | 1440 | 839fc79f | Subcategories tab: #subcategories.
SH-31 | PASS | 1440 | 839fc79f | Users tab: #users.
SH-32 | PASS | 1440 | 839fc79f | Tab strip overflowX auto, strip right edge x1276, GitHub tab x1243-1336 so the visible part is 33px (arrow is a flex sibling at x1276-1320). elementFromPoint(1260,264) = GitHub tab; real click at (1260,264) sets #github. GitHub tab is partly scrolled out at 1440; the visible ~33px is clickable. (Earlier FAIL measured the clipped bounding-box centre, a measurement artefact.)
SH-33 | PASS | 1440 | 839fc79f | Link Health tab: #linkhealth.
SH-34 | PASS | 1440 | 839fc79f | Audit tab: #audit.
SH-35 | PASS | 1440 | 839fc79f | Research tab: #research.
SH-36 | PASS | 1440 | 839fc79f | Settings menu: 6 items (Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests), all 44px; Escape closes it and focus returns to Settings.
SH-37 | PASS | 1440 | 839fc79f | Theme settings goes to /settings/theme.
SH-38 | PASS | 1440 | 839fc79f | Pending approvals goes to /admin#approvals (Approvals tab).
SH-39 | PASS | 1440 | 839fc79f | Rejected resources goes to /admin?status=rejected#resources.
SH-40 | PASS | 1440 | 839fc79f | Sub-Subcats goes to /admin#subsubcategories (Subcategories tab).
SH-41 | PASS | 1440 | 839fc79f | Journeys goes to /admin#journeys (no strip tab selected, by design).
SH-42 | PASS | 1440 | 839fc79f | Digests goes to /admin#digests (no strip tab selected, by design).
SH-43 | PASS | 1440 | 839fc79f | New entry opens one dialog with focus in #create-title; Escape closes; second activation reopens one dialog. Nothing submitted.
SH-44 | UNVERIFIED | - | 839fc79f | Real coarse-pointer/touch emulation not available.
OV-01 | PASS | 1440 | 839fc79f | Resources card: click and Enter go to #resources.
OV-02 | PASS | 1440 | 839fc79f | Subcategories card goes to #subcategories.
OV-03 | PASS | 1440 | 839fc79f | Active users card goes to #users.
OV-04 | PASS | 1440 | 839fc79f | Pending approvals card goes to #approvals.
OV-05 | PASS | 1440 | 839fc79f | INJECTED /api/subcategories 500: tile "Error / unavailable" + "Couldn't load stats for subcategories ..." ; Retry restores 99.
OV-06 | PASS | 1440 | 839fc79f | "Latest 6 events" feed with six rows.
OV-07 | PASS | 1440 | 839fc79f | INJECTED audit-logs 500: "Couldn't load recent activity" + Retry in that card; Retry restores feed (TX#28149...).
OV-08 | PASS | 1440 | 839fc79f | INJECTED empty audit: "No audit activity recorded."
OV-09 | PASS | 1440 | 839fc79f | Real feed TX#28149 down to TX#28144.
OV-10 | PASS | 1440 | 839fc79f | Real health rows: Database ready, GitHub sync, Link checker, Enrichment queue, Researcher API healthy.
OV-11 | PASS | 1440 | 839fc79f | INJECTED one source down: only Researcher API "unavailable" + "Couldn't load some health checks"; all down: every row unavailable + "Couldn't load system health"; Retry restores both.
OV-12 | PASS | 1440 | 839fc79f | Real ranked category list.
OV-13 | PASS | 1440 | 839fc79f | INJECTED categories 500: Resources tile "category data unavailable", "Couldn't load stats for categories"; Retry restores ranking.
OV-14 | PASS | 1440 | 839fc79f | INJECTED empty: "No categories have approved resources."
OV-15 | PASS | 1440 | 839fc79f | Top five: Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447.
AP-01 | PASS | 1440 | 839fc79f | Real queue: 17 rows; columns Title/Category/Submitted by/When/Actions; Open, Review, Approve, Reject 44px; select checkbox 16px visually but hit-tests inside a 48px cell (hits at +16px from centre).
AP-02 | PASS | 1440 | 839fc79f | INJECTED pending-resources 500: "Couldn't load pending resources ..." + Retry; Retry restores 17.
AP-03 | PASS | 1440 | 839fc79f | Offline: "You're offline, so the approvals queue can't be loaded..." + Retry; stays offline while offline; loads online.
AP-04 | PASS | 1440 | 839fc79f | INJECTED empty: "0 submissions awaiting review", "No pending submissions."; Check again against the real endpoint restores 17.
AP-05 | PASS | 1440 | 839fc79f | 17 real rows; queue re-polled (3 GETs in 31s).
AP-06 | PASS | 1440 | 839fc79f | Select-all checks 17 ("Bulk reject (17)", "Approve selected (17)"); again clears.
AP-07 | PASS | 1440 | 839fc79f | Row checkbox selects 1; header aria-checked "mixed".
AP-08 | PASS | 1440 | 839fc79f | Bulk reject (1) opens "Reject pending resource?" reason 0/10; Cancel/Reject 1/Close 44px.
AP-09 | PASS | 1440 | 839fc79f | 5 typed characters keep Reject 1 disabled; 26 enable it.
AP-10 | PASS | 1440 | 839fc79f | Cancel, X and Escape close it; focus returns to "Bulk reject (1)"; no mutation requests.
AP-11 | PASS | 1440 | 839fc79f | QA row 190427: POST /api/admin/resources/bulk/reject 200, "Bulk rejection complete. 1 succeeded · 0 failed · 1 requested", status rejected. Deleted, re-read 404.
AP-12 | PASS | 1440 | 839fc79f | Approve selected (1) and Approve all (17) open confirmations; Cancel/Approve 44px.
AP-13 | PASS | 1440 | 839fc79f | Cancel closes, focus returns to "Approve selected (1)", no mutation.
AP-14 | PASS | 1440 | 839fc79f | QA row 190430: POST bulk/approve 200, "Bulk approval complete. 1 succeeded · 0 failed · 1 requested", approved. Deleted, re-read 404.
AP-15 | PASS | 1440 | 839fc79f | INJECTED bulk/approve response {succeeded:0,failed:1}: banner "Bulk approval complete. 0 succeeded · 1 failed · 1 requested" plus "completed with failures" toast; all 17 real rows still listed (request blocked before server).
AP-16 | PASS | 1440 | 839fc79f | Row open-URL link aria-label "Open <title> in a new tab", rel noopener noreferrer, 44px. Not clicked.
AP-17 | PASS | 1440 | 839fc79f | Review opens Resource Details with Title, URL, Description, Category, Submitted Date, Submitted By, Close.
AP-18 | PASS | 1440 | 839fc79f | Detail URL link target=_blank, rel noopener noreferrer, 24px. Not clicked.
AP-19 | PASS | 1440 | 839fc79f | INJECTED url "not a url", empty description: URL shown as plain text "(not a valid URL)", 0 links; "No description. Approving adds a generic one ...".
AP-20 | PASS | 1440 | 839fc79f | Close and Escape close the dialog; focus returns to the row's Review button.
AP-21 | PASS | 1440 | 839fc79f | Row Approve opens "Approve Resource?"; Cancel closes, focus returns to that row's Approve button, 0 mutations.
AP-22 | PASS | 1440 | 839fc79f | QA row 190428: POST /api/admin/resources/190428/approve 200, approved. Deleted, re-read 404.
AP-23 | PASS | 1440 | 839fc79f | Row Reject: typed "typed then cancel", Cancel closes, reopened field empty; 0 mutations.
AP-24 | PASS | 1440 | 839fc79f | QA row 190429: reason typed, POST reject 200, rejected. Deleted, re-read 404.
AP-25 | PASS | 390 | 839fc79f | Table region scrollWidth 960 vs 302, focusable (tabindex 0, "Pending approvals table, scrollable"); 3x ArrowRight scrolls 240px; no page overflow 384/384; row buttons 44px (checkbox 16px in 48px cell).
ED-01 | PASS | 1440 | 839fc79f | Real load: "Edit history / Pending and recent edits to resources", empty queue "No pending edits." plus "Recently resolved".
ED-02 | PASS | 1440 | 839fc79f | INJECTED resource-edits 500: "Couldn't load pending edits ..." + Retry; Retry restores.
ED-03 | PASS | 1440 | 839fc79f | Offline: "You're offline, so pending edits can't be loaded..." + Retry; loads online.
ED-04 | PASS | 1440 | 839fc79f | Check again online: "Checked — still no pending edits."; offline: "You're offline — couldn't check for new edits."
ED-05 | PASS | 1440 | 839fc79f | Two pending edits on my QA resource 190431: resource, field, masked editor (a•••@example.com), age, Diff/Approve/Reject 44px; queue polled (2 GETs in 22s).
ED-06 | PASS | 1440 | 839fc79f | Row title link 24px; click goes to /resource/190431.
ED-07 | PASS | 1440 | 839fc79f | External-link icon: aria-label "Open <title> in a new tab", target=_blank, 44px. Not clicked.
ED-08 | PASS | 1440 | 839fc79f | View diff opens "Edit Suggestion Details" with a -/+ description diff.
ED-09 | PASS | 1440 | 839fc79f | After approving edit A, edit B's details show "Conflict Detected".
ED-10 | PASS | 1440 | 839fc79f | Details URL link target=_blank (rel noopener), not clicked.
ED-11 | PASS | 1440 | 839fc79f | Close and Escape close it; focus returns to the row's Diff button.
ED-12 | PASS | 1440 | 839fc79f | Approve opens "Approve Edit Suggestion? ... cannot be undone", Cancel/Approve & Merge 44px.
ED-13 | PASS | 1440 | 839fc79f | Conflicted edit adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."; cancelled.
ED-14 | PASS | 1440 | 839fc79f | Cancel closes, no mutation, both edits still pending (89, 90).
ED-15 | PASS | 1440 | 839fc79f | QA edit 89: POST resource-edits/89/approve 200; focus moves to the next row's Diff; resource description read back "QA edit A for approve". Resource deleted afterwards (re-read 404).
ED-16 | PASS | 1440 | 839fc79f | INJECTED 500 on approve: dialog stays open with "The server hit an error. Nothing was changed. Please try again."
ED-17 | PASS | 1440 | 839fc79f | Reject opens "Reject Edit Suggestion" with reason (min 10), Cancel/Reject Edit/Close 44px.
ED-18 | PASS | 1440 | 839fc79f | "5 / 10" keeps Reject Edit disabled; "25 / 10" enables it.
ED-19 | PASS | 1440 | 839fc79f | Cancel closes, focus returns to the row's Reject button, nothing sent.
ED-20 | PASS | 1440 | 839fc79f | QA edit 90: POST resource-edits/90/reject 200; recent list shows 90 rejected with the reason.
ED-21 | PASS | 1440 | 839fc79f | INJECTED 500 on reject: dialog stays open, keeps the typed reason, shows the server error copy.
ED-22 | PASS | 390 | 839fc79f | INJECTED pending rows at 390: table scrollWidth 832 vs 302, 2x ArrowRight scrolls 160px; no page overflow 384/384; buttons and title link 44px.
US-01 | PASS | 1440 | 839fc79f | Real load: "Users (135)", 20 rows, columns Name/Email/Role/Joined.
US-02 | PASS | 1440 | 839fc79f | INJECTED /api/admin/users 500: "Couldn't load users ..." + Retry; Retry restores "Users (135)".
US-03 | PASS | 1440 | 839fc79f | INJECTED empty: "No users found"; real zero-match search: "No users match "zzzqqq-nomatch"".
US-04 | PASS | 1440 | 839fc79f | Populated rows with masked email, role, joined; Reveal/Edit role/Delete 44px.
US-05 | PASS | 1440 | 839fc79f | Computed visibility with pointer parked away: before the row-actions toggle Delete and Reveal-email are hidden, Edit role visible; after the toggle all three visible.
US-06 | PASS | 1440 | 839fc79f | Typing "gmail" filters to "Users (38)".
US-07 | PASS | 1440 | 839fc79f | "Clear user search" empties the field, restores "Users (135)", focus returns to the search input.
US-08 | PASS | 1440 | 839fc79f | Export CSV GET: 200 text/csv, 137 lines, header id,email,firstName,lastName,role,authProvider,createdAt (no password/hash). Not saved.
US-09 | PASS | 1440 | 839fc79f | "Invite unavailable" disabled, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | 839fc79f | Sort by Name: ascending, descending, ascending.
US-11 | PASS | 1440 | 839fc79f | Sort by Email: ascending, descending, ascending.
US-12 | PASS | 1440 | 839fc79f | Sort by Role: ascending (admin first), descending (users first), ascending.
US-13 | PASS | 1440 | 839fc79f | Sort by Joined: descending, ascending, descending.
US-14 | PASS | 1440 | 839fc79f | Reveal shows the full address and becomes "Mask email for ..."; Mask restores the masked form (on an existing real row, read only).
US-15 | PASS | 1440 | 839fc79f | "Edit role for <user>" opens a selector with User and Admin.
US-16 | PASS | 1440 | 839fc79f | Escape closes it; focus returns to Edit role; no request.
US-17 | PASS | 1440 | 839fc79f | Choosing Admin opens "Change user role? This will change ... from user to admin ..."; Cancel/Change Role 44px.
US-18 | PASS | 1440 | 839fc79f | Cancel closes, role still USER, focus returns to Edit role, no request.
US-19 | UNVERIFIED | - | 839fc79f | Confirming changes a real member's role; no QA user exists (needs a Clerk account).
US-20 | PASS | 1440 | 839fc79f | The signed-in admin's own row has only the Reveal email button (no Edit role, no Delete).
US-21 | PASS | 1440 | 839fc79f | Delete opens "Delete this user? This permanently deletes ..."; Cancel/Delete User 44px.
US-22 | PASS | 1440 | 839fc79f | Cancel: focus is the same Delete button (visibility visible); 0 mutation requests.
US-23 | UNVERIFIED | - | 839fc79f | Confirming permanently deletes a real account; no QA user; brief forbids account deletion.
US-24 | PASS | 1440 | 839fc79f | "Page 1 of 7": Previous disabled; Next to 2, Previous to 1; at 7 Next disabled and focus moves to Previous; buttons 44px.
US-25 | PASS | 390, 820 | 839fc79f | Users table region scrollWidth 832 vs 302 at 390: 6x ArrowRight brings Edit role fully in view (44px); at 820 scrollWidth 832 vs 712, Edit in view after 120px; no page overflow (384/384, 814/814).
JN-01 | PASS | 1440 | 839fc79f | Real load: "Learning Journeys ... Changes go live immediately." with journey cards.
JN-02 | PASS | 1440 | 839fc79f | INJECTED journeys 500: "Couldn't load journeys ..." + Retry; Retry restores.
JN-03 | PASS | 1440 | 839fc79f | INJECTED {journeys:[]}: "No journeys yet."
JN-04 | PASS | 1440 | 839fc79f | Cards each with a 44px "Steps for <title>" button.
JN-05 | PASS | 1440 | 839fc79f | Steps opens the dialog and loads the journey's steps.
JN-06 | PASS | 1440 | 839fc79f | Steps load grouped by step number with descriptions and linked resources.
JN-07 | PASS | 1440 | 839fc79f | INJECTED steps 500: "Couldn't load journey steps ..." + Retry (44px); Retry loads them.
JN-08 | PASS | 1440 | 839fc79f | Offline: "You're offline. Reconnect to load journey steps." + Retry (44px); loads online.
JN-09 | PASS | 1440 | 839fc79f | INJECTED zero steps: "No steps yet — click "Add step" ..."
JN-10 | PASS | 1440 | 839fc79f | Real grouped steps with several linked resources; Remove 36px and Open links 32px at 1440 (inline, ≥24px desktop rule; 44px at 390, JN-29).
JN-11 | PASS | 1440 | 839fc79f | Add step opens the editor (#step-title, #step-description, #step-optional switch, Cancel/Add step); focus in Title.
JN-12 | PASS | 1440 | 839fc79f | Blank and whitespace-only titles keep Add step disabled; typed title enables it. Observation: whitespace typed before the title is kept (title stored as "   [QA-audit-1029] ...").
JN-13 | PASS | 1440 | 839fc79f | Description accepts typed text.
JN-14 | PASS | 1440 | 839fc79f | Pick resource opens the picker (1 GET /api/resources?limit=10); "Close picker" closes it.
JN-15 | PASS | 1440 | 839fc79f | Typing "cdl_conv" requests search=cdl_conv and narrows to cdl_convert.
JN-16 | PASS | 1440 | 839fc79f | Choosing cdl_convert shows "#190396 — CDL_CONVERT" with Change.
JN-17 | PASS | 1440 | 839fc79f | Clear resource returns to "No resource linked".
JN-18 | PASS | 1440 | 839fc79f | INJECTED no results "No results."; 500 "Resources could not be loaded." + Retry (restores); offline "You're offline. Reconnect to search resources."
JN-19 | PASS | 1440 | 839fc79f | Optional switch aria-checked false, true, false.
JN-20 | PASS | 1440 | 839fc79f | Real Add step: POST journeys/6/steps 201, QA step 272 added as step 7.
JN-21 | PASS | 1440 | 839fc79f | Cancel on the editor closes only it (Steps dialog stays); nothing sent.
JN-22 | PASS | 1440 | 839fc79f | Move my QA step up: one reorder request, it became step 6.
JN-23 | PASS | 1440 | 839fc79f | Move it down: second reorder, order restored to 7.
JN-24 | PASS | 1440 | 839fc79f | Linked-resource link /resource/<id>, target=_blank, rel noopener noreferrer, 32px. Not clicked.
JN-25 | UNVERIFIED | 1440 | 839fc79f | Remove-resource dialog opens ("will be unlinked from ...", Cancel/Remove 44px); Cancel sends 0 mutations. Confirming would unlink a real resource: my QA steps (272, 273) have one resource each and cannot form a multi-resource group through the UI.
JN-26 | PASS | 1440 | 839fc79f | Edit on QA step 272: prefilled, title changed and saved: PATCH steps/272?group=true 200; read back "... edited".
JN-27 | PASS | 1440 | 839fc79f | Delete dialog "Delete this step? ... will renumber ..." Cancel/Delete 44px; Cancel 0 mutations; Delete: DELETE steps/272?group=true 200; journey 6 re-read equals the original 13 rows (163...261).
JN-28 | PASS | 1440 | 839fc79f | INJECTED 500 on step writes (blocked before the server): Add step keeps the editor open with "The server hit an error. Nothing was changed. Reload the steps and try again."; Delete closes the confirm and shows the same copy as a toast. Real steps unchanged.
JN-29 | PASS | 390 | 839fc79f | At 390 all 50 dialog controls ≥44px, no page overflow 384/384; Tab stays inside the dialog; real Escape closes it and focus returns to "Steps for ..."; with prefers-reduced-motion emulated: 0 running animations.

TOTALS: 160 rows. PASS 154, FAIL 0 (SH-02 reclassified PASS by lead, by design), UNVERIFIED 6 (SH-04, SH-07, SH-44, US-19, US-23, JN-25). Revision 839fc79f; earlier 5b9a9df2 pass in s5-admin-queues.5b9a9df2-notes.md. Live [QA-audit-1029] rows at end: 0.
