# q1-shell-content-member todo: UNVERIFIED rows to drive with MOCK-BRIEF.md (widths 1440, 820, 390 unless noted)
| ID | how | note |
|---|---|---|
| SH-06 | fresh session WITHOUT owner cookie; mock POST to the admin-login endpoint -> 401; guard it | wrong-password copy, focus |
| SH-07 | same, mock 429 | rate-limit copy |
| SH-08 | same, abort | offline copy |
| SH-09 | owner session; delay GET /api/auth/user 8 s | pending guard state on /admin |
| SH-12 | owner session; mock GET /api/admin/stats -> 401 | expired-session card, activate 'Sign in to continue' (navigation only, never submit) |
| SH-13 | delay GET /api/admin/stats 8 s | initial stats pending |
| SH-18 | NO mock: real pointer click (agent-browser click @ref, not Enter / eval click) on 'Scroll tabs left' at 390/820; try media reduced-motion | the strip re-reveals the active tab until a pointerdown/wheel/touchstart (AdminDashboard.tsx ResizeObserver 'release'); DOM click never releases it |
| SH-19 | same as SH-18 for 'Scroll tabs right' | |
| SH-44 | try 'agent-browser set device "iPhone 14"' (touch descriptor); if no touch events fire, UNVERIFIED (real device) | coarse-pointer sweep |
| OV-08 | mock audit feed empty | |
| OV-14 | mock top categories empty | |
| AP-04 | mock pending-resources empty; Check again (+ offline) | |
| RM-04 | mock admin resources total 0 | |
| CAT-21 | mock categories list with a fake pre-existing row id 999990 (0 resources) ; open Delete, confirm (DELETE guarded + mocked 200) | also note real rows' disabled Delete |
| CAT-22 | mock categories list with 60 fake rows (ids 999900+) | paginator controls |
| CAT-23 | fake row 999990: Edit, Save (PUT guarded + mocked) | |
| SC-23 | as CAT-21 for subcategories | |
| SC-25 | as CAT-23 for subcategories | |
| SSC-24 | as CAT-21 for sub-subcategories | |
| SSC-26 | as CAT-23 for sub-subcategories | |
| JN-03 | mock admin journeys [] | |
| JN-09 | mock a journey 999990 with zero steps; open Steps | |
| JN-20 | journey 999990 with steps; Add step confirm (guarded + mocked) | |
| JN-22 | journey 999990: Move up (guarded + mocked) | |
| JN-23 | journey 999990: Move down (guarded + mocked) | |
| JN-28 | journey 999990: step add/move/remove mocked 500 and 409 | failure copy |
| C6-MB-015 | mock deletion-request status pending; Withdraw (guarded + mocked) | |
| C6-MB-033 | mock a published journey 999990 not started; Start from /journeys (guarded + mocked) | |
| C6-MB-034 | same from journey detail | |
| C6-MB-035 | journey 999990 progress mocked: complete every step then undo every step | |
| C6-MB-054 | REAL member-pref write: read notification prefs, turn in-app on, Save, then 'Unsubscribe all', read back both off; restore exact values | ledger it |
| C6-MB-064 | theme writes stay forbidden on the account: guard + mock the theme PUT; note and restore any localStorage theme keys you change | |
| C6-MB-065 | font override: if localStorage-only, drive for real and restore the key; if it PUTs, guard + mock | |
| C6-MB-072 | onboarding Save and browse later / Save preferences: guard + mock the preferences PUT | |
| C6-MB-077 | as SH-44 for member controls | |
