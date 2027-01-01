# Lane checkpoint (s7-research), written for context recovery
- Done: cycle-07 s7-researcher.md (139 rows), cycle-08 s8-admin-queues.md (160), cycle-08 s8-admin-resources.md (148), cycle-09 s9-admin-queues.md (160, 151/0/9 then being rewritten).
- Now: close gaps on 842d1c70 in s9-admin-queues.md: AP-05 and ED-05 poll re-time, JN-18 "No results.", JN-29 keyboard/reduced-motion/nested focus walk. Then S2-4 sweep 9 into s9-admin-resources.md (148 rows).
- Tools: /tmp/s7-open.sh (s7open W H hash), /tmp/s7-rci.sh (rcI real click), /tmp/s5-inj.sh (fetch injection), /tmp/s7-meas.js; cookie value at /tmp/s5-cookie (never print). S8 scripts in /tmp/s8-*.sh; sed S8->S9 for sweep 9 (rm1..rm18, cat1..6, sc1..3, ssc1..3, del.sh, err.sh, pg.sh).
- Rules: QA rows titled [QA-audit-1029] S9 ..., delete at once, ledger cycle-09/s9-qa-ledger.md. Stop if /api/version changes from 842d1c70.

## Update (latest)
- AP-05 re-timed and rewritten to PASS in s9-admin-queues.md (poll every ~10 s, 27 calls in 271 s).
- STILL OPEN in s9-admin-queues.md (currently UNVERIFIED lines): ED-05 (re-time the ~10 s poll on /admin#edits: wrap fetch, wait ~55 s, count GET /api/admin/resource-edits; /tmp/s9-gap1.sh did it but output file /tmp/s9-gap1.out may lack the ED line), JN-18 (picker "No results.": open journey 10 steps > Add step > Pick resource > search zzzqqnomatch999 > capture the empty text), JN-29 (keyboard walk, reduced-motion, nested-dialog focus return in the journey steps dialog and step editor).
- Then S2-4 sweep 9 from scratch into cycle-09/s9-admin-resources.md (148 rows; the 148-row run for sweep 8 is cycle-08/s8-admin-resources.md; /tmp/s8-rm*.sh, s8-cat*.sh, s8-sc*.sh, s8-ssc*.sh, s8-del.sh, s8-err.sh, s8-pg.sh are the drivers, sed S8->S9).
- Remaining UNVERIFIED by rule only: SH-04, SH-07, SH-44, US-19, US-23.
- Note: multiple stale background timing scripts (pgrep s9-gap1) may still be running; they are harmless but kill them first (pkill -f s9-gap1).
