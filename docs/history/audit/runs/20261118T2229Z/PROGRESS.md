# Run 20261118T2229Z — progress

## Current direction

Execute the analytics-driven production audit and remediation brief. Production is the only target. No test suites, CI, scheduled scouts, self-healing automation, or product-resilience removal.

## Stage 0 — criteria locked

The nine measurable finish-line criteria are recorded verbatim in `.planning/runs/20261118T2229Z/execution-ledger.json`. The supplied design is explicit, so no additional design approval is needed. Owner approval remains mandatory for paid researcher launches, uncertain residue removal, destructive schema changes, and non-QA destructive actions.

## Verified preflight

- Run ID: `20261118T2229Z`; evidence and lane output root: `docs/history/audit/runs/20261118T2229Z/`.
- `origin/main` after fetch: `3fffa03fb611d610dcf9aeec216c8e1de6bc9f50`.
- Production `/api/version` serves the same revision at run start.
- The working tree has unrelated untracked files and local `main` was behind; do not edit, clean, or commit them.
- PostHog MCP is authenticated to project `109428` (`Default project`), whose configured app URL is `https://awesome.video`; timezone UTC.
- `agent-browser` 0.27.0 is available. Existing `audit-20261118-*` sessions belong to another run; this run uses only `av-20261118T2229Z-*` sessions.
- Audit environment variables are absent from the shell, but cached audit-admin and audit-member state/env files exist under `~/.cache/awesome-audit/`. Never print their contents.
- Earlier same-day run `20261118T1855Z` stopped at scout; its evidence is not reused as proof for this run.
- Baseline browser smoke on the live home page at 1280 px: the rendered catalog shows 4,058 resources, 9 categories, 99 subcategories, navigation, search, featured cards and footer; `innerWidth=1280`, root hydrated, SSR hold absent, webdriver=true, and the network capture has no 4xx/5xx. Evidence: `lanes/BASELINE/home-1280.png`, `.snapshot.txt`, and `.network.txt`. This is a baseline observation, not a matrix verdict.
- `server/routes/domains/qa-cleanup.ts` implements server-side admin + allowlist + QA-prefix + expected-title + fresh-backup checks and transactional deletion. Issue #77 still requires production list → backup → delete → 404 evidence before closure.

## Wave 0

Status: COMPLETE. R-SESSIONS, R-GITHUB, R-FIRSTPARTY and R-POSTHOG artifacts plus the lead-completed R-INVENTORY artifacts were personally reviewed. Sonnet/Opus subagent routes began returning 503 during inventory, so the lead completed it from current source and prior row definitions without substituting an unapproved delegated model.

### R-SESSIONS evidence (transcript status, not fresh production proof)

- Parsed 213 main-slug transcripts since 2026-11-08 (237 session records); 287 older files and sibling-worktree-only transcripts remain explicit coverage gaps. Sources: `lanes/R-SESSIONS/findings.md` and `session-intent-since-20261108.json`.
- `docs/audit/BUG_LEDGER.md` contains no LG ids and ends at C22. LG-001–LG-050 are in the 2026-11-13 production report; LG-051–LG-058 appear in later run briefs. The final documentation/ledger reconciliation must repair this mismatch rather than pretending the LG ledger was already persisted.
- Latest finished transcript audit is confirmation pass H on `dabbb47c` (2026-11-16). Later run `20261117T0041Z` died on gateway 503s; #469 was unmerged in that transcript and its deploy-2 announcement lacked a version readback. Current GitHub/live state decides whether those gaps remain.
- Current source is origin/main, not the behind local checkout. All lanes were instructed to use `git show origin/main:<path>` or prove file identity.

## Deploys

None.

## Wave 0 exit — proven

- `FINDINGS.md` merges 32 evidence rows with source, evidence, surface, severity and status.
- `lanes/R-INVENTORY/matrix.md` has 115 unique rows and 323 cells (104 browser rows × 3 + 11 API/SSR cells); all start NOT_RUN.
- `lanes/R-INVENTORY/findings.md` reconciles all 1,767 residue hits across 416 files; no runtime self-healing removal is indicated, and documentation drift is assigned to T6.
- `BUILD_PROMPT.md` contains the canonical XML sections and the nine criteria verbatim; XML parse passed.
- `DECISIONS.md` records rejected alternatives, pinned library versions and data-source caveats.

## Wave 1

Status: READY on live `3fffa03fb611d610dcf9aeec216c8e1de6bc9f50`. Analytics-flagged/recently changed rows run first, then all remaining matrix cells. Main agent personally reviews every artifact before a status changes.

### First confirmed fix — LG-059 / PR #472

- Production before: L2-06 at 768 moves results 68px; the recent-input layout-shift sum is 0.129537 and is not CLS. At 390 the row is 96px and results move 120px. Evidence: `lanes/A-PUBLIC-PRIORITY/L2-06/`.
- Root cause: `ActiveFilters` returned null with zero chips; first chip adds its height plus the parent 24px gap. `client/src/components/search/SearchFilters.tsx` in the fix worktree.
- Current fix: Search-only chips in existing desktop/mobile filter rows; compact mobile overflow; taxonomy unchanged. Worktree `.claude/worktrees/fix-lg059-search-filter-cls`; branch `fix/LG-059-search-filter-cls`; current commit `a0308445223580e324612799dea612b01d92cc04`; PR https://github.com/krzemienski/awesome-list-site/pull/472.
- Gates after rework: `npm run build` exit 0; the two touched TS files have the same 11 diagnostics on base and change (10 errors + 1 warning), so no new lint error. LG-059 is recorded in the branch's BUG_LEDGER.md.
- Review: initial head `1842f645` received REQUEST_CHANGES because always reserving the row broke taxonomy `:empty` and added blank Search bands; recent-input shifts were also mislabeled CLS. Rework at `a0308445223580e324612799dea612b01d92cc04` removes the reservation, opts Search into chips inside existing SearchFilters rows, and preserves taxonomy defaults. Independent re-review requested. Not merged, not deployed, not verified-prod.

## Documentation gate (added by explicit `ak:docs update` request)

- Audience: people and AI collaborators. Outcome: current contracts and operating workflow remain discoverable after the audit.
- Evidence owners: current source, package manifests/lockfile, generated contracts, run evidence and production observations.
- Evergreen authority stays in the existing README/docs route; timestamped audit findings and evidence stay in this run folder.
- Acceptance: enumerate the existing docs route, reconcile only impacted docs, remove stale/duplicate guidance, verify all changed claims/links/commands, and cold-start review README.md → docs/README.md. No product code is changed as part of the documentation operation itself.
- Initial evidence already showing likely drift: README.md still says 2,200+ resources; docs/performance-budgets.md points at removed `scripts/validation/` tooling; BUG_LEDGER.md predates the LG-001–LG-058 findings. These are documentation findings, not yet fixes.

## Blockers

- No `mcp__replit__*` publish tools are connected in this session. SSH and build preparation remain available, but the actual `publish_app` step requires Replit MCP authentication/connection or an owner publish when a fix batch is ready.
- Missing shell env vars are covered by the existing cached audit identities; if those sessions are expired, authenticated cells become BLOCKED with the exact refresh required.
