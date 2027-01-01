# R-INVENTORY — structure, contracts and residue

Source: `origin/main` `3fffa03fb611d610dcf9aeec216c8e1de6bc9f50`. The interaction matrix is `matrix.md`: **115 unique rows / 323 cells**, counted from the table after writing. It starts every cell NOT_RUN; no prior result is inherited.

## Structure, patterns and contracts

- React 18 + TypeScript + Vite SPA, Wouter routes in `client/src/App.tsx:724-1038`, TanStack Query v5, shadcn/Radix. Express + Drizzle + PostgreSQL; domain registrars are composed in `server/routes.ts`; `docs/CODE-MAP.md:131-151` names the registrar-order and API-contract owners.
- Anonymous SSR/meta is Express middleware, not Next.js. Public cache and catalog invalidation are product behavior; HTML no-store and content-hashed assets are intentional. See `docs/ARCHITECTURE.md:478-561` and `replit.md` HTTP delivery contract.
- QA mutations use only the audit admin/member and `[QA-qa-audit-20261118T2229Z]` titles/names. Cleanup is server-enforced in `server/routes/domains/qa-cleanup.ts`; no sign-out, API-key creation, new onboarding/journey enrollment, paid AI, seed/reseed, non-QA mutation or owner browser session.
- Every fix follows existing repository/domain patterns, `npm run build`, touched-file ESLint, real before/after browser proof, a dedicated worktree and SHA-pinned independent review. No test files, CI or validation harness.
- Current matrix additions cover #467/#471 back-to-top behavior and #470's app-owned sign-in. Open branches are not production evidence.

## Residue search and accounting

Command evidence: `git grep -n -i -E 'self-?heal|self-?repair|auto-?repair|auto-?remediat|watchdog|auto-?redeploy|vg2-|harness|\.github/workflows|auto-?fix|auto-?retry' origin/main`, saved verbatim in `residue-hits.txt`.

**1,767 hits across 416 files.** Every hit is assigned once below; the group counts reconcile to 1,767. `residue-by-file.txt` preserves the per-file counts.

| Group | Hits | Classification | Reason / action |
|---|---:|---|---|
| Historical/reference evidence under docs/history, docs/parity*, docs/audit*, docs/prompts, docs/performance and awesome-list-site-ds* | 1,723 | KEEP — stateful/reference evidence | These are reports, captures and historical guidance, not running jobs or deploy hooks. Deleting history is not residue removal. |
| Current docs | 15 | KEEP as documentation; update drift in T6 | No executable automation. AUTH-APPEARANCE, CONTACT-VARIANTS, performance-budgets, DEVELOPMENT and docs/README contain stale harness/CI wording to reconcile against current source. ANALYTICS and the dated production report correctly record removal/history. |
| Root/config | 13 | KEEP; update stale DEVELOPMENT.md in T6 | CHANGELOG/replit.md are history; .gitignore only ignores local capture output; replit-deploy is the approved human-directed deploy runbook. DEVELOPMENT's removed CI/test workflow examples are stale docs, not live CI. |
| Executable/runtime | 16 | KEEP — product resilience or agent SDK internals | Detailed per-file verdicts below; no recurring self-repair or auto-deploy was found. |
| **Total** | **1,767** | **No removal required by these hits** | Current `.github/workflows` is absent from the origin/main tree; no scripts/ hit exists. |

## Executable/runtime verdicts (16 hits)

| File | Hits | Verdict and evidence |
|---|---:|---|
| `server/jobs/orphanJobWatchdog.ts` | 8 | KEEP product/data resilience. `runOrphanWatchdogStartup` is a one-time startup sweep (`:217-218`), not a recurring self-heal loop. It fails rows whose worker is gone; current code uses worker liveness and GitHub heartbeat metadata (`:12-58`, `:220-228`). |
| `server/routes.ts` | 3 | KEEP. `runBackgroundInitialization` invokes the sweep once at boot (`:437-442`); its catch prevents a cleanup failure from taking down product boot. This is not a watchdog redeploy or recurring repair. |
| `server/index.ts` | 1 | KEEP. The comment at `:767` names the startup sweep's protection of pending/processing enrichment rows; no independent scheduler is added by the hit. |
| `server/ai/researchService.ts` | 2 | KEEP. `:318` guards late worker writes after cancellation/reclaim; `:1996-2000` excludes live in-process runs. These protect user jobs from incorrect state changes. |
| `server/ai/runAgentQuery.ts` | 1 | KEEP. `:123` uses “harness” for the Claude Agent SDK coding-assistant preamble, not a product test/repair harness. |
| `client/src/lib/static-data.ts` | 1 | KEEP product resilience. `:101` preserves a TypeError so the existing offline/network ErrorPage retry can recognize it; no ops automation. |

## Current documentation findings (not runtime bugs)

| ID | Source | Surface | Severity | Status |
|---|---|---|---|---|
| DOC-1 | `DEVELOPMENT.md:144,199,277,307,357` | contributor docs | P3 | OPEN for T6: auto-fix/CI/test workflow prose references removed tooling; current repo has no workflows or test suite. |
| DOC-2 | `docs/performance-budgets.md:3-54` | performance docs | P3 | OPEN for T6: it names removed `scripts/validation/` and npm commands absent from current package.json. Current browser measurements must replace stale executable claims or point to the real owner. |
| DOC-3 | `docs/AUTH-APPEARANCE.md:50,61,83,87`; `docs/README.md:34` | auth docs | P3 | OPEN for T6: reusable harness wording needs reconciliation with browser-only validation. |
| DOC-4 | `docs/CONTACT-VARIANTS.md:79,96` | contact docs | P3 | OPEN for T6: historical harness claims must not read as current executable authority. |
| DOC-5 | `docs/audit/BUG_LEDGER.md:1-7` plus R-SESSIONS findings | bug ledger | P2 | OPEN for T6/reporting: the file predates LG-001–LG-058; current run LG entries must be recorded without falsifying historical states. |

## Removal conclusion

No current executable hit meets the brief's definition of self-healing agent/ops automation. Therefore no runtime file is removed. Product Retry, chunk/stylesheet recovery, cache invalidation, SSR deadline, startup orphan cleanup and empty-database bootstrap stay. Documentation drift is handled by the explicit documentation-update task, not by deleting evidence or runtime recovery.
