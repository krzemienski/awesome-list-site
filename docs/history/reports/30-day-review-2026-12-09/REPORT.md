# awesome.video: 30-day review, live verification and gap list (2026-11-09 to 2026-12-09)

Written 2026-12-09 by session 85721f70. Everything below was read from the repository, the session transcripts, and the live site at `https://awesome.video` (revision `8c214f53`). Production was read only (GET requests, signed-out browser); nothing was written to it.

Files in this folder:

| File | What it holds |
|---|---|
| `session-digest.md` | Owner messages over 30 days: timeline, correction classes with quotes, where agents got stuck, the 20 asks that never landed, catalog work |
| `retro-2026-11-04_12-04.md` | The 12-04 retro, moved here from gitignored `.local/` where it was invisible |
| `prod-check-server.tsv` | 31 live rows from curl, admin logs (GET), Amplitude: PR, claim, verdict, what was seen |
| `prod-check-browser.tsv` | 31 live rows driven in system Chrome at 1280 and 390, signed out |
| `content-history.md` | The awesome-list content itself: size, adds and removals, GitHub sync, quality |

## 1. State on 2026-12-09

| Anchor | Value |
|---|---|
| origin/main | `077998e2` (#530) |
| Live `/api/version` | `8c214f53` (#528). #529 and #530 are merged and **not deployed** |
| `/api/health/ready` | 200 |
| Open PRs | 0 |
| Catalog | 4,058 approved resources, 9 categories |
| In flight | ProofPunk run `20261209-021020-7a8c` (field-readout fixes), on local branches only: L2 resource single LCP (`1a5dca45`), L4 zero-result search (`4fce8ea0`), both merged on `pp/20261209-021020-7a8c/integration` (`7963907b`); L3 phone onward rail (`5e10ee81`) in verification; L1 cold TTFB building; L5 site_error not started |

## 2. What changed in 30 days

172 PRs merged (#350 to #530). By area: 93 client-only, 29 server-only, 15 client+server, 26 more mixing shared code, 9 docs/skills/scripts only. Week by week (detail and quotes in `session-digest.md` section 1):

| Week | PRs | What the owner drove | Main fixes |
|---|---|---|---|
| 11-09..11-15 | 76 | Zero known defects; remove the self-heal harness; 19-tab audit (LG-001..059) | Crawler bursts no longer 503 (#357, #388); DB pool and job scheduling (#361..#382); Related never empty (#364, #368); ~30 layout-shift fixes (#384..#426); harness removed (#381) |
| 11-16..11-22 | 56 | Cross-source trace; UI audit cycles; Insights rules; end-user fixes | 503 + Retry-After family (#430..#438); admin card and copy fixes (#439..#452); hook layer built (#453, #454) then removed (#474); drafts, filters, focus (#472..#488); analytics attribution (#491, #492); Visit in first viewport (#493) |
| 11-23..11-29 | 0 | "start fresh", "remove the permission hooks" | none; production 10 days behind main |
| 11-30..12-06 | 38 | Amplitude run; analytics team; fix rounds; resource LCP | Consent counter (#497); translator-safe DOM (#498); 410 page (#500, #508); URL shapes (#501, #518); blocked storage (#503..#514); package firewall (#506); LCP (#519); home categories (#520); server-ranked related (#521); title-first search (#522); zod out of the entry and resource chunks (#525, #528) |
| 12-07..12-09 | 2 | Field readout remediation; "stop asking"; remove all gates | Prod write guard removed (#529); zod off tag/category pages, dead hook deleted, take over silent runs (#530) |

The awesome list itself barely changed (`content-history.md`): approved went 4,063 → 4,058 (6 archived by link health, 1 approved). Only 23 rows were created in 30 days, 20 of them still pending. No researcher, enrichment or GitHub sync run happened.

## 3. Live verification of the 30 days of fixes

62 rows checked on production (31 server/log/analytics, 31 browser). Totals: **43 PASS, 9 FAIL, 10 not provable from outside** (they need a fault, a write or a sign-in).

Fixes that hold on the live site (selection): crawler-burst 503s are gone (31 503s in 7 days, all from the 12-04 DB stall, none capacity); resource LCP element is the server paragraph with no font preloads (#519); zod is off home and resource pages (#528); removed resources return a real 410 with its own title (#500, #508); plural and legacy URLs redirect (#501, #518, #475); consent banner is server-rendered and compact on phones, Escape dismissal holds (#468, #497, #512, #516); home links the four largest categories (#520); `/search` shows matching-category chips above title-first results (#522); browsing works with site storage blocked, and Decline does not throw (#503..#514); back/forward restore scroll (#370, #424); `/about` and `/submit` do not shift (#369, #371); tag pagination and offline Retry (#487, #488); unknown tags suggest the closest real tag (#526, client-side); 0 console errors on 14 pages.

## 4. Gap list

Every item names its evidence. "Field" items are owned by the ProofPunk run above until it ends.

| Id | Gap | Evidence | Kind |
|---|---|---|---|
| G01 | #529 and #530 merged but not live | `/api/version` = `8c214f53`, origin/main `077998e2` | deploy |
| G02 | Search filter chip shifts results on phones: first result moves 672 → 652 px, CLS 0.0072 + 0.0137 (#472 fixed this at 768/390 on 11-19; it is back at 390) | browser r10, `r10-*-390.png` | site bug |
| G03 | Search palette (Ctrl/Cmd+K): matching categories listed after the 15 resources for "encoding"; none for "hls", "ffmpeg" (on `/search` the chips are above results, which passes) | browser r09 | site bug or scope gap (#522 changed `/search`; decide whether the palette should match) |
| G04 | Contact dialog footer button cannot be reached by a pointer click at any viewport height | browser r21 (opened only with a DOM click) | site bug, needs re-check |
| G05 | `/og-image.png` reads the whole approved catalog to print a count (`server/routes/non-api.ts:597`); during the 12-04 DB stall it timed out 19 times and two per-resource OG images hung in a sample | server row 9b | site bug |
| G06 | Database connection drops recur: 12-04 stall 00:06–02:36Z, 57P01 on 12-05 and 12-08, ETIMEDOUT 12-07, six "Connection terminated" on 12-08; cause unknown (mitigated by 503 + retry) | server E-02 | reliability |
| G07 | Intermittent resource-page hangs: 6 of 40 got no response in 60 s at 06:08–06:25Z; resamples 20/20 and 10/10 OK (p75 TTFB 1.57 s in the bad sample, 0.28–0.78 s later). Possibly the checker's network. No Server-Timing exists to split app, queue and edge time | server row 16 | needs measurement (field item C20) |
| G08 | Plain `/sign-in` uses Clerk's prebuilt form with an empty `autocomplete` on the password field; the app form exists only behind `?form=custom` (#470) | server E-10, browser r20 | site bug, open since 11-17 |
| G09 | 56 requests to `/resource/null` and 14 to `/tag/video.j` in 7 days: some link builds a null id or truncates a slug | content-history logs | site bug, source unknown |
| G10 | Category pages' server shell (`#ssr-seo-hold`) stays ~3.97 s on the throttled phone profile, base and branch alike (bar 3.5 s); field p75 LCP 6–11 s on 34 landings | L2 lane verifier | performance (field Workstream 5) |
| G11 | Accessible names that do not start with the visible label: category-page tag chips ("#hdr" named "filter by tag hdr"), "+2 more", page-number links, sort combobox | browser r23 notes | a11y |
| G12 | Analytics gaps: web-vitals `page_type` and `page_not_found` go to GA4/Replit only, not Amplitude; `site_error.detail` unproven (2 events, both before #504); consent grants 26 of 1,366 banners (1.9%) so every Amplitude readout is a small consented sample | server 13b–13d, content-history | analytics |
| G13 | Old researcher jobs 108, 110, 115 show turnsUsed above maxTurns | server E-06 | data fix (prod write) |
| G14 | GitHub README for `krzemienski/awesome-video` lists 2,283 entries against 4,058 approved; last sync 2026-07-20; 38 of 49 sync jobs failed | content-history | content |
| G15 | Provider, format and skill level are "unknown" on all 4,058 resources; 27% have tags | content-history | content |
| G16 | 525 repo-name-style titles; "Mp" (185629) and "Dl" (185582) truncated; 36 duplicate-title groups (72 rows) | server E-05 | content |
| G17 | 20 pending submissions, oldest 23 days, 7 older than 14 days | content-history | content moderation |
| G18 | Link rot rising: 46 broken + 12 suspect (33 broken on 11-09) | content-history | content |
| G19 | Sign-up gives a usable account with no email verification (Clerk instance setting, LG-014) | digest N11 | owner setting |
| G20 | The 12-04 full functional audit graded 24 of 241 rows (8 of 28 batches); lanes B08–B28 (search, submit, member, admin, researcher, mobile) never ran, so those fixes are unproven live | `.local/audit/20261204T133210Z/state.json` | audit coverage |
| G21 | Field readout items still open: C20 TTFB, C21 LCP, C22 onward clicks, C23 zero-result search, C24 site_error; owner questions Q1–Q3 unanswered | ProofPunk run `20261209-021020-7a8c` | field run (in flight) |
| G22 | 30+ stale remote branches with no PR (`fix/469-*`, `fix/471-*` review branches from 11-18, `analytics/2-resource-next-step`, two `archive/*`) | `git for-each-ref` + `gh pr list` | hygiene |
| G23 | Dead `.ssr-h1` CSS in `server/seo-content.ts:174-177` once L2 ships | ProofPunk AM8 | cleanup |

## 5. What went wrong, and why it kept happening

Sources: `session-digest.md` sections 2–3, the 12-04 retro, and this session.

| Class | Owner messages | What agents did | Recurred after a written rule? |
|---|---|---|---|
| Stopping early, recapping, waiting | 33 | Ended turns on recaps and "next" lists; held FAILs for a 2 h window | Yes, after 4 rules |
| Branch, worktree, merge, deploy state muddled | 12 | Work on side branches and worktrees; merged code left undeployed ~10 days; main checkout on a feature branch | Yes |
| Skipping context and plan | 8 | Built before reading code and skills | Yes |
| Asking instead of acting; false "blocked" | 7 (61 questions asked) | 43% of the questions came from permission and privacy hooks, not real ambiguity | Yes |
| Gates and harnesses the owner banned | 4 (+3 earlier) | Hook-enforced checks built 11-17 after the 11-07 ban; a stash in this session re-registered the removed hook | Yes; only removal held |
| Duplicate sessions on one job | 6 | Same prompt in 2–6 sessions; old runs half-alive; agents asked which wins | Yes |
| Overclaiming done | 2 (10 measured) | 4 shipped regressions, 6 failed fixes, PASS without checking focus | Yes |
| Runs never finish | (structural) | All 6 earlier ProofPunk runs ended STOPPED, none DONE; the 12-04 audit stopped at 8 of 28 batches; results stayed in `.local/` | n/a |

Where this session itself got stuck: it asked the owner whether to take over a silent run instead of taking it; a `git stash` put the committed `settings.json` back and re-loaded the removed hook; it started a check-in cron that a new owner rule banned an hour later; plugin hooks (megapowers, ak-engineer) blocked a commit, a merge and two cleanups; a `git fetch` hung a push for 2 minutes; zsh word-splitting and BSD `sed` broke two one-liners. Fixed here: the take-over rule (#530), the hook script deleted (#530), the gate plugins disabled for this project (`.claude/settings.local.json`), and a memory note for each.

The pattern under all of it: rules written as prose were ignored, while removals held. Work was spread over many sessions, runs, worktrees and gitignored folders, so no single place said what was open, and each new session restarted instead of finishing.

## 6. The harness to build (no gates, no crons, no hooks)

The owner has ruled out hooks, confirmation prompts, CI monitors and cron check-ins. The harness is therefore made of files and one procedure, not enforcement:

1. **One tracked ledger.** `docs/state/LEDGER.md` on `main` lists every open gap (this report's G-ids to start), one row each: id, gap, evidence, status (`open`, `fixing <branch>`, `merged <sha>`, `live <sha>`, `closed <reason>`), PR, last checked. It replaces scattered `.local/audit/*`, retro files and run folders as the place that says what is open. Every session reads it first and updates it in the same PR as the fix.
2. **Anchors first, every session.** The first lines a session prints: origin/main SHA, live `/api/version`, open PRs, the ledger's open count, and any live run in `.proofpunk/current`. A silent run (no output for 20 minutes) is taken over, not asked about.
3. **One gap, one PR, one release.** Fix a gap in a worktree from fresh origin/main, merge it, release it with `replit-deploy` right away, re-check that row on the live site, then mark it `live <sha>` in the ledger. No batching for a window.
4. **A live re-check list, run by an agent.** The 62 rows in `prod-check-server.tsv` and `prod-check-browser.tsv` become the standing re-check list in `.claude/skills/defect-loop/` (a reference file, not a script that decides pass or fail). After each release the affected rows are re-driven and their verdicts written back to the ledger.
5. **Finish before starting.** A new request first closes or hands off the open run and the open ledger rows it overlaps. Results go in tracked files under `docs/history/`, never only in `.local/`.

## 7. Next session

`docs/prompts/remediation-2026-12-09.md` is the prompt to run in a new session. It deploys main, builds the ledger and the re-check list, fixes G02–G18 and G20 in order of visitor impact, releases each fix, re-checks it live, and leaves the field items (G21) to the ProofPunk run unless that run has gone silent.
