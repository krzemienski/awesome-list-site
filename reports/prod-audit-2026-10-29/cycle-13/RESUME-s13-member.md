# RESUME s13-member (S2-2)
Status: PAUSED for NEW-036 fix (stopped by lead 19:1x EDT). State verified clean by lead: /api/collections=[], feedback=[], 0 QA strings. Redo whole lane in sweep 14.
Row defs: /tmp/s13m-rows.txt (extracted from reports/prod-audit-2026-10-26/cycle-06/public-member-interaction-inventory.md; re-extract by regex C6-(MB 1-81|PS 23-51)).
Owner cookie: first line of /tmp/rem1029-jar-path -> load via agent-browser cookies set av_admin_session <v> --url https://awesome.video --httpOnly --secure (expires 19:42 EDT).
Baseline: /tmp/s13m-snap/start_*.json
Done rows: MB-002,003,004(U),005,006,007(U),008-013,014(U),015(U),016,018-029,037,038,039,058,074; PS-039,040. Next: MB-017,030,031..036,040..057,059..073,075..081, then PS-023..038,041..051. 820/390 passes still owed (MB-002/003/005/006/017/024).
Next: MB-007 onward (MB-004 non-signout parts, MB-008...), then PS-023..051 guest rows. Helper: /tmp/s13m-lib.sh (go/ab/api). Revision checked e420644d at 19:0x.
Live QA artifacts: 2 REVOKED API key rows (S13 key, S13 key2), not deletable; nothing else.
