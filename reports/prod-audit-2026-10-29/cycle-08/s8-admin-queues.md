# S2-3 admin shell, queues, users, journeys (cycle 08)
Revision: 3e7c640ff20d05e1fedb378774a59f59f4d66d44 (read from /api/version at start; re-read before each batch)
Method: agent-browser, owner session from /tmp/s8-cookie (value extracted to a private mode-600 file; no sign-in except where a row requires the form), endpoint-scoped fetch injection. All rows below re-driven on this revision; nothing copied from cycle-07.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Verification of PR #167 on 3e7c640f
NEW-024 | PASS | 390,820,1440 | 3e7c640f | Research Job Details dialog #103: scrollWidth/clientWidth 350/350 (390), 806/806 (820), 888/888 (1440); doc overflow -6; Archived-repo chips end inside the dialog
NEW-025 | PASS | 1440,820,390 | 3e7c640f | revealed mailto link 160x24 at 1440, 160x44 at 820 and 390, hit at 20/50/80%; long address wraps to 80px tall, dialog overflow 0

## Batch 1 (SH)
SH-01 | PASS | 1440 | 3e7c640f | header "Admin" link 46x24 (text link), real click from / lands /admin
SH-02 | PASS | 1440 | 3e7c640f | per ruling (sidebar on browse pages only): sidebar present on / with Admin link 202x44
SH-03 | PASS | 1440 | 3e7c640f | account menu: Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out (44px each); real click Admin → /admin
SH-15 | PASS | 1440 | 3e7c640f | /admin/nonsense-xyz renders "Page Not Found"
SH-16 | PASS | 1440 | 3e7c640f | /admin/link-health→Link Health, /sub-subcategories and /sub-subcats→Subcategories, /github-sync→GitHub, /users→Users; /journeys and /digests show "Journeys section open" / "Digests section open"
SH-17 | PASS | 1440 | 3e7c640f | users→audit→export: Back #audit then #users, Forward #audit; ?tab=edits selects Edits
SH-18 | PASS | 820,390 | 3e7c640f | Scroll tabs left appears (45px); real click scrollLeft 402→26 (820), 156→26 (390)
SH-19 | PASS | 820,390 | 3e7c640f | Scroll tabs right 45px; real click 0→402 (820), 0→156 (390); strip 1607 vs 670/260 visible
SH-20 | PASS | 1440 | 3e7c640f | ArrowRight→Approvals, End→Research, Home→Overview, Enter keeps Approvals, Space after ArrowRight selects Edits
SH-21 | PASS | 1440,820,390 | 3e7c640f | Overview tab: #overview, panel "RESOURCES 3,827 across 9 categories…"; all 15 tabs 44px at all widths, no page overflow
SH-22 | PASS | 1440 | 3e7c640f | Approvals: #approvals "Pending approvals 17 submissions awaiting re…"
SH-23 | PASS | 1440 | 3e7c640f | Edits: #edits "Edit history Pending and recent edits…"
SH-24 | PASS | 1440 | 3e7c640f | Enrichment: #enrichment "LAST ENRICHED 11h ago batch #35…"
SH-25 | PASS | 1440 | 3e7c640f | Researcher: #researcher "Run a research task…"
SH-26 | PASS | 1440 | 3e7c640f | Export: #export "Validation controls Link check #9 COMPLETED"
SH-27 | PASS | 1440 | 3e7c640f | Database: #database "TABLES 41 ROWS 98,361 DISK 74 MB…"
SH-28 | PASS | 1440 | 3e7c640f | Resources: #resources "Resources (25 of 3,827)…"
SH-29 | PASS | 1440 | 3e7c640f | Categories: #categories "Categories 9 top-level domains…"
SH-30 | PASS | 1440 | 3e7c640f | Subcategories: #subcategories "Subcategories 99…"; from #subsubcategories (shows "Sub-Subcategories 32…") real click returns to "Subcategories 99…"
SH-31 | PASS | 1440 | 3e7c640f | Users: #users "Users (135) Admins and contributors…"
SH-32 | PASS | 820,390 | 3e7c640f | GitHub tab 93x44, clipped in the strip; per ruling visible part counts; in view after scroll, 44px; selects #github
SH-33 | PASS | 1440 | 3e7c640f | Link Health: #linkhealth "Healthy 3,799 Redirect 0 Broken 20…"
SH-34 | PASS | 1440 | 3e7c640f | Audit: #audit "Audit log Append-only · 25 events per page"
SH-35 | PASS | 1440 | 3e7c640f | Research: #research "Research workspace Read-only briefs…"
SH-36 | PASS | 1440 | 3e7c640f | Settings button 44px opens a menu: Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests (44px each); Escape closes it and focus returns to Settings
SH-37 | PASS | 1440 | 3e7c640f | real click "Theme settings" → /settings/theme, h1 "Theme Settings"
SH-38 | PASS | 1440 | 3e7c640f | real click "Pending approvals" → /admin#approvals, Approvals tab selected
SH-39 | PASS | 1440 | 3e7c640f | real click "Rejected resources" → /admin?status=rejected#resources, Resources tab selected
SH-40 | PASS | 1440 | 3e7c640f | real click "Sub-Subcats" → /admin#subsubcategories, Subcategories tab selected
SH-41 | PASS | 1440 | 3e7c640f | real click "Journeys" → /admin#journeys, Journeys section
SH-42 | PASS | 1440 | 3e7c640f | real click "Digests" → /admin#digests, Digests section
SH-43 | PASS | 1440 | 3e7c640f | New entry opens one "Add New Resource" dialog and sets #resources; after Escape a second click opens exactly one dialog again
SH-04 | UNVERIFIED | - | 3e7c640f | Sign out revokes every owner session; forbidden by the brief
SH-05 | PASS | 1440 | 3e7c640f | owner password typed on /sign-in?admin: lands /admin "Operations dashboard", /api/auth/user role admin (attempts spaced 60s apart)
SH-06 | PASS | 1440 | 3e7c640f | wrong password: role=alert "Incorrect password.", focus stays on #admin-password, still on /sign-in
SH-07 | UNVERIFIED | - | 3e7c640f | reaching the shared login rate limit would lock out every agent; not triggered
SH-08 | PASS | 1440 | 3e7c640f | browser offline mode, submit: alert "Couldn't reach the server. Check your connection and try again.", focus stays in #admin-password, submit 44px
SH-09 | PASS | 1440 | 3e7c640f | INJECTED never-resolving /api/auth/user: "Verifying access..." and no dashboard content
SH-10 | FAIL | 1440,820,390 | 3e7c640f | NEW-026: INJECTED signed-out guard: "Sign in to continue →" is 141x20 at 1440, 820 and 390 (standalone link, needs ≥24/44); signed-out /admin itself goes to /sign-in?redirect_url=%2Fadmin. Source AdminGuard.tsx
SH-11 | FAIL | 1440,820,390 | 3e7c640f | NEW-026: INJECTED role user: "doesn't have the admin role"; real click "Back to home →" lands on /; link is 108x20 at all three widths
SH-12 | FAIL | 1440,820,390 | 3e7c640f | NEW-026: INJECTED signed-out/expired: "session has expired — sign in again to continue."; link goes to /sign-in?redirect_url=%2Fadmin%23overview; link 141x20 at all widths
SH-13 | PASS | 1440 | 3e7c640f | INJECTED never-resolving /api/admin/stats: "Loading admin dashboard..."
SH-14 | PASS | 1440 | 3e7c640f | INJECTED 500 on stats: "Couldn't load the admin dashboard" + Retry 44px; wrapper off, Retry restores "Operations dashboard"
SH-44 | UNVERIFIED | - | 3e7c640f | needs a real coarse pointer; agent-browser reports maxTouchPoints 0 even under device emulation

