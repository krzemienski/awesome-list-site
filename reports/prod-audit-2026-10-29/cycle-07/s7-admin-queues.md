# S2-3 admin shell, queues, users, journeys (cycle 07)
Revision: c1a55536f0a81517b83e38d1e0b81954525885a3 (read from /api/version at start)
Method: agent-browser with the owner session; errors injected by endpoint-scoped fetch wrappers; rows named in the lead's rulings kept as ruled. Evidence observed in this run only.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (SH)
SH-01 | PASS | 1440 | c1a55536 | real click on header "Admin" link (46x24, text link) from / lands on /admin
SH-02 | PASS | 1440 | c1a55536 | per ruling (sidebar only on browse pages, layout.css:19): the / sidebar's Admin link 46x24 real click → /admin
SH-03 | PASS | 1440 | c1a55536 | account menu (button "Admin, account menu") lists Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out (44px each); real click Admin lands on /admin
SH-04 | UNVERIFIED | - | c1a55536 | Sign out revokes every owner session; forbidden by the brief
SH-05 | PASS | 1440 | c1a55536 | owner password typed on /sign-in?admin: lands /admin "Operations dashboard", /api/auth/user role admin; one attempt spent
SH-06 | PASS | 1440 | c1a55536 | wrong password: role=alert "Incorrect password.", focus stays on #admin-password, still on /sign-in
SH-07 | UNVERIFIED | - | c1a55536 | reaching the shared 10-per-900s login limit would lock out every agent; not triggered
SH-08 | PASS | 1440 | c1a55536 | browser offline mode on, submit: alert "Couldn't reach the server. Check your connection and try again.", focus stays in #admin-password; form controls 44px
SH-09 | PASS | 1440 | c1a55536 | INJECTED never-resolving /api/auth/user: "Verifying access..." and no admin content
SH-10 | FAIL | 1440,820,390 | c1a55536 | signed out /admin → /sign-in?redirect_url=%2Fadmin; but the guard link "Sign in to continue →" (INJECTED user:null) is 141x20 at 1440, 820 and 390: standalone link under 24/44. Source AdminGuard.tsx (~line 66, inline-flex, no min-h); click itself goes to /sign-in?redirect_url=%2Fadmin
SH-11 | FAIL | 1440,820,390 | c1a55536 | INJECTED role user: "doesn't have the admin role" and real click "Back to home →" lands on /; link is 108x20 at all three widths (same AdminGuard.tsx class, ~line 46)
SH-12 | FAIL | 1440,820,390 | c1a55536 | INJECTED signed-out/expired state: "your session has expired — sign in again to continue" and the link goes to /sign-in?redirect_url=%2Fadmin%23overview (hash kept); link is 141x20 at all widths (AdminGuard.tsx)
SH-13 | PASS | 1440 | c1a55536 | INJECTED never-resolving /api/admin/stats: "Loading admin dashboard..."
SH-14 | PASS | 1440 | c1a55536 | INJECTED 500 on stats: "Couldn't load the admin dashboard" + Retry 44px; wrapper off, Retry restores "Operations dashboard"
SH-15 | PASS | 1440 | c1a55536 | /admin/nonsense-xyz renders "Page Not Found"
SH-16 | PASS | 1440 | c1a55536 | /admin/link-health→Link Health, /admin/sub-subcategories and /admin/sub-subcats→Subcategories, /admin/github-sync→GitHub, /admin/users, /admin/audit select the right tab; /admin/journeys and /admin/digests open their own sections ("Journeys section open", "Digests section open")
SH-17 | PASS | 1440 | c1a55536 | hashes users→audit→export: Back gives #audit then #users, Forward gives #audit; ?tab=edits selects Edits
SH-18 | PASS | 820,390 | c1a55536 | "Scroll tabs left" appears after scrolling (45px tall); real click moves scrollLeft 402→26 at 820 and 156→26 at 390
SH-19 | PASS | 820,390,1440 | c1a55536 | "Scroll tabs right" 44x45; real click scrolls 0→402 (820) and 0→156 (390); strip scrollWidth 1607 vs 1236/670/260 visible
SH-20 | PASS | 1440 | c1a55536 | ArrowRight moves focus+selection Overview→Approvals; End→Research; Home→Overview; Enter keeps; Space after ArrowRight selects Edits (#edits)
SH-21 | PASS | 1440,820,390 | c1a55536 | real click Overview: aria-selected true, hash #overview, panel "RESOURCES 3,827 across 9 categories…"; all 15 tabs 44px tall at all three widths, no page overflow
SH-22 | PASS | 1440 | c1a55536 | Approvals tab: #approvals, panel "Pending approvals 17 submissions awaiting…"
SH-23 | PASS | 1440 | c1a55536 | Edits tab: #edits, panel "Edit history Pending and recent edits…"
SH-24 | PASS | 1440 | c1a55536 | Enrichment tab: #enrichment, panel "LAST ENRICHED 10h ago batch #35…"
SH-25 | PASS | 1440 | c1a55536 | Researcher tab: #researcher, panel "Run a research task…"
SH-26 | PASS | 1440 | c1a55536 | Export tab: #export, panel "Validation controls Link check #9…"
SH-27 | PASS | 1440 | c1a55536 | Database tab: #database, panel "TABLES 41 ROWS 98,353 DISK 74 MB…"
SH-28 | PASS | 1440 | c1a55536 | Resources tab: #resources, panel "Resources (25 of 3,827)…"
SH-29 | PASS | 1440 | c1a55536 | Categories tab: #categories, panel "Categories 9 top-level domains…"
SH-30 | PASS | 1440 | c1a55536 | Subcategories tab: #subcategories "Subcategories 99 second-level groupings"; from #subsubcategories (tab shows Subcategories, "Sub-Subcategories 32 third-level groupings") a real click on the Subcategories tab returns to "Subcategories 99…"
SH-31 | PASS | 1440 | c1a55536 | Users tab: #users, "Users (135) Admins and contributors…"
SH-32 | PASS | 1440,820,390 | c1a55536 | GitHub tab (93x44) is clipped in the strip at 820/390; per ruling its visible part counts; scrolled into view it is 44px and hit-testable; tab selects #github with "krzemienski/awesome-video master…"
SH-33 | PASS | 1440 | c1a55536 | Link Health tab: #linkhealth, panel "Healthy 3,799 Redirect 0 Broken 20…"
SH-34 | PASS | 1440 | c1a55536 | Audit tab: #audit, "Audit log Append-only · 25 events per page"
SH-35 | PASS | 1440 | c1a55536 | Research tab: #research, "Research workspace Read-only briefs…"
SH-36 | PASS | 1440 | c1a55536 | Settings button 44px (aria-expanded false) opens a menu of Theme settings, Pending approvals, Rejected resources, Sub-Subcats, Journeys, Digests (44px each); Escape closes and focus returns to Settings
SH-37 | PASS | 1440 | c1a55536 | real click "Theme settings" → /settings/theme, h1 "Theme Settings"
SH-38 | PASS | 1440 | c1a55536 | real click "Pending approvals" → /admin#approvals, Approvals tab selected (menu item is shown; pending count is 17)
SH-39 | PASS | 1440 | c1a55536 | real click "Rejected resources" → /admin?status=rejected#resources, Resources tab selected
SH-40 | PASS | 1440 | c1a55536 | real click "Sub-Subcats" → /admin#subsubcategories, Subcategories tab selected showing Sub-Subcategories
SH-41 | PASS | 1440 | c1a55536 | real click "Journeys" → /admin#journeys with "Journeys section open" and "Learning Journeys" panel
SH-42 | PASS | 1440 | c1a55536 | real click "Digests" → /admin#digests with "Digests section open" and "Digest delivery health"
SH-43 | PASS | 1440 | c1a55536 | New entry (44px) opens the "Add New Resource" dialog and sets #resources; after Escape, second click while Resources is already open reopens exactly one dialog, hash stays #resources
SH-44 | UNVERIFIED | - | c1a55536 | needs a real coarse pointer; agent-browser has none (maxTouchPoints 0 even under iPhone emulation)

## STOPPED: /api/version changed from c1a55536 to 3e7c640f after SH-44. Rows SH-01..SH-44 above were observed on c1a55536 (SH-34..SH-44 final checks were driven before the change was noticed; the re-read after writing showed 3e7c640f). OV, AP, ED, US, JN (116 rows) not started.
