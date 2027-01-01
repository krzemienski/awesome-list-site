# S2-3 admin shell, queues, users, journeys (sweep 2)
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence. Evidence in s2-evidence/. Start rev e30ad1c7.
SH-01 | PASS | 1440 | e30ad1c7 | Real click on the header "Admin" link (24px inline) from / lands on /admin (Operations dashboard). SH-01.png
SH-02 | PASS | 1440 | e30ad1c7 | The sidebar "Admin" link (44px) from /settings lands on /admin. SH-02.png
SH-03 | PASS | 1440 | e30ad1c7 | "Admin, account menu" opens a menu (Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out); real click on Admin lands on /admin. SH-03.png
SH-05 | PASS | 1440 | e30ad1c7 | Real typed owner password on /sign-in?admin: Sign in lands on the admin dashboard (password not recorded). SH-05-after.png
SH-06 | PASS | 1440 | e30ad1c7 | Wrong password: stays on /sign-in?admin, inline "Incorrect password." Observation: document.activeElement is BODY after the failed submit, so keyboard focus is dropped rather than returned to the field or button. SH-06-wrong.png
SH-07 | UNVERIFIED | - | e30ad1c7 | Reaching the admin-login rate limit would lock the owner out of the very session the sweep needs; not attempted.
SH-08 | PASS | 1440 | e30ad1c7 | Offline submit: "Couldn't reach the server. Check your connection and try again." SH-08-offline.png
SH-04 | UNVERIFIED | - | e30ad1c7 | "Sign out" revokes ALL owner sessions in production with no confirm; the brief forbids clicking it. The menu item is present (SH-03).
SH-09 | PASS | 1440 | e30ad1c7 | /api/auth/user never resolving (injected hang): "Verifying access..." shown, no dashboard and no admin content leaked. SH-09-pending.png
SH-10 | PASS | 1440 | e30ad1c7 | Signed out (fresh browser) /admin redirects to /sign-in; the signed-in-guard click on "Sign in to continue →" goes to /sign-in?redirect_url=%2Fadmin. SH-10-signedout.png
SH-11 | PASS | 1440 | e30ad1c7 | INJECTED /api/auth/user role "user": "You don't have permission to view this page … doesn't have the admin role." Back to home → lands on /. SH-11-nonadmin.png
SH-12 | PASS | 1440 | e30ad1c7 | INJECTED 401 on /api/admin/stats: "You must be signed in as an administrator … your session has expired — sign in again"; "Sign in to continue →" goes to "/sign-in?redirect_url=%2Fadmin%23overview". SH-12-401.png
SH-13 | PASS | 1440 | e30ad1c7 | /api/admin/stats never resolving: "Loading admin dashboard..." with the masthead shown. No skeleton rows (text loader only). SH-13-pending.png
SH-14 | PASS | 1440 | e30ad1c7 | /api/admin/stats 500: "Couldn't load the admin dashboard" + Retry (44px); with the injection off, Retry loads the dashboard. SH-14-fail.png
SH-15 | PASS | 1440 | e30ad1c7 | /admin/nonsense-xyz renders the "Page Not Found" screen (no dashboard, no crash). SH-15-unknown.png
SH-16 | PASS | 1440 | e30ad1c7 | /admin/<section> for all 15 canonical sections selects the matching tab; aliases link-health, github-sync select Link Health and GitHub; sub-subcategories and sub-subcats select the Subcategories tab (where Sub-Subcategories live).
SH-17 | PASS | 1440 | e30ad1c7 | Hash change users to audit to export, then Back/Forward walks audit, users and audit again with the selected tab following; ?tab=edits opens Edits, pushState ?tab=github selects GitHub, Back returns to Edits. SH-17.png
SH-18 | PASS | 390 | e30ad1c7 | "Scroll tabs left" (44px) moves the strip from scrollLeft 364 back to 182; absent at the start. SH-18-390.png
SH-19 | PASS | 390 | e30ad1c7 | "Scroll tabs right" (44px) scrolls the strip 0 to 182 to 364 (max 1303) and reveals the left button; no page overflow (384/384). SH-19-390.png
SH-20 | PASS | 1440 | e30ad1c7 | Roving tabs with real keys: ArrowRight/ArrowLeft move focus and select (Overview to Approvals to Edits, back to Edits), End goes to Research, Home to Overview; Enter and Space on a focused tab keep it selected. Selection follows focus, so there is no separate activate step. SH-20.png
SH-21 | PASS | 1440 | e30ad1c7 | Real click on the Overview tab: #overview, tab selected (44px), panel shows the stat tiles.
SH-22 | PASS | 1440 | e30ad1c7 | Approvals tab: #approvals, "Pending approvals 17 submissions awaiting review".
SH-23 | PASS | 1440 | e30ad1c7 | Edits tab: #edits, "Edit history".
SH-24 | PASS | 1440 | e30ad1c7 | Enrichment tab: #enrichment, last batch #35 shown.
SH-25 | PASS | 1440 | e30ad1c7 | Researcher tab: #researcher, "Run a research task".
SH-26 | PASS | 1440 | e30ad1c7 | Export tab: #export, link check #9 shown.
SH-27 | PASS | 1440 | e30ad1c7 | Database tab: #database, tables 41, migrations 34.
SH-28 | PASS | 1440 | e30ad1c7 | Resources tab: #resources, "Resources (25 of 3,827)".
SH-29 | PASS | 1440 | e30ad1c7 | Categories tab: #categories, "9 top-level domains".
SH-30 | PASS | 1440 | e30ad1c7 | Subcategories tab: #subcategories, "99 second-level groupings". Return from Sub-Subcats not separately driven; SH-40 lands on the Subcategories tab.
SH-31 | PASS | 1440 | e30ad1c7 | Users tab: #users, "Users (135)".
SH-32 | PASS | 1440 | e30ad1c7 | GitHub tab: #github, panel "krzemienski/awesome-video master · last sync Jul 20, 2026 · 49 sync jobs". First attempt in a batch of clicks left Users selected; a repeat from #users with a fresh snapshot ref selected GitHub (so I treat the first miss as stale-ref, not a defect). SH-32.png
SH-33 | PASS | 1440 | e30ad1c7 | Link Health tab: #linkhealth, counters shown.
SH-34 | PASS | 1440 | e30ad1c7 | Audit tab: #audit, "Audit log".
SH-35 | PASS | 1440 | e30ad1c7 | Research tab: #research, "Research workspace".
SH-36 | PASS | 1440 | e30ad1c7 | Settings menu opens (Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests; all 44px); Escape closes it and focus returns to the Settings button. SH-36-open.png
SH-37 | PASS | 1440 | e30ad1c7 | Theme settings goes to /settings/theme ("Theme Settings"). SH-37.png
SH-38 | PASS | 1440 | e30ad1c7 | Pending approvals goes to /admin#approvals. SH-38.png
SH-39 | PASS | 1440 | e30ad1c7 | Rejected resources goes to /admin?status=rejected#resources; the list shows "Resources (25 of 147) … Filters applied". SH-39.png
SH-40 | PASS | 1440 | e30ad1c7 | Sub-Subcats goes to /admin#subsubcategories, Subcategories tab selected. SH-40.png
SH-41 | PASS | 1440 | e30ad1c7 | Journeys goes to /admin#journeys (no strip tab is highlighted; Journeys has no tab in the strip). SH-41.png
SH-42 | PASS | 1440 | e30ad1c7 | Digests goes to /admin#digests (no strip tab highlighted, same as Journeys). SH-42.png
SH-43 | PASS | 1440 | e30ad1c7 | New entry opens "Add New Resource" with focus in the Title input; Escape closes without creating anything; activating it again with Resources already open reopens one dialog (not a stacked second one). Nothing submitted. SH-43-first.png, SH-43-second.png
SH-44 | UNVERIFIED | - | e30ad1c7 | Real coarse pointer / touch sweep needs touch emulation not available here; keyboard and 390 strip rows are covered above.
OV-01 | PASS | 1440 | e30ad1c7 | Resources card: real click and keyboard (focus + Enter) both go to #resources, Resources tab selected. OV-01.png
OV-02 | PASS | 1440 | e30ad1c7 | Subcategories card goes to #subcategories.
OV-03 | PASS | 1440 | e30ad1c7 | Active users card goes to #users.
OV-04 | PASS | 1440 | e30ad1c7 | Pending approvals card goes to #approvals. OV-04.png
OV-05 | PASS | 1440 | e30ad1c7 | /api/subcategories 500: the Subcategories tile shows "Error / unavailable", banner "Couldn't load stats for subcategories … Retry"; Retry (injection off) restores 99. OV-05-fail.png
OV-06 | PASS | 1440 | e30ad1c7 | Real load: "Latest 6 events" with six audit rows from /api/admin/audit-logs. OV-all-1440.png
OV-07 | PASS | 1440 | e30ad1c7 | audit-logs 500: "Couldn't load recent activity … Retry" in the card only, other cards intact; Retry restores the feed. OV-07-fail.png
OV-08 | PASS | 1440 | e30ad1c7 | INJECTED empty audit: "No audit activity recorded." OV-08-empty.png
OV-09 | PASS | 1440 | e30ad1c7 | Real six-row feed (TX#28000 to TX#27995) with masked actor, action chip, note and relative time. OV-all-1440.png
OV-10 | PASS | 1440 | e30ad1c7 | Real health rows all populated: Database ready, GitHub sync Completed 101d ago, Link checker last 2d ago 20 broken, Enrichment queue last run cancelled, Researcher API healthy. OV-all-1440.png
OV-11 | PASS | 1440 | e30ad1c7 | One source down (/api/health/ai 500): only Researcher API shows "unavailable" plus "Couldn't load some health checks … Retry"; all sources down: every row "unavailable", "Couldn't load system health … Retry"; Retry restores both. OV-11-one.png, OV-11-all.png
OV-12 | PASS | 1440 | e30ad1c7 | Real load: ranked category list from /api/categories (Media Tools 705 first). OV-all-1440.png
OV-13 | PASS | 1440 | e30ad1c7 | /api/categories 500: Resources tile "category data unavailable", banner "Couldn't load stats for categories … Retry"; Retry restores the ranking. OV-13-fail.png
OV-14 | PASS | 1440 | e30ad1c7 | INJECTED empty categories: "No categories have approved resources." OV-14-empty.png
OV-15 | PASS | 1440 | e30ad1c7 | Top five ranking in descending order: Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447. OV-all-1440.png
AP-01 | PASS | 1440 | e30ad1c7 | Real load: "Pending approvals 17 submissions awaiting review", columns Title/Category/Submitted by/When/Actions, per-row Open (44px), Review (44px), Approve (44px), Reject (44px). Note: the row select checkbox is 16px. AP-01.png
AP-02 | PASS | 1440 | e30ad1c7 | /api/admin/pending-resources 500: "Couldn't load pending resources … The queue may still contain items awaiting review." + Retry (44px); Retry (injection off) restores 17 rows. AP-02-fail.png
AP-03 | PASS | 1440 | e30ad1c7 | Offline: "You're offline, so the approvals queue can't be loaded. It may still contain items awaiting review." + Retry; Retry while still offline keeps the message, online it loads the queue. AP-03-offline.png
AP-04 | PASS | 1440 | e30ad1c7 | INJECTED empty queue: "0 submissions awaiting review", "No pending submissions.", Bulk reject and Approve all disabled, Check again (44px); Check again against the real endpoint restores 17; offline it adds "You're offline — couldn't check for new submissions." AP-04-empty.png, AP-04-offline.png
AP-05 | PASS | 1440 | e30ad1c7 | Populated table of 17 real submissions; the queue endpoint is re-polled (3 GETs in a 33s window). AP-05.png
AP-06 | PASS | 1440 | e30ad1c7 | Select-all checks 17 rows and the toolbar becomes "Bulk reject (17)" / "Approve selected (17)"; toggling again clears to 0. AP-06-all.png
AP-07 | PASS | 1440 | e30ad1c7 | Row checkbox selects 1 ("Bulk reject (1)"), the header checkbox shows aria-checked=mixed.
AP-08 | PASS | 1440 | e30ad1c7 | Bulk reject (1) opens "Reject pending resource?" with a reason textarea ("0/10 characters minimum"), Cancel/Reject 1 (disabled)/Close all 44px, focus in the textarea. AP-08-dialog.png
AP-09 | PASS | 1440 | e30ad1c7 | Typed with real keys: 5 chars keeps "Reject 1" disabled (5/10), 26 chars enables it. AP-09-valid.png
AP-10 | PASS | 1440 | e30ad1c7 | Cancel button, X (Close) and Escape each close the dialog, focus returns to "Bulk reject (1)", the selection is kept, no POST was sent.
AP-11 | PASS | 1440 | e30ad1c7 | On my own QA row 190398 only: POST /api/admin/resources/bulk/reject 200, banner "Bulk rejection complete. 1 succeeded · 0 failed · 1 requested", row gone from the queue, status rejected. Deleted afterwards and re-read absent (404). AP-11-after.png
AP-12 | PASS | 1440 | e30ad1c7 | Approve selected (1) opens "Approve pending resource? … 1 pending resource and add it to the public catalog"; Approve all opens "Approve pending resources? … 17 pending resources". Both Cancel/Approve 44px. AP-12-dialog.png, AP-12-all-dialog.png
AP-13 | PASS | 1440 | e30ad1c7 | Cancel (and Escape) close the approve dialog, focus returns to the trigger, no POST. 
AP-14 | PASS | 1440 | e30ad1c7 | On my own QA row 190401 only: POST /api/admin/resources/bulk/approve 200, "Bulk approval complete. 1 succeeded · 0 failed · 1 requested". Deleted afterwards, re-read absent. AP-14-outcome.png
AP-15 | UNVERIFIED | 1440 | e30ad1c7 | Success banners seen (AP-11, AP-14). The partial-failure banner needs a bulk response with failures, which I did not inject.
AP-16 | PASS | 1440 | e30ad1c7 | Row open-URL icon: aria-label "Open <title> in a new tab", target=_blank, rel=noopener noreferrer, 44px. Not clicked (example.com).
AP-17 | PASS | 1440 | e30ad1c7 | Review opens "Resource Details" with Title, URL, Description, Category, Submitted Date, Submitted By and Close. AP-17-review.png
AP-18 | FAIL | 1440 | e30ad1c7 | Detail URL is a link, target=_blank, rel=noopener noreferrer. Observation: it is 20px tall at 1440, under the 24px inline-link floor. Not clicked.
AP-19 | PASS | 1440 | e30ad1c7 | INJECTED malformed URL and empty description: "htp:/not a url (not a valid URL)" shown as plain text (no link), "No description. Approving adds a generic one built from the title and site". AP-19-malformed.png
AP-20 | PASS | 1440 | e30ad1c7 | Close button and Escape both close Resource Details, focus returns to the row's Review button.
AP-21 | PASS | 1440 | e30ad1c7 | Row Approve opens "Approve Resource? … added to the public catalog"; Cancel closes, focus returns to the row Approve button, no POST. AP-21-dialog.png
AP-22 | PASS | 1440 | e30ad1c7 | On my own QA row 190399: POST /api/admin/resources/190399/approve 200; the row left the queue and /api/resources/190399 showed status approved (public). Deleted immediately, re-read 404.
AP-23 | PASS | 1440 | e30ad1c7 | Row Reject opens "Reject Resource?" (min 10 characters); typed reason, Cancel closes, reopening shows the reason cleared; no POST. AP-23-dialog.png
AP-24 | PASS | 1440 | e30ad1c7 | On my own QA row 190400: reason typed, Reject enabled, POST /api/admin/resources/190400/reject 200, row left the queue, status rejected. Deleted, re-read absent.
AP-25 | PASS | 390 | e30ad1c7 | Table region scrollWidth 960 vs 302 visible, focusable (tabindex 0): ArrowRight x3 scrolls it to 240px; the page itself does not overflow (384/384). Row action buttons 44px; checkbox 16px. AP-25-390.png
ED-01 | PASS | 1440 | e30ad1c7 | Real load of /admin#edits: heading "Edit history", pending table, and the "Recently resolved" list below it. At first load the queue was empty ("No pending edits."). ED-01.png
ED-02 | PASS | 1440 | e30ad1c7 | /api/admin/resource-edits 500: "Couldn't load pending edits … The queue may still contain suggestions awaiting review." + Retry (44px); Retry restores the view. ED-02-fail.png
ED-03 | PASS | 1440 | e30ad1c7 | Offline: "You're offline, so pending edits can't be loaded." + Retry; Retry offline keeps the message, online it loads. ED-03-offline.png
ED-04 | PASS | 1440 | e30ad1c7 | Real empty queue: "No pending edits."; Check again online gives "Checked — still no pending edits."; offline gives "You're offline — couldn't check for new edits." ED-04-empty.png
ED-05 | PASS | 1440 | e30ad1c7 | Two pending edits on my QA resource 190402 (created via the member suggestion API as the owner): rows show resource, field, editor (masked), age, Diff/Approve/Reject (44px each); the queue is re-polled (2 GETs in 22s, refetchInterval 10s). ED-05.png
ED-06 | FAIL | 1440 | e30ad1c7 | The row's resource title link (16px tall) goes to /resource/190402. 
ED-07 | PASS | 1440 | e30ad1c7 | The row's external-link icon has aria-label "Open <title> in a new tab", target=_blank, 44px. Not clicked (example.com).
ED-08 | PASS | 1440 | e30ad1c7 | Diff opens "Edit Suggestion Details": resource info, "Proposed Changes" with the description shown as a -/+ line diff, status PENDING. ED-08-diff.png
ED-09 | PASS | 1440 | e30ad1c7 | After approving the first edit on the same resource, the second edit's details show "Conflict Detected — The resource has been modified since this edit was suggested." ED-09-conflict.png
ED-10 | FAIL | 1440 | e30ad1c7 | Resource URL in Edit Details is a link, target=_blank, rel=noopener noreferrer; it is 17px tall, under the 24px inline floor. Not clicked.
ED-11 | PASS | 1440 | e30ad1c7 | Close and Escape both close the dialog and return focus to the row's Diff button.
ED-12 | PASS | 1440 | e30ad1c7 | Approve opens "Approve Edit Suggestion? … cannot be undone" with Cancel and Approve & Merge (44px). ED-12-dialog.png
ED-13 | PASS | 1440 | e30ad1c7 | On the conflicted edit the approve dialog adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes." Cancelled, nothing sent. ED-13-conflict-approve.png. Observation: a snapshot-ref click on this button did nothing once while a direct click worked.
ED-14 | PASS | 1440 | e30ad1c7 | Cancel closes the approve dialog, no POST, the edit stays pending (82 and 83 both still pending in the API).
ED-15 | PASS | 1440 | e30ad1c7 | Confirm Approve & Merge on my QA edit 82: POST /api/admin/resource-edits/82/approve 200, row left the queue, focus moved to the next row's Diff button, /api/resources/190402 description became "QA edit A for approve". Resource deleted afterwards. ED-15-after.png
ED-16 | PASS | 1440 | e30ad1c7 | INJECTED 500 on approve: the dialog stays open and shows "The server hit an error. Nothing was changed. Please try again." ED-16-failed.png
ED-17 | PASS | 1440 | e30ad1c7 | Reject opens "Reject Edit Suggestion" with a reason field (min 10), Cancel/Reject Edit/Close (44px). ED-17-dialog.png
ED-18 | PASS | 1440 | e30ad1c7 | Real typing: 5 chars "5 / 10" keeps Reject Edit disabled; 25 chars enables it. ED-18-valid.png
ED-19 | PASS | 1440 | e30ad1c7 | Cancel closes the reject dialog, focus returns to the row's Reject button, nothing sent.
ED-20 | PASS | 1440 | e30ad1c7 | Confirm Reject on my QA edit 83: POST /api/admin/resource-edits/83/reject 200, row left the queue, recent list shows 83 rejected with the reason. ED-20-after.png
ED-21 | PASS | 1440 | e30ad1c7 | INJECTED 500 on reject: the dialog stays open, keeps the typed reason, shows "The server hit an error. Nothing was changed. Please try again." ED-21-failed.png
ED-22 | PASS | 390 | e30ad1c7 | INJECTED two pending rows at 390: table region "Pending edits table, scrollable" scrollWidth 832 vs 302 visible, keyboard ArrowRight x2 scrolls it 160px; page does not overflow (384/384); row buttons 44px. ED-22-390.png
US-01 | PASS | 1440 | e30ad1c7 | Real load of /admin#users: "Users (135)", 20 rows per page, "Page 1 of 7". 
US-02 | PASS | 1440 | e30ad1c7 | /api/admin/users 500: "Couldn't load users … Retry" (44px); Retry restores the list. US-02-fail.png
US-03 | PASS | 1440 | e30ad1c7 | INJECTED empty catalog: "Users (0)" + "No users found"; real zero-match search typed with real keys: `No users match "zzzqqq-nomatch"`. US-03-empty.png, US-03-nomatch.png
US-04 | PASS | 1440 | e30ad1c7 | Populated rows: Name, Email (masked a•••@domain), Role, Joined, and Edit; each row has Reveal email, Edit role and Delete user buttons, 44px. US-04.png
US-05 | PASS | 1440, 390 | e30ad1c7 | Corrected after re-measuring computed visibility (my first pass compared layout and a screenshot, which was wrong). Pointer parked away from the rows: before the toggle the Delete and Reveal-email buttons are visibility:hidden (they keep their layout slot) and Edit role is visible; after the toggle (label "Hide row actions", aria-expanded true, shell class admin-ops-users-shell--tools-open) all three are visible. The buttons also show on row hover, which is why a screenshot with the pointer over a row looks identical in both states. US-05-shown.png and the 390 screenshots do not show the difference.
US-06 | PASS | 1440 | e30ad1c7 | Typing "gmail" filters to "Users (38)" (GET ...?q=gmail); appending "zzzz" gives the no-match message. US-06.png
US-07 | PASS | 1440 | e30ad1c7 | "Clear user search" empties the field, restores "Users (135)" and returns focus to the search input.
US-08 | PASS | 1440 | e30ad1c7 | "Export CSV" is a download link to /api/admin/users/export; the endpoint returns 200 text/csv with attachment filename users-export-2026-10-30.csv, 137 lines, header id,email,firstName,lastName,role,authProvider,createdAt (no password or hash column). Not saved to disk.
US-09 | PASS | 1440 | e30ad1c7 | "Invite unavailable" is disabled, 44px, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | e30ad1c7 | Sort by Name: click 1 ascending (sortBy=name&sortDir=asc), click 2 descending, click 3 ascending again; aria-sort follows; row order changes accordingly.
US-11 | PASS | 1440 | e30ad1c7 | Sort by Email: asc, desc, asc (sortBy=email); aria-sort follows.
US-12 | PASS | 1440 | e30ad1c7 | Sort by Role: asc puts ADMIN rows first, desc puts USER rows first, toggles back on the third click.
US-13 | PASS | 1440 | e30ad1c7 | Sort by Joined: first click descending (newest first, Oct 29), second ascending (Nov 18, 2025 first), third descending. US-13.png
US-14 | PASS | 1440 | e30ad1c7 | Reveal email shows the full address ("+qa5plus@example.com") and the control becomes "Mask email for …"; Mask restores "+•••@example.com". US-14-revealed.png
US-15 | PASS | 1440 | e30ad1c7 | "Edit role for <user>" opens a role selector with User and Admin. US-15-selector.png
US-16 | PASS | 1440 | e30ad1c7 | Escape closes the selector with no change; focus returns to the Edit role button; no request sent.
US-17 | PASS | 1440 | e30ad1c7 | Choosing Admin opens "Change user role? This will change +•••@example.com from user to admin. Admins have full access … " with Cancel and Change Role (44px). US-17-dialog.png
US-18 | PASS | 1440 | e30ad1c7 | Cancel closes it, the role cell still reads USER, focus returns to Edit role, no PUT/POST sent.
US-19 | UNVERIFIED | - | e30ad1c7 | Confirming Change Role would change the role of a real member; there is no QA user in the system and creating one needs a Clerk account (out of grant). Not confirmed.
US-20 | PASS | 1440 | e30ad1c7 | The signed-in admin's own row ("Admin User", ADMIN) has only the Reveal email button; Edit role and Delete are absent, so you cannot demote or delete yourself. US-20-self.png
US-21 | PASS | 1440 | e30ad1c7 | Delete opens "Delete this user? This permanently deletes … sign-in identity, bookmarks, favorites, progress, and API keys … signed out everywhere …" with Cancel and Delete User (44px). US-21-dialog.png
US-22 | PASS | 1440 | e30ad1c7 | Cancel closes it, nothing sent. Observation: focus lands on the row's "Edit role" button rather than the "Delete user" button that opened the dialog.
US-23 | UNVERIFIED | - | e30ad1c7 | Confirming Delete User permanently deletes a real account; no QA user exists. Not confirmed.
US-24 | PASS | 1440 | e30ad1c7 | "Page 1 of 7": Previous disabled; Next steps pages 2, 3 (rows change), Previous returns to 2; at the last page Next is disabled and focus moves to Previous; Previous from 7 goes to 6. Both buttons 44px. US-24-last.png
US-25 | PASS | 390, 820 | e30ad1c7 | "Users table, scrollable" region: at 390 scrollWidth 832 vs 302, Edit starts off-screen (x 743) and ArrowRight scrolls it into view (scrollLeft 480, Edit 44px); at 820 scrollWidth 832 vs 712, Edit visible after a 120px scroll. No page overflow at either width (384/384, 814/814). US-25-390.png, US-25-820.png
JN-01 | PASS | 1440 | e30ad1c7 | Real load of /admin#journeys: "Learning Journeys … Changes go live immediately." with the journey cards. JN-01.png
JN-02 | PASS | 1440 | e30ad1c7 | /api/admin/journeys 500: "Couldn't load journeys … Retry" (44px); Retry restores the list. JN-02-fail.png
JN-03 | PASS | 1440 | e30ad1c7 | INJECTED {journeys:[]}: "No journeys yet." JN-03-empty.png
JN-04 | PASS | 1440 | e30ad1c7 | Populated: journeys 6 to 10+ (Video Streaming Fundamentals, Building Your First Streaming Platform, FFmpeg Mastery, Advanced Live Streaming Architecture, DRM & Content Protection) with category, "6 STEPS" and description; each has a "Steps for <title>" button, 44px.
JN-05 | PASS | 1440 | e30ad1c7 | Real click on "Steps for Video Streaming Fundamentals" opens the dialog and issues GET /api/admin/journeys/6/steps (200).
JN-06 | PASS | 1440 | e30ad1c7 | Steps load: "Steps · Video Streaming Fundamentals", grouped steps 1 to 6 each with description and linked resources. JN-06-steps.png
JN-07 | PASS | 1440 | e30ad1c7 | steps endpoint 500: "Couldn't load journey steps … Retry" (44px) + Close; Retry (injection off) loads the steps. JN-07-fail.png
JN-08 | PASS | 1440 | e30ad1c7 | Offline: "You're offline. Reconnect to load journey steps." + Retry; Retry offline keeps it, online it loads. JN-08-offline.png
JN-09 | PASS | 1440 | e30ad1c7 | INJECTED zero steps: `No steps yet — click "Add step" to create the first one.` JN-09-zero.png
JN-10 | PASS | 1440 | e30ad1c7 | Real grouped steps: step 1 "Introduction to Video Streaming" lists 3 linked resources, step 2 lists 3, etc., each resource with its own Remove (36px) and Open links (32px at 1440; both 44px at 390).
JN-11 | PASS | 1440 | e30ad1c7 | "Add step" opens the editor on top of the Steps dialog: Title *, Description, Resource (optional) with Pick resource, "Mark this step as optional", Cancel/Add step; focus lands in Title. JN-11-editor.png
JN-12 | PASS | 1440 | e30ad1c7 | Blank title keeps "Add step" disabled with "A title is required before you can add this step."; whitespace-only keeps it disabled; real typing enables it. Observation: a title typed after three spaces keeps the leading spaces in the field. JN-12-valid.png
JN-13 | PASS | 1440 | e30ad1c7 | Description accepts typed text and keeps it.
JN-14 | PASS | 1440 | e30ad1c7 | Pick resource opens the picker (GET /api/resources?limit=10, 10 results), the button becomes "Close picker", Close picker closes it. JN-14-picker.png
JN-15 | PASS | 1440 | e30ad1c7 | Typing "cdl_conv" requests /api/resources?limit=10&search=cdl_conv and narrows the list to cdl_convert.
JN-16 | PASS | 1440 | e30ad1c7 | Choosing cdl_convert shows "#190396 — CDL_CONVERT" with a Change button. JN-16-chosen.png
JN-17 | PASS | 1440 | e30ad1c7 | "Clear resource" returns to "No resource linked" and "Pick resource".
JN-18 | PASS | 1440 | e30ad1c7 | Picker states: INJECTED no results gives "No results."; 500 gives "Resources could not be loaded." + Retry which restores the list; offline gives "You're offline. Reconnect to search resources." + Retry which loads online. JN-18-noresults.png, JN-18-error.png, JN-18-offline.png
JN-19 | PASS | 1440 | e30ad1c7 | "Mark this step as optional" toggles aria-checked false to true to false.
JN-20 | PASS | 1440 | e30ad1c7 | Real Add step on journey 6: POST /api/admin/journeys/6/steps 201, step 269 created as step 7 with resource 190396. Removed again in JN-27; journey steps re-read identical to the original 13 rows. JN-20-added.png
JN-21 | PASS | 1440 | e30ad1c7 | Cancel on the Add editor closes it and leaves the Steps dialog open; no request sent.
JN-22 | PASS | 1440 | e30ad1c7 | "Move step 7 up" on my QA step: POST /api/admin/journeys/6/steps/reorder 200; my step became step 6 and the real group shifted to 7. JN-22-up.png
JN-23 | PASS | 1440 | e30ad1c7 | "Move step 6 down" on my QA step: POST reorder 200; order restored to the original (259,260,261 at step 6, mine at 7). A first attempt clicked a disabled button (target moved after the first reorder) and sent nothing. JN-23-down.png
JN-24 | PASS | 1440 | e30ad1c7 | Linked resources open as /resource/<id> links with target=_blank, rel=noopener noreferrer (32px at 1440). Not clicked.
JN-25 | UNVERIFIED | 1440 | e30ad1c7 | Remove-resource opens "Remove this resource? … will be unlinked from <step>. The step itself stays." with Cancel/Remove (44px); Cancel sends nothing. Confirming would unlink a real resource from a real step, and I cannot build a QA multi-resource step (the step editor links only one resource). JN-25-remove.png
JN-26 | PASS | 1440 | e30ad1c7 | Edit on my QA step: editor prefilled (title and description), title changed, Save: PATCH /api/admin/journeys/6/steps/269?group=true 200, title became "[QA-audit-1029] S23 step edited".
JN-27 | PASS | 1440 | e30ad1c7 | Delete on my QA step: dialog "Delete this step? … will renumber the remaining steps. This cannot be undone." with Cancel/Delete (44px); Cancel sends nothing; Delete: DELETE /api/admin/journeys/6/steps/269?group=true 200, steps re-read as 163..261 with 269 absent. JN-27-delete.png, JN-27-deleted.png
JN-28 | PASS | 1440 | e30ad1c7 | INJECTED 500 (request blocked before the server): Add step keeps the editor open with "The server hit an error. Nothing was changed. Reload the steps and try again."; Delete closes the confirm dialog and reports "Could not delete step — … Reload the steps and try again." as a toast only. JN-28-add-fail.png, JN-28-delete-toast.png. Observation: the delete confirmation closes on failure, so the error is a transient toast.
JN-29 | PASS | 390 | e30ad1c7 | At 390 the journeys list buttons and all 50 controls in the Steps dialog are at least 44px; no page overflow (384/384). Keyboard: Enter opens Steps, Tab walks Add step, Move, Open link, Remove, Open link ... all inside the dialog; Escape closes it and focus returns to "Steps for Video Streaming Fundamentals". Reduced motion: 0 running animations. At 1440 the Remove buttons are 36px and links 32px. JN-29-390.png

### FAIL block: AP-18, ED-06, ED-10 (link target size at 1440)
- Surface: standalone links in admin tables and dialogs: the Resource Details URL link in the Approvals dialog (AP-18, 20px tall), the resource title link in an Edit row (ED-06, 16px) and the resource URL link in Edit Details (ED-10, 17px).
- Expected: the 24px minimum the lead set for desktop links (the LH-20 re-check passed at 26 and 24px).
- Actual: 20px, 16px and 17px at 1440. Each link works (opens the right target, with noopener noreferrer where it opens a tab); only the size is under the floor. Same component family fixed for LH-20 in PR #158.
- Impact: small pointer targets for standalone links; severity P3.
- Evidence: AP-17-review.png, ED-05.png, ED-08-diff.png.
- Why it happened / prevention: these links use the plain inline link style, with no min-height; give admin standalone links the same min-height utility the member-report links got in #158.
