# RESUME s14 admin queues (lane S2-3), rev 0692f2eb
Tools: /tmp/s14q/lib.sh (source; AGENT_BROWSER_SESSION=s14q-main; s10open W H path; rcI real click; E eval; api METHOD path), /tmp/s14q/inj.sh (injopen W H path re mode [rules.json]). Cookie value /tmp/s14q/cookie, jar /tmp/s14-cookie (valid at start). Check /api/version = 0692f2eb before each batch; if changed stop and SendMessage team-lead.
STATUS: just started, no rows yet.
STATUS: SH (44) done in s14-admin-queues.md. Next OV (b3*.sh), AP (b4*), ED (b5*), US (b6*), JN (b7*). Jar /tmp/s14-cookie fresh (login done once at SH-05). Run scripts with zsh, not bash. QA live 0; ledger has only baseline of j10 (/tmp/s14q/j10-before-s14.json).
STATUS: SH+OV done (59 rows). Next AP (b4*.sh in /tmp/s14q; QA rows S14 ap1.. created via POST /api/admin/resources, delete each after).
STATUS: SH+OV+AP done (84 rows). QA live 0 (ap1-7,v1-4 deleted). Next ED (b5*.sh; create QA ed1..ed3 + edits via POST /api/resources/:id/edits), then US (b6*), JN (b7*). Version 0692f2eb at 00:19Z.
STATUS: SH+OV+AP+ED done (106 rows). QA live 0. Next US (b6*.sh; no QA user, read-only, block user writes with wrapper), then JN (b7*; journey 10 restore; baseline /tmp/s14q/j10-before-s14.json). Run scripts with zsh.
