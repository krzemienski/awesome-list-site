# s2-identity todo — rows blocked by "no member account" / the sign-in-out rules; drive in an ANONYMOUS session (no owner cookie) with a mocked identity
| ID | how |
|---|---|
| SH-05 | /sign-in?admin: type a FAKE password (never the owner's), submit with the admin-login POST blocked + mocked success; mock /api/auth/user -> admin; expect redirect to /admin |
| SH-11 | /admin with /api/auth/user mocked to a signed-in NON-admin member: denial view, activate "Back to home" |
| C6-MB-004 | /profile with a mocked member identity: open Sign out and Sign out all devices confirms (Cancel + confirm), all logout endpoints (/api/auth/logout, /api/auth/logout-all, Clerk) blocked + mocked; expect the signed-out UI |
| C6-MB-001 | guest->member merge on sign-in (GuestBookmarkMerge.tsx): read how it detects sign-in; if a mocked /api/auth/user transition triggers it, drive with guest bookmarks in localStorage, merge POST blocked + mocked (dupes, missing, failing); if it needs a real Clerk session, UNVERIFIED with that reason |
| C6-MB-032 | guest library cap + offline then sign-in merge: same approach |
| SH-44, C6-MB-077 | real touch: try chrome-devtools MCP `emulate` viewport "390x844x3,mobile,touch" only to record pointer:coarse/maxTouchPoints/touch events; the row asks for a REAL device, so the verdict stays UNVERIFIED (real device) unless something better exists — say what you tried |
SAFETY: the anonymous session must have NO owner cookie — prove GET /api/admin/stats returns 401 before you start and after you finish. Never set the owner cookie in this session. Block + mock every auth write. Never type the owner password anywhere.
