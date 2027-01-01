# RESUME s9-member (lane S2-2, sweep 9, agent s9a) rev 842d1c70
- Rows: C6-MB-001..081 + C6-PS-023..051 = 110, output cycle-09/s9-member.md (append every ~10 rows, TOTALS last).
- Sessions: own s9a-* only (never close --all / pkill). Owner cookie /tmp/s8-cookie (never print). Member rows = owner session; PS-039..051 = guest session without cookie.
- Snapshot of member state before writes: /tmp/s9m-snap/start (script /tmp/s9m-snap.sh <dir>); diff against final at the end.
- Allowed writes (undo + ledger in s9-qa-ledger.md): API key create/revoke, submit/withdraw, journey progress, prefs/onboarding, notification channels, <=1 feedback write.
- Never: Sign out, /logout, account deletion confirm.
- Pre-existing non-mine QA API keys ([QA-audit-1026]/[QA-audit-1029] S5/S6) are live: report, don't touch.
## Progress
- [ ] snapshot taken (done), nothing written yet
- Batch 1 written (MB-002..015 minus 007, MB-074). Snapshots mid1..mid4 identical to start after favorite/bookmark restore.
- Next: /bookmarks (MB-016..032), journeys/continue (033..039, 036), recommendations (007,037..040), contributions/submit (041..049), notifications (050..057), settings/learning/onboarding (058..073), 075..081, then PS-023..051 (guest session).
- QA collections 175,176 live (S9 col1/col2) - delete before finishing MB-018..022
- Batch 2 written (MB-016..032, MB-001). QA collections/own bookmark removed; snapshots identical (mid7). Next: journeys/continue (033..039), recommendations (007,037..040), contributions/submit (041..049), notifications, prefs, onboarding, 075..081, PS rows.
- QA submission 190471 pending (S9 sub1): withdraw via /contributions (MB-043), then delete via admin DELETE + 404
- Batch 3 written (MB-033..049,007). Remaining member rows: 050..073 (notifications/settings/onboarding), 074 done, 075..081; then PS-023..051
- Batch 4 written (MB-050..073). Remaining: MB-075..081 (offline, reduced motion, touch, keyboard, Clerk, tag cards, aliases) then PS-023..051 guest session.
- Batch 6 written (PS-023..038 incl. PS-029b FAIL for 404 suggestion link). Remaining PS-039..051 (guest). Defect already sent to team-lead.
- DONE: all 110 rows written with TOTALS; final snapshot compared; sessions closed
