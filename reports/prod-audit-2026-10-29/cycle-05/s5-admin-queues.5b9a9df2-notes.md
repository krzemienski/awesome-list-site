# S5-3 admin shell, queues, users, journeys (sweep 5)
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence. Start rev 5b9a9df2. Method as cycle-04. Visibility by computed style.
SH-05 | PASS | 1440 | 5b9a9df2 | Owner password via the form lands on /admin.
SH-06 | PASS | 1440 | 5b9a9df2 | Wrong password: "Incorrect password.", focus stays on #admin-password.
SH-08 | PASS | 1440 | 5b9a9df2 | Offline submit: "Couldn't reach the server…"; focus stays in the field.
SH-09 | PASS | 1440 | 5b9a9df2 | /api/auth/user never resolving: "Verifying access...".
SH-13 | PASS | 1440 | 5b9a9df2 | stats never resolving: "Loading admin dashboard..."

## PAUSED at SH-14: admin-login rate limit
My per-script logins used up the owner-login limit (10 per 900s; 5 remained after SH-05/06/08 and the helper logins), so SH-14, SH-10, SH-11 and SH-12 first returned wrong results (about:blank / no admin session). They are not filed as findings; they are not driven yet. Waiting for the window to reset, then continuing with ONE login per batch.
LANE STOPPED EARLY: /api/version changed from 5b9a9df2 to 839fc79f mid-lane (seen twice, 20 s apart). Rows below were measured on 5b9a9df2 unless marked. Rows not listed were NOT run. Totals at bottom.
SH-01 | PASS | 1440 | 5b9a9df2 | Header "Admin" link (46x24) from / lands on /admin (real click).
SH-02 | UNVERIFIED | 1440 | 5b9a9df2->839fc79f | Sidebar link a[data-testid=nav-admin] is display:none on /settings, /browse, /about, /settings/theme at 1440 and 820 (shell display none, no visible toggle: "Toggle sidebar" is 0x0). Only on / is it visible (202x44). The click I made from /settings hit the header link. Cycle-04 recorded the sidebar link at 44px on /settings; this differs. Needs a re-check on 839fc79f before FAIL.
SH-03 | PASS | 1440 | 5b9a9df2 | Account menu lists Profile/Bookmarks/Notifications/Settings/Theme Settings/Admin/Sign out (44px each); real click on Admin lands on /admin.
SH-04 | UNVERIFIED | - | - | Sign out revokes all owner sessions; forbidden by the brief.
SH-05 | PASS | 1440 | 5b9a9df2 | Owner password via the form lands on /admin ("Operations dashboard").
SH-06 | PASS | 1440 | 5b9a9df2 | Wrong password: "Incorrect password.", focus stays on #admin-password.
SH-07 | UNVERIFIED | - | - | Rate limit is 10/900s shared by all agents; testing it would lock out the owner session.
SH-08 | PASS | 1440 | 5b9a9df2 | Offline submit: "Couldn't reach the server. Check your connection and try again."; focus stays in the field.
SH-09 | PASS | 1440 | 5b9a9df2 | /api/auth/user never resolving: "Verifying access" shown.
SH-10 | PASS | 1440 | 5b9a9df2 | Signed out /admin goes to /sign-in; "Sign in to continue" goes to /sign-in?redirect_url=%2Fadmin.
SH-11 | PASS | 1440 | 5b9a9df2 | INJECTED role user: "doesn't have the admin role"; Back to home lands on /.
SH-12 | PASS | 1440 | 5b9a9df2 | INJECTED 401: "session has expired"; Sign in to continue goes to /sign-in?redirect_url=%2Fadmin%23overview.
SH-13 | PASS | 1440 | 5b9a9df2 | stats never resolving: "Loading admin dashboard".
SH-14 | PASS | 1440 | 5b9a9df2 | stats 500: "Couldn't load the admin dashboard" + Retry 44px; Retry restores "Operations dashboard".
SH-15 | PASS | 1440 | 5b9a9df2 | /admin/nonsense-xyz renders Page Not Found.
SH-16 | PASS | 1440 | 5b9a9df2 | All 15 canonical sections plus aliases link-health, github-sync, sub-subcategories, sub-subcats select the right tab.
SH-17 | PASS | 1440 | 5b9a9df2 | Hash users>audit>export; Back gives audit then users; Forward gives audit; ?tab=edits opens Edits.
SH-18 | PASS | 390 | 5b9a9df2 | "Scroll tabs right" real click moves strip 0>156>286, 44px wide, left arrow appears after first scroll; no page overflow 384/384. (Synthetic .click() did not scroll; real click does.)
SH-19 | PASS | 390 | 5b9a9df2 | Right arrow 44x45; successive real clicks keep scrolling (156, 286).
SH-20 | PASS | 1440 | 5b9a9df2 | Arrows move focus and selection, End goes to Research, Home to Overview; Enter/Space keep the tab.
SH-21 | PASS | 1440 | 5b9a9df2 | Overview tab: #overview, 44px.
SH-22 | PASS | 1440 | 5b9a9df2 | Approvals tab: #approvals, 44px.
SH-23 | PASS | 1440 | 5b9a9df2 | Edits tab: #edits.
SH-24 | PASS | 1440 | 5b9a9df2 | Enrichment tab: #enrichment.
SH-25 | PASS | 1440 | 5b9a9df2 | Researcher tab: #researcher.
SH-26 | PASS | 1440 | 5b9a9df2 | Export tab: #export.
SH-27 | PASS | 1440 | 5b9a9df2 | Database tab: #database.
SH-28 | PASS | 1440 | 5b9a9df2 | Resources tab: #resources.
SH-29 | PASS | 1440 | 5b9a9df2 | Categories tab: #categories.
SH-30 | PASS | 1440 | 5b9a9df2 | Subcategories tab: #subcategories.
SH-31 | PASS | 1440 | 5b9a9df2 | Users tab: #users.
SH-32 | FAIL | 1440 | 5b9a9df2 | Strip at scroll 0 (#overview): GitHub tab spans x1243-1336, "Scroll tabs right" arrow x1276-1320 (45px tall); tab centre (1290,264) hit-tests to the arrow. Real mouse down/up there left hash #overview and scrolled the strip to 371; a second click at the tab's new centre selected #github. Also an automation click from #users did not select GitHub this time (hash stayed #users). Same defect as cycle-04. Likely source: admin tab strip scroll-arrow overlay (client/src/components/admin, tabs strip).
SH-33 | PASS | 1440 | 5b9a9df2 | Link Health tab: #linkhealth.
SH-34 | PASS | 1440 | 5b9a9df2 | Audit tab: #audit.
SH-35 | PASS | 1440 | 5b9a9df2 | Research tab: #research.
SH-44 | UNVERIFIED | - | - | Real coarse-pointer/touch emulation not available.

NOT RUN (stopped on version change): SH-36..43, OV-01..15, AP-01..25, ED-01..22, US-01..25, JN-01..29 (124 rows).
TOTALS (partial, 44 SH rows + 0 others): PASS 31, FAIL 1 (SH-32), UNVERIFIED 4 (SH-02, SH-04, SH-07, SH-44), NOT RUN 124 (SH-36..43 plus 116 other rows).
