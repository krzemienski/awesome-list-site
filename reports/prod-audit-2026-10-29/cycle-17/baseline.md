# C17 baseline (2026-11-03T09:10:37Z, rev a7cc3fe9a155c27afac409ccf038ae92a91e792d)
- public categories: 9
- public category resourceCount sum: 3828
- admin resources status=approved total: 3828
- admin resources status=pending total: 21
- admin resources status=rejected total: 147
- admin resources status=archived total: 0
- admin stats: {"database":{"tables":41,"totalRows":99287,"diskBytes":78086144,"migrations":{"applied":34,"journaled":34},"tableStats":[{"name":"resources","rows":4025,"bytes":29278208,"lastWriteAt":"2026-11-03T04:38:10.388Z"},{"name":"categories","rows":9,"bytes":98304,"lastWriteAt":"2026-11-03T04:50:52.963Z"},{"name":"subcategories","rows":99,"bytes":90112,"lastWriteAt":"2026-11-03T05:08:34.882Z"},{"name":"users","rows":139,"bytes":131072,"lastWriteAt":"2026-11-02T07:50:59.612Z"},{"name":"resource_audit_log","rows":18337,"bytes":5324800,"lastWriteAt":"2026-11-03T08:45:26.619Z"},{"name":"enrichment_jobs","rows":35,"bytes":172032,"lastWriteAt":"2026-10-30T01:28:01.731Z"}]},"users":139,"resources":4025,"journeys":5,"pendingApprovals":21,"pendingEdits":0,"totalPublic":3828,"totalPending":21,"totalRejected":147}
- link-health status: {"id":10,"status":"cancelled"}
- audit-logs total: 18337
- QA search [QA-audit: 0
- pending_review discoveries: 274 (2322 must stay pending)
- subcategories rows (admin stats): 99; categories rows 9

## Baseline 2 (after owner-ordered approve-all, 2026-11-03T09:21:08Z, rev bdb94c43) — the net-zero reference for cycle 17
- POST /api/researcher/discoveries/approve-all -> HTTP 200 in 161.9 s: approved 274, skippedDuplicates 0, failed 0 (e2e-evidence/c17/researcher-approve/approve-all-response.txt)
- pending_review discoveries: 0 (was 274). Discovery 2322 -> approved, resource 190896 (public GET 200)
- admin resources approved 4102 (3828+274) / pending 21 / rejected 147; public category resourceCount sum 4102; public categories 9; subcategories 99
- audit-logs total 18611 (+274, one per approval)
- QA rows 0
