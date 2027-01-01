| C6-AX-001 | ux-a11y | Global semantics | Use skip link and inspect landmarks/headings | UI/client state; no direct API named | P2 |
| C6-AX-002 | ux-a11y | First load, no fragment | Load each page without hash | UI/client state; no direct API named | P1 |
| C6-AX-003 | ux-a11y | Fragment navigation | Open direct fragment and keyboard-activate same-page fragment | UI/client state; no direct API named | P1 |
| C6-AX-004 | ux-a11y | Browser history | Follow fragment → another page → Back, then Forward | UI/client state; no direct API named | P1 |
| C6-AX-005 | ux-a11y | Drawer/rail keyboard | Open drawer, traverse controls, close backdrop/Escape; collapse/expand rail | UI/client state; no direct API named | P1 |
| C6-AX-006 | ux-a11y | Dialogs and filter sheet | Open, toggle values, use Escape/Done and destructive cancel dialogs | UI/client state; no direct API named | P1 |
| C6-AX-007 | ux-a11y | Resource cards | Perform full Tab-key walk of grid/list/compact cards | UI/client state; no direct API named | P1 |
| C6-AX-008 | ux-a11y | Theme and preference radios | Use arrows/Home/End on system, accent, font, home layout and learning preferences | UI/client state; no direct API named | P1 |
| C6-AX-009 | ux-a11y | Settings keyboard walks | Walk full settings and notification preferences at desktop and touch widths | UI/client state; no direct API named | P1 |
| C6-AX-010 | ux-a11y | Target sizes | Measure visible controls across public, member and admin surfaces | UI/client state; no direct API named | P1 |
| C6-AX-011 | ux-a11y | Contrast | Render all accents and both design systems on core page types | UI/client state; no direct API named | P2 |
| C6-AX-012 | ux-a11y | Reduced motion | Enable reduced motion and use cards, tabs, pagination, smooth anchors and disclosures | UI/client state; no direct API named | P2 |
| C6-AX-013 | ux-a11y | Offline/reconnect | Go offline on each page type, Retry while offline, then reconnect | UI/client state; no direct API named | P2 |
| C6-AX-014 | ux-a11y | Error auto-recovery | Measure app ErrorPage automatic network recovery timing | UI/client state; no direct API named | P2 |
| C6-AX-015 | ux-a11y | Loading/empty semantics | Compare skeleton, loading, empty and unavailable regions with screen reader | UI/client state; no direct API named | P2 |
| C6-AX-016 | ux-a11y | Live feedback | Trigger favorite, bookmark, recommendation, validation and save toasts | UI/client state; no direct API named | P2 |
| C6-AX-017 | ux-a11y | Screen-reader speech | Drive representative pages with an actual screen reader | UI/client state; no direct API named | P2 |
| C6-AX-018 | ux-a11y | Real input modality | Repeat critical touch flows on real coarse pointer rather than emulation | UI/client state; no direct API named | P2 |
| C6-AX-019 | ux-a11y | Accessible names/states | Inspect repeated cards, tabs, progress bars, switches, tables and disclosure controls | UI/client state; no direct API named | P1 |
| SH-01 | ux-a11y | Global desktop header | Activate `Admin` | /api/auth/user | P1 |
| SH-02 | ux-a11y | Global sidebar | Activate `Admin` | /api/auth/user | P1 |
| SH-03 | ux-a11y | Account menu | Open menu, then activate `Admin` | UI/client state; no direct API named | P1 |
| SH-04 | ux-a11y | Account menu / owner session | Activate `Sign out` | /api/auth/admin-logout, /api/auth/user | P1 |
| SH-05 | ux-a11y | `/sign-in?admin` | Submit correct owner password | /api/auth/admin-login | P1 |
| SH-06 | ux-a11y | `/sign-in?admin` | Submit incorrect password | UI/client state; no direct API named | P1 |
| SH-07 | ux-a11y | `/sign-in?admin` | Submit after rate limit is reached | UI/client state; no direct API named | P1 |
| SH-08 | ux-a11y | `/sign-in?admin` | Submit while offline | UI/client state; no direct API named | P2 |
| SH-09 | ux-a11y | `/admin` guard | Load while `GET /api/auth/user` is pending | UI/client state; no direct API named | P2 |
| SH-10 | ux-a11y | `/admin` signed out | Activate `Sign in to continue →` | UI/client state; no direct API named | P1 |
| SH-11 | ux-a11y | `/admin` signed-in non-admin | Activate `Back to home →` | UI/client state; no direct API named | P1 |
| SH-12 | ux-a11y | `/admin` expired session | Activate `Sign in to continue →` after a protected 401 | UI/client state; no direct API named | P1 |
| SH-13 | ux-a11y | `/admin` initial stats | Open with `GET /api/admin/stats` pending | UI/client state; no direct API named | P2 |
| SH-14 | ux-a11y | `/admin` initial stats failure | Activate dashboard `Retry` | /api/admin/stats | P2 |
| SH-15 | ux-a11y | `/admin/<unknown>` | Open an unknown admin section | UI/client state; no direct API named | P2 |
| SH-16 | ux-a11y | `/admin/:section`, hash, aliases | Open every canonical section and aliases `link-health`, `sub-subcategories`, `sub-subcats`, `github-sync` | UI/client state; no direct API named | P2 |
| SH-17 | ux-a11y | `/admin#<tab>` and `?tab=` | Change hash/query, then use Back/Forward | UI/client state; no direct API named | P1 |
| SH-18 | ux-a11y | Admin tab strip overflow | Activate `Scroll tabs left` | UI/client state; no direct API named | P1 |
| SH-19 | ux-a11y | Admin tab strip overflow | Activate `Scroll tabs right` | UI/client state; no direct API named | P1 |
| SH-20 | ux-a11y | Admin tab strip | Use arrow keys, Enter, and Space | UI/client state; no direct API named | P1 |
| SH-21 | ux-a11y | Strip `Overview` | Activate tab | UI/client state; no direct API named | P1 |
| SH-22 | ux-a11y | Strip `Approvals` | Activate tab | UI/client state; no direct API named | P1 |
| SH-23 | ux-a11y | Strip `Edits` | Activate tab | UI/client state; no direct API named | P1 |
| SH-24 | ux-a11y | Strip `Enrichment` | Activate tab | UI/client state; no direct API named | P1 |
| SH-25 | ux-a11y | Strip `Researcher` | Activate tab | UI/client state; no direct API named | P1 |
| SH-26 | ux-a11y | Strip `Export` | Activate tab | UI/client state; no direct API named | P1 |
| SH-27 | ux-a11y | Strip `Database` | Activate tab | UI/client state; no direct API named | P1 |
| SH-28 | ux-a11y | Strip `Resources` | Activate tab | UI/client state; no direct API named | P1 |
| SH-29 | ux-a11y | Strip `Categories` | Activate tab | UI/client state; no direct API named | P1 |
| SH-30 | ux-a11y | Strip `Subcategories` | Activate tab, including return from Sub-Subcats | UI/client state; no direct API named | P1 |
| SH-31 | ux-a11y | Strip `Users` | Activate tab | UI/client state; no direct API named | P1 |
| SH-32 | ux-a11y | Strip `GitHub` | Activate tab | UI/client state; no direct API named | P1 |
| SH-33 | ux-a11y | Strip `Link Health` | Activate tab | UI/client state; no direct API named | P1 |
| SH-34 | ux-a11y | Strip `Audit` | Activate tab | UI/client state; no direct API named | P1 |
| SH-35 | ux-a11y | Strip `Research` | Activate tab | UI/client state; no direct API named | P1 |
| SH-36 | ux-a11y | Masthead `Settings` | Open/close the Settings menu | UI/client state; no direct API named | P1 |
| SH-37 | ux-a11y | Settings menu | Activate `Theme settings` | UI/client state; no direct API named | P1 |
| SH-38 | ux-a11y | Settings menu, pending count > 0 | Activate `Pending approvals` | UI/client state; no direct API named | P1 |
| SH-39 | ux-a11y | Settings menu, rejected count > 0 | Activate `Rejected resources` | UI/client state; no direct API named | P1 |
| SH-40 | ux-a11y | Settings menu | Activate `Sub-Subcats` | UI/client state; no direct API named | P1 |
| SH-41 | ux-a11y | Settings menu | Activate `Journeys` | UI/client state; no direct API named | P1 |
| SH-42 | ux-a11y | Settings menu | Activate `Digests` | UI/client state; no direct API named | P1 |
| SH-43 | ux-a11y | Masthead `New entry` | Activate twice, including while Resources is already open | UI/client state; no direct API named | P1 |
| SH-44 | ux-a11y | Entire admin shell | Sweep auth, tab, menu, focus, scroll, and motion states at real coarse pointer | UI/client state; no direct API named | P2 |
