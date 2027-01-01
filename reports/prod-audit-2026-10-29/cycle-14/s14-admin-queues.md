# S2-3 admin shell, overview, approvals, edits, users, journeys (sweep 14, lane S2-3)
Lane: S2-3 (SH 44, OV 15, AP 25, ED 22, US 25, JN 29 = 160 rows)
Revision: 0692f2ebada0011a5fde2a8049aa94cc928cd5c7 (read from /api/version at start; re-read before each batch and at the end)
Started: 2026-10-30T23:38:00Z
Method: agent-browser own sessions s14q-*, owner cookie jar /tmp/s14-cookie, real clicks/keys plus in-page fetch injection (marked INJECTED), QA rows `[QA-audit-1029] S14 …` only for writes (ledger s14-qa-ledger.md). Every row driven this run on this revision; nothing copied from earlier sweeps.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (SH)
SH-01 | PASS | 1440 | 0692f2eb | header "Admin" link 46x24 (text link) href /admin; real click from / lands /admin h1 "Operations dashboard"
SH-02 | PASS | 1440 | 0692f2eb | per ruling (sidebar on browse pages only): sidebar on / has Admin link 202x44 href /admin
SH-03 | PASS | 1440 | 0692f2eb | "Admin, account menu" lists Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out (44px each; Sign out not clicked); real click Admin → /admin
SH-04 | UNVERIFIED | - | 0692f2eb | rule: Sign out revokes every owner session; forbidden by the brief (never clicked)
SH-05 | PASS | 1440 | 0692f2eb | cookie had expired (401 on /api/admin/stats); password typed on /sign-in?admin, real click Sign in: lands /admin "Operations dashboard", /api/auth/user role admin (one attempt)
SH-06 | PASS | 1440 | 0692f2eb | wrong password: role=alert "Incorrect password.", focus stays #admin-password, still /sign-in?admin
SH-07 | UNVERIFIED | - | 0692f2eb | rule: reaching the shared login rate limit would lock out every agent; not triggered
SH-08 | PASS | 1440 | 0692f2eb | browser offline, submit: "Couldn't reach the server. Check your connection and try again.", focus #admin-password, submit 44px
SH-09 | PASS | 1440 | 0692f2eb | INJECTED never-resolving /api/auth/user: main shows "Verifying access..." and no dashboard
SH-10 | PASS | 1440,820,390 | 0692f2eb | INJECTED {"user":null}: sign-in link "Sign in to continue →" 141x24 / 141x44 / 141x44 hit=true, no h-overflow; real click → /sign-in?redirect_url=%2Fadmin
SH-11 | PASS | 1440,820,390 | 0692f2eb | INJECTED role user: "doesn't have the admin role"; "Back to home →" 108x24 / 108x44 / 108x44 hit=true; real click lands /
SH-12 | PASS | 1440 | 0692f2eb | INJECTED signed-out from /admin#overview: real click → /sign-in?redirect_url=%2Fadmin%23overview (hash kept)
SH-13 | PASS | 1440 | 0692f2eb | INJECTED never-resolving /api/admin/stats: "Loading admin dashboard..."
SH-14 | PASS | 1440 | 0692f2eb | INJECTED 500 on stats: "Couldn't load the admin dashboard … retry" + Retry 44px; wrapper off, real click Retry restores h1 "Operations dashboard" with 15 tabs
SH-15 | PASS | 1440 | 0692f2eb | /admin/nonsense-xyz renders "Page Not Found"
SH-16 | PASS | 1440 | 0692f2eb | /admin/link-health→Link Health, /sub-subcategories and /sub-subcats→Subcategories, /github-sync→GitHub, /users→Users; /admin/journeys "Journeys section open", /admin/digests "Digests section open"
SH-17 | PASS | 1440 | 0692f2eb | real tab clicks Users→Audit→Export (#users,#audit,#export); Back #audit then #users, Forward #audit; /admin?tab=edits selects Edits
SH-18 | PASS | 820,390 | 0692f2eb | "Scroll tabs left" appears after scrolling right; real click scrollLeft 402→26 (820), 156→26 (390)
SH-19 | PASS | 820,390 | 0692f2eb | "Scroll tabs right" 44x45; real click scrollLeft 0→402 (820), 0→156 (390); strip 1607 vs 626/216 visible
SH-20 | PASS | 1440 | 0692f2eb | ArrowRight→Approvals (focus+selection), Enter keeps #approvals, End→Research, Home→Overview, 2xArrowRight+Space selects Edits #edits
SH-21 | PASS | 1440,820,390 | 0692f2eb | Overview from #users/#github: #overview, panel "RESOURCES 3,827 across 9 categories…"; all 15 tabs 44px at 820/390; real click after scroll-left: 820 x=40 hit=self, 390 via scrollIntoView then click; no h-overflow
SH-22 | PASS | 1440 | 0692f2eb | real click Approvals tab: #approvals, panel "Pending approvals 18 submissions awaiting review"
SH-23 | PASS | 1440 | 0692f2eb | real click Edits tab: #edits, panel "Edit history Pending and recent edits to resources"
SH-24 | PASS | 1440 | 0692f2eb | real click Enrichment tab: #enrichment, panel "LAST ENRICHED 22h ago batch #35 · 1 resource · cancelled QUEUE 0 idle"
SH-25 | PASS | 1440 | 0692f2eb | real click Researcher tab: #researcher, panel "Run a research task Five steps…"
SH-26 | PASS | 1440 | 0692f2eb | real click Export tab: #export, panel "Validation controls Link check #9 COMPLETED"
SH-27 | PASS | 1440 | 0692f2eb | real click Database tab: #database, panel "TABLES 41 ROWS 98,718 DISK 74 MB MIGRATIONS 34 0 pending"
SH-28 | PASS | 1440 | 0692f2eb | real click Resources tab: #resources, panel "Resources (25 of 3,827) Manage every entry in the index · ★ 8 featured"
SH-29 | PASS | 1440 | 0692f2eb | real click Categories tab: #categories, panel "Categories 9 top-level domains"
SH-30 | PASS | 1440 | 0692f2eb | real click Subcategories tab: #subcategories, panel "Subcategories 99 second-level groupings"
SH-31 | PASS | 1440 | 0692f2eb | real click Users tab: #users, panel "Users (136) Admins and contributors"
SH-32 | PASS | 820,390,1440 | 0692f2eb | GitHub tab 93x44; real click selects #github at 820, 390 and 1440 (panel "krzemienski/awesome-video master · last sync Jul 20, 2026")
SH-33 | PASS | 1440 | 0692f2eb | real click Link Health: #linkhealth "Healthy 3,799 Redirect 0 Broken 20 Timeout 0 Suspect 7"
SH-34 | PASS | 1440 | 0692f2eb | real click Audit: #audit "Audit log Append-only · 25 events per page"
SH-35 | PASS | 1440 | 0692f2eb | real click Research: #research "Research workspace Read-only briefs from the latest four research jobs"
SH-36 | PASS | 1440 | 0692f2eb | Settings button 105x44 (aria-haspopup=menu) opens Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests (44px each); Escape closes (0 menus), focus returns to Settings
SH-37 | PASS | 1440 | 0692f2eb | real click "Theme settings" → /settings/theme, h1 "Theme Settings"
SH-38 | PASS | 1440 | 0692f2eb | real click "Pending approvals" → /admin#approvals, Approvals tab selected
SH-39 | PASS | 1440 | 0692f2eb | real click "Rejected resources" → /admin?status=rejected#resources, Resources tab selected
SH-40 | PASS | 1440 | 0692f2eb | real click "Sub-Subcats" → /admin#subsubcategories, Subcategories tab selected
SH-41 | PASS | 1440 | 0692f2eb | real click "Journeys" → /admin#journeys, "Journeys section open"
SH-42 | PASS | 1440 | 0692f2eb | real click "Digests" → /admin#digests, "Digests section open"
SH-43 | PASS | 1440 | 0692f2eb | New entry 119x44: click opens one "Add New Resource" dialog and sets #resources; Escape closes (0 dialogs); second click opens exactly one again
SH-44 | UNVERIFIED | - | 0692f2eb | rule: needs a real coarse-pointer device; agent-browser has no touch hardware

## Batch 2 (OV)
OV-01 | PASS | 1440 | 0692f2eb | Resources card (tabindex 0, 202px wide, "3,827 across 9 categories"): real click, Enter and Space each select Resources (#resources)
OV-02 | PASS | 1440 | 0692f2eb | Subcategories card (99, all canonical): real click, Enter, Space each → #subcategories
OV-03 | PASS | 1440 | 0692f2eb | Active users card (20, 2 admins · 18 contributors): real click, Enter, Space each → #users
OV-04 | PASS | 1440 | 0692f2eb | Pending approvals card (18, oldest 66d ago): real click, Enter, Space each → #approvals
OV-05 | PASS | 1440 | 0692f2eb | INJECTED 500 on /api/subcategories: tile "Error unavailable", banner "Couldn't load stats for subcategories … Affected tiles keep their last loaded value or are marked unavailable." + Retry 44px; wrapper off, Retry restores "99 all canonical"
OV-06 | PASS | 1440 | 0692f2eb | page fetched /api/admin/audit-logs?limit=6&offset=0 (performance entries); API returns 6 logs (total 17941, newest id 28611); "Recent activity Latest 6 events" shows six rows
OV-07 | PASS | 1440 | 0692f2eb | INJECTED 500 on audit-logs: "Couldn't load recent activity … retry" + Retry 44px; wrapper off, Retry loads six rows
OV-08 | PASS | 1440 | 0692f2eb | INJECTED {logs:[],total:0}: "Recent activity Latest 6 events No audit activity recorded."
OV-09 | PASS | 1440 | 0692f2eb | six rows TX#28611..28606 with masked actor a•••@example.com, action (recommendation feedback restored/hidden/already known), target #190088 and relative time (1h ago)
OV-10 | PASS | 1440 | 0692f2eb | System health "Some systems are still working": Database ready · 142ms, GitHub sync Completed · 102d ago, Link checker last 3d ago · 20 broken, Enrichment queue last run cancelled · 23h ago, Researcher API healthy (page fetched /api/admin/operations/health, /api/health/ai, /api/admin/link-health/status)
OV-11 | PASS | 1440 | 0692f2eb | INJECTED 500 on /api/health/ai: Researcher API "unavailable", "One or more systems need attention", "Couldn't load some health checks … Rows marked unavailable could not be checked" + Retry; with link paths also failing Link checker unavailable too; wrapper off, Retry restores all rows
OV-12 | PASS | 1440 | 0692f2eb | "Top categories" loads five rows; page fetched /api/categories
OV-13 | PASS | 1440 | 0692f2eb | INJECTED 500 on /api/categories: "Couldn't load top categories … retry" + two Retry buttons 44px; wrapper off, Retry loads five rows
OV-14 | PASS | 1440 | 0692f2eb | INJECTED []: "Top categories By resource count No categories have approved resources."
OV-15 | PASS | 1440 | 0692f2eb | ranking Media Tools 705, Encoding & Codecs 580, General Tools 514, Protocols & Transport 467, Players & Clients 447 matches GET /api/categories top five

## Batch 3 (AP). QA rows [QA-audit-1029] S14 ap1..ap7 (190522..190528) and v1..v4 (190529..190532) created pending via POST /api/admin/resources; all deleted after use, each GET /api/resources/:id = 404, QA live search = 0 (ledger s14-qa-ledger.md). ap1, ap4, ap5 were public for ~1-2 min
AP-01 | PASS | 1440,820,390 | 0692f2eb | real load: "Pending approvals 25 submissions awaiting review" (18 real + my QA rows), columns Title/Category/Submitted by/When/Actions, 25 rows; no h-overflow at 820/390
AP-02 | PASS | 1440 | 0692f2eb | INJECTED 500: "Couldn't load pending resources … The queue may still contain items awaiting review." + Retry 44px; wrapper off, real click Retry loads queue
AP-03 | PASS | 1440 | 0692f2eb | INJECTED rejected fetch: "Could not reach the server. Please check your connection and try again." + Retry 44px; Retry while failing re-requests (1→2), error stays
AP-04 | PASS | 1440 | 0692f2eb | INJECTED []: "0 submissions awaiting review … No pending submissions." with Check again 44px; click refetches (1→2), stays empty
AP-05 | PASS | 1440,390 | 0692f2eb | row: Select 16x16, Open 44x44, Review details 63x44, Approve 71x44, Reject 58x44, age "8m ago", toolbar Bulk reject / Approve all 44px (same at 390); poll timed over 126 s: GET pending-resources at 4.9, 15.1, 25.3, 35.5, 45.7, 55.9, 66.1, 76.3, 86.5, 96.7, 106.9, 117.1 s (every ~10.2 s)
AP-06 | PASS | 1440,820,390 | 0692f2eb | header "Select all pending resources" 16x16 inside a 48x45 (1440) / 48x53 (820, 390) button cell; real click selects all → "Bulk reject (25)" / "Approve selected (25)", second click clears to 0; real clicks land to ±16 px (1440, 820) and beyond 22 px at 390 (miss at 22 px on 1440/820)
AP-07 | PASS | 1440,820,390 | 0692f2eb | row checkbox ::after hit area 42x42 (1440), 44x44 (820, 390); real clicks (1440): two selected → "Bulk reject (2)" / "Approve selected (2)", header "mixed"; deselect one leaves 1; real click lands to ±17 px (1440), ±21 (820), ±23+ (390)
AP-08 | PASS | 1440 | 0692f2eb | "Bulk reject (1)" opens "Reject pending resource? … This message is shown to contributors." with textarea, "0/10 characters minimum · visible to contributors", Cancel/Reject 1/Close 44px; Reject 1 disabled while empty
AP-09 | PASS | 1440 | 0692f2eb | "ab": "Too short — add 8 more characters to enable Reject. 2/10 characters minimum"; Reject stays disabled; a longer reason enables it
AP-10 | PASS | 1440 | 0692f2eb | Escape, Cancel and Close each close the dialog with no write (wrapper saw []), focus returns to "Bulk reject (1)"
AP-11 | PASS | 1440 | 0692f2eb | QA row 190524 only via UI: POST /api/admin/resources/bulk/reject {"ids":[190524],"reason":…} → 200; toasts "Resources rejected 1 rejected: …ap3" and "Bulk rejection complete. 1 succeeded · 0 failed · 1 requested"; row left queue; deleted
AP-12 | PASS | 1440 | 0692f2eb | "Approve selected (1)" opens "Approve pending resource? This will approve 1 pending resource and add it to the public catalog." Cancel/Approve 1 44px; "Approve all" opens "Approve pending resources? … approve 25 pending resources…" Cancel/Approve 25 44px
AP-13 | PASS | 1440 | 0692f2eb | Cancel closes both, no write (wrapper saw []), focus returns to "Approve selected (1)" / "Approve all"
AP-14 | PASS | 1440 | 0692f2eb | QA rows 190525/190526 only via UI: POST /api/admin/resources/bulk/approve {"ids":[190526,190525]} → 200; toasts "Resources approved 2 approved: …ap5, …ap4" and "Bulk approval complete. 2 succeeded · 0 failed · 2 requested"; both deleted
AP-15 | PASS | 1440 | 0692f2eb | real success banner = AP-14 ("Bulk approval complete. 2 succeeded · 0 failed · 2 requested"). INJECTED partial result (POSTs stubbed, QA v1..v4 stayed pending): approve toast "Bulk approval completed with failures 1 approved, 1 failed. Selected: …v2, …v1."; reject toast "Bulk rejection completed with failures 1 rejected, 1 failed. Selected: …v4, …v3."
AP-16 | PASS | 1440 | 0692f2eb | "Open [QA…] in a new tab" icon link 44x44: href https://example.com/qa-audit-1029-s14-ap1, target=_blank, rel="noopener noreferrer"
AP-17 | PASS | 1440 | 0692f2eb | "Review details for …" (44px) opens "Resource Details — Review full resource information before approval" with title, URL, description, category, submitted date, submitted by
AP-18 | PASS | 1440,820,390 | 0692f2eb | details URL link target=_blank rel="noopener noreferrer": 622x24 at 1440, 622x44 at 820, 308x44 at 390, hit true; no dialog h-overflow
AP-19 | PASS | 1440 | 0692f2eb | INJECTED malformed URL: "not a url ::(" plain text with "(not a valid URL)", no link (links=[]); INJECTED empty description: "No description. Approving adds a generic one built from the title and site, which you can edit afterwards."
AP-20 | PASS | 1440 | 0692f2eb | Escape, footer Close (69x44) and header X (44x44) each close the details dialog; focus returns to "Review details for …"
AP-21 | PASS | 1440 | 0692f2eb | row Approve (71x44) opens "Approve Resource? Are you sure…" naming the QA title and URL; Cancel/Approve 44px; Cancel closes, no write, focus returns to the Review/Approve trigger
AP-22 | PASS | 1440 | 0692f2eb | QA row 190522 only via UI: POST /api/admin/resources/190522/approve → 200, toast "Resource approved "[QA-audit-1029] S14 ap1" is now live in the public catalog."; public /api/resources search returned it; deleted, 404
AP-23 | PASS | 1440 | 0692f2eb | row Reject opens "Reject Resource? … minimum 10 characters … shown to the contributor", 0/10 counter; "QA reason" (9/10) keeps Reject disabled; Cancel closes, no write, focus returns to row Reject button
AP-24 | PASS | 1440 | 0692f2eb | QA row 190523 only via UI: POST /api/admin/resources/190523/reject {"reason":…} → 200, toast "Resource rejected … The contributor will see your reason"; row leaves queue; deleted
AP-25 | PASS | 820,390 | 0692f2eb | focusable region "Pending approvals table, scrollable" (sw 960, cw 712/302); ten ArrowRight presses reach max scrollLeft 248 (820) / 658 (390) and row Approve becomes fully visible; no page h-overflow

## Batch 4 (ED). QA resources [QA-audit-1029] S14 ed1..ed3 (190534..190536, pending, one pending description edit each: 106..108 via POST /api/resources/:id/edits); ed2 changed afterwards via PUT for the conflict rows; all three resources deleted afterwards (404), QA live = 0 (ledger)
ED-01 | PASS | 1440,820,390 | 0692f2eb | real load: "Edit history — 3 pending edits awaiting review" table (Resource/Field/Editor/When/Actions) plus "Recently resolved"; 2 tables; no h-overflow at 820/390
ED-02 | PASS | 1440 | 0692f2eb | INJECTED 500: "Couldn't load pending edits … The queue may still contain suggestions awaiting review." + Retry 44px; wrapper off, real click Retry loads queue
ED-03 | PASS | 1440 | 0692f2eb | INJECTED rejected fetch: "Could not reach the server. Please check your connection and try again." + Retry 44px; Retry re-requests (1→2), error stays
ED-04 | PASS | 1440 | 0692f2eb | INJECTED []: "No pending edits." with Check again 44px (Recently resolved still shown); click refetches (1→2), stays empty
ED-05 | PASS | 1440 | 0692f2eb | /admin#edits with a fetch wrapper over 125 s: GET /api/admin/resource-edits at 6.2, 16.5, 26.7, 36.9, 47.1, 57.3, 67.5, 77.8, 88.0, 98.2, 108.4, 118.6 s (every ~10.2 s); pending rows with age ("16s ago") and Diff/Approve/Reject
ED-06 | PASS | 1440,820,390 | 0692f2eb | pending title link 167x24 at 1440 (70x83 wrapped in its cell at 820/390), href /resource/190534, real click lands there; Recently resolved title link 257x24 at 1440, 172x44 at 820/390, hit true
ED-07 | PASS | 1440 | 0692f2eb | "Open [QA…] in a new tab" icon link 44x44: href the resource URL, target=_blank, rel="noopener noreferrer"
ED-08 | PASS | 1440 | 0692f2eb | "View diff for …" (44px) opens "Edit Suggestion Details": Resource Information, Proposed Changes "- QA probe description for ed1 / + QA proposed description for ed1", Metadata Submitted/Status PENDING
ED-09 | PASS | 1440 | 0692f2eb | after I changed resource 190535 (ed2) following the suggestion: details show "Conflict Detected — The resource has been modified since this edit was suggested. Review changes carefully before approving." (not shown before the change)
ED-10 | PASS | 1440,820,390 | 0692f2eb | details URL link target=_blank rel=noopener noreferrer: 292x24 at 1440, 292x44 at 820, 284x44 at 390, hit true; no dialog h-overflow
ED-11 | PASS | 1440 | 0692f2eb | Escape, footer Close and header X each close the dialog; focus returns to "View diff for …"
ED-12 | PASS | 1440 | 0692f2eb | row Approve opens "Approve Edit Suggestion? This will merge the suggested changes into the resource "[QA…ed1]". This action cannot be undone." Cancel/Approve & Merge 44px
ED-13 | PASS | 1440 | 0692f2eb | on the conflicted edit the dialog adds "Warning: The resource has been modified since this edit was created. Approving will overwrite current changes."
ED-14 | PASS | 1440 | 0692f2eb | Cancel closes, focus returns to "Approve edit for …", wrapper saw no write
ED-15 | PASS | 1440 | 0692f2eb | QA edit 106 only: POST /api/admin/resource-edits/106/approve → 200, toast "Edit approved Edit #106 was applied to "[QA-audit-1029] S14 ed1"."; row moves to Recently resolved as APPROVED
ED-16 | PASS | 1440 | 0692f2eb | INJECTED 500 on the approve POST: dialog stays open with "The server hit an error. Nothing was changed. Please try again." (also a toast); edit stays pending
ED-17 | PASS | 1440 | 0692f2eb | row Reject opens "Reject Edit Suggestion … (minimum 10 characters)… keep internal moderation notes out of it", 0 / 10 counter, Cancel/Reject Edit/Close 44px, Reject Edit disabled
ED-18 | PASS | 1440 | 0692f2eb | "short" (5 / 10) keeps Reject Edit disabled; a longer reason enables it
ED-19 | PASS | 1440 | 0692f2eb | Escape and Cancel close it, no write, focus returns to "Reject edit for …"
ED-20 | PASS | 1440 | 0692f2eb | QA edit 108 only: POST /api/admin/resource-edits/108/reject {"reason":…} → 200, toast "Edit rejected Edit #108 … the contributor will see your reason."; resolved table shows REJECTED with the reason
ED-21 | PASS | 1440 | 0692f2eb | INJECTED 500 on the reject POST: dialog stays open, "The server hit an error. Nothing was changed. Please try again."; edit stays pending
ED-22 | PASS | 820,390 | 0692f2eb | both tables are scroll regions with tabindex 0 ("Pending edits table, scrollable" / "Recently resolved edits table, scrollable"; 832/718 at 820, 832/308 at 390); ten ArrowRight presses reach max scrollLeft 114 (820) and 524 (390) on each

