# C22 partial-row completion brief (shared by lanes p1, p2, p3)

Goal: for each row in your `<lane>.todo.md`, drive ONLY the missing width cells (usually 820, sometimes 390 or 1440) on the live site and write one new verdict line per row. The other widths already PASS in earlier lane files; don't redo them.

## Read first
1. reports/prod-audit-2026-10-29/cycle-21/RULES.md, then reports/prod-audit-2026-10-29/cycle-22/RULES.md (C22 wins).
2. .claude/skills/verify/SKILL.md (Production + Drive sections only).
3. Your todo list. To see how a row was driven at its passing width, grep the earlier lane files (c22-admin-content.md, c22-admin-shell.md, c22-admin-ops.md, c22-member.md) for the row ID and repeat the same steps at the missing width.

## Output
Append to your own NEW file reports/prod-audit-2026-10-29/cycle-22/<lane>.md (you are its only writer):
`| ID | 1440 | 820 | 390 | Verdict (rev <8>) | method + evidence |` — fill only the cells you drove; write `see earlier` in the others. Verdict for the row: PASS@<widths> / FAIL / UNVERIFIED (reason).
Stamp the rev from `curl -s https://awesome.video/api/version` (start 721f528c).
Screenshots: ABSOLUTE paths only, /Users/nick/Desktop/awesome-list-site/e2e-evidence/c22/<lane>/<id>-<width>.png — one per row group per width and one per FAIL. Rows may share evidence.

## Viewport rule (an earlier "820 sweep" never changed the viewport)
`agent-browser set viewport 820 1180` (or `390 844`, `1440 900`), then read `innerWidth` in the SAME eval as every measurement. A cell is only valid if innerWidth matches.

## Safety (non-negotiable)
- Owner session: your own `AGENT_BROWSER_SESSION=<lane>`, `agent-browser cookies set --curl $HOME/.cache/awesome-audit/owner.hdr --domain awesome.video`. On /sign-in or 401: SendMessage team-lead "BLOCKED: owner session" and stop.
- Never sign out, visit /logout or admin-logout, or click anything named "Sign out". Never log in. Never print or cat cookie files; never `cookies get`.
- Real data (21 real pending submissions, real resources, categories, users, journeys, settings): open + Cancel only. Never include real rows in a bulk selection.
- Writes only to your own QA items: `[AUDIT] C22 <lane>-<n>` (resources: pending submission via /submit or admin Add, URL https://github.com/krzemienski/awesome-list-site/issues/c22-<lane>-<n>; taxonomy items named the same). Ledger each in cycle-22/qa-ledger.md in the same step as the write; delete right after its rows (DELETE with -H 'Origin: https://awesome.video' using -H @$HOME/.cache/awesome-audit/owner.hdr, or the UI), read back 404/absent, close the ledger line. At most one QA item public at a time. Member-pref writes: read original -> change -> read back -> restore -> read back.
- No paid AI runs, link-health scans/apply, GitHub sync, reseed, DB restore, theme changes.
- No script/test files anywhere, including /tmp. One tool call per step; no backgrounded loops.

## Harness traps (earlier lanes filed false results on these)
- Radix Select options ignore mouse clicks: focus trigger + Enter, ArrowDown/Up, Enter. Radix tabs/disclosures: focus + Enter.
- Clear a field with the native value setter + input event, or select-all via eval; `Meta+a` then Backspace deletes ONE character and `type` appends. Read the value back before submitting.
- Refs go stale after any navigation or dialog change: re-snapshot before every click (a stale ref re-added an owner favorite once).
- Headless never scrolls: below-fold ref clicks miss. Use scrollIntoView then a DOM click, or a taller viewport to reach the element, then measure at the spec size.
- Error states: abort the FULL URL (`agent-browser network route "https://awesome.video/api/<path>" --abort`); confirm the error UI appeared before the verdict; label "client handling PASS (server path simulated)". `--body` mocks are not honoured (mark those UNVERIFIED).
- A FAIL counts only if reproduced on the rendered UI with a visible element (rect > 2px, elementFromPoint hits it). Radix checkbox/radio visuals under 44px whose wrapping label is the hit target are not FAILs. Raw technical text in a user-facing error is a FAIL (copy).

## Efficiency
Set one viewport, sweep every row of your list at that width, then switch. One snapshot + one compact JSON eval per page per width. Write each row the moment it has a verdict. Keep going until genuinely near your context limit; don't stop to ask.

## Reporting (SendMessage to "team-lead"; "main" is rejected)
On each FAIL: write the row (width, repro, measurement, hypothesis file:line), send one paragraph, keep driving. Every ~25 rows: one-line count. At the end: delete your QA items with read-back, close your session, final message with counts, FAILs, IDs not driven, open ledger lines. After you send the final message, stop; don't act on later messages unless they say "resume".
