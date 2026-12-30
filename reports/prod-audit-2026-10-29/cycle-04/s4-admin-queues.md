# S4-3 admin shell, queues, users, journeys (sweep 4)
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence. Start rev be960fbf. Visibility measured as computed style.
SH-01 | PASS | 1440 | be960fbf | Header "Admin" link (24px) from / lands on /admin.
SH-02 | PASS | 1440 | be960fbf | Sidebar "Admin" link (44px) from /settings lands on /admin.
SH-03 | PASS | 1440 | be960fbf | Account menu lists Admin; real click lands on /admin.
SH-04 | UNVERIFIED | - | be960fbf | Sign out revokes all owner sessions; forbidden by the brief.
SH-05 | PASS | 1440 | be960fbf | Owner password via the form lands on /admin.
SH-06 | PASS | 1440 | be960fbf | Wrong password: "Incorrect password.", focus stays on #admin-password.
SH-07 | UNVERIFIED | - | be960fbf | Hitting the admin-login rate limit would lock out the owner session the sweep uses.
SH-08 | PASS | 1440 | be960fbf | Offline submit: "Couldn't reach the server…"; focus stays in the field.
SH-09 | PASS | 1440 | be960fbf | /api/auth/user never resolving: "Verifying access...", no admin content.
SH-10 | PASS | 1440 | be960fbf | Signed out /admin goes to /sign-in; "Sign in to continue →" goes to /sign-in?redirect_url=%2Fadmin.
SH-11 | PASS | 1440 | be960fbf | INJECTED role "user": "doesn't have the admin role"; Back to home lands on /.
SH-12 | PASS | 1440 | be960fbf | INJECTED 401 on /api/admin/stats: "session has expired"; Sign in to continue goes to /sign-in?redirect_url=%2Fadmin%23overview.
SH-13 | PASS | 1440 | be960fbf | stats never resolving: "Loading admin dashboard..."
SH-14 | PASS | 1440 | be960fbf | stats 500: "Couldn't load the admin dashboard" + Retry (44px); Retry restores.
SH-15 | PASS | 1440 | be960fbf | /admin/nonsense-xyz renders Page Not Found.
SH-16 | PASS | 1440 | be960fbf | All 15 canonical sections plus aliases link-health, github-sync, sub-subcategories, sub-subcats select the right tab.
SH-17 | PASS | 1440 | be960fbf | Hash users to audit to export; Back gives audit then users; Forward gives audit; ?tab=edits opens Edits.
SH-18 | PASS | 390 | be960fbf | "Scroll tabs left" (44px) moves the strip 364 to 182; absent at the start; no page overflow.
SH-19 | PASS | 390 | be960fbf | "Scroll tabs right" (44px) scrolls 0 to 182 to 364.
SH-20 | PASS | 1440 | be960fbf | Real keys: arrows move focus and selection, End goes to Research, Home to Overview; Enter and Space keep the tab.
SH-21 | PASS | 1440 | be960fbf | Overview tab click: #overview, 44px.
SH-22 | PASS | 1440 | be960fbf | Approvals tab: #approvals.
SH-23 | PASS | 1440 | be960fbf | Edits tab: #edits.
SH-24 | PASS | 1440 | be960fbf | Enrichment tab: #enrichment.
SH-25 | PASS | 1440 | be960fbf | Researcher tab: #researcher.
SH-26 | PASS | 1440 | be960fbf | Export tab: #export.
SH-27 | PASS | 1440 | be960fbf | Database tab: #database.
SH-28 | PASS | 1440 | be960fbf | Resources tab: #resources.
SH-29 | PASS | 1440 | be960fbf | Categories tab: #categories.
SH-30 | PASS | 1440 | be960fbf | Subcategories tab: #subcategories.
SH-31 | PASS | 1440 | be960fbf | Users tab: #users.
SH-32 | FAIL | 1440 | be960fbf | The GitHub tab is hit-tested by the "Scroll tabs right" arrow over most of its width when the strip is at scroll 0 (first view, e.g. #overview): click centre x1268 returns the arrow; tab spans x1243-1336 and the arrow x1272-1320, so only a ~27px sliver (x1243-1271) selects it. Measured twice (elementFromPoint on the centre; a pointer click from #overview left the hash at #overview). From #users (strip scrolled) the same click selects GitHub. Keyboard and arrow-button paths work. See block below.
SH-33 | PASS | 1440 | be960fbf | Link Health tab: #linkhealth.
SH-34 | PASS | 1440 | be960fbf | Audit tab: #audit (strip scrolled).
SH-35 | PASS | 1440 | be960fbf | Research tab: #research (strip scrolled).

### FAIL block: SH-32
- Surface: admin tab strip at 1440, strip scrollLeft 0, "Scroll tabs right" arrow overlay over the GitHub tab.
- Expected: every tab is clickable at its centre in the first view, or the arrow does not cover tab content.
- Actual: at scrollLeft 0 the arrow spans x1272-1320 and the GitHub tab spans x1243-1336, so a click at the tab centre (x1289) lands on the arrow (elementFromPoint returned "Scroll tabs right"), and the hash stays #overview; only x1243-1271 selects the tab. In sweeps 2 and 3 I recorded this as a stale-strip caveat; it is a hit-test overlap.
- Impact: a mouse user's first click on GitHub scrolls the strip instead of opening the tab, and a second click then works; P3.
- Why/prevention: the arrow overlays the strip's right edge; reserve padding for it (or make the last visible tab ignore overlap) so no tab centre sits under it.
SH-36 | PASS | 1440 | be960fbf | Settings menu: 6 items, all 44px; Escape closes it and focus returns to the Settings button.
SH-37 | PASS | 1440 | be960fbf | Theme settings goes to /settings/theme.
SH-38 | PASS | 1440 | be960fbf | Pending approvals goes to /admin#approvals.
SH-39 | PASS | 1440 | be960fbf | Rejected resources goes to /admin?status=rejected#resources.
SH-40 | PASS | 1440 | be960fbf | Sub-Subcats goes to /admin#subsubcategories (Subcategories tab).
SH-41 | PASS | 1440 | be960fbf | Journeys goes to /admin#journeys (no strip tab selected, by design).
SH-42 | PASS | 1440 | be960fbf | Digests goes to /admin#digests (no strip tab selected, by design).
SH-43 | PASS | 1440 | be960fbf | New entry opens "Add New Resource" with focus in Title; Escape closes; a second activation with Resources open reopens one dialog. Nothing submitted.
SH-44 | UNVERIFIED | - | be960fbf | Real coarse-pointer or touch emulation is not available.
OV-01 | PASS | 1440 | be960fbf | Resources card: click and keyboard (Enter) go to #resources.
OV-02 | PASS | 1440 | be960fbf | Subcategories card goes to #subcategories.
OV-03 | PASS | 1440 | be960fbf | Active users card goes to #users.
OV-04 | PASS | 1440 | be960fbf | Pending approvals card goes to #approvals.
OV-05 | PASS | 1440 | be960fbf | /api/subcategories 500: Subcategories tile "Error / unavailable" + "Couldn't load stats for subcategories … Retry"; Retry restores 99.
OV-06 | PASS | 1440 | be960fbf | Real "Latest 6 events" feed, six audit rows.
OV-07 | PASS | 1440 | be960fbf | audit-logs 500: "Couldn't load recent activity … Retry" in that card only; Retry restores the feed.
OV-08 | PASS | 1440 | be960fbf | INJECTED empty audit: "No audit activity recorded."
OV-09 | PASS | 1440 | be960fbf | Real six-row feed (TX#28118 down to TX#28113) with masked actor, action, note and age.
OV-10 | PASS | 1440 | be960fbf | Real health rows: Database ready, GitHub sync, Link checker, Enrichment queue, Researcher API healthy.
OV-11 | PASS | 1440 | be960fbf | One source down: only Researcher API "unavailable" + "Couldn't load some health checks … Retry"; all down: every row "unavailable" + "Couldn't load system health … Retry"; Retry restores both.
OV-12 | PASS | 1440 | be960fbf | Real ranked category list.
OV-13 | PASS | 1440 | be960fbf | categories 500: Resources tile "category data unavailable", "Couldn't load stats for categories … Retry"; Retry restores the ranking.
OV-14 | PASS | 1440 | be960fbf | INJECTED empty: "No categories have approved resources."
OV-15 | PASS | 1440 | be960fbf | Top five: Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447.
AP-01 | PASS | 1440 | be960fbf | Real queue: 17 rows, columns Title/Category/Submitted by/When/Actions; Open, Review, Approve, Reject 44px; select checkbox 16px.
AP-02 | PASS | 1440 | be960fbf | pending-resources 500: "Couldn't load pending resources … Retry"; Retry restores 17.
AP-03 | PASS | 1440 | be960fbf | Offline: "You're offline, so the approvals queue can't be loaded." + Retry; stays offline, loads online.
AP-04 | PASS | 1440 | be960fbf | INJECTED empty queue: "0 submissions awaiting review", "No pending submissions."; Check again against the real endpoint restores 17.
AP-05 | PASS | 1440 | be960fbf | 17 real rows; queue re-polled (3 GETs in 31s).
AP-06 | PASS | 1440 | be960fbf | Select-all checks 17 ("Bulk reject (17)" / "Approve selected (17)"); again clears.
AP-07 | PASS | 1440 | be960fbf | Row checkbox selects 1; header aria-checked "mixed".
AP-08 | PASS | 1440 | be960fbf | Bulk reject (1) opens "Reject pending resource?" reason "0/10"; Cancel/Reject 1/Close 44px.
AP-09 | PASS | 1440 | be960fbf | 5 typed characters keep Reject 1 disabled, 26 enable it.
AP-10 | PASS | 1440 | be960fbf | Cancel, X and Escape close it; focus returns to "Bulk reject (1)"; no POST.
AP-11 | PASS | 1440 | be960fbf | QA row 190420: POST bulk/reject 200, "Bulk rejection complete. 1 succeeded · 0 failed · 1 requested", rejected. Deleted, re-read 404.
AP-12 | PASS | 1440 | be960fbf | Approve selected (1) and Approve all (17) open their confirmations; Cancel/Approve 44px.
AP-13 | PASS | 1440 | be960fbf | Cancel closes, focus returns to "Approve selected (1)", no POST.
AP-14 | PASS | 1440 | be960fbf | QA row 190423: POST bulk/approve 200, "Bulk approval complete. 1 succeeded · 0 failed · 1 requested", approved. Deleted, re-read 404.
AP-15 | UNVERIFIED | - | be960fbf | Success banners seen (AP-11, AP-14); the partial-failure banner needs a failing bulk response, not injected.
AP-16 | PASS | 1440 | be960fbf | Row open-URL icon: aria-label "Open <title> in a new tab", noopener noreferrer, 44px. Not clicked.
AP-17 | PASS | 1440 | be960fbf | Review opens Resource Details with Title, URL, Description, Category, Submitted Date, Submitted By, Close.
AP-18 | PASS | 1440 | be960fbf | Detail URL link target=_blank, noopener noreferrer, 24px. Not clicked.
AP-19 | PASS | 1440 | be960fbf | INJECTED malformed URL and empty description: URL shown as plain text "(not a valid URL)", no link; "No description. Approving adds a generic one …".
AP-20 | PASS | 1440 | be960fbf | Close and Escape close the dialog; focus returns to the row's Review button.
AP-21 | PASS | 1440 | be960fbf | Row Approve opens "Approve Resource?"; Cancel closes, focus returns to that row's Approve button, no POST.
AP-22 | PASS | 1440 | be960fbf | QA row 190421: POST /api/admin/resources/190421/approve 200, approved. Deleted, re-read 404.
AP-23 | PASS | 1440 | be960fbf | Row Reject: typed reason, Cancel closes, reopened field empty; no POST.
AP-24 | PASS | 1440 | be960fbf | QA row 190422: reason typed, POST reject 200, rejected. Deleted, re-read 404.
AP-25 | PASS | 390 | be960fbf | Table region scrollWidth 960 vs 302, focusable; ArrowRight x3 scrolls 240px; no page overflow (384/384); row buttons 44px (checkbox 16px).
ED-01 | PASS | 1440 | be960fbf | Real load: "Edit history", empty queue "No pending edits." plus "Recently resolved".
ED-02 | PASS | 1440 | be960fbf | resource-edits 500: "Couldn't load pending edits …" + Retry (44px); Retry restores.
ED-03 | PASS | 1440 | be960fbf | Offline: "You're offline, so pending edits can't be loaded." + Retry; loads online.
ED-04 | PASS | 1440 | be960fbf | Check again online: "Checked — still no pending edits."; offline: "You're offline — couldn't check for new edits."
ED-05 | PASS | 1440 | be960fbf | Two pending edits on my QA resource: resource, field, editor (masked), age, Diff/Approve/Reject 44px; queue polled (2 GETs in 22s).
ED-06 | PASS | 1440 | be960fbf | Row title link 24px; goes to /resource/<QA id>.
ED-07 | PASS | 1440 | be960fbf | External-link icon: aria-label "Open <title> in a new tab", target=_blank, 44px. Not clicked.
ED-08 | PASS | 1440 | be960fbf | Diff opens "Edit Suggestion Details" with a -/+ description diff.
ED-09 | PASS | 1440 | be960fbf | After approving the first edit, the second edit's details show "Conflict Detected".
ED-10 | PASS | 1440 | be960fbf | Details URL link target=_blank, noopener noreferrer, 24px. Not clicked.
ED-11 | PASS | 1440 | be960fbf | Close and Escape close it; focus returns to the row's Diff button.
ED-12 | PASS | 1440 | be960fbf | Approve opens "Approve Edit Suggestion? … cannot be undone", Cancel/Approve & Merge 44px.
ED-13 | PASS | 1440 | be960fbf | Conflicted edit adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."; cancelled.
ED-14 | PASS | 1440 | be960fbf | Cancel closes, no POST, both edits still pending.
ED-15 | PASS | 1440 | be960fbf | QA edit 87: POST resource-edits/87/approve 200; focus to the next row's Diff; resource description read back "QA edit A for approve". Resource deleted afterwards.
ED-16 | PASS | 1440 | be960fbf | INJECTED 500 on approve: dialog stays open with "The server hit an error. Nothing was changed. Please try again."
ED-17 | PASS | 1440 | be960fbf | Reject opens "Reject Edit Suggestion" with reason (min 10), Cancel/Reject Edit/Close 44px.
ED-18 | PASS | 1440 | be960fbf | 5 characters ("5 / 10") keep Reject Edit disabled; 25 enable it.
ED-19 | PASS | 1440 | be960fbf | Cancel closes, focus returns to the row's Reject button, nothing sent.
ED-20 | PASS | 1440 | be960fbf | QA edit 88: POST resource-edits/88/reject 200; recent list shows 88 rejected with the reason.
ED-21 | PASS | 1440 | be960fbf | INJECTED 500 on reject: dialog stays open, keeps the typed reason, shows the server error copy.
ED-22 | PASS | 390 | be960fbf | INJECTED two pending rows at 390: table scrollWidth 832 vs 302, ArrowRight x2 scrolls 160px; no page overflow (384/384); buttons and title link 44px.
US-01 | PASS | 1440 | be960fbf | Real load: "Users (135)", 20 rows, columns Name/Email/Role/Joined.
US-02 | PASS | 1440 | be960fbf | /api/admin/users 500: "Couldn't load users … Retry"; Retry restores.
US-03 | PASS | 1440 | be960fbf | INJECTED empty: "No users found"; real zero-match search: "No users match "zzzqqq-nomatch"".
US-04 | PASS | 1440 | be960fbf | Populated rows with masked email, role, joined; Reveal/Edit role/Delete 44px.
US-05 | PASS | 1440 | be960fbf | Computed visibility, pointer parked away: before the toggle Delete and Reveal-email are hidden, Edit role visible; after the toggle all three visible.
US-06 | PASS | 1440 | be960fbf | Typing "gmail" filters to "Users (38)".
US-07 | PASS | 1440 | be960fbf | "Clear user search" empties the field, restores "Users (135)", focus returns to the search input.
US-08 | PASS | 1440 | be960fbf | Export CSV: 200 text/csv, 137 lines, header id,email,firstName,lastName,role,authProvider,createdAt (no password or hash). Not saved.
US-09 | PASS | 1440 | be960fbf | "Invite unavailable" disabled, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | be960fbf | Sort by Name: asc, desc, asc.
US-11 | PASS | 1440 | be960fbf | Sort by Email: asc, desc, asc.
US-12 | PASS | 1440 | be960fbf | Sort by Role: asc admins first, desc users first, asc.
US-13 | PASS | 1440 | be960fbf | Sort by Joined: desc (newest first), asc (Nov 2025 first), desc.
US-14 | PASS | 1440 | be960fbf | Reveal shows the full address and becomes "Mask email for …"; Mask restores the masked form.
US-15 | PASS | 1440 | be960fbf | "Edit role for <user>" opens a selector with User and Admin.
US-16 | PASS | 1440 | be960fbf | Escape closes it; focus returns to Edit role; no request.
US-17 | PASS | 1440 | be960fbf | Choosing Admin opens "Change user role? … from user to admin …" Cancel/Change Role 44px.
US-18 | PASS | 1440 | be960fbf | Cancel closes, role still USER, focus returns to Edit role, no request.
US-19 | UNVERIFIED | - | be960fbf | Confirming would change a real member's role; no QA user exists (needs a Clerk account).
US-20 | PASS | 1440 | be960fbf | The signed-in admin's own row has only the Reveal email button (no Edit role, no Delete).
US-21 | PASS | 1440 | be960fbf | Delete opens "Delete this user? This permanently deletes …" Cancel/Delete User 44px.
US-22 | PASS | 1440 | be960fbf | Cancel on the delete dialog: activeElement is the same Delete button (visibility visible); no request.
US-23 | UNVERIFIED | - | be960fbf | Confirming permanently deletes a real account; no QA user.
US-24 | PASS | 1440 | be960fbf | "Page 1 of 7": Previous disabled; Next to 2, Previous to 1; at 7 Next disabled and focus moves to Previous; Previous to 6; buttons 44px.
US-25 | PASS | 390, 820 | be960fbf | Users table region scrollWidth 832 vs 302 at 390: ArrowRight x6 brings Edit role into view (44px); at 820 Edit visible after 120px; no page overflow (384/384, 814/814).
JN-01 | PASS | 1440 | be960fbf | Real load: "Learning Journeys … Changes go live immediately." with journey cards.
JN-02 | PASS | 1440 | be960fbf | journeys 500: "Couldn't load journeys … Retry"; Retry restores.
JN-03 | PASS | 1440 | be960fbf | INJECTED {journeys:[]}: "No journeys yet."
JN-04 | PASS | 1440 | be960fbf | Populated cards each with a 44px "Steps for <title>" button.
JN-05 | PASS | 1440 | be960fbf | Steps opens the dialog and loads the journey's steps.
JN-06 | PASS | 1440 | be960fbf | Steps load grouped by step number with descriptions and linked resources.
JN-07 | PASS | 1440 | be960fbf | steps 500: "Couldn't load journey steps … Retry" (44px); Retry loads them.
JN-08 | PASS | 1440 | be960fbf | Offline: "You're offline. Reconnect to load journey steps." + Retry; loads online.
JN-09 | PASS | 1440 | be960fbf | INJECTED zero steps: "No steps yet — click "Add step" to create the first one."
JN-10 | PASS | 1440 | be960fbf | Real grouped steps with several linked resources; Remove 36px and Open links 32px at 1440 (44px at 390, JN-29).
JN-11 | PASS | 1440 | be960fbf | Add step opens the editor (Title *, Description, Resource, optional switch, Cancel/Add step); focus in Title.
JN-12 | PASS | 1440 | be960fbf | Blank and whitespace-only titles keep Add step disabled; typed title enables it. Observation: leading spaces typed before the title are kept.
JN-13 | PASS | 1440 | be960fbf | Description accepts typed text.
JN-14 | PASS | 1440 | be960fbf | Pick resource opens the picker (one GET /api/resources?limit=10), "Close picker" closes it.
JN-15 | PASS | 1440 | be960fbf | Typing "cdl_conv" requests search=cdl_conv and narrows to cdl_convert.
JN-16 | PASS | 1440 | be960fbf | Choosing cdl_convert shows "#190396 — CDL_CONVERT" with Change.
JN-17 | PASS | 1440 | be960fbf | Clear resource returns to "No resource linked".
JN-18 | PASS | 1440 | be960fbf | INJECTED no results "No results."; 500 "Resources could not be loaded." + Retry (restores); offline "You're offline. Reconnect to search resources."
JN-19 | PASS | 1440 | be960fbf | Optional switch aria-checked false, true, false.
JN-20 | PASS | 1440 | be960fbf | Real Add step: POST steps 201, QA step 271 added as step 7.
JN-21 | PASS | 1440 | be960fbf | Cancel on the editor closes only it; the Steps dialog stays open; nothing sent.
JN-22 | PASS | 1440 | be960fbf | Move my QA step up: one POST reorder 200; it became step 6.
JN-23 | PASS | 1440 | be960fbf | Move it down: POST reorder 200; order restored.
JN-24 | PASS | 1440 | be960fbf | Linked-resource links: /resource/<id>, target=_blank, noopener noreferrer, 32px at 1440. Not clicked.
JN-25 | UNVERIFIED | 1440 | be960fbf | Remove-resource dialog opens ("will be unlinked … The step itself stays", Cancel/Remove 44px) and Cancel sends nothing; confirming would unlink a real resource and I cannot build a QA multi-resource step.
JN-26 | PASS | 1440 | be960fbf | Edit on my QA step: prefilled, title changed and saved: PATCH steps/271?group=true 200; read back "… edited".
JN-27 | PASS | 1440 | be960fbf | Delete dialog "Delete this step? … will renumber …" Cancel/Delete 44px; Cancel sends nothing; Delete: DELETE steps/271?group=true 200; journey 6 re-read equals the original 13 rows.
JN-28 | PASS | 1440 | be960fbf | INJECTED 500 (blocked before the server): Add step keeps the editor open with "The server hit an error. Nothing was changed. Reload the steps and try again."; Delete closes the confirm and shows the same copy as a toast. Real steps unchanged (13).
JN-29 | PASS | 390 | be960fbf | At 390 list buttons and all 50 dialog controls >=44px, no page overflow (384/384); Tab walks inside the dialog; Escape closes and focus returns to "Steps for …"; reduced motion: 0 running animations.
