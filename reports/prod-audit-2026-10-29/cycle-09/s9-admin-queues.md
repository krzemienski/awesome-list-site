# S2-3 admin shell, queues, users, journeys (cycle 09)
Revision: 842d1c70d05597dde... read from /api/version at start (full: 842d1c70d05597dde53d895078a1c1dd62c6c0d2); re-read before each batch
Method: agent-browser, owner session value from /tmp/s8-cookie in a private file, endpoint-scoped fetch injection, QA rows [QA-audit-1029] only for writes (ledger s9-qa-ledger.md). Every row re-driven on this revision; nothing copied from earlier sweeps.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Verification of PR #168 on 842d1c70
NEW-026 | PASS | 1440,820,390 | 842d1c70 | /admin guard links: "Sign in to continue →" 141x24 / 141x44 / 141x44; "Back to home →" 108x24 / 108x44 / 108x44
NEW-027 | PASS | 1440 | 842d1c70 | Edits "Recently resolved" title link 257x24, hit true at 20/50/80%
NEW-028 | PASS | 1440,820,390 | 842d1c70 | journey step optional label 172x24 / 172x44 / 172x44; real click on the label toggles the checkbox at all three widths

## Batch 1 (SH tabs and menu)
SH-01 | PASS | 1440 | 842d1c70 | header "Admin" link 46x24 (text link), real click from / lands /admin
SH-02 | PASS | 1440 | 842d1c70 | per ruling (sidebar on browse pages only): sidebar present on / with Admin link 202x44
SH-03 | PASS | 1440 | 842d1c70 | account menu: Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out (44px each); real click Admin → /admin
SH-15 | PASS | 1440 | 842d1c70 | /admin/nonsense-xyz renders "Page Not Found"
SH-16 | PASS | 1440 | 842d1c70 | /admin/link-health→Link Health, /sub-subcategories and /sub-subcats→Subcategories, /github-sync→GitHub, /users→Users; /journeys and /digests show "Journeys section open" / "Digests section open"
SH-17 | PASS | 1440 | 842d1c70 | users→audit→export: Back #audit then #users, Forward #audit; ?tab=edits selects Edits
SH-18 | PASS | 820,390 | 842d1c70 | Scroll tabs left appears (45px); real click scrollLeft 402→26 (820), 156→26 (390)
SH-19 | PASS | 820,390 | 842d1c70 | Scroll tabs right 45px; real click 0→402 (820), 0→156 (390); strip 1607 vs 670/260 visible
SH-20 | PASS | 1440 | 842d1c70 | ArrowRight→Approvals, End→Research, Home→Overview, Enter keeps Approvals, Space after ArrowRight selects Edits
SH-21 | PASS | 1440,820,390 | 842d1c70 | Overview tab: #overview, panel "RESOURCES 3,827 across 9 categories…"; all 15 tabs 44px at all widths, no page overflow
SH-22 | PASS | 1440 | 842d1c70 | Approvals: #approvals "Pending approvals 18 submissions awaiting re…"
SH-23 | PASS | 1440 | 842d1c70 | Edits: #edits "Edit history Pending and recent edits…"
SH-24 | PASS | 1440 | 842d1c70 | Enrichment: #enrichment "LAST ENRICHED 12h ago batch #35…"
SH-25 | PASS | 1440 | 842d1c70 | Researcher: #researcher "Run a research task…"
SH-26 | PASS | 1440 | 842d1c70 | Export: #export "Validation controls Link check #9 COMPLETED"
SH-27 | PASS | 1440 | 842d1c70 | Database: #database "TABLES 41 ROWS 98,425 DISK 74 MB…"
SH-28 | PASS | 1440 | 842d1c70 | Resources: #resources "Resources (25 of 3,827)…"
SH-29 | PASS | 1440 | 842d1c70 | Categories: #categories "Categories 9 top-level domains…"
SH-30 | PASS | 1440 | 842d1c70 | Subcategories: #subcategories "Subcategories 99…"; from #subsubcategories (shows "Sub-Subcategories 32…") real click returns to "Subcategories 99…"
SH-31 | PASS | 1440 | 842d1c70 | Users: #users "Users (136) Admins and contributors…"
SH-32 | PASS | 820,390 | 842d1c70 | GitHub tab 93x44, clipped in the strip; per ruling visible part counts; in view after scroll, 44px; selects #github
SH-33 | PASS | 1440 | 842d1c70 | Link Health: #linkhealth "Healthy 3,799 Redirect 0 Broken 20…"
SH-34 | PASS | 1440 | 842d1c70 | Audit: #audit "Audit log Append-only · 25 events per page"
SH-35 | PASS | 1440 | 842d1c70 | Research: #research "Research workspace Read-only briefs…"
SH-36 | PASS | 1440 | 842d1c70 | Settings button 44px opens a menu: Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests (44px each); Escape closes it and focus returns to Settings
SH-37 | PASS | 1440 | 842d1c70 | real click "Theme settings" → /settings/theme, h1 "Theme Settings"
SH-38 | PASS | 1440 | 842d1c70 | real click "Pending approvals" → /admin#approvals, Approvals tab selected
SH-39 | PASS | 1440 | 842d1c70 | real click "Rejected resources" → /admin?status=rejected#resources, Resources tab selected
SH-40 | PASS | 1440 | 842d1c70 | real click "Sub-Subcats" → /admin#subsubcategories, Subcategories tab selected
SH-41 | PASS | 1440 | 842d1c70 | real click "Journeys" → /admin#journeys, Journeys section
SH-42 | PASS | 1440 | 842d1c70 | real click "Digests" → /admin#digests, Digests section
SH-43 | PASS | 1440 | 842d1c70 | New entry opens one "Add New Resource" dialog and sets #resources; after Escape a second click opens exactly one dialog again

