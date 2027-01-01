# Cycle 22 lane rules

Read `reports/prod-audit-2026-10-29/cycle-21/RULES.md` first; every rule there applies. These C22 lines override it where they differ.

- Live revision at start: cc0769a5 (`curl -s https://awesome.video/api/version`). Stamp every row with the live revision as before.
- Lane files: `reports/prod-audit-2026-10-29/cycle-22/<lane>.md`. Evidence: `e2e-evidence/c22/<lane>/` (agent-browser) or `reports/prod-audit-2026-10-29/cycle-22/evidence/<lane>/` (chrome-devtools).
- QA ledger: `reports/prod-audit-2026-10-29/cycle-22/qa-ledger.md`. Test titles `[AUDIT] C22 <lane><n>`.
- Owner session: `$HOME/.cache/awesome-audit/owner.hdr` (import with `agent-browser cookies set --curl ... --domain awesome.video`). Never print, cat or `cookies get` it. Never log in, never sign out, never visit /logout or admin-logout, never click any control whose accessible name contains "Sign out".
- Sign-up is OWNER-SKIPPED (owner decision 2026-11-05 09:50Z). Do not create accounts.
- No non-admin member account exists with a known password. Member features (bookmarks, favorites, profile, submit, contributions, notifications, settings, journeys) are driven on the owner session with net-zero writes: every write is reverted or deleted in the same row and ledgered. Profile name, notification and layout preferences: change, read back, restore the original value, read back again. Never delete the owner's existing bookmarks, favorites, API keys or journeys; only items the lane itself created.
- Submissions are always created `pending` (server/routes/domains/catalog-contributions.ts:905) so they stay private. Submit URL must be unique: `https://github.com/krzemienski/awesome-list-site/issues/c22-<lane>-<n>`. Ledger at creation; the lead deletes it after the row.
- Link health: a scheduled scan runs daily at ~10:50Z and applies remediation. Never start a scan, never press apply/archive/restore on real rows. Plan/history views are read-only rows.
- Paid AI runs and GitHub sync/export: never. Mark UNVERIFIED (paid / external write).
- Row order: (1) rows whose code changed since cycle 17 (listed in your brief), (2) P0 at 1440 then 390 then 820, (3) P1, (4) P2. Write each row the moment it has a verdict.
- Budget: when you have used most of your context, stop starting new rows, write every finished row, and send a final message that lists the row IDs not driven. A clean handoff beats a lost lane.
