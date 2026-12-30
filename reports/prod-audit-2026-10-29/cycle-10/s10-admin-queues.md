# S2-3 admin shell, queues, users, journeys (cycle 10, sweep 10)
Revision: bca1971ff6a71c35f359fd1dc0859b3562ee491c (read from /api/version at start; re-read before each batch)
Method: agent-browser own sessions s10a-*, owner cookie from /tmp/s8-cookie, in-page fetch injection, QA rows [QA-audit-1029] S10 only for writes (ledger s10-qa-ledger.md). Every row re-driven on this revision.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (SH tabs and menu)
SH-01 | PASS | 1440 | bca1971f | header "Admin" link 46x24 (text link), href /admin; real click from / lands /admin "Operations dashboard"
SH-02 | PASS | 1440 | bca1971f | per ruling (sidebar on browse pages only): sidebar on / has Admin link 202x44 href /admin
SH-03 | PASS | 1440 | bca1971f | account menu ("Admin, account menu"): Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out (44px each; Sign out not clicked); real click Admin → /admin
SH-15 | PASS | 1440 | bca1971f | /admin/nonsense-xyz renders "Page Not Found"
SH-16 | PASS | 1440 | bca1971f | /admin/link-health→Link Health tab, /sub-subcategories and /sub-subcats→Subcategories, /github-sync→GitHub, /users→Users; /admin/journeys "Journeys section open", /admin/digests "Digests section open"
SH-17 | PASS | 1440 | bca1971f | real tab clicks Users→Audit→Export (#users,#audit,#export); Back #audit then #users, Forward #audit; /admin?tab=edits selects Edits
SH-18 | PASS | 820,390 | bca1971f | "Scroll tabs left" appears after scrolling right; real click scrollLeft 402→26 (820), 156→26 (390)
SH-19 | PASS | 820,390 | bca1971f | "Scroll tabs right" 44x45; real click scrollLeft 0→402 (820), 0→156 (390); strip 1607 vs 670/260 visible
SH-20 | PASS | 1440 | bca1971f | ArrowRight→Approvals (focus+selection), Enter keeps Approvals #approvals, End→Research, Home→Overview, 2xArrowRight+Space selects Edits #edits
SH-21 | PASS | 1440,820,390 | bca1971f | Overview tab from #users/#github: hash #overview, panel "RESOURCES 3,827 across 9 categories…"; all 15 tabs 44px tall at 1440/820/390, no page h-overflow (real click at 820/390 after scrolling strip with Scroll left button, hit=self)
SH-22 | PASS | 1440 | bca1971f | Approvals: #approvals "Pending approvals 18 submissions awaiting review"
SH-23 | PASS | 1440 | bca1971f | Edits: #edits "Edit history Pending and recent edits to resources"
SH-24 | PASS | 1440 | bca1971f | Enrichment: #enrichment "LAST ENRICHED 16h ago batch #35 · 1 resource · cancelled QUEUE 0 idle"
SH-25 | PASS | 1440 | bca1971f | Researcher: #researcher "Run a research task"
SH-26 | PASS | 1440 | bca1971f | Export: #export "Validation controls Link check #9 COMPLETED"
SH-27 | PASS | 1440 | bca1971f | Database: #database "TABLES 41 ROWS 98,506 DISK 74 MB MIGRATIONS 34 0 pending"
SH-28 | PASS | 1440 | bca1971f | Resources: #resources "Resources (25 of 3,827)"
SH-29 | PASS | 1440 | bca1971f | Categories: #categories "Categories 9 top-level domains"
SH-30 | PASS | 1440 | bca1971f | Subcategories: #subcategories "Subcategories 99 second-level groupings"; from #subsubcategories (panel "Sub-Subcategories 32 third-level groupings") real click Subcategories → "Subcategories 99"
SH-31 | PASS | 1440 | bca1971f | Users: #users "Users (136) Admins and contributors"
SH-32 | PASS | 820,390 | bca1971f | GitHub tab 93x44 (clipped in strip, visible part measured); real click selects #github at 820 and 390; at 1440 click selects #github
SH-33 | PASS | 1440 | bca1971f | Link Health: #linkhealth "Healthy 3,799 Redirect 0 Broken 20 Timeout 0 Suspect 7"
SH-34 | PASS | 1440 | bca1971f | Audit: #audit "Audit log Append-only · 25 events per page"
SH-35 | PASS | 1440 | bca1971f | Research: #research "Research workspace Read-only briefs from the latest four research jobs"
SH-36 | PASS | 1440 | bca1971f | Settings button 105x44 (aria-haspopup=menu) opens menu: Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests (44px each); Escape closes it, focus returns to Settings
SH-37 | PASS | 1440 | bca1971f | real click "Theme settings" → /settings/theme, h1 "Theme Settings"
SH-38 | PASS | 1440 | bca1971f | real click "Pending approvals" → /admin#approvals, Approvals tab selected
SH-39 | PASS | 1440 | bca1971f | real click "Rejected resources" → /admin?status=rejected#resources, Resources tab selected
SH-40 | PASS | 1440 | bca1971f | real click "Sub-Subcats" → /admin#subsubcategories, Subcategories tab selected
SH-41 | PASS | 1440 | bca1971f | real click "Journeys" → /admin#journeys, "Journeys section open"
SH-42 | PASS | 1440 | bca1971f | real click "Digests" → /admin#digests, "Digests section open"
SH-43 | PASS | 1440 | bca1971f | New entry 119x44: click opens one "Add New Resource" dialog and sets #resources; Escape closes (0 dialogs); second click opens exactly one dialog again

## Batch 2 (SH guard and sign-in)
SH-04 | UNVERIFIED | - | bca1971f | Sign out revokes every owner session; forbidden by the brief (never clicked)
SH-05 | PASS | 1440 | bca1971f | owner password typed on /sign-in?admin, real click on Sign in: lands /admin "Operations dashboard", /api/auth/user role admin (one attempt, ~5 min after SH-06)
SH-06 | PASS | 1440 | bca1971f | wrong password: role=alert "Incorrect password.", focus stays on #admin-password, still on /sign-in?admin
SH-07 | UNVERIFIED | - | bca1971f | reaching the shared login rate limit (10/900s across all agents) would lock out every agent; not triggered
SH-08 | PASS | 1440 | bca1971f | browser offline mode, submit: alert "Couldn't reach the server. Check your connection and try again.", focus stays on #admin-password, submit 44px
SH-09 | PASS | 1440 | bca1971f | INJECTED never-resolving /api/auth/user: main shows "Verifying access..." and no tablist/dashboard
SH-10 | PASS | 1440,820,390 | bca1971f | INJECTED {"user":null}: "You must be signed in as an administrator… sign in again to continue." link "Sign in to continue →" 141x24 / 141x44 / 141x44, hit=true, no h-overflow; real click → /sign-in?redirect_url=%2Fadmin
SH-11 | PASS | 1440,820,390 | bca1971f | INJECTED role user: "doesn't have the admin role"; "Back to home →" 108x24 / 108x44 / 108x44 hit=true; real click lands on /
SH-12 | PASS | 1440 | bca1971f | INJECTED signed-out from /admin#overview: expired-session copy; real click on link → /sign-in?redirect_url=%2Fadmin%23overview (hash preserved); link sizes as SH-10 at 820/390
SH-13 | PASS | 1440 | bca1971f | INJECTED never-resolving /api/admin/stats: "Loading admin dashboard..."
SH-14 | PASS | 1440 | bca1971f | INJECTED 500 on stats: "Couldn't load the admin dashboard … retry to load it again." + Retry 44px; wrapper off, real click Retry restores h1 "Operations dashboard" with 15 tabs
SH-44 | UNVERIFIED | - | bca1971f | needs a real coarse-pointer device; agent-browser has no touch hardware (maxTouchPoints 0)

## Batch 3 (OV)
OV-01 | PASS | 1440 | bca1971f | Resources card (role=button, tabindex 0, 202px wide): real click, Enter and Space each select Resources (#resources); "3,827 across 9 categories"
OV-02 | PASS | 1440 | bca1971f | Subcategories card (99, all canonical): real click, Enter, Space each → #subcategories
OV-03 | PASS | 1440 | bca1971f | Active users card (20, 2 admins · 18 contributors): real click, Enter, Space each → #users
OV-04 | PASS | 1440 | bca1971f | Pending approvals card (18, oldest 66d ago): real click, Enter, Space each → #approvals
OV-05 | PASS | 1440 | bca1971f | INJECTED 500 on /api/subcategories: tile "Error unavailable", banner "Couldn't load stats for subcategories … Affected tiles keep their last loaded value or are marked unavailable." + Retry 44px; wrapper off, real click Retry restores "99 all canonical"
OV-06 | PASS | 1440 | bca1971f | real "Recent activity — Latest 6 events" lists six rows; page fetched /api/admin/audit-logs?limit=6&offset=0 (API returns 6 logs, total 17745, newest id 28415)
OV-07 | PASS | 1440 | bca1971f | INJECTED 500 on audit-logs: "Couldn't load recent activity … retry" + Retry 44px; wrapper off, real click Retry loads six rows
OV-08 | PASS | 1440 | bca1971f | INJECTED {logs:[],total:0}: "Recent activity Latest 6 events No audit activity recorded."
OV-09 | PASS | 1440 | bca1971f | real six-row feed shows TX#28415..28410, masked actor a•••@example.com, action, target (#189969 / #190471), relative time (1h ago)
OV-10 | PASS | 1440 | bca1971f | real System health "Some systems are still working": Database ready · 151ms, GitHub sync Completed · 102d ago, Link checker last 3d ago · 20 broken, Enrichment queue last run cancelled before finishing · 16h ago, Researcher API healthy (fetches /api/admin/operations/health, /api/health/ai, /api/admin/link-health/status)
OV-11 | PASS | 1440 | bca1971f | INJECTED 500 on /api/health/ai only: Researcher API "unavailable", header "One or more systems need attention", "Couldn't load some health checks … Rows marked unavailable could not be checked." + Retry; second injection failing /api/health* and admin link/enrich/db paths: Link checker and Researcher unavailable, other rows still shown; wrapper off, Retry restores all rows
OV-12 | PASS | 1440 | bca1971f | real "Top categories — By resource count" loads five rows; page fetched /api/categories
OV-13 | PASS | 1440 | bca1971f | INJECTED 500 on /api/categories: "Couldn't load top categories … retry" + Retry 44px (tile banner Retry also 44px); wrapper off, real click on the section Retry loads five rows
OV-14 | PASS | 1440 | bca1971f | INJECTED []: "Top categories By resource count No categories have approved resources."
OV-15 | PASS | 1440 | bca1971f | real ranking Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447, matching GET /api/categories top five

## Batch 4 (AP). QA rows [QA-audit-1029] S10 ap1..ap7 (190472..190478) created pending via POST /api/admin/resources for the write rows and each deleted right after (ledger s10-qa-ledger.md); ap1 and ap4/ap5 were approved (public) for under a minute each and return 404
AP-01 | PASS | 1440,820,390 | bca1971f | real load: "Pending approvals — 23 submissions awaiting review" (18 real incl. FlashKit Subtitle Translator, plus my QA rows), columns Title/Category/Submitted by/When/Actions; no h-overflow at 820/390
AP-02 | PASS | 1440 | bca1971f | INJECTED 500 on /api/admin/pending-resources: "Couldn't load pending resources … The queue may still contain items awaiting review." + Retry 44px; wrapper off, real click Retry loads the queue
AP-03 | PASS | 1440 | bca1971f | INJECTED rejected fetch (stands in for offline): "Could not reach the server. Please check your connection and try again." + Retry 44px; Retry while still failing re-requests (count 1→2) and keeps the error
AP-04 | PASS | 1440 | bca1971f | INJECTED []: "0 submissions awaiting review … No pending submissions." with Check again 44px; Check again refetches (count 1→2) and stays empty
AP-05 | PASS | 1440,390 | bca1971f | real populated table: select, Open (44x44), Review details (63x44), Approve (71x44), Reject (58x44), age "5h ago", toolbar Bulk reject / Approve all 44px; polling re-timed with a fetch wrapper over 123 s: GET /api/admin/pending-resources at 4.8, 15.0, 25.2, 35.4, 45.6, 55.8, 66.0, 76.2, 86.4, 96.7, 107.0, 117.2 s (every ~10.2 s)
AP-06 | PASS | 1440,820,390 | bca1971f | header "Select all pending resources" is a 16x16 button whose ::after hit area is 42x42 at 1440 and 44x44 at 820/390 (real clicks hit out to ±16 px at 1440, ±21 px at 820, ±23 px at 390; the TH cell itself does not take the click): select all → "Bulk reject (23)" / "Approve selected (23)"; second click clears to 0
AP-07 | PASS | 1440,820,390 | bca1971f | row checkbox toggles (same 42/44 px hit area); two selected → "Bulk reject (2)" / "Approve selected (2)", header aria-checked "mixed"; deselecting one leaves 1
AP-08 | PASS | 1440 | bca1971f | "Bulk reject (1)" opens "Reject pending resource? Provide a reason for rejecting 1 pending resource. This message is shown to contributors." with textarea #bulk-rejection-reason, "0/10 characters minimum · visible to contributors", Cancel/Reject 1/Close 44px; Reject 1 disabled while empty
AP-09 | PASS | 1440 | bca1971f | "ab": "Too short — add 8 more characters to enable Reject. 2/10 characters minimum"; Reject 1 stays disabled; a longer reason enables it
AP-10 | PASS | 1440 | bca1971f | Escape, Cancel and Close each close the dialog with no write (blocking wrapper saw []), focus returns to "Bulk reject (1)"
AP-11 | PASS | 1440 | bca1971f | QA row 190474 only, through the UI: POST /api/admin/resources/bulk/reject {"ids":[190474],"reason":…} → 200; toasts "Resources rejected 1 rejected: …ap3" and "Bulk rejection complete. 1 succeeded · 0 failed · 1 requested"; row leaves queue; deleted
AP-12 | PASS | 1440 | bca1971f | "Approve selected (1)" opens "Approve pending resource? This will approve 1 pending resource and add it to the public catalog." Cancel/Approve 1 44px; "Approve all" opens "Approve pending resources? This will approve 23 pending resources…" Cancel/Approve 23 44px
AP-13 | PASS | 1440 | bca1971f | Cancel closes both dialogs, no write, focus returns to the trigger ("Approve selected (1)" / "Approve all")
AP-14 | PASS | 1440 | bca1971f | QA rows 190475/190476 only, through the UI: POST /api/admin/resources/bulk/approve {"ids":[190476,190475]} → 200; toasts "Resources approved 2 approved: …" and "Bulk approval complete. 2 succeeded · 0 failed · 2 requested"; both deleted at once
AP-15 | FAIL | 1440 | bca1971f | NEW-034: INJECTED partial bulk-approve result on QA rows 190477/190478 (POST stubbed, nothing approved): toast "Bulk approval completed with failures 1 approved, 1 failed: [QA-audit-1029] S10 ap7, [QA-audit-1029] S10 ap6." lists both requested titles after "failed" although only one failed (API returns counts only), so the admin is told both failed; inline role=status "Bulk approval complete. 1 succeeded · 1 failed · 2 requested" and counts are correct. Source: client/src/components/admin/PendingResources.tsx:285-291 (bulk reject toast at :326 has the same pattern). Success banner seen live in AP-14
AP-16 | PASS | 1440 | bca1971f | "Open [QA…] in a new tab" icon link 44x44: href https://example.com/qa-audit-1029-s10-ap1, target=_blank, rel="noopener noreferrer"
AP-17 | PASS | 1440 | bca1971f | "Review details for …" (44px) opens "Resource Details — Review full resource information before approval" with title, URL, description, category, subcategory, sub-subcategory, submitted date and submitter
AP-18 | PASS | 1440,820,390 | bca1971f | details URL link target=_blank rel="noopener noreferrer": 622x24 at 1440, 622x44 at 820, 308x44 at 390, hit true; dialog has no h-overflow at 820/390
AP-19 | PASS | 1440 | bca1971f | INJECTED malformed URL: "not a url ::(" shown as plain text with "(not a valid URL)", no link; INJECTED empty description: "No description. Approving adds a generic one built from the title and site, which you can edit afterwards."
AP-20 | PASS | 1440 | bca1971f | Escape, footer Close (69x44) and header X (44x44) each close the details dialog; focus returns to "Review details for …"
AP-21 | PASS | 1440 | bca1971f | row Approve (71x44) opens "Approve Resource? Are you sure…" naming the QA title and URL; Cancel/Approve 44px; Cancel closes, no write, focus returns to the row Approve button
AP-22 | PASS | 1440 | bca1971f | QA row 190472 only: POST /api/admin/resources/190472/approve → 200, toast "Resource approved "[QA-audit-1029] S10 ap1" is now live in the public catalog."; public search returned it; deleted within ~1 min, public GET 404
AP-23 | PASS | 1440 | bca1971f | row Reject opens "Reject Resource? … minimum 10 characters … shown to the contributor" with 0/10 counter; "QA reason" (9/10) keeps Reject disabled; Cancel closes, no write, focus returns to the row Reject button
AP-24 | PASS | 1440 | bca1971f | QA row 190473 only: POST /api/admin/resources/190473/reject {"reason":…} → 200, toast "Resource rejected … The contributor will see your reason"; row leaves queue; deleted
AP-25 | PASS | 820,390 | bca1971f | table is a focusable region "Pending approvals table, scrollable" (tabindex 0, 960/712 at 820, 960/302 at 390); ArrowRight reaches max scrollLeft 248 (820) and 658 (390) and the row Approve button becomes fully visible

## Batch 5 (ED). QA resources [QA-audit-1029] S10 ed1..ed3 (190479..190481, pending, each with one pending description edit 97..99 authored by the owner via POST /api/resources/:id/edits) created and deleted afterwards (ledger)
ED-01 | PASS | 1440,820,390 | bca1971f | real load: "Edit history — 3 pending edits awaiting review" table (Resource/Field/Editor/When/Actions) plus "Recently resolved"; no h-overflow at 820/390
ED-02 | PASS | 1440 | bca1971f | INJECTED 500 on /api/admin/resource-edits: "Couldn't load pending edits … The queue may still contain suggestions awaiting review." + Retry 44px; wrapper off, real click Retry loads the queue
ED-03 | PASS | 1440 | bca1971f | INJECTED rejected fetch (stands in for offline): "Could not reach the server. Please check your connection and try again." + Retry 44px; Retry re-requests (count 1→2), error stays
ED-04 | PASS | 1440 | bca1971f | INJECTED []: "No pending edits." with Check again 44px (Recently resolved still shows); Check again refetches (count 1→3) and stays empty
ED-05 | PASS | 1440 | bca1971f | /admin#edits with fetch wrapped, left open 123 s: GET /api/admin/resource-edits at 5.8, 16.0, 26.2, 36.4, 46.6, 56.8, 67.0, 77.3, 87.5, 97.7, 107.9, 118.1 s (spacing 10.2 s each time), pending rows with age ("18s ago") and Diff/Approve/Reject seen in the table
ED-06 | PASS | 1440,820,390 | bca1971f | pending title link 167x24 at 1440 (70x83 wrapped in its cell at 820/390), href /resource/190479, real click lands /resource/190479; Recently resolved title link 257x24 at 1440, 172x44 at 820 and 390, hit true
ED-07 | PASS | 1440 | bca1971f | "Open [QA…] in a new tab" icon link 44x44: href the resource URL, target=_blank, rel="noopener noreferrer"
ED-08 | PASS | 1440 | bca1971f | "View diff for …" (44px) opens "Edit Suggestion Details": Resource Information, Proposed Changes "- QA probe description 1… / + QA proposed description 1…", Metadata Submitted/Status PENDING
ED-09 | PASS | 1440 | bca1971f | after I changed resource 190480 following the suggestion: details show "Conflict Detected — The resource has been modified since this edit was suggested. Review changes carefully before approving."
ED-10 | PASS | 1440,820,390 | bca1971f | details URL link target=_blank rel=noopener noreferrer: 292x24 at 1440, 292x44 at 820, 284x44 at 390, hit true; no dialog h-overflow
ED-11 | PASS | 1440 | bca1971f | Escape, footer Close and header X each close the dialog; focus returns to "View diff for …"
ED-12 | PASS | 1440 | bca1971f | row Approve opens "Approve Edit Suggestion? This will merge the suggested changes into the resource "[QA…]". This action cannot be undone." Cancel/Approve & Merge 44px
ED-13 | PASS | 1440 | bca1971f | on the conflicted edit the dialog adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."
ED-14 | PASS | 1440 | bca1971f | Cancel closes, focus returns to "Approve edit for …", blocking wrapper saw no write
ED-15 | PASS | 1440 | bca1971f | on QA edit 97 only: POST /api/admin/resource-edits/97/approve → 200, toast "Edit approved Edit #97 was applied to "[QA-audit-1029] S10 ed1"."; row moves to Recently resolved as APPROVED; resource description now "QA proposed description 1 for S10 edit row."
ED-16 | PASS | 1440 | bca1971f | INJECTED 500 on the approve POST: dialog stays open with "The server hit an error. Nothing was changed. Please try again." (also a toast); edit stays pending
ED-17 | PASS | 1440 | bca1971f | row Reject opens "Reject Edit Suggestion … (minimum 10 characters)… keep internal moderation notes out of it" with a 0 / 10 counter, Cancel/Reject Edit/Close 44px, Reject Edit disabled
ED-18 | PASS | 1440 | bca1971f | "short" (5 / 10) keeps Reject Edit disabled; a longer reason enables it
ED-19 | PASS | 1440 | bca1971f | Escape and Cancel close it, no write, focus returns to "Reject edit for …"
ED-20 | PASS | 1440 | bca1971f | on QA edit 99 only: POST /api/admin/resource-edits/99/reject {"reason":…} → 200, toast "Edit rejected Edit #99 … the contributor will see your reason."; resolved table shows "REJECTED | QA audit S10 edit rejection reason"
ED-21 | PASS | 1440 | bca1971f | INJECTED 500 on the reject POST: dialog stays open, "The server hit an error. Nothing was changed. Please try again."; edit stays pending
ED-22 | PASS | 820,390 | bca1971f | both tables are scroll regions with tabindex 0 ("Pending edits table, scrollable" and "Recently resolved edits table, scrollable"; 832/718 at 820, 832/308 at 390); ten ArrowRight presses reach max scrollLeft 114 (820) and 524 (390) on each

## Batch 6 (US). No QA user of my own exists, so role-change and delete confirmations were not clicked; user-mutating requests were blocked by a fetch wrapper during dialog rows (it saw no write)
US-01 | PASS | 1440,820,390 | bca1971f | real load: "Users (136) — Admins and contributors", 20 rows, "Page 1 of 7" from GET /api/admin/users?page=1&limit=20&sortBy=createdAt&sortDir=desc; 820/390 add "Swipe the table sideways…" hint; no h-overflow at any width
US-02 | PASS | 1440 | bca1971f | INJECTED 500: "Couldn't load users … retry to load it again." + Retry 44px; wrapper off, real click Retry loads 20 rows
US-03 | PASS | 1440 | bca1971f | real zero-match search "zzzqq-nomatch": "Users (0)" + "No users match "zzzqq-nomatch""; INJECTED {users:[],total:0}: "Users (0)" + "No users found"
US-04 | PASS | 1440 | bca1971f | populated rows: masked email, role chip (USER/ADMIN), joined date, Reveal/Edit/Delete icon buttons 44x44
US-05 | PASS | 1440 | bca1971f | "Row actions" toggle 44px: aria-expanded false→true, label becomes "Hide row actions"; Edit/Delete buttons are present and 44px in both states (20 rows either way; the toggle changes no visible layout)
US-06 | PASS | 1440 | bca1971f | real keys "videotext": "Users (1)", one row
US-07 | PASS | 1440,820,390 | bca1971f | "Clear user search" 36x36 at 1440, 44x44 at 820 and 390 (hit true): input emptied, 20 rows back, focus on the search input
US-08 | PASS | 1440 | bca1971f | Export CSV is a link 129x44, href /api/admin/users/export: same request returns 200 text/csv attachment users-export-2026-10-30.csv, 137 lines (header id,email,firstName,… + 136 users); real click keeps the user on /admin#users; the browser download itself is not observable
US-09 | PASS | 1440 | bca1971f | "Invite unavailable" disabled, 162x44, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | bca1971f | Sort by Name: ascending (request sortBy=name&sortDir=asc, first row +qa5plus) then descending (Wranker Seo); aria-sort follows
US-11 | PASS | 1440 | bca1971f | Sort by Email: ascending then descending (sortBy=email) with aria-sort updating
US-12 | PASS | 1440 | bca1971f | Sort by Role: ascending (Nick Krzemienski, admins first) then descending (sortBy=role)
US-13 | PASS | 1440 | bca1971f | Sort by Joined: first click descending (newest first), second ascending (sortBy=createdAt&sortDir=asc, Nick Krzemienski first)
US-14 | PASS | 1440 | bca1971f | Reveal email for … (44px) shows the full address and relabels "Mask email for …"; Mask restores the masked form
US-15 | PASS | 1440 | bca1971f | row Edit role (44x44) opens a listbox with User and Admin options (44px)
US-16 | PASS | 1440 | bca1971f | Escape closes the selector without choosing, focus returns to "Edit role for …", no write
US-17 | PASS | 1440 | bca1971f | choosing Admin opens "Change user role? This will change … from user to admin. Admins have full access to this panel, including user management." Cancel/Change Role 44px
US-18 | PASS | 1440 | bca1971f | Cancel closes, focus returns to "Edit role for …", no PATCH sent
US-19 | UNVERIFIED | - | bca1971f | confirming changes a real member's role; no QA user of my own exists (per brief)
US-20 | PASS | 1440 | bca1971f | current admin row ("Admin User", ADMIN, page 7) offers only "Reveal email for Admin User"; no Edit role and no Delete control (the other admin, Nick Krzemienski, does have them)
US-21 | PASS | 1440 | bca1971f | row Delete (44px) opens "Delete this user? This permanently deletes … along with their sign-in identity, bookmarks, favorites, progress, and API keys… This cannot be undone." Cancel/Delete User 44px
US-22 | PASS | 1440 | bca1971f | Cancel and Escape close it, no DELETE sent, focus returns to the row Delete button
US-23 | UNVERIFIED | - | bca1971f | confirming deletes a real account permanently; no QA user of my own exists (per brief)
US-24 | PASS | 1440 | bca1971f | Previous disabled on "Page 1 of 7", Previous/Next 44px: Next→Page 2 (page=2), Next→Page 3, Previous→Page 2; at "Page 7 of 7" Next is disabled
US-25 | PASS | 820,390 | bca1971f | "Users table, scrollable" region (tabindex 0, 832/712 at 820, 832/302 at 390): ten ArrowRight presses reach max scroll (120 / 530) with Edit fully in view; a real click on Edit opens the role listbox

## Batch 7 (JN). QA step "[QA-audit-1029] S10 step" (id 278) was added to journey 10 (DRM) once for the write rows and deleted through the UI; journey 10 verified identical to its pre-run baseline (18 rows, ids 235..252, same order/titles/descriptions/resources/optional flags) via GET /api/admin/journeys/10/steps before and after, and the public journey shows 18 steps with no QA text (ledger)
JN-01 | PASS | 1440,820,390 | bca1971f | real /admin#journeys: "Learning Journeys — Edit the steps shown on each learning journey. Changes go live immediately." with five cards; no h-overflow at 1440/820/390
JN-02 | PASS | 1440 | bca1971f | INJECTED 500 on /api/admin/journeys: "Couldn't load journeys … retry to load it again." + Retry 44px; wrapper off, real click Retry shows 5 cards
JN-03 | PASS | 1440 | bca1971f | INJECTED []: "No journeys yet."
JN-04 | PASS | 1440 | bca1971f | populated cards: title, domain chip (e.g. GENERAL TOOLS), "6 STEPS", description, "Steps for …" button 44px on all five
JN-05 | PASS | 1440 | bca1971f | real click "Steps for DRM & Content Protection" opens "Steps · DRM & Content Protection — Add, reorder, edit, or remove the steps shown on this journey's public page."
JN-06 | PASS | 1440 | bca1971f | dialog loads six grouped steps (1 DRM Fundamentals … 6 Security Best Practices), each with description and "3 linked resources:" list
JN-07 | PASS | 1440 | bca1971f | INJECTED 500 on the steps fetch: "Couldn't load journey steps … retry to load it again." + Retry 44px inside the dialog; wrapper off, Retry loads six steps
JN-08 | PASS | 1440 | bca1971f | INJECTED rejected fetch: "Could not reach the server. Please check your connection and try again." + Retry 44px
JN-09 | PASS | 1440 | bca1971f | INJECTED []: "No steps yet — click "Add step" to create the first one."
JN-10 | PASS | 1440,390 | bca1971f | real populated dialog: six steps, six linked-resource groups, per-step Move up/down, Edit, Delete (44x44), per-resource Open links (244x32 at 1440, 150x44 at 390) and Remove (36x36 at 1440, 44x44 at 390); no dialog h-overflow
JN-11 | PASS | 1440 | bca1971f | "Add step" (118x44) opens a second dialog "Add step": Title *, Description, Resource (optional) "No resource linked" + Pick resource, "Mark this step as optional", Cancel/Add step 44px; Add step disabled with "A title is required before you can add this step."
JN-12 | PASS | 1440 | bca1971f | spaces-only title keeps Add step disabled with the message; typing "QA title" enables it and clears the message
JN-13 | PASS | 1440 | bca1971f | #step-description (105px tall) takes real keys; the typed text is carried into the POST body (JN-20)
JN-14 | PASS | 1440 | bca1971f | Pick resource (44px) → "Close picker" and GET /api/resources?limit=10 lists cdl_convert, PyTorchVideoCompression, MediaMTX — Zero-Dependency…
JN-15 | PASS | 1440 | bca1971f | real keys "mediamtx" in the picker search (444x44): GET /api/resources?limit=10&search=mediamtx → MediaMTX, MediaMTX Documentation, mediamtx-moq…
JN-16 | PASS | 1440,820,390 | bca1971f | choosing MediaMTX Documentation: GET /api/resources/189168, badge "#189168 — MEDIAMTX DOCUMENTATION" with Change 74x44 and "Clear resource" 32x32 at 1440 / 44x44 at 820 and 390
JN-17 | PASS | 1440 | bca1971f | Clear resource returns to "No resource linked"
JN-18 | PASS | 1440 | bca1971f | real keys "zzzqqnomatch999" in "Search resources by title…": last request GET /api/resources?limit=10&search=zzzqqnomatch999, picker shows <p> "No results." (32px); INJECTED 500 on /api/resources?: "Resources could not be loaded." + Retry 44px, wrapper off → Retry lists 10 resources
JN-19 | PASS | 1440,820,390 | bca1971f | "Mark this step as optional" label (for=step-optional) 172x24 at 1440, 172x44 at 820 and 390, hit=self; real click on the label toggles aria-checked false→true at all three widths; no dialog overflow
JN-20 | PASS | 1440 | bca1971f | on QA step only: POST /api/admin/journeys/10/steps {"title":"[QA-audit-1029] S10 step","description":"QA step description for S10","resourceId":null,"isOptional":false} → 201, appears as "7: [QA-audit-1029] S10 step"; deleted afterwards
JN-21 | PASS | 1440 | bca1971f | Cancel in the step editor closes only the editor (one dialog left), no write, focus returns to "Add step"
JN-22 | PASS | 1440 | bca1971f | on QA step: Move step 7 up (44px) → POST /journeys/10/steps/reorder → 200, order 6/7 swapped (QA step id 278 before 250-252); step 1 Move up and last-step Move down are disabled
JN-23 | PASS | 1440 | bca1971f | Move step 6 down → reorder POST 200, QA step back at position 7; original order restored
JN-24 | PASS | 1440,390 | bca1971f | linked resource link opens /resource/186462 in a new tab with rel="noopener noreferrer"; 244x32 at 1440, 150x44 at 390, hit true
JN-25 | PASS | 1440,390 | bca1971f | Remove (36x36 at 1440, 44x44 at 390) opens "Remove this resource? "Common Encryption (CENC) Standard" will be unlinked from "DRM Fundamentals". The step itself stays." Cancel/Remove 44px; Cancel sends no write (wrapper saw []). Confirming was not clicked on real journey data
JN-26 | PASS | 1440 | bca1971f | Edit step on QA step: editor prefilled, Pick resource / Cancel / Save changes; appended " EDITED" → PATCH /journeys/10/steps/278?group=true → 200, step shows "7: [QA-audit-1029] S10 step EDITED"
JN-27 | PASS | 1440 | bca1971f | Delete step: "Delete this step? Removing "[QA-audit-1029] S10 step EDITED" will renumber the remaining steps. This cannot be undone." Cancel (no write, 7 steps remain) and Delete (DELETE …/steps/278?group=true → 200; step gone)
JN-28 | PASS | 1440 | bca1971f | INJECTED 500 on add: editor stays open with "The server hit an error. Nothing was changed. Reload the steps and try again."; INJECTED 500 on reorder: "Could not reorder — The server hit an error. Nothing was changed. Reload the steps and try again." and the order is unchanged
JN-29 | PASS | 1440,820,390 | bca1971f | steps dialog: 62 controls all ≥24px (1440) / ≥44px (820, 390), no dialog h-overflow. Real keys: Add-step editor opens with focus on #step-title; Tab order title → description → Pick resource → optional checkbox → Cancel → Close and wraps back to title (trapped); Shift+Tab reverses; Space on #step-optional toggles aria-checked false→true→false; Enter on "Add step" opens the editor (focus #step-title); Escape in the editor closes only the editor (dialogs 2→1), focus returns to "Add step"; Enter on Cancel closes it, focus "Add step"; second Escape closes the steps dialog, focus returns to "Steps for DRM & Content Protection". Note: Escape while the picker is open closes the whole editor (dialogs 2→1, draft lost), not just the picker (picker is inline in the editor dialog, JourneyStepsManager.tsx:126-204). Reduced motion (agent-browser set media light reduced-motion, matchMedia true): dialog and overlay animation-duration 1e-05s, 0 running animations, 0 dialog elements with animation >10 ms


TOTALS | rows=160 (SH 44, OV 15, AP 25, ED 22, US 25, JN 29) | PASS=154 FAIL=1 UNVERIFIED=5 | FAIL: AP-15 (NEW-034, fixed by PR #170 as 4ffb7e53) | UNVERIFIED: SH-04, SH-07, SH-44, US-19, US-23 | rev bca1971f | QA rows live: 0