## Batch 3 (OV)
OV-01 | PASS | 1440 | 3e7c640f | Resources card (role=button, tabindex 0, 127px): real click, Enter and Space each select the Resources tab (#resources); card shows 3,827 across 9 categories
OV-02 | PASS | 1440 | 3e7c640f | Subcategories card (99, all canonical): real click, Enter, Space → Subcategories tab (#subcategories)
OV-03 | PASS | 1440 | 3e7c640f | Active users card (20, 2 admins · 18 contributors): real click, Enter, Space → Users tab (#users)
OV-04 | PASS | 1440 | 3e7c640f | Pending approvals card (17, oldest 65d ago): real click, Enter, Space → Approvals tab (#approvals)
OV-05 | PASS | 1440 | 3e7c640f | INJECTED 500 on /api/subcategories: tile shows "Error / unavailable", banner "Couldn't load stats for subcategories … Affected tiles keep their last loaded value" + Retry 44px; wrapper off, Retry restores "99 all canonical", alert gone
OV-06 | PASS | 1440 | 3e7c640f | real load: "Recent activity — Latest 6 events" lists TX#28275…TX#28270 (6 rows) from GET /api/admin/audit-logs?limit=6&offset=0
OV-07 | PASS | 1440 | 3e7c640f | INJECTED 500: "Couldn't load recent activity … retry to load it again" + Retry 44px; wrapper off, Retry loads 6 rows
OV-08 | PASS | 1440 | 3e7c640f | INJECTED {logs:[],total:0}: "No audit activity recorded."
OV-09 | PASS | 1440 | 3e7c640f | real six-row feed: TX id, masked actor a•••@example.com, action, target, relative time (e.g. "deleted | [QA-audit-1029] S7 lhreport B | 35m ago")
OV-10 | PASS | 1440 | 3e7c640f | real System health "Some systems are still working": Database ready · 149ms, GitHub sync Completed · 102d ago, Link checker last 2d ago · 20 broken, Enrichment queue last run cancelled before finishing · 11h ago, Researcher API healthy (GET /api/health/ai status healthy)
OV-11 | PASS | 1440 | 3e7c640f | INJECTED 500 on /api/health/ai only: Researcher API "unavailable", "One or more systems need attention", "Couldn't load some health checks" + Retry 44px; INJECTED all sources failing: four rows "unavailable" (Database still ready); wrapper off, Retry restores the populated rows
OV-12 | PASS | 1440 | 3e7c640f | real "Top categories — By resource count" loads five rows from GET /api/categories
OV-13 | PASS | 1440 | 3e7c640f | INJECTED 500 on /api/categories: "Couldn't load top categories … retry" + Retry 44px; wrapper off, Retry shows 5 rows
OV-14 | PASS | 1440 | 3e7c640f | INJECTED []: "No categories have approved resources."
OV-15 | PASS | 1440 | 3e7c640f | real ranking Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447, matching GET /api/categories counts

## Batch 4 (AP). QA rows [QA-audit-1029] S8 ap1..ap5 (ids 190445..190449) were created for the write rows and deleted right after (ledger s8-qa-ledger.md)
AP-01 | PASS | 1440,820,390 | 3e7c640f | real load: "Pending approvals — 17 submissions awaiting review", columns TITLE/CATEGORY/SUBMITTED BY/WHEN/ACTIONS, 17 rows from GET /api/admin/pending-resources; no h-overflow at 820/390
AP-02 | PASS | 1440 | 3e7c640f | INJECTED 500: "Couldn't load pending resources … The queue may still contain items awaiting review." + Retry 44px; wrapper off, Retry loads the 17-row queue
AP-03 | PASS | 1440 | 3e7c640f | INJECTED rejected fetch (stands in for offline): "Could not reach the server. Please check your connection and try again." + Retry 44px; Retry while still failing keeps the error
AP-04 | PASS | 1440 | 3e7c640f | INJECTED []: "0 submissions awaiting review … No pending submissions." with Check again 44px; Check again refetches (injection hit count rose to 2) and stays empty while the failure persists
AP-05 | PASS | 1440,390 | 3e7c640f | real populated table (title, tags, category, submitter, age, Review/Approve/Reject 44px each); polling: GET /api/admin/pending-resources every ~10s (20 calls in 206s)
AP-06 | PASS | 1440,820,390 | 3e7c640f | "Select all pending resources" (16x16 control inside a 48x53 header cell; clicks within ~20px of its centre toggle it, so the hit area is ≈44px): select all → toolbar "Bulk reject (17)" / "Approve selected (17)"; second click clears; partial selection shows aria-checked "mixed"
AP-07 | PASS | 1440,820,390 | 3e7c640f | row checkbox (16x16 in a 48x123 cell, hit area ≈44px by real-click probe ±20px) toggles; two selected → "Bulk reject (2)" / "Approve selected (2)", header mixed
AP-08 | PASS | 1440 | 3e7c640f | "Bulk reject (1)" opens "Reject pending resource?" with #bulk-rejection-reason textarea, "0/10 characters minimum · visible to contributors", Cancel/Reject 1/Close 44px; Reject 1 disabled while empty
AP-09 | PASS | 1440 | 3e7c640f | typed "ab": "Too short — add 8 more characters to enable Reject. 2/10 characters", Reject disabled; longer valid reason enables it
AP-10 | PASS | 1440 | 3e7c640f | Cancel, Close (X) and Escape each close the dialog, no write sent, focus returns to "Bulk reject (1)"
AP-11 | PASS | 1440 | 3e7c640f | on my QA row only: POST /api/admin/resources/bulk/reject {"ids":[190447],"reason":…} → 200, row leaves the queue (17 remain); row deleted afterwards (404)
AP-12 | PASS | 1440 | 3e7c640f | "Approve selected (1)" opens "Approve pending resources? This will approve 1 pending resource and add it to the public catalog."; with nothing selected "Approve all" opens "…approve 17 pending resources and add them to the public catalog." Cancel/Approve 44px
AP-13 | PASS | 1440 | 3e7c640f | Cancel closes both dialogs, focus returns to the trigger, no write sent
AP-14 | PASS | 1440 | 3e7c640f | on two QA rows only: POST /api/admin/resources/bulk/approve {"ids":[190449,190448]} → 200; toasts "Resources approved 2 approved: …" and "Bulk approval complete. 2 succeeded · 0 failed · 2 requested"; both rows deleted at once (404)
AP-15 | PASS | 1440 | 3e7c640f | success banner seen live (AP-14); INJECTED partial result: "Bulk approval completed with failures 1 approved, 1 failed: …" and "Bulk approval complete. 1 succeeded · 1 failed · 2 requested" (my fixture's failure list named both items, so the exact per-item attribution is unverified)
AP-16 | PASS | 1440 | 3e7c640f | "Open VideoText in a new tab" icon link 44x44: href https://videotext.io/?src=directory, target=_blank, rel="noopener noreferrer"
AP-17 | PASS | 1440 | 3e7c640f | "Review details for VideoText" (44px) opens "Resource Details — Review full resource information before approval" with title, URL, description, tags, category, submitter
AP-18 | PASS | 1440,820,390 | 3e7c640f | details URL link target=_blank rel=noopener noreferrer: 24px at 1440, 44px at 820 and 390, hit true at 20/50/80%; dialog no h-overflow
AP-19 | PASS | 1440 | 3e7c640f | INJECTED malformed URL: "not a url ::(not a valid URL)" shown as plain text, no link; INJECTED empty description: "No description. Approving adds a generic one built from the title and site, which you can edit afterwards."
AP-20 | PASS | 1440 | 3e7c640f | Close button, header X and Escape each close the details dialog; focus returns to "Review details for VideoText"
AP-21 | PASS | 1440 | 3e7c640f | row Approve (44px) opens "Approve Resource?" naming VideoText + URL; Cancel closes, focus returns to "Approve VideoText", no write
AP-22 | PASS | 1440 | 3e7c640f | on QA row ap1: POST /api/admin/resources/190445/approve → 200, toast "Resource approved "[QA-audit-1029] S8 ap1" is now live in the public catalog.", row leaves the queue; deleted afterwards (404)
AP-23 | PASS | 1440 | 3e7c640f | row Reject opens "Reject Resource?" (minimum 10 characters, shown to the contributor); typed "QA reason" (9 chars): confirm stays disabled; Cancel closes, no write
AP-24 | PASS | 1440 | 3e7c640f | on QA row ap2: POST /api/admin/resources/190446/reject {"reason":"QA audit row rejection reason"} → 200, row leaves the queue; deleted afterwards (404)
AP-25 | PASS | 820,390 | 3e7c640f | table sits in a focusable region "Pending approvals table, scrollable" (tabindex 0, sw/cw 960/712 at 820, 960/302 at 390); nine ArrowRight presses reach scrollLeft 658 (max) and the row actions become visible; End does not scroll horizontally

## Batch 5 (ED). QA resources [QA-audit-1029] S8 ed1..ed3 (190450..190452, each with one pending description edit 91..93, authored by the owner) created for these rows and deleted afterwards (ledger)
ED-01 | PASS | 1440,820,390 | 3e7c640f | real load: "Edit history — Pending and recent edits to resources"; pending table (RESOURCE/FIELD/EDITOR/WHEN/ACTIONS) and "Recently resolved — last 10 edits" (e.g. AV1 Encoding with libsvtav1 on Qencode, REJECTED, 27d ago); no h-overflow at 820/390
ED-02 | PASS | 1440 | 3e7c640f | INJECTED 500 on /api/admin/resource-edits: "Couldn't load pending edits … The queue may still contain suggestions awaiting review." + Retry 44px; wrapper off, Retry loads the queue
ED-03 | PASS | 1440 | 3e7c640f | INJECTED rejected fetch (stands in for offline): "Could not reach the server. Please check your connection and try again." + Retry 44px, error stays
ED-04 | PASS | 1440 | 3e7c640f | real empty state seen before my QA edits ("No pending edits." + Check again 44px); INJECTED []: same; Check again refetches (hit count rose) and stays empty while the injection persists
ED-05 | PASS | 1440 | 3e7c640f | pending table with three QA rows (title link, "description", masked editor a•••@example.com, "13s ago", Diff/Approve/Reject 44px) and header "3 pending edits awaiting review"; polling GET /api/admin/resource-edits every ~10s (22 calls in 216s)
ED-06 | FAIL | 1440 | 3e7c640f | pending-row title link is 24px and opens /resource/190450, but the "Recently resolved" table title link is 257x20.8px at 1440 (real click 11px below centre misses; 44px at 820/390). Source RecentResourceEdits.tsx:141 (bare <Link>, no min-h-6)
ED-07 | PASS | 1440 | 3e7c640f | "Open [QA…] in a new tab" icon link 44px: href the resource URL, target=_blank, rel="noopener noreferrer"
ED-08 | PASS | 1440 | 3e7c640f | "View diff for …" (44px) opens "Edit Suggestion Details": Resource Information (title, URL, category, suggested by admin@example.com), Proposed Changes "Description: - QA probe for the S2-3 edits rows. / + QA proposed description text…", Submitted time
ED-09 | PASS | 1440 | 3e7c640f | after I changed resource 190451 following the suggestion: details show "Conflict Detected — The resource has been modified since this edit was suggested. Review changes carefully before approving."
ED-10 | PASS | 1440 | 3e7c640f | details URL link target=_blank, 24px at 1440 (820/390 not measured in this dialog; only the approvals twin, AP-18)
ED-11 | PASS | 1440 | 3e7c640f | Close button, header X and Escape each close the dialog; focus returns to "View diff for …"
ED-12 | PASS | 1440 | 3e7c640f | row Approve opens "Approve Edit Suggestion? This will merge the suggested changes into the resource "[QA…]". This action cannot be undone." Cancel/Approve & Merge 44px
ED-13 | PASS | 1440 | 3e7c640f | on the conflicted edit the dialog adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."
ED-14 | PASS | 1440 | 3e7c640f | Cancel closes, focus returns to "Approve edit for …", no write sent
ED-15 | PASS | 1440 | 3e7c640f | on QA edit 91 only: POST /api/admin/resource-edits/91/approve → 200, toast "Edit approved Edit #91 was applied to "[QA-audit-1029] S8 ed1".", row moves to Recently resolved as APPROVED
ED-16 | PASS | 1440 | 3e7c640f | INJECTED 500 on the approve POST: dialog stays open with "The server hit an error. Nothing was changed. Please try again." (also as a toast); edit stays pending
ED-17 | PASS | 1440 | 3e7c640f | row Reject opens "Reject Edit Suggestion … (minimum 10 characters). This message is shown to the contributor…" with a 0 / 10 characters counter, Cancel/Reject Edit/Close 44px
ED-18 | PASS | 1440 | 3e7c640f | typed "short": Reject Edit disabled; after a longer reason it is enabled
ED-19 | PASS | 1440 | 3e7c640f | Escape and Cancel close it, no write sent, focus returns to "Reject edit for …"
ED-20 | PASS | 1440 | 3e7c640f | on QA edit 93 only: POST /api/admin/resource-edits/93/reject {"reason":"QA audit edit rejection reason"} → 200; resolved table shows "REJECTED | QA audit edit rejection reason"
ED-21 | PASS | 1440 | 3e7c640f | INJECTED 500 on the reject POST: dialog stays open, "The server hit an error. Nothing was changed. Please try again."; edit stays pending
ED-22 | PASS | 820,390 | 3e7c640f | both tables are scroll regions with tabindex 0 ("Recently resolved edits table, scrollable" 832/712 at 820 and 832/302 at 390); six ArrowRight presses reach scrollLeft 480 of 530

## Batch 6 (US). No QA user of my own exists, so the role-change and delete confirmations were not clicked; all user-mutating requests were blocked by an endpoint wrapper during dialog rows
US-01 | PASS | 1440,820,390 | 3e7c640f | real load: "Users (135) — Admins and contributors", 20 rows, "Page 1 of 7" from GET /api/admin/users?page=1&limit=20&sortBy=createdAt&sortDir=desc; no h-overflow at 820/390
US-02 | PASS | 1440 | 3e7c640f | INJECTED 500: "Couldn't load users … retry to load it again." + Retry 44px; wrapper off, Retry loads 20 rows
US-03 | PASS | 1440 | 3e7c640f | real zero-match search: "No users match "zzzqq-nomatch""; INJECTED {users:[],total:0}: "Users (0)" + "No users found"
US-04 | PASS | 1440 | 3e7c640f | populated rows: masked email, role chip (USER/ADMIN), joined date, Reveal/Edit/Delete 44px each
US-05 | PASS | 1440,820,390 | 3e7c640f | "Row actions" toggle 44px: aria-expanded false→true, label becomes "Hide row actions"; the Edit/Delete buttons are present and 44px both before and after at 1440, and at 820/390 they sit beyond the visible scroll width either way (reachable by horizontal scroll, US-25), so the toggle changes no visible layout in any state I measured
US-06 | PASS | 1440 | 3e7c640f | real keys "videotext": request ?q=videotext → "Users (1)" with one row
US-07 | PASS | 1440 | 3e7c640f | "Clear user search" real click: input emptied, 20 rows back, focus on the search input
US-08 | PASS | 1440 | 3e7c640f | Export CSV is a link (44px, href /api/admin/users/export): same request returns 200 text/csv attachment users-export-2026-10-30.csv with 136 lines (header + 135 users); a real click keeps the user on /admin#users; browser download itself not observable
US-09 | PASS | 1440 | 3e7c640f | "Invite unavailable" is disabled, 44px, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | 3e7c640f | Sort by Name: 1st click ascending (+qa5plus, <•••@test.com, =qa5calc), 2nd descending (Wranker Seo, Vasilios Vikat, Valdo Zichar); header aria-sort follows
US-11 | PASS | 1440 | 3e7c640f | Sort by Email: ascending then descending with aria-sort updating (order differs from Name where names are blank)
US-12 | PASS | 1440 | 3e7c640f | Sort by Role: ascending (admins first: Nick Krzemiens, Admin User…) then descending
US-13 | PASS | 1440 | 3e7c640f | Sort by Joined: first click descending (newest k•••@gmail.com first), second ascending (Nick Krzemiens, Admin User, …)
US-14 | PASS | 1440 | 3e7c640f | Reveal email (44px) shows hello@videotext.io and relabels "Mask email for …"; Mask returns to h•••@videotext.io
US-15 | PASS | 1440 | 3e7c640f | row Edit role (44px) opens a role selector with Role/User/Admin (44px)
US-16 | PASS | 1440 | 3e7c640f | Escape closes the selector without choosing, focus returns to "Edit role for …", no write
US-17 | PASS | 1440 | 3e7c640f | choosing Admin opens "Change user role? This will change h•••@videotext.io from user to admin. Admins have full access to this panel, including user management." Cancel/Change Role 44px
US-18 | PASS | 1440 | 3e7c640f | Cancel closes, focus returns to "Edit role for …", no PATCH sent (wrapper log empty)
US-19 | UNVERIFIED | - | 3e7c640f | confirming changes a real member's role; no QA user of my own exists
US-20 | PASS | 1440 | 3e7c640f | current admin row ("Admin User", ADMIN, Nov 18, 2025, on page 7) offers only "Reveal email for Admin User"; no Edit role and no Delete control
US-21 | PASS | 1440 | 3e7c640f | row Delete (44px, aria-label "Delete user …") opens "Delete this user? This permanently deletes … along with their sign-in identity, bookmarks, favorites, progress, and API keys…" Cancel/Delete User 44px
US-22 | PASS | 1440 | 3e7c640f | Cancel closes, focus returns to "Delete user …", no DELETE sent
US-23 | UNVERIFIED | - | 3e7c640f | confirming deletes a real account permanently; no QA user of my own exists
US-24 | PASS | 1440 | 3e7c640f | Previous disabled on "Page 1 of 7", Next 44px: Next→Page 2 (request page=2), Next→Page 3, Previous→Page 2; at "Page 7 of 7" Next is disabled
US-25 | PASS | 820,390 | 3e7c640f | "Users table, scrollable" region (tabindex 0, 832/712 at 820, 832/302 at 390): ArrowRight presses reach max scroll (120 / 530) with the Edit button fully in view; a real click on Edit then opens the role selector

## Batch 7 (JN). QA step "[QA-audit-1029] S8 step" was added to journey 10 (DRM) twice (ids 274, 275) for the write rows and deleted through the UI each time; journey 10 is back to 18 original step rows in original order (ledger)
JN-01 | PASS | 1440,820,390 | 3e7c640f | real /admin#journeys: "Learning Journeys — Edit the steps shown on each learning journey. Changes go live immediately." with five cards (Video Streaming Fundamentals, Building Your First Streaming Platform, FFmpeg Mastery, Advanced Live Streaming Architecture, DRM & Content Protection); no h-overflow at 820/390
JN-02 | PASS | 1440 | 3e7c640f | INJECTED 500: "Couldn't load journeys … retry to load it again." + Retry 44px; wrapper off, Retry shows 5 cards
JN-03 | PASS | 1440 | 3e7c640f | INJECTED [] and {journeys:[]}: "No journeys yet."
JN-04 | PASS | 1440 | 3e7c640f | populated cards: title, domain chip (INTRO & LEARNING …), "6 STEPS", description, "Steps for …" button 44px
JN-05 | PASS | 1440 | 3e7c640f | real click "Steps for DRM & Content Protection" (44px): dialog "Steps · DRM & Content Protection — Add, reorder, edit, or remove the steps shown on this journey's public page." (GET /api/admin/journeys/10/steps)
JN-06 | PASS | 1440 | 3e7c640f | dialog loads six grouped steps with title, description and "3 linked resources:" lists
JN-07 | PASS | 1440 | 3e7c640f | INJECTED 500 on the steps fetch: "Couldn't load journey steps … retry to load it again." + Retry 44px inside the dialog; wrapper off, Retry loads the steps
JN-08 | PASS | 1440 | 3e7c640f | INJECTED rejected fetch: "Could not reach the server. Please check your connection and try again." + Retry 44px, stays until the endpoint works
JN-09 | PASS | 1440 | 3e7c640f | INJECTED []: "No steps yet — click "Add step" to create the first one."
JN-10 | PASS | 1440 | 3e7c640f | real populated dialog: six steps, six "N linked resources" groups, per-step Move up/down, Edit, Delete (44px), per-resource Open/Remove (36px at 1440, 44px at 390)
JN-11 | PASS | 1440 | 3e7c640f | "Add step" (44px) opens a second dialog "Add step — Step content shows on the public journey page immediately after saving." with Title *, Description, Resource (optional) "No resource linked" + Pick resource, "Mark this step as optional", Cancel/Add step 44px; Add step disabled with "A title is required before you can add this step."
JN-12 | PASS | 1440 | 3e7c640f | blank and spaces-only title: Add step disabled + title-required message; typing "QA step" enables it and clears the message
JN-13 | PASS | 1440 | 3e7c640f | #step-description (105px tall) takes real keys and carries them into the POST
JN-14 | PASS | 1440 | 3e7c640f | Pick resource (44px) → "Close picker" and GET /api/resources?limit=10 lists cdl_convert, PyTorchVideoCompression, MediaMTX…; Change/Close picker toggles it
JN-15 | PASS | 1440 | 3e7c640f | real keys "mediamtx" in the picker search (44px input): GET /api/resources?limit=10&search=mediamtx → MediaMTX, MediaMTX Documentation, mediamtx-moq…
JN-16 | PASS | 1440 | 3e7c640f | choosing MediaMTX Documentation: GET /api/resources/189168, badge "#189168 — MEDIAMTX DOCUMENTATION" with Change 44px and "Clear resource" 32px
JN-17 | PASS | 1440 | 3e7c640f | Clear resource returns to "No resource linked"
JN-18 | PASS | 1440 | 3e7c640f | search "zzzqqnomatch999": "No results."; INJECTED 500 on /api/resources?: "Resources could not be loaded." + Retry 44px, wrapper off → list returns; the offline variant used the same error path (not separately driven)
JN-19 | FAIL | 1440 | 3e7c640f | "Mark this step as optional" (#step-optional 16x16, label 172x14) has a 16px vertical hit span at 1440 (elementFromPoint probe; real clicks 14 and 20px below centre do not toggle); 44px at 820 and 390. Needs ≥24px at 1440. Source JourneyStepsManager.tsx:334-343
JN-20 | PASS | 1440 | 3e7c640f | on QA step only: POST /api/admin/journeys/10/steps {"title":"[QA-audit-1029] S8 step",…} → 201, step appears as "7: [QA-audit-1029] S8 step"; deleted afterwards
JN-21 | PASS | 1440 | 3e7c640f | Cancel in the step editor closes only the editor (one dialog left), focus returns to "Add step"
JN-22 | PASS | 1440 | 3e7c640f | on QA step: Move step 7 up (44px) → POST /journeys/10/steps/reorder → 200, order 6/7 swapped; step 1 Move up and last-step Move down are disabled
JN-23 | PASS | 1440 | 3e7c640f | Move step 6 down → reorder POST 200, QA step back at position 7; original order restored
JN-24 | PASS | 1440,390 | 3e7c640f | linked resource link opens /resource/186462 with rel="noopener noreferrer" in a new tab; 244x32 at 1440 and 150x44 at 390
JN-25 | PASS | 1440,390 | 3e7c640f | Remove button (36px at 1440, 44px at 390) opens "Remove this resource? "Common Encryption (CENC) Standard" will be unlinked from "DRM Fundamentals". The step itself stays." Cancel/Remove 44px; Cancel sends no write. Confirming was not clicked on real journey data
JN-26 | PASS | 1440 | 3e7c640f | Edit step on QA step: editor prefilled (title), "Cancel / Save changes"; appended " EDITED" → PATCH /journeys/10/steps/274?group=true → 200
JN-27 | PASS | 1440 | 3e7c640f | Delete step: "Delete this step? Removing "[QA-audit-1029] S8 step" will renumber the remaining steps. This cannot be undone." Cancel (no write) and Delete (DELETE …/steps/274?group=true → 200; step gone)
JN-28 | PASS | 1440 | 3e7c640f | INJECTED 500 on add: dialog stays, "The server hit an error. Nothing was changed. Reload the steps and try again."; INJECTED 500 on reorder: "Could not reorder — The server hit an error. Nothing was changed. Reload the steps and try again."
JN-29 | UNVERIFIED | 1440,820,390 | 3e7c640f | partial: all 62 controls in the steps dialog are ≥44px at 820 and 390, no dialog h-overflow, Escape closes the steps dialog and returns focus to the "Steps for…" button; the full keyboard walk, reduced-motion and focus-return across every nested dialog were not completed

TOTALS | rows=160 (SH 44, OV 15, AP 25, ED 22, US 25, JN 29) | PASS=149 FAIL=5 UNVERIFIED=6 | FAIL: SH-10, SH-11, SH-12, ED-06, JN-19 | UNVERIFIED: SH-04, SH-07, SH-44, US-19, US-23, JN-29 | NEW-024/025 verified PASS | rev 3e7c640f (unchanged at every re-read) | QA rows live: 0
