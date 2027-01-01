# Findings register — 20261118T2229Z

All rows are discovery inputs. `measured` is not `verified-prod`; `UNVERIFIED` requires the named browser/replay/source check. Severity is suspected user impact, not a completion claim.

| ID | Source | Evidence | Suspected surface | Severity | Status |
|---|---|---|---|---|---|
| FP-1 | R-FIRSTPARTY `/api/admin/traffic?days=28` | `lanes/R-FIRSTPARTY/traffic.json`; 12 populated UTC days, 253,387 documents, 102,697 human | Whole-product denominator | P2 | VERIFIED as analytics fact |
| FP-2 | Same, jq by `statusClass`/`class` | Same artifact; 225 human + 2 other-bot 5xx, concentrated in resource 95/subcategory 69/category 49 | Public document reliability | P1 | NEEDS TIME ATTRIBUTION: window predates current deploy; current health has 0 query errors since boot, final after-deploy window required |
| FP-3 | Same | Same artifact; 9,983 4xx, resource carries 7,467; collection rate is mostly QA | Crawler/404 handling | P3 | VERIFIED aggregate; not evidence of broken valid links |
| FP-4 | `/api/admin/usage` | `lanes/R-FIRSTPARTY/usage.json`; last four W44–W47: 15 logins, 18 sign-ups, 14 submissions; 464 test vs 15 real 28d logins | Member funnels/data quality | P3 | VERIFIED; segment test accounts before judging conversion |
| FP-5 | `/api/admin/operations/health` | `lanes/R-FIRSTPARTY/health.json`; ready, 0 query errors since boot 21:58:07Z, one instance only | Current operations | P3 | VERIFIED for that instance/time only |
| FP-6 | Homepage HTML / cached sessions | `lanes/R-FIRSTPARTY/findings.md` FP-4 | Umami custom-event dashboard | P3 | UNVERIFIED: tracker exists, no authenticated Umami dashboard; no account/settings change made |
| PH-1 | PostHog error tracking + `$exception` SQL | `lanes/R-POSTHOG/raw/queries.json` issue `01a1e8b8…`; one iOS Chrome user, `removeChild`, minified frame, replay linked in findings.md | `/category/community-events` | P2 | UNVERIFIED: pre-current-deploy; drive route/replay before calling a product bug |
| PH-2 | Same | Same artifact; synthetic `Script error.`, one Android user, no stack | `/resource/184763` | P3 | CLASSIFIED third-party/cross-origin noise candidate; not app-origin without contrary evidence |
| PH-3 | PostHog `$web_vitals` SQL | `lanes/R-POSTHOG/findings.md` PH-3; resource mobile LCP p75 2429/p95 5088 n=48, INP p95 591 n=60 | Mobile resource pages | P2 | MEASURED improvement candidate; lab/browser trace required |
| PH-4 | Same | Same file PH-4; home CLS p95 0.281 n=118 | Home | P3 | MEASURED tail; p75 0.047, not proof every home load fails |
| PH-5 | Same | Same file PH-5; sign-in CLS p75 0.273 n=6 | Sign-in | P3 | THIN SAMPLE; do not prioritize without more evidence |
| PH-6 | PostHog `query-funnel` | `raw/queries.json` funnels.discovery; 38→13→7 persons, largest step-2 drop 65.79% | Discovery/search → resource view | P2 | MEASURED improvement candidate; consent-biased sample |
| PH-7 | Same | Q1 161→34 (21.12%); many catalog value events absent | Activation | P3 | MEASURED with instrumentation caveat, not necessarily visitor failure |
| PH-8 | `$rageclick` + replay metadata | `findings.md` §4; 4 events/3 users, three pre-deploy replay links | Sign-up/About/resource controls | P3 | UNVERIFIED: replays not watched; dead-click capture is disabled |
| PH-9 | `read-data-schema` + project settings | `raw/queries.json` site_error/csp/dead_click | Telemetry coverage | P3 | VERIFIED absence in PostHog; site_error is Replit-only and dead clicks disabled, not zero-defect proof |
| PH-10 | PostHog web overview | `raw/queries.json`; 157 visitors/683 views/247 sessions vs first-party human volume | Analytics weighting | P3 | VERIFIED consent-biased subset; never use as all-site denominator |
| GH-1 | GitHub PR inventory + live version | `lanes/R-GITHUB/findings.md` §Merged PRs; 44 merges #423–#471; live SHA 3fffa03 | All recently changed behavior | P1 | NEEDS CURRENT BROWSER PROOF; merge/live SHA alone is not verification |
| GH-2 | Issue #77 + current qa-cleanup.ts | `lanes/R-GITHUB/findings.md` §77; source lines 34,86–104,165–250 | QA cleanup | P1 | OPEN: server list/delete enforced, but current list→backup→delete→404 proof is not run; residual non-deletable tables remain owner-gated |
| GH-3 | Open PR inventory | Same file §Open PRs; #469 has 4/18 unresolved and is not merged | DB outage/scroll/logging fixes | P1 | NOT LIVE: review/fix branch separately; never count as production remediation |
| GH-4 | GraphQL reviewThreads #409–#471 | `raw/unresolved-threads.json`; 86 unresolved, 61 on merged PRs | Review residue | P1 | OPEN: adjudicate against current source; bot claim is not automatically a live defect |
| GH-5 | High thread #415 | `server/github/syncService.ts` thread r4572893076 | Export heartbeat/browser verification | P1 | UNVERIFIED on current source; inspect and, if real, reproduce |
| GH-6 | High thread #433 | `.claude/skills/user-trace-remediation/SKILL.md` thread r4580893951 | Audit-owner safety docs | P1 | UNVERIFIED documentation/process issue, not evidence of visitor defect |
| GH-7 | Open issues | `raw/issues-open.json` | #281/#283/#302 | P2/P3 | PARKED by scope; no work unless a fix requires it |
| S-1 | R-SESSIONS session parser | `lanes/R-SESSIONS/findings.md`; 213 files/237 records since Nov 8; coverage gaps named | Past fixes/intent | P2 | MINED with explicit transcript gaps; claims require current proof |
| S-2 | Same + BUG_LEDGER | BUG_LEDGER has no LG ids; report has LG-001–050; later briefs LG-051–058 | Ledger of record | P2 | OPEN documentation reconciliation in T6 |
| S-3 | Session `2119ee83` + current version | Same findings; interrupted deploy-2 claim, current live 3fffa03 | Deploy continuity | P1 | CURRENT LIVE SHA VERIFIED; historical behavioral claims remain unverified |
| S-4 | Previous matrix L2-06 | `.local/audit/20261113T0041Z/matrix-L2.tsv`; post-filter shift 0.7092 at 768 in one observation | Mobile/tablet search filters | P2 | REPRODUCE in L2-06; old evidence is not current proof |
| S-5 | Previous matrix L5-12 | `.local/audit/20261113T0041Z/matrix-L5.tsv`; one journeys CLS 0.5851, repeats 0.0367-ish | Journeys loading | P3 | REPRODUCE in L5-12/L10 as applicable; outlier not confirmed bug |
| I-1 | R-INVENTORY git grep | `lanes/R-INVENTORY/residue-hits.txt`, `residue-by-file.txt`, findings.md; 1,767 hits reconciled | Self-healing/CI/harness residue | P2 | VERIFIED source classification: no runtime removal; historical docs and product resilience stay |
| I-2 | Current docs + package.json | `lanes/R-INVENTORY/findings.md` DOC-1–DOC-5 | Documentation authority | P3 | OPEN for final ak:docs update; no product code assigned to docs-only edits |
| B-1 | Lead baseline agent-browser | `lanes/BASELINE/home-1280.png`, snapshot/network; 4,058 resources, 9 categories, 99 subcategories, hydrated root, no 4xx/5xx | Home | P3 | BASELINE OBSERVATION ONLY; full cells still NOT_RUN |

## Prioritized next actions

1. Drive analytics-flagged PH-1, PH-3/PH-4, S-4/S-5 and all recently changed surfaces first, then complete every matrix cell on the pinned live SHA.
2. Adjudicate GH-4/GH-5 against current source; review open #469 separately. Do not merge stale branches merely because their intended fixes sound valuable.
3. Build improvement baselines from PH-3/PH-6 and first-party volume; do not ship a change for thin/unwatched samples.
4. Prove #77 with a current-run QA row at cleanup. Preserve append-only/unsupported residue explicitly rather than deleting other users' data.
5. Reconcile the bug ledger and impacted docs only after fixes/report evidence exist.
