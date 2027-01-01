# Cycle 21 lane rules (copied from cycle-17, paths updated) (every lane reads this before its first row)

Site: https://awesome.video. Denominator: `reports/prod-audit-2026-10-26/INVENTORY.md` (your lane's rows only).
Project skill to read first: `.claude/skills/verify/SKILL.md` (Production + Drive sections), and `references/regression-watchlist.md` §4 / `references/visual-checklist.md` §5 for known false positives.

## Grid and output
- Every inventory row × {1440x900, 820x1180, 390x844}. Set viewports with explicit numbers. A taller viewport may be used only to reach an element; the deciding measurement runs at the spec size.
- Row format (append to your lane file the moment a row has a verdict; never batch):
  `| ID | 1440 | 820 | 390 | Verdict (rev <8-char>) | method + evidence |`
- Cell values: PASS, FAIL, UNVERIFIED (reason), n/a (control not rendered at this width, by design — say where the same job is served).
- Stamp the live revision on every row (`curl -s https://awesome.video/api/version`). Re-read it before each row block; if it changes mid-row, re-drive that row.
- Evidence: screenshots under `e2e-evidence/c21/<lane>/` (agent-browser) or, for chrome-devtools (its screenshot tool refuses paths outside its roots), `reports/prod-audit-2026-10-29/cycle-21/evidence/<lane>/`, named `<id>-<width>[-what].png`. Each row cites a command+output, a screenshot path or a file:line.

## Evidence rules
- A FAIL counts only if it reproduces on the rendered production UI.
- Size/position/overlap findings: the element must be visible: rect > 2 px, not inside `.sr-only`, and `document.elementFromPoint(centre)` returns it (or a descendant). Never measure `nav[aria-label=Breadcrumb]` (sr-only shell breadcrumb by design).
- Error/loading/empty states: abort the exact request URL before the first navigation, in a fresh page/session. Label the row "client handling PASS (server path simulated)".
- Keyboard/focus: real key presses (`press_key` / `agent-browser press`). A focus ring is confirmed by screenshot, not by computed style alone.
- Anything not driven is UNVERIFIED, never PASS. Touch-only acceptance with no touch emulation = UNVERIFIED (touch).
- On a FAIL: write the row immediately, and in its evidence column give: widths, exact repro steps, the measurement, and a hypothesis file:line if known. The lead reads every lane file every 10 min and reproduces FAILs itself. Do not stop the lane for a FAIL; keep driving rows.

## Production safety
- NEVER click Sign out, "Sign out all devices", /logout or admin-logout. Read each control's accessible name before clicking anything in an account menu.
- Never read or print cookies or secrets. Never `agent-browser cookies get`. Never `cat` the cookie files.
- Never close sessions/pages you did not open. No `close --all`.
- Never approve, reject, save or delete real resources, discoveries, edits, users, categories or journeys. Confirm dialogs on real data: open and cancel only. Resource 190582 "Shrinkerr" stays published. (Owner approved all 274 researcher discoveries at 09:2xZ; the pending-discovery queue is now empty by design — an empty Discoveries queue is the expected state, not a bug.)
- Writes only to rows titled `[AUDIT] C21 <lane><n>`. Ledger each in `reports/prod-audit-2026-10-29/cycle-21/qa-ledger.md` at creation (`| item | title | lane | created HH:MM, ... |`), delete it as soon as its rows are done (DELETE with `-H 'Origin: https://awesome.video'`, then GET 404 read-back, update the ledger line). At most one QA item (resource or taxonomy node) public at a time: approving a QA resource makes it public, so delete or reject it right after its row. Update the ledger line on every state change (approved, rejected, edited, deleted) in the same step as the write, not at the end.
- Paid AI runs (researcher launch, enrichment, recommendations refresh, Analyze with AI, /api/health/ai?deep=1): NOT without lead confirmation — mark UNVERIFIED (paid, awaiting owner) and continue.
- Link Health full scan: at most one per pass, lead-approved. GitHub: dry run only, never sync/export. No reseed. No theme picker changes.
- Owner session is shared by all lanes and rate-limited (10 logins/900 s). Never log in. A 401 or /sign-in redirect = report BLOCKED and stop admin rows.

## Method
- No script, test or init-script FILES anywhere, including /tmp (no .sh/.js wrappers). Drive tools one call per step. Inline `evaluate_script` / `agent-browser eval` is fine.
- Readiness: wait until `#ssr-seo-hold` is gone and `#root` has children, then take a fresh snapshot.
- Consent: on navigate set initScript `try{localStorage.setItem('analytics-consent','denied');localStorage.setItem('umami.disabled','1')}catch{}` (chrome-devtools) or click consent-decline (agent-browser).
- agent-browser: session via env `AGENT_BROWSER_SESSION=<name>`; headless never scrolls (use DOM click / tall viewport to reach, then measure at spec size). Owner cookie import: `AGENT_BROWSER_SESSION=<name> agent-browser cookies set --curl $HOME/.cache/awesome-audit/owner.hdr --domain awesome.video`, then open https://awesome.video/admin and confirm the Operations dashboard renders.
- Radix menus/selects ignore DOM `.click()`; click by snapshot ref.
- Finish: close only your own pages/sessions by id/name; final message = counts PASS/FAIL/UNVERIFIED/n-a, every FAIL with repro, and any ledger rows still open.

## Cycle 21 additions (2026-11-05)
- Live revision at start: b3c25369. Earlier cycles' PASS rows are leads only (C18/C19/C20 code shipped since).
- Member account: `krzemienski+audit<UTCstamp>@gmail.com` only (owner-approved Gmail plus-address pattern from cycle 17). Ledger it at creation.
- Signing out IS allowed for the audit member's own Clerk session (server/clerkAuth.ts:340-341: revokeAdminSessions returns early without an owner-password session). It is NEVER allowed in any browser that holds the owner admin session.
- Submission test data titles: `[AUDIT] C21 <lane><n>`; email prefix as above.
