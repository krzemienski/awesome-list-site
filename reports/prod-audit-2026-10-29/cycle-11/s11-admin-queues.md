# S2-3 admin shell, queues, users, journeys (cycle 11, sweep 11)
Revision: 4ffb7e53d5216239b264242a884de251858fabe0 (read from /api/version at start; re-read before each batch)
Method: agent-browser own sessions s10a-*, owner cookie from /tmp/s8-cookie, in-page fetch injection, QA rows [QA-audit-1029] S11 only for writes (ledger s11-qa-ledger.md). Every row re-driven on this revision; nothing copied from earlier sweeps.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Verification of PR #170 (NEW-034)
NEW-034 | PASS | 1440 | 4ffb7e53 | stubbed partial bulk approve on 2 QA rows: toast "Bulk approval completed with failures 1 approved, 1 failed. Selected: "…S11 v2", "…S11 v1"."; stubbed partial bulk reject: "Bulk rejection completed with failures 1 rejected, 1 failed. Selected: "…S11 v4", "…S11 v3"."

## Batch 1 (SH tabs, menu, guard and sign-in)
SH-01 | PASS | 1440 | 4ffb7e53 | header "Admin" link 46x24 (text link), href /admin; real click from / lands /admin "Operations dashboard"
SH-02 | PASS | 1440 | 4ffb7e53 | per ruling (sidebar on browse pages only): sidebar on / has Admin link 202x44 href /admin
SH-03 | PASS | 1440 | 4ffb7e53 | "Admin, account menu": Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out (44px each; Sign out not clicked); real click Admin → /admin
SH-04 | UNVERIFIED | - | 4ffb7e53 | Sign out revokes every owner session; forbidden by the brief (never clicked)
SH-05 | PASS | 1440 | 4ffb7e53 | owner password typed on /sign-in?admin, real click Sign in: lands /admin "Operations dashboard", /api/auth/user role admin (one attempt)
SH-06 | PASS | 1440 | 4ffb7e53 | wrong password: role=alert "Incorrect password.", focus stays on #admin-password, still on /sign-in?admin
SH-07 | UNVERIFIED | - | 4ffb7e53 | reaching the shared login rate limit would lock out every agent; not triggered
SH-08 | PASS | 1440 | 4ffb7e53 | browser offline, submit: alert "Couldn't reach the server. Check your connection and try again.", focus stays in #admin-password, submit 44px
SH-09 | PASS | 1440 | 4ffb7e53 | INJECTED never-resolving /api/auth/user: main "Verifying access..." and no dashboard
SH-10 | PASS | 1440,820,390 | 4ffb7e53 | INJECTED {"user":null}: "You must be signed in as an administrator… sign in again to continue." link "Sign in to continue →" 141x24 / 141x44 / 141x44, hit=true, no h-overflow; real click → /sign-in?redirect_url=%2Fadmin
SH-11 | PASS | 1440,820,390 | 4ffb7e53 | INJECTED role user: "doesn't have the admin role"; "Back to home →" 108x24 / 108x44 / 108x44 hit=true; real click lands on /
SH-12 | PASS | 1440 | 4ffb7e53 | INJECTED signed-out from /admin#overview: expired-session copy; real click → /sign-in?redirect_url=%2Fadmin%23overview (hash kept); link sizes as SH-10
SH-13 | PASS | 1440 | 4ffb7e53 | INJECTED never-resolving /api/admin/stats: "Loading admin dashboard..."
SH-14 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on stats: "Couldn't load the admin dashboard … retry" + Retry 44px; wrapper off, real click Retry restores h1 "Operations dashboard" with 15 tabs
SH-15 | PASS | 1440 | 4ffb7e53 | /admin/nonsense-xyz renders "Page Not Found"
SH-16 | PASS | 1440 | 4ffb7e53 | /admin/link-health→Link Health tab, /sub-subcategories and /sub-subcats→Subcategories, /github-sync→GitHub, /users→Users; /admin/journeys "Journeys section open", /admin/digests "Digests section open"
SH-17 | PASS | 1440 | 4ffb7e53 | real tab clicks Users→Audit→Export (#users,#audit,#export); Back #audit then #users, Forward #audit
SH-18 | PASS | 820,390 | 4ffb7e53 | "Scroll tabs left" appears after scrolling right; real click scrollLeft 402→26 (820), 156→26 (390)
SH-19 | PASS | 820,390 | 4ffb7e53 | "Scroll tabs right" 44x45; real click scrollLeft 0→402 (820), 0→156 (390); strip 1607 vs 670/260 visible
SH-20 | PASS | 1440 | 4ffb7e53 | ArrowRight→Approvals (focus+selection), Enter keeps #approvals, End→Research, Home→Overview, 2xArrowRight+Space selects Edits #edits
SH-21 | PASS | 1440,820,390 | 4ffb7e53 | Overview tab from #users/#github: hash #overview, panel "RESOURCES 3,827 across 9 categories…"; all 15 tabs 44px at all widths, no h-overflow; real click at 820/390 after the Scroll left button, hit=self
SH-22 | PASS | 1440 | 4ffb7e53 | Approvals: #approvals "Pending approvals 18 submissions awaiting review"
SH-23 | PASS | 1440 | 4ffb7e53 | Edits: #edits "Edit history Pending and recent edits to resources"
SH-24 | PASS | 1440 | 4ffb7e53 | Enrichment: #enrichment "LAST ENRICHED 17h ago batch #35 · 1 resource · cancelled QUEUE 0 idle"
SH-25 | PASS | 1440 | 4ffb7e53 | Researcher: #researcher "Run a research task"
SH-26 | PASS | 1440 | 4ffb7e53 | Export: #export "Validation controls Link check #9 COMPLETED"
SH-27 | PASS | 1440 | 4ffb7e53 | Database: #database "TABLES 41 ROWS 98,561 DISK 74 MB MIGRATIONS 34 0 pending"
SH-28 | PASS | 1440 | 4ffb7e53 | Resources: #resources "Resources (25 of 3,827) Manage every entry in the index · ★ 8 featured" (first run read blank, re-driven)
SH-29 | PASS | 1440 | 4ffb7e53 | Categories: #categories "Categories 9 top-level domains"
SH-30 | PASS | 1440 | 4ffb7e53 | Subcategories: #subcategories "Subcategories 99 second-level groupings"; from #subsubcategories (panel "Sub-Subcategories 32…") real click Subcategories → "Subcategories 99"
SH-31 | PASS | 1440 | 4ffb7e53 | Users: #users "Users (136) Admins and contributors"
SH-32 | PASS | 820,390 | 4ffb7e53 | GitHub tab 93x44; real click selects #github at 820 and 390; at 1440 selects #github
SH-33 | PASS | 1440 | 4ffb7e53 | Link Health: #linkhealth "Healthy 3,799 Redirect 0 Broken 20 Timeout 0 Suspect 7"
SH-34 | PASS | 1440 | 4ffb7e53 | Audit: #audit "Audit log Append-only · 25 events per page"
SH-35 | PASS | 1440 | 4ffb7e53 | Research: #research "Research workspace Read-only briefs from the latest four research jobs"
SH-36 | PASS | 1440 | 4ffb7e53 | Settings button 105x44 (aria-haspopup=menu) opens: Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests (44px each); Escape closes it, focus returns to Settings
SH-37 | PASS | 1440 | 4ffb7e53 | real click "Theme settings" → /settings/theme, h1 "Theme Settings"
SH-38 | PASS | 1440 | 4ffb7e53 | real click "Pending approvals" → /admin#approvals, Approvals tab selected
SH-39 | PASS | 1440 | 4ffb7e53 | real click "Rejected resources" → /admin?status=rejected#resources, Resources tab selected
SH-40 | PASS | 1440 | 4ffb7e53 | real click "Sub-Subcats" → /admin#subsubcategories, Subcategories tab selected
SH-41 | PASS | 1440 | 4ffb7e53 | real click "Journeys" → /admin#journeys, "Journeys section open"
SH-42 | PASS | 1440 | 4ffb7e53 | real click "Digests" → /admin#digests, "Digests section open"
SH-43 | PASS | 1440 | 4ffb7e53 | New entry 119x44: click opens one "Add New Resource" dialog and sets #resources; Escape closes (0 dialogs); second click opens exactly one again
SH-44 | UNVERIFIED | - | 4ffb7e53 | needs a real coarse-pointer device; agent-browser has no touch hardware

## Batch 2 (OV)
OV-01 | PASS | 1440 | 4ffb7e53 | Resources card (role=button, tabindex 0, 202px): real click, Enter and Space each select Resources (#resources); "3,827 across 9 categories"
OV-02 | PASS | 1440 | 4ffb7e53 | Subcategories card (99, all canonical): real click, Enter, Space each → #subcategories
OV-03 | PASS | 1440 | 4ffb7e53 | Active users card (20, 2 admins · 18 contributors): real click, Enter, Space each → #users
OV-04 | PASS | 1440 | 4ffb7e53 | Pending approvals card (18, oldest 66d ago): real click, Enter, Space each → #approvals
OV-05 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on /api/subcategories: tile "Error unavailable", banner "Couldn't load stats for subcategories … Affected tiles keep their last loaded value or are marked unavailable." + Retry 44px; wrapper off, real click Retry restores "99 all canonical"
OV-06 | PASS | 1440 | 4ffb7e53 | real "Recent activity — Latest 6 events" lists six rows; page fetched /api/admin/audit-logs?limit=6&offset=0 (API: 6 logs, total 17791, newest id 28461)
OV-07 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on audit-logs: "Couldn't load recent activity … retry" + Retry 44px; wrapper off, Retry loads six rows
OV-08 | PASS | 1440 | 4ffb7e53 | INJECTED {logs:[],total:0}: "Recent activity Latest 6 events No audit activity recorded."
OV-09 | PASS | 1440 | 4ffb7e53 | real six-row feed: TX#28461..28456, masked actor a•••@example.com, action (deleted/created), target ([QA-audit-1029] S11 v4…), relative time (19m ago)
OV-10 | PASS | 1440 | 4ffb7e53 | real System health "Some systems are still working": Database ready · 190ms, GitHub sync Completed · 102d ago, Link checker last 3d ago · 20 broken, Enrichment queue last run cancelled before finishing · 18h ago, Researcher API healthy (fetches /api/admin/operations/health, /api/health/ai, /api/admin/link-health/status)
OV-11 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on /api/health/ai only: Researcher API "unavailable", "One or more systems need attention", "Couldn't load some health checks … Rows marked unavailable could not be checked" + Retry; second injection failing health and link/enrich paths: Link checker and Researcher unavailable, others still shown; wrapper off, Retry restores all rows
OV-12 | PASS | 1440 | 4ffb7e53 | real "Top categories — By resource count" loads five rows; page fetched /api/categories
OV-13 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on /api/categories: "Couldn't load top categories … retry" + Retry 44px (tile banner Retry 44px too); wrapper off, real click Retry loads five rows
OV-14 | PASS | 1440 | 4ffb7e53 | INJECTED []: "Top categories By resource count No categories have approved resources."
OV-15 | PASS | 1440 | 4ffb7e53 | real ranking Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447, matching GET /api/categories top five

## Batch 3 (AP). QA rows [QA-audit-1029] S11 ap1..ap7 (190486..190492) created pending via POST /api/admin/resources and each deleted right after its check (ledger s11-qa-ledger.md); ap1 and ap4/ap5 were approved (public) for under a minute each and return 404
AP-01 | PASS | 1440,820,390 | 4ffb7e53 | real load: "Pending approvals — 23 submissions awaiting review" (18 real incl. FlashKit Subtitle Translator plus my QA rows), columns Title/Category/Submitted by/When/Actions; no h-overflow at 820/390
AP-02 | PASS | 1440 | 4ffb7e53 | INJECTED 500: "Couldn't load pending resources … The queue may still contain items awaiting review." + Retry 44px; wrapper off, Retry loads the queue
AP-03 | PASS | 1440 | 4ffb7e53 | INJECTED rejected fetch (offline stand-in): "Could not reach the server. Please check your connection and try again." + Retry 44px; Retry while failing re-requests (1→2), error stays
AP-04 | PASS | 1440 | 4ffb7e53 | INJECTED []: "0 submissions awaiting review … No pending submissions." with Check again 44px; Check again refetches (1→2), stays empty
AP-05 | PASS | 1440,390 | 4ffb7e53 | real populated table: Select, Open (44x44), Review details (63x44), Approve (71x44), Reject (58x44), age "6h ago", toolbar Bulk reject / Approve all 44px; polling re-timed with a fetch wrapper over 123 s: GET /api/admin/pending-resources at 5.4, 15.7, 25.9, 36.1, 46.3, 56.5, 67.3, 77.5, 87.7, 97.9, 108.1, 118.3 s (every ~10.2 s)
AP-06 | PASS | 1440,820,390 | 4ffb7e53 | header "Select all pending resources" 16x16 button with a 44x44 ::after hit area (real clicks land to ±21 px at 1440/820, ±23 px at 390): select all → "Bulk reject (23)" / "Approve selected (23)"; second click clears to 0
AP-07 | PASS | 1440,820,390 | 4ffb7e53 | row checkbox toggles (hit area 42x42 at 1440, 44x44 at 820/390); two selected → "Bulk reject (2)" / "Approve selected (2)", header "mixed"; deselect one leaves 1
AP-08 | PASS | 1440 | 4ffb7e53 | "Bulk reject (1)" opens "Reject pending resource? … This message is shown to contributors." with textarea #bulk-rejection-reason, "0/10 characters minimum · visible to contributors", Cancel/Reject 1/Close 44px; Reject 1 disabled while empty
AP-09 | PASS | 1440 | 4ffb7e53 | "ab": "Too short — add 8 more characters to enable Reject. 2/10 characters minimum"; Reject stays disabled; a longer reason enables it
AP-10 | PASS | 1440 | 4ffb7e53 | Escape, Cancel and Close each close the dialog with no write (wrapper saw []), focus returns to "Bulk reject (1)"
AP-11 | PASS | 1440 | 4ffb7e53 | QA row 190488 only via the UI: POST /api/admin/resources/bulk/reject {"ids":[190488],"reason":…} → 200; toasts "Resources rejected 1 rejected: …ap3" and "Bulk rejection complete. 1 succeeded · 0 failed · 1 requested"; deleted
AP-12 | PASS | 1440 | 4ffb7e53 | "Approve selected (1)" opens "Approve pending resource? This will approve 1 pending resource and add it to the public catalog." Cancel/Approve 1 44px; "Approve all" opens "Approve pending resources? … approve 23 pending resources…" Cancel/Approve 23 44px
AP-13 | PASS | 1440 | 4ffb7e53 | Cancel closes both, no write, focus returns to the trigger ("Approve selected (1)" / "Approve all")
AP-14 | PASS | 1440 | 4ffb7e53 | QA rows 190489/190490 only via the UI: POST /api/admin/resources/bulk/approve {"ids":[190490,190489]} → 200; toasts "Resources approved 2 approved: …" and "Bulk approval complete. 2 succeeded · 0 failed · 2 requested"; both deleted at once
AP-15 | PASS | 1440 | 4ffb7e53 | NEW-034 fixed: INJECTED partial result on QA rows 190491/190492 (POST stubbed, nothing approved): toast "Bulk approval completed with failures 1 approved, 1 failed. Selected: "…ap7", "…ap6"." plus role=status "Bulk approval complete. 1 succeeded · 1 failed · 2 requested"; success banner seen live in AP-14. Bulk reject partial toast verified separately (NEW-034 section)
AP-16 | PASS | 1440 | 4ffb7e53 | "Open [QA…] in a new tab" icon link 44x44: href https://example.com/qa-audit-1029-s11-ap1, target=_blank, rel="noopener noreferrer"
AP-17 | PASS | 1440 | 4ffb7e53 | "Review details for …" (44px) opens "Resource Details — Review full resource information before approval" with title, URL, description, category, subcategory, sub-subcategory, submitted date, submitter
AP-18 | PASS | 1440,820,390 | 4ffb7e53 | details URL link target=_blank rel="noopener noreferrer": 622x24 at 1440, 622x44 at 820, 308x44 at 390, hit true; no dialog h-overflow
AP-19 | PASS | 1440 | 4ffb7e53 | INJECTED malformed URL: "not a url ::(" as plain text with "(not a valid URL)", no link; INJECTED empty description: "No description. Approving adds a generic one built from the title and site, which you can edit afterwards."
AP-20 | PASS | 1440 | 4ffb7e53 | Escape, footer Close (69x44) and header X (44x44) each close the details dialog; focus returns to "Review details for …"
AP-21 | PASS | 1440 | 4ffb7e53 | row Approve (71x44) opens "Approve Resource? Are you sure…" naming the QA title and URL; Cancel/Approve 44px; Cancel closes, no write, focus returns to the row Approve button
AP-22 | PASS | 1440 | 4ffb7e53 | QA row 190486 only via the UI: POST /api/admin/resources/190486/approve → 200, toast "Resource approved "[QA-audit-1029] S11 ap1" is now live in the public catalog."; public search returned it; deleted within ~1 min, GET 404
AP-23 | PASS | 1440 | 4ffb7e53 | row Reject opens "Reject Resource? … minimum 10 characters … shown to the contributor", 0/10 counter; "QA reason" (9/10) keeps Reject disabled; Cancel closes, no write, focus returns to the row Reject button
AP-24 | PASS | 1440 | 4ffb7e53 | QA row 190487 only via the UI: POST /api/admin/resources/190487/reject {"reason":…} → 200, toast "Resource rejected … The contributor will see your reason"; row leaves queue; deleted
AP-25 | PASS | 820,390 | 4ffb7e53 | focusable region "Pending approvals table, scrollable" (tabindex 0, 960/712 at 820, 960/302 at 390); ArrowRight reaches max scrollLeft 248 (820) / 658 (390) and the row Approve button becomes fully visible

## Batch 4 (ED). QA resources [QA-audit-1029] S11 ed1..ed3 (190493..190495, pending, one pending description edit each: 100..102 via POST /api/resources/:id/edits) created and deleted afterwards (ledger)
ED-01 | PASS | 1440,820,390 | 4ffb7e53 | real load: "Edit history — 3 pending edits awaiting review" table (Resource/Field/Editor/When/Actions) plus "Recently resolved"; no h-overflow at 820/390
ED-02 | PASS | 1440 | 4ffb7e53 | INJECTED 500: "Couldn't load pending edits … The queue may still contain suggestions awaiting review." + Retry 44px; wrapper off, Retry loads the queue
ED-03 | PASS | 1440 | 4ffb7e53 | INJECTED rejected fetch (offline stand-in): "Could not reach the server. Please check your connection and try again." + Retry 44px; Retry re-requests (1→2), error stays
ED-04 | PASS | 1440 | 4ffb7e53 | INJECTED []: "No pending edits." with Check again 44px (Recently resolved still shown); Check again refetches (1→2), stays empty
ED-05 | PASS | 1440 | 4ffb7e53 | /admin#edits with fetch wrapped, open 123 s: GET /api/admin/resource-edits at 5.4, 15.6, 25.9, 36.2, 46.5, 56.7, 66.9, 77.1, 87.4, 97.6, 107.9, 118.1 s (every ~10.2 s); pending rows with age ("32s ago") and Diff/Approve/Reject seen
ED-06 | PASS | 1440,820,390 | 4ffb7e53 | pending title link 167x24 at 1440 (70x83 wrapped in its cell at 820/390), href /resource/190493, real click lands there; Recently resolved title link 257x24 at 1440, 172x44 at 820 and 390, hit true
ED-07 | PASS | 1440 | 4ffb7e53 | "Open [QA…] in a new tab" icon link 44x44: href the resource URL, target=_blank, rel="noopener noreferrer"
ED-08 | PASS | 1440 | 4ffb7e53 | "View diff for …" (44px) opens "Edit Suggestion Details": Resource Information, Proposed Changes "- QA probe description 1… / + QA proposed description 1…", Metadata Submitted/Status PENDING
ED-09 | PASS | 1440 | 4ffb7e53 | after I changed resource 190494 following the suggestion: details show "Conflict Detected — The resource has been modified since this edit was suggested. Review changes carefully before approving."
ED-10 | PASS | 1440,820,390 | 4ffb7e53 | details URL link target=_blank rel=noopener noreferrer: 289x24 at 1440, 289x44 at 820, 284x44 at 390, hit true; no dialog h-overflow
ED-11 | PASS | 1440 | 4ffb7e53 | Escape, footer Close and header X each close the dialog; focus returns to "View diff for …"
ED-12 | PASS | 1440 | 4ffb7e53 | row Approve opens "Approve Edit Suggestion? This will merge the suggested changes into the resource "[QA…]". This action cannot be undone." Cancel/Approve & Merge 44px
ED-13 | PASS | 1440 | 4ffb7e53 | on the conflicted edit the dialog adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."
ED-14 | PASS | 1440 | 4ffb7e53 | Cancel closes, focus returns to "Approve edit for …", wrapper saw no write
ED-15 | PASS | 1440 | 4ffb7e53 | QA edit 100 only: POST /api/admin/resource-edits/100/approve → 200, toast "Edit approved Edit #100 was applied to "[QA-audit-1029] S11 ed1"."; row moves to Recently resolved as APPROVED
ED-16 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on the approve POST: dialog stays open with "The server hit an error. Nothing was changed. Please try again." (also a toast); edit stays pending
ED-17 | PASS | 1440 | 4ffb7e53 | row Reject opens "Reject Edit Suggestion … (minimum 10 characters)… keep internal moderation notes out of it", 0 / 10 counter, Cancel/Reject Edit/Close 44px, Reject Edit disabled
ED-18 | PASS | 1440 | 4ffb7e53 | "short" (5 / 10) keeps Reject Edit disabled; a longer reason enables it
ED-19 | PASS | 1440 | 4ffb7e53 | Escape and Cancel close it, no write, focus returns to "Reject edit for …"
ED-20 | PASS | 1440 | 4ffb7e53 | QA edit 102 only: POST /api/admin/resource-edits/102/reject {"reason":…} → 200, toast "Edit rejected Edit #102 … the contributor will see your reason."; resolved table shows REJECTED with the reason
ED-21 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on the reject POST: dialog stays open, "The server hit an error. Nothing was changed. Please try again."; edit stays pending
ED-22 | PASS | 820,390 | 4ffb7e53 | both tables are scroll regions with tabindex 0 ("Pending edits table, scrollable" / "Recently resolved edits table, scrollable"; 832/718 at 820, 832/308 at 390); ten ArrowRight presses reach max scrollLeft 114 (820) and 524 (390) on each

## Batch 5 (US). No QA user of my own exists, so role-change and delete confirmations were not clicked; user-mutating requests were blocked by a fetch wrapper during dialog rows (it saw no write)
US-01 | PASS | 1440,820,390 | 4ffb7e53 | real load: "Users (136) — Admins and contributors", 20 rows, "Page 1 of 7" from GET /api/admin/users?page=1&limit=20&sortBy=createdAt&sortDir=desc; 820/390 add the "Swipe the table sideways…" hint; no h-overflow
US-02 | PASS | 1440 | 4ffb7e53 | INJECTED 500: "Couldn't load users … retry to load it again." + Retry 44px; wrapper off, real click Retry loads 20 rows
US-03 | PASS | 1440 | 4ffb7e53 | real zero-match search "zzzqq-nomatch": "Users (0)" + "No users match "zzzqq-nomatch""; INJECTED {users:[],total:0}: "Users (0)" + "No users found"
US-04 | PASS | 1440 | 4ffb7e53 | populated rows: masked email, role chip, joined date, Reveal/Edit/Delete icon buttons 44x44
US-05 | PASS | 1440 | 4ffb7e53 | "Row actions" toggle 44px: aria-expanded false→true, label becomes "Hide row actions"; Edit/Delete buttons are present and 44px in both states (20 rows either way; the toggle changes no visible layout)
US-06 | PASS | 1440 | 4ffb7e53 | real keys "videotext": "Users (1)", one row
US-07 | PASS | 1440,820,390 | 4ffb7e53 | "Clear user search" 36x36 at 1440, 44x44 at 820 and 390 (hit true): input emptied, 20 rows back, focus on the search input
US-08 | PASS | 1440 | 4ffb7e53 | Export CSV is a link 129x44, href /api/admin/users/export: same request returns 200 text/csv attachment users-export-2026-10-30.csv, 137 lines (header + 136 users); real click keeps the user on /admin#users; the browser download itself is not observable
US-09 | PASS | 1440 | 4ffb7e53 | "Invite unavailable" disabled, 162x44, title "Invitations are not supported by the admin API."
US-10 | PASS | 1440 | 4ffb7e53 | Sort by Name: ascending (sortBy=name&sortDir=asc, first +qa5plus) then descending (Wranker Seo); aria-sort follows
US-11 | PASS | 1440 | 4ffb7e53 | Sort by Email: ascending then descending (sortBy=email), aria-sort updating
US-12 | PASS | 1440 | 4ffb7e53 | Sort by Role: ascending (Nick Krzemienski, admins first) then descending (sortBy=role)
US-13 | PASS | 1440 | 4ffb7e53 | Sort by Joined: first click descending (newest first), second ascending (sortBy=createdAt&sortDir=asc, Nick Krzemienski first)
US-14 | PASS | 1440 | 4ffb7e53 | Reveal email for … (44px) shows the full address and relabels "Mask email for …"; Mask restores the masked form
US-15 | PASS | 1440 | 4ffb7e53 | row Edit role (44x44) opens a listbox with User and Admin options (44px)
US-16 | PASS | 1440 | 4ffb7e53 | Escape closes the selector without choosing, focus returns to "Edit role for …", no write
US-17 | PASS | 1440 | 4ffb7e53 | choosing Admin opens "Change user role? This will change … from user to admin. Admins have full access to this panel, including user management." Cancel/Change Role 44px
US-18 | PASS | 1440 | 4ffb7e53 | Cancel closes, focus returns to "Edit role for …", no PATCH sent
US-19 | UNVERIFIED | - | 4ffb7e53 | confirming changes a real member's role; no QA user of my own exists (per brief)
US-20 | PASS | 1440 | 4ffb7e53 | current admin row ("Admin User", ADMIN, page 7) offers only "Reveal email for Admin User"; no Edit role and no Delete control (the other admin, Nick Krzemienski, has them)
US-21 | PASS | 1440 | 4ffb7e53 | row Delete (44px) opens "Delete this user? This permanently deletes … along with their sign-in identity, bookmarks, favorites, progress, and API keys… This cannot be undone." Cancel/Delete User 44px
US-22 | PASS | 1440 | 4ffb7e53 | Cancel and Escape close it, no DELETE sent, focus returns to the row Delete button
US-23 | UNVERIFIED | - | 4ffb7e53 | confirming deletes a real account permanently; no QA user of my own exists (per brief)
US-24 | PASS | 1440 | 4ffb7e53 | Previous disabled on "Page 1 of 7", Previous/Next 44px: Next→Page 2 (page=2), Next→Page 3, Previous→Page 2; at "Page 7 of 7" Next is disabled
US-25 | PASS | 820,390 | 4ffb7e53 | "Users table, scrollable" region (tabindex 0, 832/712 at 820, 832/302 at 390): ten ArrowRight presses reach max scroll (120 / 530) with Edit fully in view; a real click on Edit opens the role listbox

## Batch 6 (JN). QA step "[QA-audit-1029] S11 step" was added to journey 10 (DRM) once for the write rows and deleted through the UI; journey 10 verified identical to its pre-run baseline (18 rows, same ids/order/titles/descriptions/resources/optional flags) via GET /api/admin/journeys/10/steps before and after (ledger)
JN-01 | PASS | 1440,820,390 | 4ffb7e53 | real /admin#journeys: "Learning Journeys — Edit the steps shown on each learning journey. Changes go live immediately." with five cards; no h-overflow at 820/390
JN-02 | PASS | 1440 | 4ffb7e53 | INJECTED 500: "Couldn't load journeys … retry to load it again." + Retry 44px; wrapper off, real click Retry shows 5 cards
JN-03 | PASS | 1440 | 4ffb7e53 | INJECTED []: "No journeys yet."
JN-04 | PASS | 1440 | 4ffb7e53 | populated cards: title, domain chip, "6 STEPS", description, "Steps for …" button 44px on all five
JN-05 | PASS | 1440 | 4ffb7e53 | real click "Steps for DRM & Content Protection" opens "Steps · DRM & Content Protection — Add, reorder, edit, or remove the steps shown on this journey's public page."
JN-06 | PASS | 1440 | 4ffb7e53 | dialog loads six grouped steps with description and "3 linked resources:" lists
JN-07 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on the steps fetch: "Couldn't load journey steps … retry" + Retry 44px in the dialog; wrapper off, Retry loads six steps
JN-08 | PASS | 1440 | 4ffb7e53 | INJECTED rejected fetch: "Could not reach the server. Please check your connection and try again." + Retry 44px
JN-09 | PASS | 1440 | 4ffb7e53 | INJECTED []: "No steps yet — click "Add step" to create the first one."
JN-10 | PASS | 1440,390 | 4ffb7e53 | real populated dialog: six steps, six linked-resource groups, Move up/down, Edit, Delete (44x44), per-resource Open links (244x32 at 1440, 150x44 at 390) and Remove (36x36 at 1440, 44x44 at 390); no dialog h-overflow
JN-11 | PASS | 1440 | 4ffb7e53 | "Add step" (118x44) opens a second dialog: Title *, Description, Resource (optional) "No resource linked" + Pick resource, "Mark this step as optional", Cancel/Add step 44px; Add step disabled with "A title is required before you can add this step."
JN-12 | PASS | 1440 | 4ffb7e53 | spaces-only title keeps Add step disabled with the message; typing enables it and clears the message
JN-13 | PASS | 1440 | 4ffb7e53 | #step-description (105px) takes real keys; text carried into the POST (JN-20)
JN-14 | PASS | 1440 | 4ffb7e53 | Pick resource (44px) → "Close picker" and GET /api/resources?limit=10 lists cdl_convert, PyTorchVideoCompression, MediaMTX…
JN-15 | PASS | 1440 | 4ffb7e53 | real keys "mediamtx" in the picker search (444x44): GET /api/resources?limit=10&search=mediamtx → MediaMTX, MediaMTX Documentation, mediamtx-moq…
JN-16 | PASS | 1440,820,390 | 4ffb7e53 | choosing MediaMTX Documentation: GET /api/resources/189168, badge "#189168 — MEDIAMTX DOCUMENTATION" with Change 74x44 and "Clear resource" 32x32 at 1440 / 44x44 at 820 and 390
JN-17 | PASS | 1440 | 4ffb7e53 | Clear resource returns to "No resource linked"
JN-18 | PASS | 1440 | 4ffb7e53 | real keys "zzzqqnomatch999": last request GET /api/resources?limit=10&search=zzzqqnomatch999, picker shows <p> "No results." (32px); INJECTED 500 on /api/resources?: "Resources could not be loaded." + Retry 44px, wrapper off → Retry lists 10 resources
JN-19 | PASS | 1440,820,390 | 4ffb7e53 | "Mark this step as optional" label (for=step-optional) 172x24 at 1440, 172x44 at 820 and 390, hit=self; real click on the label toggles aria-checked false→true at all three widths
JN-20 | PASS | 1440 | 4ffb7e53 | on QA step only: POST /api/admin/journeys/10/steps {"title":"[QA-audit-1029] S11 step","description":"QA step description for S11","resourceId":null,"isOptional":false} → 201, appears as "7: [QA-audit-1029] S11 step"; deleted afterwards
JN-21 | PASS | 1440 | 4ffb7e53 | Cancel in the step editor closes only the editor (one dialog left), no write, focus returns to "Add step"
JN-22 | PASS | 1440 | 4ffb7e53 | on QA step: Move step 7 up (44px) → POST /journeys/10/steps/reorder → 200, order 6/7 swapped; step 1 Move up and last-step Move down are disabled
JN-23 | PASS | 1440 | 4ffb7e53 | Move step 6 down → reorder POST 200, QA step back at position 7; original order restored
JN-24 | PASS | 1440,390 | 4ffb7e53 | linked resource link opens /resource/186462 in a new tab with rel="noopener noreferrer"; 244x32 at 1440, 150x44 at 390, hit true
JN-25 | PASS | 1440,390 | 4ffb7e53 | Remove (36x36 at 1440, 44x44 at 390) opens "Remove this resource? "Common Encryption (CENC) Standard" will be unlinked from "DRM Fundamentals". The step itself stays." Cancel/Remove 44px; Cancel sends no write. Confirming was not clicked on real journey data
JN-26 | PASS | 1440 | 4ffb7e53 | Edit step on QA step: editor prefilled, Pick resource / Cancel / Save changes; appended " EDITED" → PATCH /journeys/10/steps/<id>?group=true → 200, step shows "7: [QA-audit-1029] S11 step EDITED"
JN-27 | PASS | 1440 | 4ffb7e53 | Delete step: "Delete this step? Removing "[QA-audit-1029] S11 step EDITED" will renumber the remaining steps. This cannot be undone." Cancel (no write, 7 steps remain) and Delete (DELETE …?group=true → 200; step gone)
JN-28 | PASS | 1440 | 4ffb7e53 | INJECTED 500 on add: editor stays open with "The server hit an error. Nothing was changed. Reload the steps and try again."; INJECTED 500 on reorder: "Could not reorder — The server hit an error. Nothing was changed. Reload the steps and try again." and the order is unchanged
JN-29 | PASS | 1440,820,390 | 4ffb7e53 | steps dialog: 62 controls all ≥24px (1440) / ≥44px (820, 390), no dialog h-overflow. Real keys: Add-step editor opens with focus on #step-title; Tab order title → description → Pick resource → optional checkbox → Cancel → Close and wraps to title (trapped); Shift+Tab reverses; Space on #step-optional toggles false→true→false; Enter on "Add step" opens the editor (focus #step-title); Escape in the editor closes only the editor (dialogs 2→1), focus returns to "Add step"; Enter on Cancel closes it; second Escape closes the steps dialog, focus returns to "Steps for DRM & Content Protection". Escape while the picker is open closes the whole inline editor dialog (ruled standard dialog behaviour, not a defect). Reduced motion (agent-browser set media light reduced-motion, matchMedia true): dialog and overlay animation-duration 1e-05s, 0 running animations, 0 dialog elements with animation >10 ms

TOTALS | rows=160 (SH 44, OV 15, AP 25, ED 22, US 25, JN 29) | PASS=155 FAIL=0 UNVERIFIED=5 | FAIL: none | UNVERIFIED: SH-04, SH-07, SH-44, US-19, US-23 | NEW-034 verified PASS | rev 4ffb7e53 (unchanged at every re-read) | QA rows live: 0
