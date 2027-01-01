# q4-owner-approved todo — OWNER APPROVED 2026-11-06 01:0xZ: "Validation + backup, Small paid AI runs" (each once). NOT approved: link-health scan (LH-07, EX-07), GitHub import/export (GH-06, GH-09), seed/reseed (DB-05, DB-09..12): those stay UNVERIFIED (owner declined).
Runs only after q2 and q3 are final (lead starts it). One action at a time, read back after each.
| ID | action | limits |
|---|---|---|
| EX-04 | Export: Run validation -> confirm (real) | once; then drive EX-22/23/24 on the real stored result at 1440/820/390 |
| EX-25 | Export: Create backup -> confirm (real) | once; then EX-27 Show/Hide contents on the real backup; screenshots must not show personal data |
| RS-24 | Researcher launch failed path: guard + mock POST /api/researcher/start 500 (no spend) | mocked, label server path simulated |
| RS-22 | Researcher: Launch with Budget cap 0.30, Max turns 5, brief auto -> confirm (real, paid) | once; immediately Cancel run (real RS-29/30/31), read back status cancelled and spend <= cap |
| EN-20 | Enrichment start failed path: guard + mock POST /api/enrichment/start 500 (no spend) | mocked |
| EN-17 | Enrichment: Start with the smallest batch size the form allows -> confirm (real, paid) | once; immediately Cancel (real EN-22/23/24): Keep running first, then confirm cancel; read back status cancelled + processed count |
