# S5 removal manifest

Run 20261108T1819Z. Source of truth: `origin/main` @ 42bf6dc0 (all reads via `git show`, `git ls-tree`, `git grep`, and a scratch export under /tmp). Read-only lane: nothing in the repo was changed. `.env` was not read.

## 0. Summary

Scope: 934 tracked files under `.github/`, `scripts/`, `.claude/`, `.agents/`, `.codex/`, `.omp/`, `journals/`, plus `eslint.guards.config.js` and 6 root `*.png`. Root `*.har`: none are tracked on origin/main (the four `browser-*.har` in the lead's working tree are untracked local files).

| Class | Files | Where |
|---|---|---|
| remove | 896 | `.agents/` 823, `scripts/archive` 24, `scripts/prod-check` 13, `scripts/formal` 8, `scripts/data` 5, `.codex` 6, `journals` 4, `.omp` 3, root png 6, `link-check.yml` 1, `merge-gate.sh` 1, `post-merge.sh` 1, `eslint.guards.config.js` 1 |
| keep-deploy | 5 | `.claude/skills/replit-deploy/SKILL.md`, `scripts/publish-build.sh`, `scripts/deployment/trim-publish-image.mjs`, `scripts/migrate.ts`, `scripts/db-backup.ts` |
| product | 15 | 4 issue templates, PR template, `awesome-bot-allowlist.txt`, `run-digest-dispatch.ts`, `export-openapi-yaml.ts`, `generate-design-system-artifact.mjs`, `design-system/accent-contrast.mjs`, `build-category-glyph-font.mjs`, `brand/` (4) |
| unsure | 18 | `.claude/skills/verify/` 12, `prod-link-scan.ts`, `lib/fetch429.{mjs,d.mts}`, `build-static.ts`, `export-awesome-markdown.ts`, `scripts/README.md` |
| unclassified | 0 | checked by script: every tracked path in the requested trees matched exactly one rule |

Not in the requested trees but connected (section 7): server-side `qa-cleanup.ts`, `.replit` `[postMerge]`, root `skills-lock.json`, `.mcp.json(.lock)`, `.claude_settings.json`.

Evidence run against a scratch export of origin/main (symlinked node_modules from the older local checkout, so versions are approximate):
```
node_modules/.bin/eslint -c eslint.guards.config.js --no-config-lookup client/src server shared   -> exit 0 (2.8 s)
node_modules/.bin/tsc --noEmit -p tsconfig.json  (with "scripts/prod-check/**/*" removed from include) -> exit 0 (10 s)
```
I did not run the full `npm run build` (vite + ssr + esbuild) or any browser/network check.

## 1. Part A: what stays

### keep-deploy (5)
| Path | Why | Referenced by |
|---|---|---|
| `.claude/skills/replit-deploy/SKILL.md` | the deploy procedure incl. pre-publish schema diff (lines 104-111) | `CLAUDE.md:89`, `replit.md:60,81`, `docs/DEPLOYMENT.md:98`, `scripts/publish-build.sh:14` |
| `scripts/publish-build.sh` | `.replit:[deployment] build = ["bash","scripts/publish-build.sh"]`; refuses non-main trees, runs `npm run build`, trims image | `.replit`, replit-deploy SKILL:15,20,135 |
| `scripts/deployment/trim-publish-image.mjs` | called by `publish-build.sh:66` | publish-build.sh |
| `scripts/migrate.ts` | standalone Drizzle migrator, `docs/DATABASE.md:618,632` | docs |
| `scripts/db-backup.ts` | `package.json db:backup`, `docs/DATABASE-BACKUP.md`; kept pending owner decision on #281 | package.json:13 |

### product (15)
| Path | What it is | Evidence it is used |
|---|---|---|
| `.github/ISSUE_TEMPLATE/{admin_issue,bug_report,config,feature_request}.yml` (4), `.github/PULL_REQUEST_TEMPLATE.md` | GitHub issue forms and PR checklist (checklist mentions `npx tsc --noEmit`, no harness) | repo community files |
| `scripts/awesome-bot-allowlist.txt` | the dead-link policy allowlist the app reads at runtime | `server/validation/exportLinkGate.ts:33`, `Dockerfile:77`, `server/github/syncService.ts:1186`, `docs/GITHUB-SYNC-DEEP-DIVE.md:248,260`. NOT removable with the workflow |
| `scripts/run-digest-dispatch.ts` | one-shot digest dispatch, imports `server/services/digestService` | `package.json:20 digest:dispatch` |
| `scripts/export-openapi-yaml.ts` | regenerates `docs/api/openapi.yaml` | `docs/CODE-MAP.md:186` |
| `scripts/generate-design-system-artifact.mjs`, `scripts/design-system/accent-contrast.mjs` | design-system token/doc generator | `package.json:19`, `artifacts/awesome-video-design-system/src/consumer.ts:13` |
| `scripts/build-category-glyph-font.mjs` | generates the category glyph fonts and CSS the client ships (its `--check` flag is drift-gate style but the generator is product) | `client/src/styles/category-glyph-faces.css:1`, `client/src/lib/category-glyph.ts:7` |
| `scripts/brand/build-brand-assets.mjs` + 3 vendored fonts | brand kit generator | `brand/README.md:7`, `client/src/lib/brand-mark.ts:14` |

### unsure (18), with recommendation
| Path | Reason | Recommendation |
|---|---|---|
| `.claude/skills/verify/**` (12: SKILL, 8 under `features/`, 3 under `references/`) | project verify recipe (how to drive the app at 3 widths); not self-heal/guard code. BUT `references/drive-recipe.md` (13 lines), `regression-watchlist.md` (41), `visual-checklist.md` (22) cite `.agents/memory/*.md` 76 times, which this plan deletes | keep; strip the `(.agents/memory/...)` parentheticals in the same change (sed `s/ *(\`\.agents\/memory\/[^)]*)//`), or keep `.agents/memory` out of the deletion |
| `scripts/prod-link-scan.ts` + `scripts/lib/fetch429.mjs` + `fetch429.d.mts` | manual, read-only production link sweep documented as an admin runbook (`docs/ADMIN-GUIDE.md:263`); `fetch429` is only used by it and by `scripts/archive/.../run3-cleanup-prod.ts` | keep (documented admin tool). If the owner counts it as "link-check", remove all three plus `docs/ADMIN-GUIDE.md:262-266` (`CHANGELOG.md:407` is history, no edit) |
| `scripts/build-static.ts` | imports `../server/awesome-video-parser`, which does not exist (only `awesome-video-parser-clean.ts`), so it cannot run; zero callers; mentioned in `docs/CODE-MAP.md:183`, `CHANGELOG.md:524` | dead code, remove, plus delete `docs/CODE-MAP.md:183` row |
| `scripts/export-awesome-markdown.ts` | header says it feeds `scripts/check-awesome-bot.sh`, which does not exist; zero references anywhere | dead code, remove |
| `scripts/README.md` | says "no validation scripts, test suites or drift gates" | keep; it stays true after the removals (line 2 mentions `deployment/` only) |

## 2. Part B: remove, with every reference

Per-item. "Breaks?" = would deleting the item alone break the referrer.

### 2.1 `.github/workflows/link-check.yml`
Nightly awesome_bot over production URLs, plus a PR job on changed Markdown. Class: remove.
| Reference | Breaks? |
|---|---|
| `README.md:164` "**CI.** `.github/workflows/link-check.yml` runs ..." | no break, stale text: delete the bullet |
| `.github/workflows/link-check.yml:63,117` reads `scripts/awesome-bot-allowlist.txt` | goes with the file; the allowlist stays (product) |
Leaves `.github/` with only templates; the `workflows/` directory disappears.

### 2.2 `scripts/merge-gate.sh`
tsc + build + eslint-regression gate on the merged tree. Class: remove.
| Reference | Breaks? |
|---|---|
| `.claude/skills/replit-deploy/SKILL.md:86` "Gate every PR with main's copy of the gate ..." | yes (instructs running a missing script) |
| `CLAUDE.md:76` ("the merge gate" runs the build), `:80` (table row), `:85` ("run main's copy of the merge gate") | stale text |
| `AGENTS.md:76`, `:80` | stale text |
| `eslint.guards.config.js:7` comment | goes with the file, or edit if the file stays |
| `scripts/merge-gate.sh:3,83` | self |

### 2.3 `scripts/post-merge.sh`
`npm install` then `npm run db:push`, run by Replit after a task merge. Class: remove, with a behaviour note.
| Reference | Breaks? |
|---|---|
| `.replit:87-89` `[postMerge] path = "scripts/post-merge.sh" timeoutMs = 90000` | yes: Replit's post-merge hook would point at a missing file. Delete the block with the script |
Behaviour change: Replit task merges no longer auto-run `npm install` and `db:push` on the dev workspace. `replit-deploy` already runs both when the diff needs them (SKILL step 3, lines 90-101), so deploys are unaffected; ad-hoc Replit agent merges lose the auto-sync.

### 2.4 `scripts/prod-check/**` (13 files)
Tiered read-only (T0/T1) and write (T2) production checker: `index.ts`, `registry.ts`, `report.ts`, `checks/{tier0,tier1-admin-ui,tier1-api,tier1-browser,tier2,tier3}.ts`, `lib/{audit-actor,browser,http,sitemap}.ts`.
| Reference | Breaks? |
|---|---|
| `tsconfig.json:2` `include` lists `"scripts/prod-check/**/*"` | no failure (a glob that matches nothing is fine; tsc exit 0 verified on a scratch export), but delete it |
| `.claude/skills/replit-deploy/SKILL.md:199` (run `npx tsx scripts/prod-check/index.ts --tier 0,1`, "Tier 0/1 failure is a deploy FAIL"), `:219` (report bullet) | yes: the deploy procedure's last step calls it |
| `CLAUDE.md:85` ("final step runs the read-only prod-check runner") | stale text |
| `replit.md:162` (the owner exception that permits `scripts/prod-check`) | stale text |
| `docs/ANALYTICS.md:597` ("the prod-check harness sets the header ...") | stale text; the `qa` traffic class itself stays (section 6) |
| `server/routes/domains/qa-cleanup.ts` (only consumer of its T2 cleanup, see section 6 and 7) | no break, orphaned |
| `scripts/prod-check/lib/http.ts:6` `AUDIT_RUN_HEADER` `x-audit-run: prod-check` | self; the server reads the header at `server/index.ts:563` (stays) |

### 2.5 `scripts/formal/**` (8 files)
TLA+ model check for bookmark toggle (7 files) and a count-parity checker (`catalog-counts/check-count-parity.ts`, whose `check.sh` is not even tracked). Class: remove (model-check harness; the repo's own `replit.md:162` says no validation tooling). No reference from product code, docs or package.json (grep over origin/main excluding reports/audit). Note the lead's local tree has untracked `scripts/formal/public-cache/`, `.claude/skills/public-cache-freshness/`, `.agents/skills/public-cache-freshness/` (not on origin/main): same family, will need the same decision locally.

### 2.6 `scripts/archive/**` (24), `scripts/data/*.json` (5), `journals/*.json` (4)
One-off production data-fix scripts from the "admin password era" (run3/run22-26, task242/287/290, r6) and design-system launch helpers, with their plans/receipts. Class: remove.
| Reference | Breaks? |
|---|---|
| `eslint.config.js:117` ignores `scripts/archive/**` | harmless leftover |
| `tsconfig.eslint.json` excludes `scripts/archive` | harmless leftover |
| `scripts/archive/*/dedup-trailing-slash-prod.ts:5-43` read `scripts/data/*.json`; `r6-data-fixes.ts:31` writes `journals/` | internal to the removed set |
| `scripts/lib/fetch429.mjs` imported by `archive/.../run3-cleanup-prod.ts:29` | fetch429 stays (prod-link-scan uses it) |
| `docs/audit-578/verify/J04.md:13`, `J06.md:11,31,37`, `docs/parity/...` | historical evidence docs, text only |
| `awesome-list-site-ds/REPLIT-REMEDIATION-PROMPT.md:41` | historical prompt text |
Caution: `scripts/data/dedup-trailing-slash-prod-receipt.json` and `journals/r6-data-fixes-prod-*.json` are receipts of production writes. They remain in git history after `git rm`; copy them out first if the owner wants them as a ledger.

### 2.7 `.agents/**` (823 files)
Replit/agent skill packs and agent memory dumps. Not read by any product code. Class: remove, in three groups:
- `.agents/memory/` 218 files (+ `MEMORY.md`): agent memory dump (sample: `zod-json-wire-vs-memory.md`, `dev-server-no-watch.md`, `clerk-auth-migration.md`; lessons notes, front-mattered). References: only `.claude/skills/verify/references/*` (76 cites, section 1 unsure row) and `scripts/awesome-bot-allowlist.txt:10` (a comment naming `.agents/memory/link-scan-false-positives.md`; edit that one comment line).
- `.agents/skills/` 604 files in 57 dirs (table below) and `.agents/agent_assets_metadata.toml` (1; Replit asset index pointing at `screenshots/production/INDEX.md`).
- Duplicates of tracked `.claude` skills: `.agents/skills/replit-deploy/SKILL.md` differs from `.claude/skills/replit-deploy/SKILL.md` in 135 diff lines (stale copy; the `.claude` one is canonical) and `.agents/skills/verify/**` (11) duplicates `.claude/skills/verify`.
Other references to `.agents`: `eslint.config.js` ignores `.agents/**`, `.gitignore`/`.dockerignore`/`.prettierignore` entries (harmless), `CHANGELOG.md:196` (history), `.github/workflows/link-check.yml:106` (goes). No `package.json`, `.replit`, `vite.config`, `tsconfig`, or workflow reference.

`.agents/skills/*` per directory (file count, what it is):

| Group | Directories (files) | What |
|---|---|---|
| Validation/audit harness skills (15 dirs, 74 files) | audit-website (5), create-validation-plan (14), e2e-testing (1), e2e-validate (25), full-functional-audit (3), functional-validation (5), gate-validation-discipline (1), ios-validation-gate (1), no-mocking-validation-gates (1), playwright-skill (5), production-readiness-audit (1), retrospective-validation (5), skill-stocktake (1), transform-validation-prompt (2), visual-inspection (4) | generic validation-gate / audit / Playwright skills; contradict the repo's "no validation tooling" rule (`replit.md:162`) |
| Project-specific (5 dirs, 20 files) | awesome-list (1, awesome-list ops skill), awesome-list-site (2, generated "conventions" skill + `agents/openai.yaml`), awesome-video-site-audit (5, site audit playbook; `references/harness.md` is "Verification Harness — Exact Commands" with Playwright), replit-deploy (1, stale duplicate), verify (11, duplicate of `.claude`) | |
| Third-party skill packs (37 dirs, 510 files) | agent-browser (11), agent-tools (5), beautiful-mermaid (4), better-auth-best-practices (1), blog-post (1), blog-post-writer (3), blog-writing-guide (1), brainstorming (1), browser-use (1), content-research-writer (1), copywriting (15), create-plans (32), design-exploration (4), find-skills (1), frontend-design (2), humanize-blog-post (4), next-best-practices (20), pdf (12), podcast-blog-post-creator (1), pptx (56), problem-solving (8), project-guidelines-example (1), python-ocr-expertise (9), seo-audit (2), seo-geo-extracted (19), sequential-thinking (14), skill-creator (41), supabase-postgres-best-practices (36), tailwind-v4-shadcn (12), technical-content-creator (12), testing-cc-plugins-python-sdk (1), ui-ux-pro-max (27), vercel-composition-patterns (10), vercel-react-best-practices (59), vercel-react-native-skills (38), web-design-guidelines (1), working-with-cc (44) | installed marketplace skills (mostly not this project's stack: Next.js, React Native, Supabase, pptx, pdf, blogging). Root `skills-lock.json` is the lockfile for them |

### 2.8 `.codex/**` (6), `.omp/**` (3)
Agent-runner configuration, not product. `.codex`: `config.toml` (MCP baseline: github, context7, exa, memory, playwright, sequential-thinking), `AGENTS.md` ("ECC for Codex CLI"), `agents/{docs-researcher,explorer,reviewer}.toml`, `prompts/verify-ds.md` (calls `~/.agents/skills/awesome-ds-verify`, which is outside the repo). `.omp`: `config.yml` (model roles), `config.yml.lock`, `mcp.json` (replit MCP). References: `.dockerignore:100` (`.codex/`), nothing else. Class: remove.
WARNING: the lead's working tree has uncommitted edits to `.codex/config.toml` and `.omp/config.yml` (git status ` M`). Deleting these on a branch from origin/main and then pulling into that tree will conflict, or the edits will be lost. Do the removal in a clean worktree and tell the owner that the two modified files hold local-only changes.

### 2.9 Root `*.png` (6)
`http-1440-unchecked.png`, `limits-1440.png`, `rs-1440-home.png`, `rs14-blocked-1440.png`, `rs15-reset-1440.png`, `rs16-failure-1440.png`. Zero references anywhere on origin/main (git grep by file name, excluding reports/audit). Class: remove (stray screenshots).

## 3. `eslint.guards.config.js` and `npm run lint:guards`

Wiring: `package.json:8` build runs `tsc --noEmit && npm run lint:guards && vite build ...`; `package.json:15` `lint:guards` = `eslint -c eslint.guards.config.js --no-config-lookup client/src server shared`; `eslint.config.js:7` imports `editorRules`, `:103-104` spreads it. Current state: passes (exit 0, 2.8 s on origin/main).

What the rules are:
| Rule (file lines) | Guards | Verdict |
|---|---|---|
| `guardSelectors[0]`,`[1]` (lines 23-37): `.reduce` / `for-of +=` over `subcategories` / `subSubcategories` | re-summing the catalog tree. Real product invariant: nav counts come from `totalResourceCount` and `shared/catalog-counts.ts`. Born from shipped count bugs (project memory: Advanced explorer showed 1127 vs 1949, `+1949%`) | product correctness |
| `guardSelectors[2]` (lines 38-41): string literal `Table of contents / Anti-features / External Links` | non-category README sections leaking into counts; use `isRealCategory()` | product correctness |
| `ratchetSelectors` (lines 52-65): hand-rolled Retry button; `min-h` below 44px without `max-lg:min-h-11` | UI policy ratchets. Only `eslint.config.js` runs them (`editorRules`); the file's own header (lines 4-7) says they exist so `merge-gate.sh` can fail a change that adds one; 25 legacy hits remain (`CLAUDE.md:78`) | merge-gate-only |

Recommendation (single option, no build impact beyond removal of ~3 s):
1. Drop `lint:guards` from `package.json:8` (`&& npm run lint:guards`) and delete the script at `:15`. `tsc --noEmit` stays in build.
2. Move the three `guardSelectors` (lines 17-42 of the file: constants `SUBTREE`, `COUNTS_OWNER`, `subtreeCount` and the `guardSelectors` array) verbatim into `eslint.config.js` as one `no-restricted-syntax` block for `client/src/**/*.{ts,tsx}`, `server/**/*.ts`, `shared/**/*.ts`, `ignores: ["shared/catalog-counts.ts"]`, replacing `...editorRules` at `eslint.config.js:104` and the import at `:7`. Keep it as a single merged selector list (flat config keeps only the last `no-restricted-syntax` per file: `repo-guards-and-ratchets` memory).
3. Delete the two `ratchetSelectors` and the `RETRY_OWNERS` / `BUTTON` / `RETRY_LABEL` / `SUB_44` constants: with `merge-gate.sh` gone nothing enforces them, and in the editor they would turn 25 legacy files red.
4. `git rm eslint.guards.config.js` (its `standalone`/plugin-registration block exists only for `--no-config-lookup` runs).
If the owner wants no guards at all, skip step 2; the cost is that the count-re-sum bug class is no longer caught by lint. Risk of step 2: the selectors then only run via `npx eslint <touched>` (CLAUDE.md gate), not on publish.

## 4. Server/shared leftovers (grep of `server/ shared/ client/src`)
Terms: `ops/signals`, `opsSignals`, `OPS_CRON`, `self-heal`, `selfHeal`, `prod-check`, `prodCheck`, `merge-gate`, `ops-watch`, `watchdog`, `run-due-jobs`, `audit-actor`, `x-audit-run`.

| Hit | Class | Reason |
|---|---|---|
| `server/jobs/orphanJobWatchdog.ts` (whole file), `server/routes.ts:438-443`, `server/db/index.ts:37`, `server/ai/researchService.ts:412,1963`, `server/index.ts:762` | product | job orphan sweep tied to issue #284 (B16: retry once on 3 s connect timeout). Keep |
| `server/ops/{bootState,heavyWork,operationalTelemetry,processHandlers,requestContext,trafficFlush}.ts` | product | request context, boot state, traffic counters (`traffic_hourly`), process handlers; consumed by `server/db`, `health.ts`, `index.ts`, link-health and backup services. Not an ops-watch/self-heal harness |
| `server/jobs/{backupScheduler,contactRetentionScheduler,digestScheduler,linkHealthScheduler}.ts` | product | in-process schedulers for product features (digest dispatch, link-health scans, retention, backups). Not external crons or monitors. Owner decision needed only if "no crons" is meant to include them |
| `server/ops/operationalTelemetry.ts:213-227` and `server/index.ts:563` `clientClass(ua, x-audit-run)` | product | classifies traffic as human/bot/qa; `X-Audit-Run` header and `awesome-audit` UA map to `qa`. Stays (any browser audit lane can still set it) |
| `server/routes/domains/qa-cleanup.ts` (251 lines), `server/routes.ts:71,343` | harness | exists solely for prod-check T2 (`scripts/prod-check/checks/tier2.ts:72,254`, `lib/browser.ts:21`); deletes `[QA-...]`-titled rows. Not caught by the finish-line grep. Remove with its import and call. `QA_CLEANUP_USER_IDS` (`.replit:115`) is also read by `server/routes/domains/admin-usage.ts:10,69` as a usage filter, so keep that env var |
| `server/repositories/ResourceRepository.ts:955` "Self-heal: resync the sequence ..." and `client/src/pages/GuestBookmarks.tsx:69` "Self-healing: a 404 ..." | product | comments describing real runtime behaviour (sequence resync after an id collision; pruning dead guest bookmarks). They do not match the finish-line grep (case-sensitive `self-?heal`); a case-insensitive grep finds exactly these two extra lines. Leave |
| `ops/signals`, `opsSignals`, `OPS_CRON`, `run-due-jobs` | none | zero matches in server/, shared/, client/src, `.replit`, `Dockerfile`, `package.json` |
| `audit-actor` | harness | only `scripts/prod-check/lib/audit-actor.ts` (goes with prod-check) |

## 5. Finish-line grep
Command (run against origin/main, as given):
`git grep -nE "self-?heal|prod-check|merge-gate|ops-watch|ops/signals" origin/main -- . ':!node_modules' ':!reports' ':!audit'`
Result: 20 hits in 12 files. Accounting:

| File | Lines | Hits | Resolution |
|---|---|---|---|
| `scripts/prod-check/lib/http.ts` | 5, 6, 87 | 3 | gone with `git rm scripts/prod-check` |
| `scripts/prod-check/index.ts` | 19, 67 | 2 | gone |
| `scripts/prod-check/checks/tier2.ts` | 55, 197 | 2 | gone |
| `scripts/prod-check/report.ts` | 56 | 1 | gone |
| `scripts/merge-gate.sh` | 3, 83 | 2 | gone |
| `eslint.guards.config.js` | 7 | 1 | gone with the file (or edit the comment if the file is kept) |
| `.claude/skills/replit-deploy/SKILL.md` | 86, 199, 219 | 3 | EDIT (section 8, edits 5a-5c) |
| `CLAUDE.md` | 80, 85 | 2 | EDIT |
| `AGENTS.md` | 80 | 1 | EDIT |
| `tsconfig.json` | 2 | 1 | EDIT |
| `replit.md` | 162 | 1 | EDIT |
| `docs/ANALYTICS.md` | 597 | 1 | EDIT |

After the deletions and edits the grep returns 0 hits. Not covered by this grep (excluded by the lead's pathspec): `reports/` and `audit/` together have 85 matching lines in 20 files (16 files in `reports/prod-ops-2026-11-06`, 3 in `reports/prod-audit-2026-10-26`, 1 `audit/ledger.md`); those are historical reports and stay as records unless the owner wants the finish-line grep to include them. `CLAUDE.md:76`, `AGENTS.md:76` ("... and the merge gate both run") say "merge gate" with a space, so the hyphenated regex does not catch them; they still need the edit.

## 6. `.github/` inventory
| Path | What it does | Class |
|---|---|---|
| `workflows/link-check.yml` | awesome_bot nightly over prod URLs (report + artifact only) and on PRs that add Markdown links; also runs for `link-health` branch PRs | remove |
| `ISSUE_TEMPLATE/bug_report.yml`, `feature_request.yml`, `admin_issue.yml`, `config.yml` | GitHub issue forms | product |
| `PULL_REQUEST_TEMPLATE.md` | PR description checklist | product |

## 7. Connected items outside the requested trees (FYI, not counted above)
- `skills-lock.json` (root): lockfile for the `.agents/skills` packs. Remove with `.agents`.
- `.mcp.json`, `.mcp.json.lock`, `.claude_settings.json` (root): agent MCP/permission config (claude-flow/ruflo MCP, sandbox allow list). Only `.dockerignore:55,62` mention them. Agent tooling, not product; owner call.
- `.dockerignore:96,100` (`.claude/`, `.codex/`), `.gitignore:95-96` (`.claude/*`, `!.claude/skills/`), `eslint.config.js:114,117` ignores (`.agents/**`, `scripts/archive/**`): harmless leftovers, optional tidy.
- `.replit:115` `QA_CLEANUP_USER_IDS`: keep (read by admin-usage).
- `reports/` (10191 tracked files), `docs/parity/` (2541), `docs/audit*`: evidence trees, outside the brief.

## 8. `package.json` scripts (14)
| Script | Class | Note |
|---|---|---|
| `dev`, `start` | product | |
| `build` | keep-deploy | edit `package.json:8`: drop `&& npm run lint:guards` (section 3) |
| `check` (`tsc`), `type-check` (`tsc --noEmit`) | product | typecheck |
| `db:push` | keep-deploy | schema push; used by replit-deploy |
| `db:studio` | product | dev tool |
| `db:backup` | keep-deploy | pending #281 |
| `lint` (`eslint .`) | product | fails on ~4.4k pre-existing errors by repo note; leave |
| `lint:guards` | remove | section 3 (delete `package.json:15`) |
| `format`, `format:check` | product | prettier |
| `generate:design-system-artifact` | product | |
| `digest:dispatch` | product | |

## 9. Ordered `git rm -r` list (paths only)
Run from a clean worktree off origin/main, not the lead's dirty tree.
```
git rm -r .github/workflows/link-check.yml
git rm -r scripts/merge-gate.sh scripts/post-merge.sh
git rm -r scripts/prod-check scripts/formal scripts/archive scripts/data
git rm -r journals
git rm -r server/routes/domains/qa-cleanup.ts
git rm -r eslint.guards.config.js
git rm -r .codex .omp
git rm -r .agents skills-lock.json
git rm -r http-1440-unchecked.png limits-1440.png rs-1440-home.png rs14-blocked-1440.png rs15-reset-1440.png rs16-failure-1440.png
```
Optional, if the owner agrees (section 1 unsure rows and section 7): `scripts/build-static.ts scripts/export-awesome-markdown.ts` (dead code); `scripts/prod-link-scan.ts scripts/lib` (only with the ADMIN-GUIDE edit); `.mcp.json .mcp.json.lock .claude_settings.json`.
Order matters only for review: delete script consumers (prod-check, merge-gate) in the same commit as the `SKILL.md`/`CLAUDE.md`/`.replit`/`tsconfig.json` edits below.

## 10. Text edits required (file:line -> change)
1. `package.json:8` remove `&& npm run lint:guards`; `package.json:15` delete the `lint:guards` line (line 16 follows, so no comma fix).
2. `eslint.config.js:7` replace the `editorRules` import with the inlined guard selectors from section 3; `:103-104` replace the comment and `...editorRules` with the inlined block. Optionally drop `.agents/**` (:114) and `scripts/archive/**` (:117) from `ignores`.
3. `tsconfig.json:2` remove `, "scripts/prod-check/**/*"` from `include`. `tsconfig.eslint.json` (line 8 `"scripts/**/*.ts"`, exclude `scripts/archive`): optional tidy.
4. `.replit:87-89` delete the `[postMerge]` block (3 lines plus its blank separator).
5. `.claude/skills/replit-deploy/SKILL.md`:
   - 5a. line 86: delete the first sentence ("Gate every PR with main's copy of the gate ... `<branch>`.") and keep "When `main` is checked out in another worktree, `gh pr merge` fails; merge with `gh api ...`".
   - 5b. line 199: delete the paragraph that runs `npx tsx scripts/prod-check/index.ts --tier 0,1` (and "the runner is on main since #297").
   - 5c. line 219: delete the bullet `- prod-check --tier 0,1: summary (Tier 0/1 failure = FAIL)`.
6. `CLAUDE.md:76` and `AGENTS.md:76`: "which `scripts/publish-build.sh` and the merge gate both run" -> "which `scripts/publish-build.sh` runs". `CLAUDE.md:80` / `AGENTS.md:80`: delete the row "A changed file never gains ESLint errors ... merge-gate.sh". `CLAUDE.md:68` / `AGENTS.md:68`: change "(it runs `tsc --noEmit` and `npm run lint:guards` before bundling)" to "(it runs `tsc --noEmit` before bundling)". `CLAUDE.md:77` / `AGENTS.md:77`: drop "and `npm run lint:gu...`" from the Enforced-by cell (now `tsc` plus the `eslint` count guard). `CLAUDE.md:78-79` / `AGENTS.md:78-79`: delete the Retry and 44px rows (ratchets removed). `CLAUDE.md:85`: delete the paragraph "Before merging, run main's copy of the merge gate ... `--tier 0,1`." or rewrite to "Deploys go through the `replit-deploy` skill, whose pre-publish checks (schema diff, running jobs, one backup per deploy) must pass before `publish_app`."
7. `replit.md:162`: remove the sentence "with one exception: the owner approved on 2026-11-06 a single read-only production checker, `scripts/prod-check` (PLAN decision 1). It only reads (GET) and writes nothing to production." (leave the rest of the policy paragraph).
8. `docs/ANALYTICS.md:597`: "the prod-check harness sets the header on its HTTP client and browser contexts, and agent-browser runs should send it too" -> "agent-browser runs should send it (`agent-browser set headers '{"X-Audit-Run":"<lane>"}'`)".
9. `README.md:164`: delete the "**CI.**" bullet.
10. `server/routes.ts:71` delete the `registerQaCleanupRoutes` import; `server/routes.ts:343` delete the call.
11. `scripts/awesome-bot-allowlist.txt:10`: comment cites `.agents/memory/link-scan-false-positives.md`; reword to cite the docs only.
12. `.claude/skills/verify/references/{drive-recipe,regression-watchlist,visual-checklist}.md` (13 + 41 + 22 lines): strip the `(.agents/memory/...)` citations.
13. `docs/CODE-MAP.md:183` (only if `build-static.ts` is removed) delete the row.
14. Optional: `.dockerignore:96,100`, `.gitignore:95-96` leave as is.

## 11. Top risks for the lead
1. Dirty local tree: `.codex/config.toml` and `.omp/config.yml` are modified locally, and `.agents/skills/public-cache-freshness`, `.claude/skills/public-cache-freshness`, `scripts/formal/public-cache/` are untracked there. Delete from a clean worktree off origin/main.
2. `replit-deploy/SKILL.md:86,199,219` is a keep-deploy file that calls two removed items; skipping edit 5 leaves the deploy procedure running a missing script.
3. `.replit:87-89` `[postMerge]` must go in the same commit as `scripts/post-merge.sh`, and Replit task merges stop auto-running `npm install` and `db:push`.
4. `scripts/awesome-bot-allowlist.txt` must NOT be deleted with the workflow: `server/validation/exportLinkGate.ts:33`, `Dockerfile:77`, `server/github/syncService.ts:1186` read it.
5. `.agents/memory` removal dangles 76 citations in `.claude/skills/verify/references/*` (edit 12), and `server/routes/domains/qa-cleanup.ts` is harness code inside `server/` that the finish-line grep misses (edit 10).
