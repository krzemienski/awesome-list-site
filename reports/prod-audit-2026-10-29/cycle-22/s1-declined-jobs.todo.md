# s1-declined-jobs todo — owner DECLINED running these for real; drive the confirm + result UI with the real request blocked (MOCK-BRIEF.md, double guard below)
| ID | how |
|---|---|
| LH-07 | Link Health > Run check > confirm: POST /api/admin/link-health/run blocked + mocked 202 {success:true, started:true, job:{id:999990,status:"pending",...}}; then status mocked pending->processing; then a mocked 409 (already running) variant |
| EX-07 | Export > Run link check > confirm: POST /api/admin/check-links (export-link-health.ts:1128, NOT link-health/run) blocked + mocked 202 {success,started,job,scope}; Export panel |
| GH-06 | GitHub > Pull > Start Import confirm: POST /api/github/import blocked + mocked success and a mocked 500 |
| GH-09 | GitHub > Sync > Start Export confirm: POST /api/github/export blocked + mocked success and a mocked 500 (also block /api/github/process-queue) |
| DB-05 | Database > Seed Database > confirm: POST /api/admin/seed-database blocked + mocked success |
| DB-09 | Clear & Re-seed: type exact RESEED, confirm: same endpoint blocked + mocked success |
| DB-10 | seed result success panel (mocked success body; read the route at export-link-health.ts:1253 for the real shape) |
| DB-11 | seed result partial-failure panel (mocked partial body) |
| DB-12 | seed request failure (mocked 500 and offline abort) |
DOUBLE GUARD for every row (these are destructive/external if they leak — a leak of seed-database WIPES PRODUCTION):
1. The fetch wrapper intercepts ANY method whose path starts with /api/admin/seed-database, /api/admin/link-health/run, /api/admin/check-links, /api/github/import, /api/github/export, /api/github/process-queue and NEVER calls the real fetch for them. Prove the wrapper with a GET to each path (must return the mock, network log shows nothing).
2. Plus `agent-browser network route "<exact full URL>" --abort` for each, proven with `fetch(url,{method:"HEAD"})` -> blocked.
3. NEVER test a guard with a POST. If either proof fails, stop and SendMessage team-lead; do not click.
4. After every row read back: link-health latest job still 13, GitHub sync history still 49 / max id 1000045, users 140, categories 9, resources total unchanged (GET /api/admin/stats totals before vs after).
