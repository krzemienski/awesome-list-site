# Cycle 23 results

Started 2026-11-07T14:58Z. The live revision read `60e07dcf7b238c8acefd5a627aecd453bc1339c5` (== origin/main) at the start and again at 16:42:38Z, after the link lane finished.

**Verdict: this is not a clean sweep.** Cycle 23 found 9 open catalog defects (NEW-037..043, 045, 047), and 6 of the 2026-10-30 link "fixes" fail on production. The full inventory, journey and width sweep was not run.

## Coverage

| Surface | Denominator | Driven | PASS | FAIL | UNVERIFIED |
|---|---|---|---|---|---|
| Original findings BUG-001..010 (code) | 10 | 10 (c23-code2, lead read every screenshot) | 10 | 0 | 0 |
| Original findings BUG-011..050 (links) | 40 | 40 (curl in `links-curl.md`, plus a browser landing on each row by the lead in `links-browser.md`) | 34 | 6 | 0 |
| Sweep findings NEW-001..036 | 36 (NEW-012 withdrawn, still listed) | 0 | 0 | 0 | 36 |
| Inventory rows (`reports/prod-audit-2026-10-26/INVENTORY.md`) | 760 | 0 | 0 | 0 | 760 |
| HTTP contracts (live `/api/openapi.json`) | 202 | 202 | 36 | 0 | 166 (162 guest guard only, 4 writes not sent) |
| Viewports | 1440×900, 820×1180 touch, 390×844 touch | BUG-001..010 cells only | | | |
| Application console errors | n/a | not measured across a sweep | | | |

Contract denominator note: the goal names 196. The October inventory had 192 and the live spec has 202 (10 added, 0 removed). All 202 are kept.

## Link rows

Method, one row at a time, all in the isolated context `rem1029-links`:
1. Read the stored href from `/resource/<id>`.
2. Navigate to it in a real browser.
3. Screenshot the landing and read the screenshot.
4. Append the row to `links-browser.md`.

Evidence is under `.local/verify-evidence/rem1029/c23/links/`. Owner tabs 1 and 2 were never selected or navigated. The lead closed page 8 at 16:42Z.

- All 11 rows that curl answered with 403 (BUG-011, 015, 038 to 045, 050) render in a real browser. The 403s come from bot blocking, not dead links.
- VideoHelp (BUG-033, 034, 036) returned curl 200 at 14:59Z and again at 16:10Z, 71 minutes apart. All three land in the browser; the human-check interstitial cleared.
- BUG-045: the stored `publicaions` path is EBU's own live slug. The corrected `/publications/` path is a 404, so the stored URL stays.

### Defects found (proposed fixes; none applied, the owner PUTs them)

| NEW | BUG | Resource | Kind | Proposal |
|---|---|---|---|---|
| NEW-037 | 022 | 189190 | wrong destination | https://www.itu.int/wftp3/av-arch/jvet-site/bitstream_exchange/VVC/ |
| NEW-038 | 024 | 185146 | wrong destination | https://developer.kaltura.com/player |
| NEW-039 | 025 | 189072 | wrong destination | https://www.comcasttechnologysolutions.com/metrological/developer-resources |
| NEW-040 | 027 | 185901 | wrong destination | https://github.com/Multicorewareinc/x265/wiki |
| NEW-041 | 029 | 189116 | metadata | retitle "PoINT Archival Gateway — Tiering to Tape for On-Prem Object Storage" |
| NEW-042 | 030 | 185213 | wrong destination | https://sendbird.com/products/live-streaming |
| NEW-043 | 037 | 189556 | metadata | retitle "Xiph.org Documentation" (wiki.xiph.org has a TLS certificate error) |
| NEW-045 | 045 | 186049 | metadata | description: Alan Roberts' EBU HDTV colour-science handbook |
| NEW-047 | 048 | 184890 | wrong destination | https://www.haivision.com/products/srt-gateway/ |
| NEW-044 (low) | 041 | 185777 | staleness | ISO/IEC 23009-1:2019 has been withdrawn; the 2026 edition is at https://www.iso.org/standard/23009-1 |
| NEW-046 (low) | 046 | 189107 | staleness | URL 301-redirects to https://codecs.wiki/; the title names the old host |

Five of the six wrong-destination rows (022, 024, 025, 027, 030) were marked "PASS — replaced, read back, curl 200" on 2026-10-30. A curl 200 proved the replacement URL resolved, not that it was the right page. This class of error is prevented only by a browser landing compared against the title, and that check is now mandatory for every link row.

## Candidate findings from BUG-001..010 caveats (not yet numbered)

- BUG-006: the category invalid-sort chip sits below the fold at 1440 and has no `role=alert`, so it is weaker than the search-page equivalent.
- BUG-007: `home-kind-strip` and `home-stat-strip` carry `aria-label` without a role. Two tag groups are empty at 1440.
- BUG-010: no visible "Show hidden levels" breadcrumb disclosure was found at any page or width. The feature may have been removed, and this needs a code read.

## Blockers

1. The 9 open defects need owner production PUTs.
2. Subagent chrome-devtools connections time out. Only the lead's connection reaches the owner's Chrome, so sweeps are serialized through it.
3. `npm run test:unit`: the script does not exist (EXIT=1, removed in b4040bfe).
4. The shared main clone's working tree holds other sessions' uncommitted files.
5. Rows for paid production AI, owner Sign out and vendor dashboards need the owner.
