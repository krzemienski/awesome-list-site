# S15 signed-in shell (lane s15-sh, ux-a11y SH-01..44)
Revision 604f3306 (confirmed by /api/version at start and end; stats 200 throughout). Owner session (admin). 820/390 are viewport-emulated; touch NOT emulated. No Sign out clicked; no writes; no logins.
| ID | 1440 | 820 | 390 | Verdict (rev) | Evidence |
|---|---|---|---|---|---|
| SH-01 | PASS | PASS | PASS | PASS (604f3306) | Header Admin link 46x24 at 1440 (hit-testable) -> /admin "Operations dashboard". At 820/390 the header link is hidden (0x0) and the sheet/menu routes serve Admin instead (see SH-02/03). e2e-evidence/s15/sh/sh01-admin-1440.png |
| SH-02 | PASS | PASS | PASS | PASS (604f3306) | 1440: sidebar Admin link sits in the collapsed "More navigation" details; at rest its centre (68,719) is covered by .av-sidebar-category-list, after opening More it is 202x44 and hit-testable, click -> /admin. 820/390: Toggle sheet, Admin 315x44 / 299x44 hit-testable, click -> /admin and the sheet closes. e2e-evidence/s15/sh/sh02-1440-more-open.png sh02-820-sheet.png sh02-390-sheet.png |
| SH-03 | PASS | PASS | PASS | PASS (604f3306) | Menu items Profile, Bookmarks, Notifications, Settings, Theme Settings, Admin, Sign out; all 214x44 and hit-testable at each size; Admin -> /admin (not Sign out). e2e-evidence/s15/sh/sh03-1440-menu.png sh03-820-menu.png sh03-390-menu.png |
| SH-04 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Hard rule: Sign out revokes every owner session. Item observed (214x44, last in menu) but never activated. |
| SH-05 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Lane forbids logging in (owner password submit). |
| SH-06 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs an admin-login attempt; login forbidden and it burns the shared rate limit. |
| SH-07 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs the 10/900s rate limit tripped; forbidden for shared owner login. |
| SH-08 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs sign-in form submit (login forbidden). |
| SH-09 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs /api/auth/user held pending; no request interception run in this lane. |
| SH-10 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs signed-out view; would require dropping the owner cookie. |
| SH-11 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | needs member account (owner-gated D5) |
| SH-12 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs a 401 on a protected call (expired session); not forced. |
| SH-13 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs /api/admin/stats held pending; no interception run. |
| SH-14 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs /api/admin/stats failure; no interception run. |
| SH-15 | PASS | PASS | PASS | PASS (604f3306) | /admin/bogus-section renders "Page Not Found" with no tab selected, no h-overflow. |
| SH-16 | PASS | PASS | PASS | PASS (604f3306) | /admin/link-health -> Link Health; /admin/sub-subcategories and /admin/sub-subcats -> Subcategories; /admin/github-sync -> GitHub; /admin/users -> Users; ?tab=audit -> Audit; #export -> Export. All 15 canonical sections open via the strip. |
| SH-17 | PASS | PASS | PASS | PASS (604f3306) | Tab clicks write #hash; Back/Forward walk Research <-> Overview with the matching tab selected; setting location.hash=#users selects Users. |
| SH-18 | PASS | PASS | PASS | PASS (604f3306) | "Scroll tabs left" appears at the right end and reduces scrollLeft (1440: 371->0; 820: 904->525; 390: 1321->1191); button 44x45 hit-testable. |
| SH-19 | PASS | PASS | PASS | PASS (604f3306) | "Scroll tabs right" 44x45 hit-testable at start; increases scrollLeft (1440: 0->371=max). |
| SH-20 | PASS | PASS | PASS | PASS (604f3306) | ArrowRight moves focus and selection, Enter and Space activate, End -> Research, Home -> Overview, identical at all three sizes. |
| SH-21 | PASS | PASS | PASS | PASS (604f3306) | Overview tab selects, panel renders, no h-overflow. |
| SH-22 | PASS | PASS | PASS | PASS (604f3306) | Approvals -> #approvals. |
| SH-23 | PASS | PASS | PASS | PASS (604f3306) | Edits -> #edits. |
| SH-24 | PASS | PASS | PASS | PASS (604f3306) | Enrichment -> #enrichment. |
| SH-25 | PASS | PASS | PASS | PASS (604f3306) | Researcher -> #researcher. |
| SH-26 | PASS | PASS | PASS | PASS (604f3306) | Export -> #export. |
| SH-27 | PASS | PASS | PASS | PASS (604f3306) | Database -> #database. |
| SH-28 | PASS | PASS | PASS | PASS (604f3306) | Resources -> #resources. |
| SH-29 | PASS | PASS | PASS | PASS (604f3306) | Categories -> #categories. |
| SH-30 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (604f3306) | Subcategories tab -> #subcategories at all sizes; /admin/sub-subcats lands on Subcategories. The click-back from a Sub-Subcats view was not driven. |
| SH-31 | PASS | PASS | PASS | PASS (604f3306) | Users -> #users. |
| SH-32 | PASS | PASS | PASS | PASS (604f3306) | GitHub -> #github. |
| SH-33 | PASS | PASS | PASS | PASS (604f3306) | Link Health -> #linkhealth (tab scrolled into view first at 820/390). e2e-evidence/s15/sh/sh33-35-1440.png |
| SH-34 | PASS | PASS | PASS | PASS (604f3306) | Audit -> #audit. |
| SH-35 | PASS | PASS | PASS | PASS (604f3306) | Research -> #research (selected by ref; the name "Research" also matches "Researcher"). |
| SH-36 | PASS | PASS | PASS | PASS (604f3306) | Settings opens 6 items (162x44, hit-testable, inside viewport); Escape closes and focus returns to Settings (checked at 1440 only). e2e-evidence/s15/sh/sh36-1440.png sh36-820.png sh36-390.png |
| SH-37 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | theme picker writes server prefs |
| SH-38 | PASS | PASS | PASS | PASS (604f3306) | Pending approvals (count 21) -> #approvals, Approvals selected. |
| SH-39 | PASS | PASS | PASS | PASS (604f3306) | Rejected resources -> #resources, Resources selected. Whether the rejected filter is applied was not inspected. |
| SH-40 | PASS | PASS | PASS | PASS (604f3306) | Sub-Subcats -> #subsubcategories, Subcategories tab selected. |
| SH-41 | PASS | PASS | PASS | PASS (604f3306) | Journeys -> #journeys, "Learning Journeys" panel renders, no tab selected. |
| SH-42 | PASS | PASS | PASS | PASS (604f3306) | Digests -> #digests, "Digest delivery health" panel renders. e2e-evidence/s15/sh/sh42-1440.png |
| SH-43 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (604f3306) | First press: #resources and a dialog opens at every size. Second press: the dialog is gone at 1440 but still open at 820/390; the second click may only reach the modal overlay, so I could not tell a toggle from an outside-dismiss. e2e-evidence/s15/sh/sh43-1440.png sh43-820.png sh43-390.png |
| SH-44 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Needs a real coarse pointer; touch emulation not available. |
