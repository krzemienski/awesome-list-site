# Prove the admin- and member-side fixes on production (deploy 496c51c9)
Goal (owner brief): zero known production defects. A fix is done only when proven against the live SHA in a real browser.
Precondition: `curl -s https://awesome.video/api/version` returns 496c51c9…. Record it at the start and at the end.

Rules:
- Never read .env.
- Never click any Sign out control.
- Never use the owner account. Credentials are in ~/.cache/awesome-audit/audit-admin.env and member.env. The run's accepted method: read a password once with the Read tool and pass it only as the value of the chrome-devtools fill call for the password field. Never echo it, grep it, write it to a file, or repeat it in your reply. The owner has already been told to rotate these. Redact as <REDACTED> in all evidence.
- No /tmp scripts.
- Evidence goes under /Users/nick/Desktop/awesome-list-site/e2e-evidence/20261108T1819Z/admin-proof/.
- Append rows to /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/matrix-fixes.tsv (columns: id, check, width, sha, PASS|FAIL, evidence, note).
- Use one isolated chrome-devtools page per account. Before signing in, set localStorage umami.disabled=1 and analytics-consent=denied in each.

## 1. #345 one auth.login row per Clerk session (member account)
Sign in once as the audit member, then load /, /categories and /profile, waiting 3 s on each. Then sign in as the audit admin in a separate page and open the admin Audit Log filtered to auth.login (or GET /api/admin/audit-log?action=auth.login if the UI offers the filter). Expect exactly ONE new auth.login row for the member since your sign-in time, and its changes JSON should carry a sessionId. Record the row ids.

## 2. #347 re-seed guard (admin page, no seeding)
In the admin page, run fetch('/api/admin/seed-database', {method:'POST', headers:{'Content-Type':'application/json','Origin':'https://awesome.video'}, body: JSON.stringify({clearExisting:true})}) with evaluate_script. Expect 400 and the message naming the confirmation. NEVER send a confirm field. NEVER click Seed, Re-seed or any button on the Database tab.

## 3. #343 turn cap reported as stopped (admin, one paid run, $0.25 cap, 1 turn)
Run this once at 1280. On the admin Researcher, launch one run with a [QA-qa-audit-20261108T1819Z] prompt, budget $0.25 and max turns 1. Confirm the review dialog shows those values before launching. Wait for it to finish (poll its run view, up to 10 min). Expect the status to read "stopped at turn cap" (not "failed"), the turn counter to show at most "1 of 1", and spend at or under $0.25. Screenshot it at 1280, 768 and 390. If it saves any discovery, record its id; the lead deletes it in cleanup. Do not launch a second run.

## 4. H-06 journey progress (member)
As the member, open /journeys/7 and mark step 1 done once. Expect progress to read 1 of 6 (not 2 or 3 of 6) and the step 1 control to show done. Then unmark it so it is net zero. Screenshot it.

Report PASS/FAIL per row with evidence paths, the SHA at start and end, and anything UNVERIFIED with the reason.