## Batch 2 (SH guard and sign-in)
SH-04 | UNVERIFIED | - | 842d1c70 | Sign out revokes every owner session; forbidden by the brief
SH-05 | PASS | 1440 | 842d1c70 | owner password typed on /sign-in?admin: lands /admin "Operations dashboard", /api/auth/user role admin (attempts spaced 60s apart)
SH-06 | PASS | 1440 | 842d1c70 | wrong password: role=alert "Incorrect password.", focus stays on #admin-password, still on /sign-in
SH-07 | UNVERIFIED | - | 842d1c70 | reaching the shared login rate limit would lock out every agent; not triggered
SH-08 | PASS | 1440 | 842d1c70 | browser offline mode, submit: alert "Couldn't reach the server. Check your connection and try again.", focus stays in #admin-password, submit 44px
SH-09 | PASS | 1440 | 842d1c70 | INJECTED never-resolving /api/auth/user: "Verifying access..." and no dashboard content
SH-10 | PASS | 1440,820,390 | 842d1c70 | INJECTED signed-out guard: "Sign in to continue →" 141x24 at 1440, 141x44 at 820 and 390 (NEW-026 fixed); signed-out /admin itself goes to /sign-in?redirect_url=%2Fadmin
SH-11 | PASS | 1440,820,390 | 842d1c70 | INJECTED role user: "doesn't have the admin role"; "Back to home →" 108x24 / 108x44 / 108x44, real click lands on /
SH-12 | PASS | 1440,820,390 | 842d1c70 | INJECTED signed-out/expired: "session has expired — sign in again to continue."; link 141x24 / 141x44 / 141x44; click goes to /sign-in?redirect_url=%2Fadmin%23overview
SH-13 | PASS | 1440 | 842d1c70 | INJECTED never-resolving /api/admin/stats: "Loading admin dashboard..."
SH-14 | PASS | 1440 | 842d1c70 | INJECTED 500 on stats: "Couldn't load the admin dashboard" + Retry 44px; wrapper off, Retry restores "Operations dashboard"
SH-44 | UNVERIFIED | - | 842d1c70 | needs a real coarse pointer; agent-browser reports maxTouchPoints 0 even under device emulation

