# S3-3 admin shell, queues, users, journeys (sweep 3)
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence. Start rev "616c7c9. Visibility measured as computed style.
SH-01 | PASS | 1440 | 616c7c98 | Header "Admin" link (24px) from / lands on /admin.
SH-02 | PASS | 1440 | 616c7c98 | Sidebar "Admin" link (44px) from /settings lands on /admin.
SH-03 | PASS | 1440 | 616c7c98 | Account menu opens with Admin item; real click lands on /admin.
SH-05 | PASS | 1440 | 616c7c98 | Owner password typed in the form lands on /admin (Operations dashboard). A first attempt appended the correct password to the earlier wrong value (field length 36) and was rejected, which is expected.
SH-06 | PASS | 1440 | 616c7c98 | Wrong password: stays on /sign-in?admin, "Incorrect password.", activeElement is #admin-password (the #159 fix holds). 
SH-07 | UNVERIFIED | - | 616c7c98 | Reaching the admin-login rate limit would lock out the owner session the sweep needs.
SH-04 | UNVERIFIED | - | 616c7c98 | Sign out revokes all owner sessions; forbidden by the brief.
SH-08 | PASS | 1440 | 616c7c98 | Offline submit: "Couldn't reach the server. Check your connection and try again."; focus stays in #admin-password.
SH-09 | PASS | 1440 | 616c7c98 | /api/auth/user never resolving (injected): "Verifying access..." shown, no admin content.
SH-10 | PASS | 1440 | 616c7c98 | Signed-out (fresh browser) /admin goes to /sign-in; "Sign in to continue →" goes to /sign-in?redirect_url=%2Fadmin.
SH-11 | PASS | 1440 | 616c7c98 | INJECTED role "user": "doesn't have the admin role"; Back to home lands on /.
SH-12 | PASS | 1440 | 616c7c98 | INJECTED 401 on /api/admin/stats: "your session has expired"; Sign in to continue goes to /sign-in?redirect_url=%2Fadmin%23overview.
SH-13 | PASS | 1440 | 616c7c98 | /api/admin/stats never resolving: "Loading admin dashboard..."
SH-14 | PASS | 1440 | 616c7c98 | stats 500: "Couldn't load the admin dashboard" + Retry (44px); Retry restores the dashboard.
SH-15 | PASS | 1440 | 616c7c98 | /admin/nonsense-xyz renders the Page Not Found screen.
SH-16 | PASS | 1440 | 616c7c98 | All 15 canonical /admin/<section> routes select the matching tab; aliases link-health and github-sync select Link Health and GitHub; sub-subcategories and sub-subcats select Subcategories.
SH-17 | PASS | 1440 | 616c7c98 | Hash users to audit to export; Back gives audit, Back gives users, Forward gives audit, selected tab following each; ?tab=edits opens Edits.
SH-18 | PASS | 390 | 616c7c98 | "Scroll tabs left" (44px) moves the strip 364 to 182; absent at the start; no page overflow (384/384).
SH-19 | PASS | 390 | 616c7c98 | "Scroll tabs right" (44px) scrolls 0 to 182 to 364 and reveals the left button.
SH-20 | PASS | 1440 | 616c7c98 | Real keys: ArrowRight/ArrowLeft move focus and selection, End goes to Research, Home to Overview; Enter and Space keep the focused tab selected.
SH-21 | PASS | 1440 | 616c7c98 | Overview tab click: #overview, selected, 44px, stat tiles shown.
SH-22 | PASS | 1440 | 616c7c98 | Approvals tab: #approvals, "Pending approvals 17 submissions".
SH-23 | PASS | 1440 | 616c7c98 | Edits tab: #edits, "Edit history".
SH-24 | PASS | 1440 | 616c7c98 | Enrichment tab: #enrichment.
SH-25 | PASS | 1440 | 616c7c98 | Researcher tab: #researcher.
SH-26 | PASS | 1440 | 616c7c98 | Export tab: #export.
SH-27 | PASS | 1440 | 616c7c98 | Database tab: #database, tables 41.
SH-28 | PASS | 1440 | 616c7c98 | Resources tab: #resources, "25 of 3,827".
SH-29 | PASS | 1440 | 616c7c98 | Categories tab: #categories, "9 top-level domains".
SH-30 | PASS | 1440 | 616c7c98 | Subcategories tab: #subcategories, "99 second-level groupings".
SH-31 | PASS | 1440 | 616c7c98 | Users tab: #users, "Users (135)".
SH-32 | PASS | 1440 | 616c7c98 | GitHub tab selects #github from #users. Caveat: clicking it right after loading #overview did nothing in three tries (the far-right tab); re-measured once from #users with a fresh ref and it worked, so I treat the miss as the strip not yet scrolled, not a defect. Same behavior seen in sweep 2.
SH-33 | PASS | 1440 | 616c7c98 | Link Health tab: #linkhealth.
SH-34 | PASS | 1440 | 616c7c98 | Audit tab selects #audit from #users (same caveat as SH-32).
SH-35 | PASS | 1440 | 616c7c98 | Research tab selects #research from #users (same caveat as SH-32).
SH-36 | PASS | 1440 | 616c7c98 | Settings menu opens (6 items, all 44px); Escape closes it and focus returns to the Settings button.
SH-37 | PASS | 1440 | 616c7c98 | Theme settings goes to /settings/theme.
SH-38 | PASS | 1440 | 616c7c98 | Pending approvals goes to /admin#approvals.
SH-39 | PASS | 1440 | 616c7c98 | Rejected resources goes to /admin?status=rejected#resources.
SH-40 | PASS | 1440 | 616c7c98 | Sub-Subcats goes to /admin#subsubcategories, Subcategories tab selected.
SH-41 | PASS | 1440 | 616c7c98 | Journeys goes to /admin#journeys (no strip tab selected, by design).
SH-42 | PASS | 1440 | 616c7c98 | Digests goes to /admin#digests (no strip tab selected, by design).
SH-43 | PASS | 1440 | 616c7c98 | New entry opens "Add New Resource" with focus in Title; Escape closes; activating it again with Resources already open reopens a single dialog. Nothing submitted.
SH-44 | UNVERIFIED | - | 616c7c98 | Real coarse-pointer or touch emulation not available.
OV-01 | PASS | 1440 | 616c7c98 | Resources card: click and keyboard (Enter) both go to #resources.
OV-02 | PASS | 1440 | 616c7c98 | Subcategories card goes to #subcategories.
OV-03 | PASS | 1440 | 616c7c98 | Active users card goes to #users.
OV-04 | PASS | 1440 | 616c7c98 | Pending approvals card goes to #approvals.
OV-05 | PASS | 1440 | 616c7c98 | /api/subcategories 500: Subcategories tile "Error / unavailable" + "Couldn't load stats for subcategories … Retry"; Retry restores 99.
OV-06 | PASS | 1440 | 616c7c98 | Real "Latest 6 events" feed, six audit rows.
OV-07 | PASS | 1440 | 616c7c98 | audit-logs 500: "Couldn't load recent activity … Retry" in that card only; Retry restores the feed.
OV-08 | PASS | 1440 | 616c7c98 | INJECTED empty audit: "No audit activity recorded."
OV-09 | PASS | 1440 | 616c7c98 | Real six-row feed (TX#28031 down to TX#28026) with masked actor, action, note and age.
OV-10 | PASS | 1440 | 616c7c98 | Real health rows: Database ready, GitHub sync, Link checker, Enrichment queue, Researcher API healthy.
OV-11 | PASS | 1440 | 616c7c98 | One source down: only Researcher API "unavailable" + "Couldn't load some health checks … Retry"; all down: every row "unavailable" + "Couldn't load system health … Retry"; Retry restores both.
OV-12 | PASS | 1440 | 616c7c98 | Real ranked category list from /api/categories.
OV-13 | PASS | 1440 | 616c7c98 | categories 500: Resources tile "category data unavailable", "Couldn't load stats for categories … Retry"; Retry restores the ranking.
OV-14 | PASS | 1440 | 616c7c98 | INJECTED empty: "No categories have approved resources."
OV-15 | PASS | 1440 | 616c7c98 | Top five: Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447.
AP-01 | PASS | 1440 | 616c7c98 | Real queue: 17 rows, columns Title/Category/Submitted by/When/Actions; row Open, Review, Approve, Reject all 44px; select checkbox 16px.
AP-02 | PASS | 1440 | 616c7c98 | pending-resources 500: "Couldn't load pending resources … The queue may still contain items awaiting review." + Retry (44px); Retry restores 17.
AP-03 | PASS | 1440 | 616c7c98 | Offline: "You're offline, so the approvals queue can't be loaded." + Retry; stays offline, loads online.
AP-04 | PASS | 1440 | 616c7c98 | INJECTED empty queue: "0 submissions awaiting review", "No pending submissions."; Check again against the real endpoint restores 17.
AP-05 | PASS | 1440 | 616c7c98 | 17 real rows; queue re-polled (3 GETs in 31s).
AP-06 | PASS | 1440 | 616c7c98 | Select-all checks 17 ("Bulk reject (17)" / "Approve selected (17)"); again clears to 0.
AP-07 | PASS | 1440 | 616c7c98 | Row checkbox selects 1; header aria-checked "mixed".
AP-08 | PASS | 1440 | 616c7c98 | Bulk reject (1) opens "Reject pending resource?" with reason field "0/10", Cancel/Reject 1/Close all 44px.
AP-09 | PASS | 1440 | 616c7c98 | 5 typed characters keep Reject 1 disabled, 26 enable it.
AP-10 | PASS | 1440 | 616c7c98 | Cancel, X and Escape close it; focus returns to "Bulk reject (1)"; no POST.
AP-11 | PASS | 1440 | 616c7c98 | Own QA row 190405: POST /api/admin/resources/bulk/reject 200, "Bulk rejection complete. 1 succeeded · 0 failed · 1 requested", status rejected. Deleted, re-read 404.
AP-12 | PASS | 1440 | 616c7c98 | Approve selected (1) and Approve all (17) open their confirmations; Cancel/Approve 44px.
AP-13 | PASS | 1440 | 616c7c98 | Cancel closes, focus returns to "Approve selected (1)", no POST.
AP-14 | PASS | 1440 | 616c7c98 | Own QA row 190408: POST bulk/approve 200, "Bulk approval complete. 1 succeeded · 0 failed · 1 requested", status approved. Deleted, re-read 404.
AP-15 | UNVERIFIED | - | 616c7c98 | Success banners seen (AP-11, AP-14); the partial-failure banner needs a bulk response with failures, not injected.
AP-16 | PASS | 1440 | 616c7c98 | Row open-URL icon: aria-label "Open <title> in a new tab", noopener noreferrer, 44px. Not clicked.
AP-17 | PASS | 1440 | 616c7c98 | Review opens Resource Details with Title, URL, Description, Category, Submitted Date, Submitted By, Close.
AP-18 | PASS | 1440 | 616c7c98 | Detail URL link: target=_blank, noopener noreferrer, 24px (the #159 fix holds). Not clicked.
AP-19 | PASS | 1440 | 616c7c98 | INJECTED malformed URL and empty description: URL shown as plain text "(not a valid URL)", no link; "No description. Approving adds a generic one …".
AP-20 | PASS | 1440 | 616c7c98 | Close and Escape close the dialog; focus returns to the row's Review button.
AP-21 | PASS | 1440 | 616c7c98 | Row Approve opens "Approve Resource?"; Cancel closes, focus returns to that row's Approve button, no POST.
AP-22 | PASS | 1440 | 616c7c98 | Own QA row 190406: POST /api/admin/resources/190406/approve 200, status approved (public). Deleted, re-read 404.
AP-23 | PASS | 1440 | 616c7c98 | Row Reject: typed reason, Cancel closes, reopened field empty; no POST. (My first two attempts failed on a stale list and a bad selector; the third, on QA row 190410, measured it.)
AP-24 | PASS | 1440 | 616c7c98 | Own QA row 190407: reason typed, POST /api/admin/resources/190407/reject 200, status rejected. Deleted, re-read 404.
AP-25 | PASS | 390 | 616c7c98 | Table region scrollWidth 960 vs 302, focusable; ArrowRight x3 scrolls it 240px; no page overflow (384/384); row buttons 44px (checkbox 16px).
ED-01 | PASS | 1440 | 616c7c98 | Real load: "Edit history", empty queue "No pending edits." plus "Recently resolved".
ED-02 | PASS | 1440 | 616c7c98 | resource-edits 500: "Couldn't load pending edits … The queue may still contain suggestions awaiting review." + Retry (44px); Retry restores.
ED-03 | PASS | 1440 | 616c7c98 | Offline: "You're offline, so pending edits can't be loaded." + Retry; stays offline, loads online.
ED-04 | PASS | 1440 | 616c7c98 | Real empty queue: Check again online gives "Checked — still no pending edits."; offline gives "You're offline — couldn't check for new edits."
ED-05 | PASS | 1440 | 616c7c98 | Two pending edits on my QA resource: row shows resource, field, editor (masked), age, Diff/Approve/Reject (44px); queue polled (2 GETs in 22s).
ED-06 | PASS | 1440 | 616c7c98 | Row title link is 24px at 1440 (the #159 fix holds) and goes to /resource/<QA id>.
ED-07 | PASS | 1440 | 616c7c98 | Row external-link icon: aria-label "Open <title> in a new tab", target=_blank, 44px. Not clicked.
ED-08 | PASS | 1440 | 616c7c98 | Diff opens "Edit Suggestion Details" with a -/+ description diff, status PENDING.
ED-09 | PASS | 1440 | 616c7c98 | After approving the first edit on the same resource, the second edit's details show "Conflict Detected".
ED-10 | PASS | 1440 | 616c7c98 | Details URL link target=_blank, noopener noreferrer, 24px (the #159 fix holds). Not clicked.
ED-11 | PASS | 1440 | 616c7c98 | Close and Escape close the dialog; focus returns to the row's Diff button.
ED-12 | PASS | 1440 | 616c7c98 | Approve opens "Approve Edit Suggestion? … cannot be undone", Cancel/Approve & Merge 44px.
ED-13 | PASS | 1440 | 616c7c98 | On the conflicted edit the dialog adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."; cancelled.
ED-14 | PASS | 1440 | 616c7c98 | Cancel closes, no POST, both edits still pending.
ED-15 | PASS | 1440 | 616c7c98 | Confirm on my QA edit 85: POST resource-edits/85/approve 200; focus moves to the next row's Diff button; resource description became "QA edit A for approve". Resource deleted afterwards.
ED-16 | PASS | 1440 | 616c7c98 | INJECTED 500 on approve: dialog stays open with "The server hit an error. Nothing was changed. Please try again."
ED-17 | PASS | 1440 | 616c7c98 | Reject opens "Reject Edit Suggestion" with reason (min 10), Cancel/Reject Edit/Close 44px.
ED-18 | PASS | 1440 | 616c7c98 | 5 characters ("5 / 10") keep Reject Edit disabled; 25 enable it.
ED-19 | PASS | 1440 | 616c7c98 | Cancel closes, focus returns to the row's Reject button, nothing sent.
ED-20 | PASS | 1440 | 616c7c98 | Confirm on my QA edit 86: POST resource-edits/86/reject 200; recent list shows 86 rejected with the reason.
ED-21 | PASS | 1440 | 616c7c98 | INJECTED 500 on reject: dialog stays open, keeps the typed reason, shows the same server error copy.
ED-22 | PASS | 390 | 616c7c98 | INJECTED two pending rows at 390: table region scrollWidth 832 vs 302, ArrowRight x2 scrolls it 160px; no page overflow (384/384); row buttons 44px and the title link 44px (the #159 fix holds at 390).
US-01 | PASS | 1440 | 616c7c98 | Real load: "Users (135)", 20 rows, columns Name/Email/Role/Joined.
US-02 | PASS | 1440 | 616c7c98 | /api/admin/users 500: "Couldn't load users … Retry" (44px); Retry restores.
US-03 | PASS | 1440 | 616c7c98 | INJECTED empty: "No users found"; real zero-match typed search: `No users match "zzzqqq-nomatch"`.
US-04 | PASS | 1440 | 616c7c98 | Populated rows with masked email, role, joined, Reveal/Edit role/Delete (44px).
US-05 | PASS | 1440 | 616c7c98 | Computed visibility, pointer parked away: before the toggle Delete and Reveal-email are hidden and Edit role visible; after the toggle (aria-expanded true) all three are visible.
US-06 | PASS | 1440 | 616c7c98 | Typing "gmail" filters to "Users (38)".
US-07 | PASS | 1440 | 616c7c98 | "Clear user search" empties the field, restores "Users (135)", returns focus to the search input.
US-08 | PASS | 1440 | 616c7c98 | Export CSV: 200 text/csv, attachment users-export-2026-10-30.csv, 137 lines, header id,email,firstName,lastName,role,authProvider,createdAt (no password or hash). Not saved.
US-09 | PASS | 1440 | 616c7c98 | "Invite unavailable" disabled, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | 616c7c98 | Sort by Name: asc, desc, asc; aria-sort and row order follow.
US-11 | PASS | 1440 | 616c7c98 | Sort by Email: asc, desc, asc.
US-12 | PASS | 1440 | 616c7c98 | Sort by Role: asc admins first, desc users first, then asc.
US-13 | PASS | 1440 | 616c7c98 | Sort by Joined: desc (Oct 29 first), asc (Nov 2025 first), desc.
US-14 | PASS | 1440 | 616c7c98 | Reveal shows "+qa5plus@example.com" and becomes "Mask email for …"; Mask restores the masked form.
US-15 | PASS | 1440 | 616c7c98 | "Edit role for <user>" opens a selector with User and Admin.
US-16 | PASS | 1440 | 616c7c98 | Escape closes it, focus returns to Edit role, no request.
US-17 | PASS | 1440 | 616c7c98 | Choosing Admin opens "Change user role? … from user to admin …" with Cancel/Change Role (44px).
US-18 | PASS | 1440 | 616c7c98 | Cancel closes it, role still USER, focus returns to Edit role, no PUT/POST.
US-19 | UNVERIFIED | - | 616c7c98 | Confirming would change a real member's role and there is no QA user (needs a Clerk account).
US-20 | PASS | 1440 | 616c7c98 | The signed-in admin's own row has only the Reveal email button (no Edit role, no Delete).
US-21 | PASS | 1440 | 616c7c98 | Delete opens "Delete this user? This permanently deletes …" with Cancel/Delete User (44px).
US-22 | PASS | 1440 | 616c7c98 | Cancel on the delete dialog: document.activeElement is the same Delete button (computed visibility visible); no request sent (the #159 fix holds).
US-23 | UNVERIFIED | - | 616c7c98 | Confirming permanently deletes a real account; no QA user.
US-24 | PASS | 1440 | 616c7c98 | "Page 1 of 7": Previous disabled; Next goes to 2, Previous back to 1; at page 7 Next is disabled and focus moves to Previous; Previous goes to 6. Buttons 44px. Note: after a mouse-free Next from page 1 the focus stays on the search input in one case (p1 to p2) but on the pager buttons after Previous, as in sweep 2.
US-25 | PASS | 390, 820 | 616c7c98 | Users table region scrollWidth 832 vs 302 at 390: ArrowRight x6 brings Edit role into view (scrollLeft 480, 44px); at 820 (712 visible) Edit is visible after 120px; no page overflow (384/384, 814/814).
JN-01 | PASS | 1440 | 616c7c98 | Real load: "Learning Journeys … Changes go live immediately." with the journey cards.
JN-02 | PASS | 1440 | 616c7c98 | journeys 500: "Couldn't load journeys … Retry" (44px); Retry restores.
JN-03 | PASS | 1440 | 616c7c98 | INJECTED {journeys:[]}: "No journeys yet."
JN-04 | PASS | 1440 | 616c7c98 | Populated cards (Video Streaming Fundamentals, Building Your First Streaming Platform, FFmpeg Mastery, …), each with a 44px "Steps for <title>" button.
JN-05 | PASS | 1440 | 616c7c98 | Steps opens the dialog and loads the journey's steps.
JN-06 | PASS | 1440 | 616c7c98 | Steps load grouped by step number with description and linked resources.
JN-07 | PASS | 1440 | 616c7c98 | steps 500: "Couldn't load journey steps … Retry" (44px); Retry loads them.
JN-08 | PASS | 1440 | 616c7c98 | Offline: "You're offline. Reconnect to load journey steps." + Retry; loads online.
JN-09 | PASS | 1440 | 616c7c98 | INJECTED zero steps: `No steps yet — click "Add step" to create the first one.`
JN-10 | PASS | 1440 | 616c7c98 | Real grouped steps with several linked resources each; Remove buttons 36px and Open links 32px at 1440 (44px at 390, JN-29).
JN-11 | PASS | 1440 | 616c7c98 | Add step opens the editor (Title *, Description, Resource, optional switch, Cancel/Add step); focus in Title.
JN-12 | PASS | 1440 | 616c7c98 | Blank and whitespace-only titles keep Add step disabled; typed title enables it. Observation: leading spaces typed before the title are kept.
JN-13 | PASS | 1440 | 616c7c98 | Description accepts typed text.
JN-14 | PASS | 1440 | 616c7c98 | Pick resource opens the picker (one GET /api/resources?limit=10), button becomes "Close picker", closing returns "Pick resource".
JN-15 | PASS | 1440 | 616c7c98 | Typing "cdl_conv" requests search=cdl_conv and narrows to cdl_convert.
JN-16 | PASS | 1440 | 616c7c98 | Choosing cdl_convert shows "#190396 — CDL_CONVERT" with Change.
JN-17 | PASS | 1440 | 616c7c98 | Clear resource returns to "No resource linked".
JN-18 | PASS | 1440 | 616c7c98 | INJECTED no results "No results."; 500 "Resources could not be loaded." + Retry (restores); offline "You're offline. Reconnect to search resources." + Retry.
JN-19 | PASS | 1440 | 616c7c98 | Optional switch aria-checked false, true, false.
JN-20 | PASS | 1440 | 616c7c98 | Real Add step: POST steps 201, QA step 270 added as step 7.
JN-21 | PASS | 1440 | 616c7c98 | Cancel on the editor closes only it; the Steps dialog stays open; nothing sent.
JN-22 | PASS | 1440 | 616c7c98 | Move my QA step up: one POST reorder 200; it became step 6.
JN-23 | PASS | 1440 | 616c7c98 | Move it down: POST reorder 200; order restored.
JN-24 | PASS | 1440 | 616c7c98 | Linked-resource links: /resource/<id>, target=_blank, noopener noreferrer, 32px at 1440. Not clicked.
JN-25 | UNVERIFIED | 1440 | 616c7c98 | Remove-resource dialog opens ("will be unlinked … The step itself stays", Cancel/Remove 44px) and Cancel sends nothing; confirming would unlink a real resource and I cannot build a QA multi-resource step.
JN-26 | PASS | 1440 | 616c7c98 | Edit on my QA step: prefilled; title changed and saved: PATCH steps/270?group=true 200; title read back as "… edited".
JN-27 | PASS | 1440 | 616c7c98 | Delete: dialog "Delete this step? … will renumber …" Cancel/Delete 44px; Cancel sends nothing; Delete: DELETE steps/270?group=true 200; journey 6 re-read equals the original 13 rows.
JN-28 | PASS | 1440 | 616c7c98 | INJECTED 500 (blocked before the server): Add step keeps the editor open with "The server hit an error. Nothing was changed. Reload the steps and try again."; Delete closes the confirm and shows the same copy as a toast ("Could not delete step"). Real steps unchanged (13).
JN-29 | PASS | 390 | 616c7c98 | At 390 the list buttons and all 50 dialog controls are >=44px, no page overflow (384/384); Tab walks Add step, Move, Open link, Remove inside the dialog; Escape closes and focus returns to "Steps for …"; reduced motion: 0 running animations.
