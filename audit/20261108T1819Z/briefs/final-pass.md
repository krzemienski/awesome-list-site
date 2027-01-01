# Final matrix pass (Wave 4), one lane per matrix file
Goal (owner brief): every row in the interaction matrix passes in a real browser against the live production SHA, with evidence. This pass re-drives every row of ONE matrix file on the current SHA. The lane's dispatch message names the file.

Precondition: `curl -s https://awesome.video/api/version` returns 496c51c9… (or later). Record it at the start and at the end. If it changes mid-pass, note the row where it changed.

Input: /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/matrix-L<N>.tsv (columns: row_id, surface, viewport, sha, status, evidence, notes). The notes column says what was checked the first time. Re-check the same thing.
Output: /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/final-L<N>.tsv, same columns, sha=496c51c9, one row per input row. Status is PASS, FAIL or RECLASSIFIED. RECLASSIFIED is only for a row the input already marked reclassified or not-a-defect; copy its reason.
Evidence goes under /Users/nick/Desktop/awesome-list-site/e2e-evidence/20261108T1819Z/final/L<N>/.

Rows that FAILED the first time and their fixes. Re-check each one against its expected new behaviour:
- L1-16 and L3 sign-in rows: the Clerk card is centred, with left and right gutters equal within 1 px (#344).
- L1-14 Replit beacons: before a choice they fire (by design). After Decline and a reload there are 0 (#340).
- L5-07 auth.login: one row per session (#345, already proven as ADM-345; copy that result and cite it).
- L6-08 turn cap: "stopped at turn cap" (#343, already proven as ADM-343; copy it).
- L1-11: the 27 duplicate ids give 301, and 190709/185508 give 410 (#341, already proven as P337-*; copy it).

Widths:
- 1280 and 768: use resize_page.
- 390: the window can't go below 500 px, so use `emulate` with viewport 390x844, mobile, touch, DPR 3. A 390 row checked at 500 px is UNVERIFIED, not PASS.

Rules:
- Never read .env. Never run `agent-browser cookies get`. Never click any Sign out control. Never use the owner account.
- Credentials are in ~/.cache/awesome-audit/{audit-admin.env, member.env}. Read a password once with the Read tool and pass it only as the value of the chrome-devtools fill call. Never echo it, grep it or write it anywhere. Redact as <REDACTED>.
- Production writes are allowed only on rows whose title starts "[QA-qa-audit-20261108T1819Z]", and are never seed, re-seed, restore, sync export, digest send or role changes. If a row needs a write, create the QA row, check it, delete or withdraw it, then read it back. Log every write to /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/final-writes.md.
- Researcher: do not launch any new run. The turn-cap row is already proven.
- Curl 404s instead of browsing to them. Browse /resource/:id signed out unless the row needs a signed-in view.
- Use your own new chrome-devtools pages only. Never select or close a page you didn't open. In every page, set localStorage analytics-consent=denied and umami.disabled=1 before the checks, except on rows that test consent itself.
- Write no scripts to /tmp. Make one MCP call at a time.

Report as text: totals (PASS/FAIL/RECLASSIFIED/UNVERIFIED), each non-PASS row with one line and its evidence path, the SHA at start and end, and every write you made.