## Batch 3 (OV)
OV-01 | PASS | 1440 | 842d1c70 | Resources card (role=button, tabindex 0, 127px): real click, Enter and Space each select the Resources tab (#resources); 3,827 across 9 categories
OV-02 | PASS | 1440 | 842d1c70 | Subcategories card (99, all canonical): real click, Enter, Space → Subcategories tab
OV-03 | PASS | 1440 | 842d1c70 | Active users card (21, 2 admins · 19 contributors): real click, Enter, Space → Users tab
OV-04 | PASS | 1440 | 842d1c70 | Pending approvals card (18, oldest 65d ago): real click, Enter, Space → Approvals tab
OV-05 | PASS | 1440 | 842d1c70 | INJECTED 500 on /api/subcategories: tile "Error / unavailable", banner "Couldn't load stats for subcategories … Affected tiles keep their last loaded value" + Retry 44px; wrapper off, Retry restores "99 all canonical"
OV-06 | PASS | 1440 | 842d1c70 | real "Recent activity — Latest 6 events" lists six rows from GET /api/admin/audit-logs?limit=6&offset=0
OV-07 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load recent activity … retry" + Retry 44px; wrapper off, Retry loads 6 rows
OV-08 | PASS | 1440 | 842d1c70 | INJECTED {logs:[],total:0}: "No audit activity recorded."
OV-09 | PASS | 1440 | 842d1c70 | real six-row feed: TX id, masked actor, action, target, relative time
OV-10 | PASS | 1440 | 842d1c70 | real System health "Some systems are still working": Database ready · 141ms, GitHub sync Completed · 102d ago, Link checker last 3d ago · 20 broken, Enrichment queue last run cancelled before finishing · 13h ago, Researcher API healthy (GET /api/health/ai status healthy)
OV-11 | PASS | 1440 | 842d1c70 | INJECTED 500 on /api/health/ai only: Researcher API "unavailable", "Couldn't load some health checks" + Retry 44px; INJECTED all sources failing: four rows unavailable (Database still ready); wrapper off, Retry restores the rows
OV-12 | PASS | 1440 | 842d1c70 | real "Top categories — By resource count" loads five rows from GET /api/categories
OV-13 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load top categories … retry" + Retry 44px; wrapper off, 5 rows
OV-14 | PASS | 1440 | 842d1c70 | INJECTED []: "No categories have approved resources."
OV-15 | PASS | 1440 | 842d1c70 | real ranking Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447, matching GET /api/categories counts

## Batch 4 (AP). QA rows [QA-audit-1029] S9 ap1..ap5 (190458..190462) created for the write rows and deleted right after (ledger s9-qa-ledger.md). 190458 and 190461/190462 were approved (public) for under a minute each; all return 404
AP-01 | PASS | 1440,820,390 | 842d1c70 | real load: "Pending approvals — 18 submissions awaiting review" (one new real submission, FlashKit Subtitle Translator), columns TITLE/CATEGORY/SUBMITTED BY/WHEN/ACTIONS; no h-overflow at 820/390
AP-02 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load pending resources … The queue may still contain items awaiting review." + Retry 44px; wrapper off, Retry loads the queue
AP-03 | PASS | 1440 | 842d1c70 | INJECTED rejected fetch (stands in for offline): "Could not reach the server…" + Retry 44px; Retry while still failing keeps the error
AP-04 | PASS | 1440 | 842d1c70 | INJECTED []: "0 submissions awaiting review … No pending submissions." with Check again 44px; Check again refetches (injection count rose) and stays empty
AP-05 | PASS | 1440,390 | 842d1c70 | real populated table (title, tags, category, submitter, age, Review/Approve/Reject 44px) and toolbar counts; polling re-timed this run: GET /api/admin/pending-resources fired at 5,15,25,36,46,56,66,77,87,97,… 271 s (27 calls, every ~10 s)
AP-06 | PASS | 1440,820,390 | 842d1c70 | header "Select all pending resources" (16x16 in a 48x45 cell, ≈44px hit span): select all → "Bulk reject (18)" / "Approve selected (18)"; second click clears
AP-07 | PASS | 1440,820,390 | 842d1c70 | row checkbox toggles; two selected → "Bulk reject (2)" / "Approve selected (2)", header "mixed"
AP-08 | PASS | 1440 | 842d1c70 | "Bulk reject (1)" opens "Reject pending resource?" with #bulk-rejection-reason, "0/10 characters minimum · visible to contributors", Cancel/Reject 1/Close 44px; Reject 1 disabled while empty
AP-09 | PASS | 1440 | 842d1c70 | "ab": "Too short — add 8 more characters to enable Reject. 2/10 characters"; a longer reason enables it
AP-10 | PASS | 1440 | 842d1c70 | Cancel, Close (X) and Escape close the dialog, no write, focus returns to "Bulk reject (1)"
AP-11 | PASS | 1440 | 842d1c70 | QA row 190460 only: POST /api/admin/resources/bulk/reject {"ids":[190460],"reason":…} → 200, row leaves the queue
AP-12 | PASS | 1440 | 842d1c70 | "Approve selected (1)" opens "Approve pending resource? … add it to the public catalog." Cancel/Approve 1 44px; "Approve all" opens "Approve pending resources? This will approve 18 pending resources…"
AP-13 | PASS | 1440 | 842d1c70 | Cancel closes both, focus returns to the trigger, no write
AP-14 | PASS | 1440 | 842d1c70 | QA rows 190461/190462 only: POST /api/admin/resources/bulk/approve {"ids":[190462,190461]} → 200; toasts "Resources approved 2 approved: …" and "Bulk approval complete. 2 succeeded · 0 failed · 2 requested"; both deleted at once
AP-15 | PASS | 1440 | 842d1c70 | success banner seen live (AP-14); INJECTED partial result: "Bulk approval completed with failures 1 approved, 1 failed: …" + "1 succeeded · 1 failed · 2 requested" (my fixture named both items in the failure list, so per-item attribution is unverified)
AP-16 | PASS | 1440 | 842d1c70 | "Open VideoText in a new tab" icon link 44x44: href https://videotext.io/?src=directory, target=_blank, rel="noopener noreferrer"
AP-17 | PASS | 1440 | 842d1c70 | "Review details for VideoText" (44px) opens "Resource Details — Review full resource information before approval" with title, URL, description, tags, category
AP-18 | PASS | 1440,820,390 | 842d1c70 | details URL link target=_blank rel=noopener noreferrer: 24px at 1440, 44px at 820 and 390, hit true at 20/50/80%; no dialog overflow
AP-19 | PASS | 1440 | 842d1c70 | INJECTED malformed URL: "not a url ::(not a valid URL)" as plain text, no link; INJECTED empty description: "No description. Approving adds a generic one built from the title and site…"
AP-20 | PASS | 1440 | 842d1c70 | Close button, header X and Escape close the details dialog; focus returns to "Review details for VideoText"
AP-21 | PASS | 1440 | 842d1c70 | row Approve (44px) opens "Approve Resource?" naming VideoText + URL; Cancel closes, focus returns, no write
AP-22 | PASS | 1440 | 842d1c70 | QA row 190458 only: POST /api/admin/resources/190458/approve → 200, toast "Resource approved "[QA-audit-1029] S9 ap1" is now live in the public catalog."; deleted afterwards
AP-23 | PASS | 1440 | 842d1c70 | row Reject opens "Reject Resource?" (minimum 10 characters, shown to the contributor); "QA reason" (9 chars) keeps confirm disabled; Cancel closes, no write
AP-24 | PASS | 1440 | 842d1c70 | QA row 190459 only: POST /api/admin/resources/190459/reject {"reason":…} → 200, row leaves the queue; deleted afterwards
AP-25 | PASS | 820,390 | 842d1c70 | table is a focusable region "Pending approvals table, scrollable" (tabindex 0, 960/712 at 820, 960/302 at 390); nine ArrowRight presses reach scrollLeft 658 (max) and the row actions become visible

## Batch 5 (ED). QA resources [QA-audit-1029] S9 ed1..ed3 (190463..190465, each with one pending description edit 94..96 authored by the owner) created and deleted afterwards (ledger)
ED-01 | PASS | 1440,820,390 | 842d1c70 | real load: "Edit history — Pending and recent edits to resources", pending table and "Recently resolved — last 10 edits"; no h-overflow at 820/390
ED-02 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load pending edits … The queue may still contain suggestions awaiting review." + Retry 44px; wrapper off, Retry loads the queue
ED-03 | PASS | 1440 | 842d1c70 | INJECTED rejected fetch (stands in for offline): "Could not reach the server…" + Retry 44px, error stays
ED-04 | PASS | 1440 | 842d1c70 | real empty state ("No pending edits." + Check again 44px) and INJECTED []: same; Check again refetches (hit count rose) and stays empty while the injection persists
ED-05 | PASS | 1440 | 842d1c70 | /admin#edits with fetch wrapped, page left open ~290 s: 29 GET /api/admin/resource-edits calls at t=4.6, 14.8, 24.9, 35.1, 45.3, 55.5 … 279.5, 289.6 s, spacing 10.1–10.3 s every time, so the automatic refresh recurs about every 10 s (pending table with three QA rows was seen earlier in the run)
ED-06 | PASS | 1440,820,390 | 842d1c70 | pending title link 24px opens /resource/190463; Recently resolved title link 257x24 at 1440, 172x44 at 820 and 390 (NEW-027 fixed)
ED-07 | PASS | 1440 | 842d1c70 | "Open [QA…] in a new tab" icon link 44px: href the resource URL, target=_blank, rel="noopener noreferrer"
ED-08 | PASS | 1440 | 842d1c70 | "View diff for …" (44px) opens "Edit Suggestion Details": Resource Information, Proposed Changes "- QA probe… / + QA proposed description…", Submitted time
ED-09 | PASS | 1440 | 842d1c70 | after I changed resource 190464 following the suggestion: details show "Conflict Detected — The resource has been modified since this edit was suggested. Review changes carefully before approving."
ED-10 | PASS | 1440 | 842d1c70 | details URL link target=_blank, 24px at 1440 (820/390 not measured in this dialog)
ED-11 | PASS | 1440 | 842d1c70 | Close button, header X and Escape close the dialog; focus returns to "View diff for …"
ED-12 | PASS | 1440 | 842d1c70 | row Approve opens "Approve Edit Suggestion? This will merge the suggested changes into the resource "[QA…]". This action cannot be undone." Cancel/Approve & Merge 44px
ED-13 | PASS | 1440 | 842d1c70 | on the conflicted edit the dialog adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."
ED-14 | PASS | 1440 | 842d1c70 | Cancel closes, focus returns to "Approve edit for …", no write
ED-15 | PASS | 1440 | 842d1c70 | on QA edit 94 only: POST /api/admin/resource-edits/94/approve → 200, toast "Edit approved Edit #94 was applied to "[QA-audit-1029] S9 ed1".", row moves to Recently resolved as APPROVED
ED-16 | PASS | 1440 | 842d1c70 | INJECTED 500 on the approve POST: dialog stays open with "The server hit an error. Nothing was changed. Please try again." (also a toast); edit stays pending
ED-17 | PASS | 1440 | 842d1c70 | row Reject opens "Reject Edit Suggestion … (minimum 10 characters)…" with a 0 / 10 counter, Cancel/Reject Edit/Close 44px
ED-18 | PASS | 1440 | 842d1c70 | "short" keeps Reject Edit disabled; a longer reason enables it
ED-19 | PASS | 1440 | 842d1c70 | Escape and Cancel close it, no write, focus returns to "Reject edit for …"
ED-20 | PASS | 1440 | 842d1c70 | on QA edit 96 only: POST /api/admin/resource-edits/96/reject {"reason":…} → 200; resolved table shows "REJECTED | QA audit edit rejection reason"
ED-21 | PASS | 1440 | 842d1c70 | INJECTED 500 on the reject POST: dialog stays open, "The server hit an error. Nothing was changed. Please try again."; edit stays pending
ED-22 | PASS | 820,390 | 842d1c70 | both tables are scroll regions with tabindex 0 (832/712 at 820, 832/302 at 390); six ArrowRight presses reach scrollLeft 480 of 530

## Batch 6 (US). No QA user of my own exists, so role-change and delete confirmations were not clicked; user-mutating requests were blocked by a wrapper during dialog rows
US-01 | PASS | 1440,820,390 | 842d1c70 | real load: "Users (136) — Admins and contributors", 20 rows, "Page 1 of 7" from GET /api/admin/users?page=1&limit=20&sortBy=createdAt&sortDir=desc; no h-overflow at 820/390
US-02 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load users … retry" + Retry 44px; wrapper off, Retry loads 20 rows
US-03 | PASS | 1440 | 842d1c70 | real zero-match search: "No users match "zzzqq-nomatch""; INJECTED {users:[],total:0}: "Users (0)" + "No users found"
US-04 | PASS | 1440 | 842d1c70 | populated rows: masked email, role chip, joined date, Reveal/Edit/Delete 44px
US-05 | PASS | 1440 | 842d1c70 | "Row actions" toggle 44px: aria-expanded false→true, label becomes "Hide row actions"; Edit/Delete buttons are present and 44px in both states (the toggle changes no visible layout)
US-06 | PASS | 1440 | 842d1c70 | real keys "videotext": request ?q=videotext → "Users (1)", one row
US-07 | PASS | 1440 | 842d1c70 | "Clear user search": input emptied, 20 rows back, focus on the search input
US-08 | PASS | 1440 | 842d1c70 | Export CSV is a link (44px, href /api/admin/users/export): same request returns 200 text/csv attachment users-export-2026-10-30.csv with 137 lines (header + 136 users); a real click keeps the user on /admin#users; the browser download itself is not observable
US-09 | PASS | 1440 | 842d1c70 | "Invite unavailable" disabled, 44px, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | 842d1c70 | Sort by Name: ascending (+qa5plus, <•••@test.com, =qa5calc) then descending (Wranker Seo, Vasilios Vikat, Valdo Zichar); aria-sort follows
US-11 | PASS | 1440 | 842d1c70 | Sort by Email: ascending then descending with aria-sort updating
US-12 | PASS | 1440 | 842d1c70 | Sort by Role: ascending (admins first) then descending
US-13 | PASS | 1440 | 842d1c70 | Sort by Joined: first click descending (newest first), second ascending (Nick Krzemiens, Admin User, …)
US-14 | PASS | 1440 | 842d1c70 | Reveal email (44px) shows the full address and relabels "Mask email for …"; Mask restores the masked form
US-15 | PASS | 1440 | 842d1c70 | row Edit role (44px) opens a role selector with Role/User/Admin (44px)
US-16 | PASS | 1440 | 842d1c70 | Escape closes the selector without choosing, focus returns to "Edit role for …", no write
US-17 | PASS | 1440 | 842d1c70 | choosing Admin opens "Change user role? This will change … from user to admin. Admins have full access to this panel, including user management." Cancel/Change Role 44px
US-18 | PASS | 1440 | 842d1c70 | Cancel closes, focus returns to "Edit role for …", no PATCH sent
US-19 | UNVERIFIED | - | 842d1c70 | confirming changes a real member's role; no QA user of my own exists
US-20 | PASS | 1440 | 842d1c70 | current admin row ("Admin User", ADMIN, on page 7) offers only "Reveal email for Admin User"; no Edit role and no Delete control
US-21 | PASS | 1440 | 842d1c70 | row Delete (44px) opens "Delete this user? This permanently deletes … along with their sign-in identity, bookmarks, favorites, progress, and API keys…" Cancel/Delete User 44px
US-22 | PASS | 1440 | 842d1c70 | Cancel closes, focus returns to "Delete user …", no DELETE sent
US-23 | UNVERIFIED | - | 842d1c70 | confirming deletes a real account permanently; no QA user of my own exists
US-24 | PASS | 1440 | 842d1c70 | Previous disabled on "Page 1 of 7", Next 44px: Next→Page 2 (request page=2), Next→Page 3, Previous→Page 2; at "Page 7 of 7" Next is disabled
US-25 | PASS | 820,390 | 842d1c70 | "Users table, scrollable" region (tabindex 0, 832/712 at 820, 832/302 at 390): ArrowRight presses reach max scroll (120 / 530) with Edit fully in view; a real click on Edit opens the role selector

## Batch 7 (JN). QA step "[QA-audit-1029] S9 step" was added to journey 10 (DRM) twice (ids 276, 277) for the write rows and deleted through the UI each time; journey 10 is back to its 18 original steps in original order (ledger)
JN-01 | PASS | 1440,820,390 | 842d1c70 | real /admin#journeys: "Learning Journeys — Edit the steps shown on each learning journey. Changes go live immediately." with five cards; no h-overflow at 820/390
JN-02 | PASS | 1440 | 842d1c70 | INJECTED 500: "Couldn't load journeys … retry" + Retry 44px; wrapper off, Retry shows 5 cards
JN-03 | PASS | 1440 | 842d1c70 | INJECTED []: "No journeys yet."
JN-04 | PASS | 1440 | 842d1c70 | populated cards: title, domain chip, "6 STEPS", description, "Steps for …" button 44px
JN-05 | PASS | 1440 | 842d1c70 | real click "Steps for DRM & Content Protection" opens "Steps · DRM & Content Protection — Add, reorder, edit, or remove the steps shown on this journey's public page." (GET /api/admin/journeys/10/steps)
JN-06 | PASS | 1440 | 842d1c70 | dialog loads six grouped steps with title, description and "3 linked resources:" lists
JN-07 | PASS | 1440 | 842d1c70 | INJECTED 500 on the steps fetch: "Couldn't load journey steps … retry" + Retry 44px in the dialog; wrapper off, Retry loads the steps
JN-08 | PASS | 1440 | 842d1c70 | INJECTED rejected fetch: "Could not reach the server. Please check your connection and try again." + Retry 44px
JN-09 | PASS | 1440 | 842d1c70 | INJECTED []: "No steps yet — click "Add step" to create the first one."
JN-10 | PASS | 1440,390 | 842d1c70 | real populated dialog: six steps, six linked-resource groups, per-step Move up/down, Edit, Delete (44px), per-resource Open/Remove (36px at 1440, 44px at 390)
JN-11 | PASS | 1440 | 842d1c70 | "Add step" (44px) opens a second dialog "Add step" with Title *, Description, Resource (optional) "No resource linked" + Pick resource, "Mark this step as optional", Cancel/Add step 44px; Add step disabled with "A title is required before you can add this step."
JN-12 | PASS | 1440 | 842d1c70 | blank and spaces-only title keep Add step disabled; typing enables it and clears the message
JN-13 | PASS | 1440 | 842d1c70 | #step-description (105px) takes real keys and carries them into the POST
JN-14 | PASS | 1440 | 842d1c70 | Pick resource (44px) → "Close picker" and GET /api/resources?limit=10 lists cdl_convert, PyTorchVideoCompression, MediaMTX…
JN-15 | PASS | 1440 | 842d1c70 | real keys "mediamtx" in the picker search (44px): GET /api/resources?limit=10&search=mediamtx → MediaMTX, MediaMTX Documentation, mediamtx-moq…
JN-16 | PASS | 1440 | 842d1c70 | choosing MediaMTX Documentation: GET /api/resources/189168, badge "#189168 — MEDIAMTX DOCUMENTATION" with Change 44px and "Clear resource" 32px
JN-17 | PASS | 1440 | 842d1c70 | Clear resource returns to "No resource linked"
JN-18 | PASS | 1440 | 842d1c70 | step editor > Pick resource > real keys "zzzqqnomatch999" in "Search resources by title…" (44px): 15 requests, last GET /api/resources?limit=10&search=zzzqqnomatch999; picker shows <p> "No results." (32px) between "Close picker" and "Mark this step as optional"; INJECTED 500 on /api/resources?: "Resources could not be loaded." + Retry 44px, wrapper off → list returns
JN-19 | PASS | 1440,820,390 | 842d1c70 | "Mark this step as optional" label 172x24 at 1440, 172x44 at 820 and 390 (NEW-028 fixed); real click on the label toggles the checkbox false→true at all three widths; no dialog overflow
JN-20 | PASS | 1440 | 842d1c70 | on QA step only: POST /api/admin/journeys/10/steps {"title":"[QA-audit-1029] S9 step",…} → 201, step appears as "7: [QA-audit-1029] S9 step"; deleted afterwards
JN-21 | PASS | 1440 | 842d1c70 | Cancel in the step editor closes only the editor (one dialog left), focus returns to "Add step"
JN-22 | PASS | 1440 | 842d1c70 | on QA step: Move step 7 up (44px) → POST /journeys/10/steps/reorder → 200, order 6/7 swapped; step 1 Move up and last-step Move down are disabled
JN-23 | PASS | 1440 | 842d1c70 | Move step 6 down → reorder POST 200, QA step back at position 7; original order restored (verified by step ids 235..252)
JN-24 | PASS | 1440,390 | 842d1c70 | linked resource link opens /resource/186462 in a new tab with rel="noopener noreferrer"; 244x32 at 1440, 150x44 at 390
JN-25 | PASS | 1440,390 | 842d1c70 | Remove (36px at 1440, 44px at 390) opens "Remove this resource? "Common Encryption (CENC) Standard" will be unlinked from "DRM Fundamentals". The step itself stays." Cancel/Remove 44px; Cancel sends no write. Confirming was not clicked on real journey data
JN-26 | PASS | 1440 | 842d1c70 | Edit step on QA step: editor prefilled, "Cancel / Save changes"; appended " EDITED" → PATCH /journeys/10/steps/276?group=true → 200
JN-27 | PASS | 1440 | 842d1c70 | Delete step: "Delete this step? Removing "[QA-audit-1029] S9 step" will renumber the remaining steps. This cannot be undone." Cancel (no write) and Delete (DELETE …/steps/276?group=true → 200; step gone)
JN-28 | PASS | 1440 | 842d1c70 | INJECTED 500 on add: dialog stays, "The server hit an error. Nothing was changed. Reload the steps and try again."; INJECTED 500 on reorder: "Could not reorder — The server hit an error. Nothing was changed. Reload the steps and try again."
JN-29 | PASS | 1440,820,390 | 842d1c70 | steps dialog: 62 controls all ≥24px (1440) / ≥44px (820, 390), no dialog h-overflow. Real keys: nested Add step Tab order title → description → Close picker → picker search → optional checkbox → Cancel → Close and wraps back to title (focus trapped, no escape to the page); Shift+Tab reverses; Space on #step-optional toggles aria-checked false→true→false; Enter on "Add step" opens the editor with focus on #step-title; Escape in the picker closes only the picker and focus lands on "Add step"; Escape in the editor closes only the editor, focus returns to "Add step" (dialogs 2→1); Enter on Cancel closes it, focus "Add step"; second Escape closes the steps dialog and focus returns to "Steps for DRM & Content Protection". Reduced motion (emulated prefers-reduced-motion: reduce, matchMedia true): dialog and overlay animation-duration 1e-05s, 0 running animations, 0 elements in the dialog tree with animation >10 ms

TOTALS | rows=160 (SH 44, OV 15, AP 25, ED 22, US 25, JN 29) | PASS=155 FAIL=0 UNVERIFIED=5 | FAIL: none | UNVERIFIED: SH-04, SH-07, SH-44, US-19, US-23 | NEW-026/027/028 verified PASS | rev 842d1c70 (unchanged at every re-read) | QA rows live: 0
