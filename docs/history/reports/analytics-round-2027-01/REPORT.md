# Analytics round, January 2027

**State of 2027-01-02, after the last release.**

The request: map what is live, read the analytics, suggest 25 improvements without building them, and fix and ship 25 bugs.

**Evidence.** File names such as `phase2/READOUT.md` are relative to the run's evidence folder, which is kept on an [archive branch](https://github.com/krzemienski/awesome-list-site/tree/archive/analytics-round-2027-01-publish/docs/history/reports/analytics-round-2027-01/evidence) and not on `main`. Kept locally and not on the branch: some raw logs, `PROGRESS.md`, `phase1/A/threads.md`, `phase2/admin-*.json`, `phase4/PACKAGES.md`, `phase4/B/routes/`, `phase4/D/api403.md`, `phase5/after-670-webkit.txt`, `phase5/after-679-webkit.txt`, `phase5/reproof-7-3.txt`, `phase5/crawler-match-2.md` and `phase5/section7-dry-run.txt`. Where a figure has no file beside it, it comes from the file named at the top of its section. All times are UTC.

## 1. Outcome

**Bugs.** 58 found, each with a fix shipped, two of them partial (rows 49 and 59); 36 are confirmed on production, above the target of 25, and 22 are live with limited proof, counting the sign-out fix in release 31 (section 5). The 25 improvements in section 4 are proposals; none is built.

**Releases.** 31. The last, `3fab0bdb4`, went live on 2027-01-02 at 11:55:38 UTC. Every pull request of the round is merged and live.

**Speed and size.** No page's largest paint is slower than before the round beyond the spread between runs, and the first load is within its limits (section 2).

**Next.** The seven-day re-check is on 2027-01-10 (section 7). Rows 6 and 11 have one more check, the link scan due about 22:00 UTC on 2027-01-02; its result is not recorded here.

**For the owner to decide.** Issue #77 (QA rows that nothing can delete), and improvements 5, 13 and 22 in section 4, which need agreement on tag names, privacy wording and member data.

## 2. Live-state map

Source: `phase1/LIVE-STATE.md`, for production `68bf81287` on 2027-01-01 and 01-02, before this run's first release; the releases since are listed under the table. "Works" means seen on production in this run. "In the live commit" means the code is there, but nobody saw it behave.

| Area | State | Evidence |
|---|---|---|
| PRs #504 to #620 | 117: 113 live, #620 merged but not live then (docs only), 3 closed unmerged (#564, #592, #593), none open | `phase1/A/findings.md` |
| Publishing | Version `68bf81287`, ready 200; nothing with a runtime purpose was waiting | `phase1/B/findings.md` |
| Initial JavaScript (#525) | zod is still out, but the total is over budget again: 203,177 bytes gzip (ceiling 200,000) and 171,276 brotli (ceiling 168,000) | `phase1/B/findings.md` section 3 |
| Measurement (#504) | `page_type`, `reason` and `detail` are in live code; `page_type` seen on attempted events | `phase1/F/repro.md` |
| Resource next steps (#496, #521) | Works | `phase1/B/findings.md` |
| Home category links (#520) | Retired 2026-12-22 (`f257e4368`); home shows "Largest topics" instead | `phase1/A/findings.md` |
| Missing pages (#526, #537) | The 410 page works; the tag suggestion is in the live commit only | `phase1/B/findings.md` |
| Search (#522, #594, #607) | Works: title matches first, category links, phrases, Back | `phase1/B/findings.md` |
| Visitor parts of #608 to #612 | Works: contact buttons, tag names, chip removal, focus after Back | `phase1/B/findings.md` |
| #602 to #605, #613, #619, offline Retry | In the live commit only | `phase1/B/findings.md` |
| #606, #615 to #618, admin parts of #594, #608, #612, #614 | In the live commit only; they need an admin sign-in | `phase1/B/findings.md` |
| Other PRs | In the live commit only | `phase1/A/findings.md` |
| Never merged | `integration-r4` (`chunk_reload_recovered`, `server_ms`, `non_resource_matches`), the phone rail, the related-pool speed-up | `phase1/A/findings.md` |
| Open issues | #77 owner decision; #281 partly done; #283 parked; #302 mostly done | `phase1/A/findings.md` |
| Sitemap and crawler pages | 39 of 39 sampled addresses good; 14 routes and 3 resources match after the app loads | `phase1/D/findings.md`, `phase1/C/findings.md` |
| Logs | Kept 7 days; 50 database timeouts of 10 to 22 s, all in background work | `phase1/D/findings.md`, `phase4/D/sheet.md` (D-N2) |

**Releases of this run** (2027-01-02), up to release 31. Every one is on top of the one above. Per-PR results are in section 5. Readiness (`/api/version` matched and `/api/health/ready` answered 200): releases 1 and 4 to 12 in `phase5/release-<n>-live.txt`, releases 2 and 3 in `PROGRESS.md`, releases 13 to 25 in `phase5/release-readiness.txt`, and releases 26 to 28 in `phase5/release-readiness-26.txt` to `-28.txt`, release 29 in `phase5/release-29-live.txt`, release 30 in `phase5/release-30-live.txt`, and release 31 in `phase5/release-31-live.txt`.

| Release | Production commit | Merged PRs it added |
|---|---|---|
| 1 | `9c7f59491` | #621, #622, #620 (docs only), and `75c17f9ad` (topic guides, pushed without a PR) |
| 2 | `5945f5266` | #623, #628 |
| 3 | `820334d9c` | #625, #626, #631, #637 |
| 4 | `c3450910a` | #629, #638, #643, #644 |
| 5 | `2db9b6473` | #627, #630, #632, #641 |
| 6 | `f63ad8934` | #624, #640 |
| 7 | `80abd8262` | #633, #646, #667 |
| 8 | `4b984e394` | #639, #647 |
| 9 | `435b28562` | #648 |
| 10 | `3187fda63` | #634, #635 |
| 11 | `2c90096f0` | #657 |
| 12 | `9707584fe` | #654 |
| 13 | `841a4baf3` | #636 |
| 14 | `558505a2c` | #659, #662, #673 (and #672, comments only) |
| 15 | `baf2bb39b` | #663, #664 (and #674, docs only) |
| 16 | `e78e42d6c` | #642, #656, #661 (and #677, docs only) |
| 17 | `ce45cfb51` | #671, #675 |
| 18 | `2ded1ee24` | #645, #665, #666 |
| 19 | `877f3e8d9` | #660, #668 |
| 20 | `5478872ae` | #649 |
| 21 | `88e599eb7` | #651, #655, #658 |
| 22 | `b83c5fb04` | #652, #678, #681 |
| 23 | `cc6b61f81` | #650 |
| 24 | `83a82dde7` | #670 |
| 25 | `9313812b6` | #679 |
| 26 | `7a2431cb3` | #680 |
| 27 | `d953c5070` | #684 |
| 28 | `b4a21439a` | #653, #682 (and #683, docs only) |
| 29 | `951999700` | #676 |
| 30 | `e8eb835f5` | #685 (and #687, docs only) |
| 31 | `3fab0bdb4` | #686, #688 |

**Initial JavaScript.** Within budget on production at the last release (`3fab0bdb4`): 605,889 bytes raw, 198,433 gzip and 167,612 brotli, against limits of 650,000, 200,000 and 168,000 (`phase5/closing-initial-js-final.txt`). Brotli has 388 bytes to spare, which the next change must watch. Before the round it was 620,549, 203,177 and 171,276. Just before release 28 (`7a2431cb3`) it was 621,189, 203,478 and 171,647 (`phase5/closing-initial-js-before-653-7a2431cb3.txt`).

Speed terms used below: LCP is when the largest item on the screen is visible; INP is how fast a press gets an answer on screen; CLS is how much the page jumps while loading; p75 means three of four visits are at or below the figure. "Ready" is when the app has taken over from the page the server sent and can be used.

**Mobile profile before the fixes** (`phase1/B/mobile-profile.md`): production `68bf81287`, 390x844, 150 ms latency, 1.6 Mbps, 4x slower processor, no cache. Median of three loads; the resource page has four, including one 2,872 ms outlier that was kept.

| Page | LCP ms | Ready ms | CLS |
|---|---|---|---|
| `/` | 1508 | 3329 | 0 |
| `/category/players-clients` | 1636 | 3253 | 0 |
| `/subcategory/adaptive-streaming` | 1588 | 3194 | 0 |
| `/tag/streaming` | 1136 | 3399 | 0 |
| `/resource/190152` | 1394 | 2807 | 0 |

**Mobile profile after the last release** (`phase5/closing-final.md`): production `3fab0bdb4`, the same settings, median of three loads, LCP / ready in ms.

| Page | Before the fixes | After | After, repeated |
|---|---|---|---|
| `/` | 1508 / 3329 | 1604 / 3455 | 1320 / 3348 |
| `/category/players-clients` | 1636 / 3253 | 1596 / 3194 | not repeated |
| `/subcategory/adaptive-streaming` | 1588 / 3194 | 1624 / 3186 | not repeated |
| `/tag/streaming` | 1136 / 3399 | 1352 / 3530 | 1028 / 3375 |
| `/resource/190152` | 1394 / 2807 | 1256 / 2668 | not repeated |

No page's LCP is worse beyond the spread between runs. Single loads of one page differed by about 500 ms (`/` from 1204 to 1692, category from 1344 to 1828, tag from 1020 to 1480), one resource load took 2728 against 1200 and 1256, and two sets of three a few minutes apart gave medians about 300 ms apart (`/` and the tag page). The higher first medians for `/` and the tag page did not come back when repeated.

## 3. Analytics readout

Source: `phase2/READOUT.md`; queries are in `phase2/QUERIES.md`. The admin figures were recomputed from `phase2/admin-*.json` for this report and match.

**What can be run again.** `phase2/QUERIES.md` holds SQL for the targets (run it once per period; the previous period's filter drops 11-14 to 11-20) and for sources and landing pages. It only describes in words the queries behind the speed table, the before-and-after speed row and the error counts by audience and by day. Two figures have no saved query: phone placement (unsaved Amplitude drafts `t6i6dyg9`, `ftn4rzq5`) and the unconfirmed-email counts (a read of server logs, which are kept for 7 days; its test-window rule is in `phase4/D/sheet.md`).

### Periods and audience

- **Current:** 2026-12-05 to 2027-01-01, without 12-12 to 12-18, when the domain did not resolve (21 days).
- **Previous:** 2026-11-07 to 12-04, without 11-14 to 11-20 (21 days, same weekdays).
- **Documented rule (`likely_person`):** everything except known automation and uncertain screens (`docs/ANALYTICS.md`, "Audience estimates and comparisons"). It is an upper limit: bots with ordinary screens remain in it.
- **Referred visits:** a check on that rule. Only visits sent by another site or a search engine, without known automation or uncertain screens. Visits with no referrer opened a resource link 1.0% of the time (71 of 6,949); Google visits did so 32% of the time (384 of 1,194). These source counts (6,949 plus 1,345 referred, 8,294 visits) do not drop desktop screens under 500 wide; the documented rule gives 8,212.
- **Our own traffic:** the run's test visits at the end of December are not removed.

### The four targets

"Go on" means that after viewing a resource the visitor clicked a suggested next step, a related resource or a related category. "Home visits with one page view" counts visits that began on the home page.

| Target | Documented rule: previous | Documented rule: current | Referred: previous | Referred: current | Result |
|---|---|---|---|---|---|
| Home visits with one page view, at most 60% | 281/398 = 70.6% | 301/478 = 63.0% | 66/112 = 58.9% | 48/91 = 52.7% | Not met by the documented rule, but improved. Met by referred visits, on a small sample |
| Resource visits that go on, at least 12% | 138/2,895 = 4.8% | 100/3,997 = 2.5% | 131/1,456 = 9.0% | 89/1,215 = 7.3% | **Not met, and lower, by both** |
| Visits with a site error, under 0.5% | 46/4,138 = 1.11% | 38/8,212 = 0.46% | 10/1,640 = 0.61% | 3/1,345 = 0.22% | Under the target as recorded, but not proven: several kinds of failure were not recorded, and the referred figure is 3 visits |
| Category page LCP p75, at most 2,500 ms | Not read | 3,691 ms (38 samples) | Not read | Not read | **Not met**. A 75th percentile has samples, not a numerator and denominator; 38 samples make it uncertain |

- The two "go on" columns use slightly different definitions. The documented-rule query leaves out links from single-result tag pages; the referred query keeps them and ignores order. Compare each only with its own previous period. Neither compares with December's 7.3%, which counted fewer events.
- The error rate is probably too low: failed search, related and resource reads were never reported (bug 27, section 5).
- Referred visits fell 18%, from 1,640 to 1,345. Referred resource visits that opened the resource rose from 416/1,456 (28.6%) to 419/1,215 (34.5%).

### Real-visitor speed, current period, documented rule (p50 / p75, samples)

| Page | LCP ms | INP ms | CLS |
|---|---|---|---|
| Home | 1502 / 2171 (312) | 80 / 178 (184) | 0 / 0.001 (258) |
| Category | 1586 / 3691 (38) | 16 / 120 (9) | 0 / 0.005 (28) |
| Subcategory | 2784 / 4120 (35) | 40 / 88 (19) | 0.004 / 0.02 (31) |
| Sub-subcategory | 2884 / 4136 (7) | 8 / 8 (1) | 0.013 / 0.015 (6) |
| Tag | 3596 / 5036 (45) | 84 / 140 (12) | 0.049 / 0.271 (44) |
| Resource | 1762 / 2675 (1,166) | 56 / 104 (785) | 0.002 / 0.007 (937) |
| Search | 1064 / 1332 (27) | 36 / 40 (4) | 0.003 / 0.003 (12) |
| Other | 1356 / 2194 (294) | 56 / 98 (88) | 0.002 / 0.004 (289) |

### What shipped around each change

Release facts: `phase1/A/findings.md`; readings: `phase2/READOUT.md`. Timing alone does not prove a cause. The speed figures here count every audience except known automation.

| Change seen | What shipped nearby | How far the data goes |
|---|---|---|
| Tag page CLS p75 0.272 to 0.002; loads over 0.1 went from 18 of 33 to 0 of 15 | #574, 2026-12-27: home and tag pages no longer jump | Fits the fix. Few samples; the later part includes our own browsers |
| LCP p75 before and after 12-27: tag 5,487 to 4,364 ms (34, 15); category 3,930 to 2,968 (12, 27); subcategory 3,919 to 4,072 (18, 18); resource 2,772 to 2,472 (832, 354) | The 2026-12-27 releases together | Only the resource page has a large sample. No single PR can be credited |
| Home visits with one page view fell | #520 (12-04) added category links, later replaced by topics (12-22); #574 | Cannot be separated. The retired buttons are not proposed again |
| Resource visits that go on fell | #521 (12-04), the 12-27 layout change and #582 (12-28) changed the next-step choices | No cause established. The documented-rule count of resource visits also grew 38%, probably with bots |
| Site errors fell | #581 (12-28) reloads once per build; repeated errors are sent once since `e5ae2d9b8` | No cause established, and some failures were not reported |

### Other readings

- **Phone placement: no verdict.** On the clean days (12-02 to 12-11 and 12-19 to 12-27), 2 of 17 phone landers clicked (11.8%, 95% interval about 3% to 34%). The rule needs 60. Consented Amplitude visitors on clean days only.
- **Cookie choice, current period, all visitors:** shown 59,515; allowed 124; declined 133; dismissed 32. Phones: 54 of 776 allowed (7.0%). Desktop: 56 of 58,523 (0.1%), which fits mostly automated traffic.
- **Server page requests, class "human" by browser name, previous to current period** (`/api/admin/traffic`, outage days dropped): 168,511 to 280,610 (+67%). This includes bots with ordinary browser names, so it is not a visitor count.
- **Member features, 28 days, estimated real accounts** (`/api/admin/usage`, a rolling window with no date setting, so these figures cannot be fetched again later): 73 submissions by 63 people; 81 people signed in; 2 bookmarks; 2 favorites; 0 collections; 0 edit suggestions; 1 journey enrolment; no journey completed ever; no real digest opt-in ever.
- **Unconfirmed email:** 52 accounts refused in 7 days; 19 later submitted, 33 did not in that window; 36 fall outside our test windows but are not proven to be people (`phase4/D/sheet.md`).
- **Search (all audiences, our checks included):** search page 94 of 206 with no result (46%); quick search 18 of 82 (22%).
- **Missing pages, 12-05 to 01-01, all audiences except known automation:** 625 missing-resource events over 514 addresses, all without a referrer, so guessed or stale addresses. Removed resources 18, unknown routes 27, unknown tags 12.
- **Errors, 12-05 to 01-01, outage week included:**
  - Home page: `/api/home` network failures in 53 likely-person visits. A count by day over all audiences, run on 2027-01-02, also gave 53 visits: 48 in the outage week (12-12 to 12-18) and 5 in the other three weeks, so the outage explains nearly all (`phase2/errors-by-day.md`).
  - Left pages: the same label was also recorded when a visitor only left a loading page (#671, live from release 17).
  - Refusals: 403 on page loads in 101 uncertain and 13 likely-person visits, answered by the hosting edge and not by the app; cause not established.

## 4. The 25 improvements (proposals, none built)

Copied from `phase3/IMPROVEMENTS.md`; the check behind each row is in `phase3/CHECKS.md`. Order is expected effect against effort, by judgment. Effort: S is one small change, M several files or a data step, L a new data source or several stages. "Live" figures were read from the public site on 2027-01-02.

| # | Improvement | Evidence | Who benefits | Expected effect and metric | Effort (S/M/L) | Risk |
|---|---|---|---|---|---|---|
| 1 | **Compress scripts and styles once, at build time.** Write a brotli (level 11) copy of each hashed `/assets` file during the build and serve it when the browser accepts it. | The server compresses on every request at level 4 (`server/index.ts:213`). The main script is 197,371 bytes at level 4 and 167,299 at level 11 (`phase1/B/bundle.md` section 5). | Every first-time visitor, most of all on phones | About 30 KB less for the main script on a first visit. Metric: bytes served for the main script, then "ready" time in the repeatable mobile profile (2.8 to 3.4 s now). | S | Low. Keep the gzip fallback, `Vary` and the one-year cache header. HTML must stay uncompressed (`server/index.ts:205-212`). |
| 2 | **Offer a next step when someone comes back from a resource.** When the tab is shown again after "Open on …", bring up a short "Not what you needed?" line by the button, with the three related resources already loaded. | 419 of 1,215 referred resource visits (34.5%) open the resource, but only 89 (7.3%) go on. Today a return shows only an "Opening resource" message (`ResourceDetail.tsx`, `handleVisitResource`). | People who arrive from search | More referred resource visits that go on: 7.3% now, target 12%. Use a new `placement` value so these clicks can be told apart. | S | Medium. It must not move the page or take focus. Show it once per resource. |
| 3 | **Ask for email confirmation before the submit form is filled in.** Show the existing confirm panel at the top of `/submit` when the account's email is unconfirmed. | 52 accounts were refused for an unconfirmed email in 7 days. 19 later succeeded, all after being refused first, and 33 did not succeed in that window. The check runs only on sending (`catalog-contributions.ts`, `refuseUnconfirmedEmail`). | New contributors. 36 of the 52 fall outside our QA windows, but are not proven to be people. | Fewer `email_unconfirmed` refusals per week, and a larger share of refused accounts that later submit (19 of 52 now). | S | Low. Reuses `EmailVerifyPanel` and leaves sign-in alone. If Clerk can't be reached, show the form as today. |
| 4 | **Teach search that HEVC is H.265, AVC is H.264, VVC is H.266, and captions are close to subtitles.** Add them to the existing search vocabulary. | Live result counts: hevc 163, h265 76; avc 27, h264 148; vvc 79, h266 31; captions 81, subtitles 178. `shared/video-search-terms.ts` already does this for HLS, MoQ and others, where both names return the same 48 results. | Anyone searching by the other name | Both names return the same set. Metric: result counts for each pair, and result opens per search. | S | Low. List exact-word matches first. Captions and subtitles are related, not identical, so use the weaker "related" match. |
| 5 | **Join tag pages that name the same thing:** DASH with MPEG-DASH, HEVC with H.265, VVC with H.266. Redirect the old address to the kept one. | Live: DASH has 162 resources and MPEG-DASH 148, with only 2 in common, so each page misses about half of 308. HEVC 127 and H.265 60 share 27. VVC 67 and H.266 25 share 24. None are in `TAG_ALIASES` (`shared/tagNormalize.ts:43`). | Visitors on those tag pages, and search engines that now see split pages | One complete page per subject. Metric: resources listed per page, and Google landings on the joined pages against the old pairs. | S | Medium. Addresses change, so check redirects, sitemap and filters. The owner should confirm each pair. |
| 6 | **Put the first page of results inside tag and topic documents,** as home and resource pages already do, so the app doesn't fetch the list again before it can draw. | LCP p75 by page: tag 5.0 s (45 samples), subcategory 4.1 s (35), category 3.7 s (38); home 2.2 s (312), resource 2.7 s (1,166). Home and resource embed their data (`server/seo-content.ts:642-652`); tag and topic pages fetch it (`client/index.html:286-318`). Live, the tag request took 0.3 to 0.56 s to start answering. | Visitors landing on tag, category and topic pages | Lower LCP p75 on those pages; the target for category is 2.5 s. The link is likely, not proven: the lab shows 1.1 s on a tag page. Measure one page type first. | M | Medium. Documents are sent uncompressed, so do row 7 first and compare total bytes as well as LCP. |
| 7 | **Stop sending page-scrape text that lists never show.** Leave `scrapedTitle`, `scrapedDescription`, `ogDescription` and `twitterCard` out of list and related-resource answers. Keep them on the resource itself. | Live: these fields are 8,629 of 31,176 characters in the "streaming" tag list (28%) and 3,555 of 19,621 in one related list (18%). Outside admin screens, only `ResourceDetail.tsx:671-672` and `1397-1400` read them. The related list is also embedded in every resource document, uncompressed. | Every visitor to a list or resource page | Smaller answers and documents. Metric: bytes for those two addresses and for a resource document (74,841 now). | S | Low to medium. The public API may have outside readers, so keep `/api/public/*` unchanged or announce the change. |
| 8 | **Remove developer comments from the scripts inside every page.** Strip them from the page template at build time; keep them in the source. | Live: 8,645 bytes of `//` comment lines and about 1,250 bytes of HTML comments in each document, sent uncompressed. That is about 17% of a tag document (57,211 bytes). | Every visitor, on every full page load | About 10 KB less per document. Metric: document size, then first paint in the mobile profile. | S | Low. Check that the page markers the server replaces (such as `<!--app-html-->`) survive, and that early search typing still works. |
| 9 | **Show the guide's advice on the resource pages it recommends.** On a picked resource, add "Our pick for: …" with a link to the guide. | The nine new guides hold 50 picks, each with a written reason (`server/topicGuides.ts`), shown only on the topic pages. In the current period 4,652 visits landed on resources, against 365 on subcategories and sub-subcategories together (current period, known automation and uncertain screens removed; desktop screens under 500 wide are not removed). | People landing on a recommended resource | More visits from those pages to the guide. Metric: clicks on the new link, and the go-on rate of picked resources before and after. | S | Low. Only 50 pages, so the sample will be small. |
| 10 | **Count referred people separately in the admin traffic report.** Record whether a page request came from another site, as a yes/no count only. | The server's "human" count rose 67% to 280,610, while referred visits fell 18% to 1,345. 6,949 visits had no referrer and only 1.0% opened a link; Google visits opened one 32% of the time. The report warns about this but can't split it (`AudienceReport.tsx`). | The owner, when judging whether a change worked | Overview shows a number that follows people, not bots. Metric: the referred count moves with Replit's referred visits week by week. | M | Medium. Needs a new value or column in `traffic_hourly`, so a schema review if a column. Some real visits send no referrer. |
| 11 | **Judge phone changes on all referred phone visits,** using Replit Analytics, not only visitors who accepted cookies. Write the new rule and sample size into `docs/ANALYTICS.md`. | The phone-placement test needs 60 visitors and has 17, so there is no verdict. Only 54 phone visitors allowed analytics in the period (7.0% of 776 banners). Replit already receives these events without that choice. | The owner; phone visitors, because decisions get made | Phone tests reach their sample. Metric: days needed to reach 60 referred phone landings. | S | Low. No code. Replit has less detail per visitor. Visitors who declined must stay excluded. |
| 12 | **Show whether a GitHub project is alive:** stars, last update and license on resource pages and cards. Refresh through the scan that already visits the links. | 2,500 of 4,267 resources (59%) are GitHub projects (live provider count after #648). A sample of 100 carries no such facts. The research job already reads stars and last push for new finds (`researchService.ts:894-896`) but the pages never show them. | Developers choosing between tools | Visitors can rule out dead projects sooner. Metric: resource-open rate on GitHub pages with the facts against those without (34.5% for all referred resource visits now). | L | Medium. GitHub limits requests, so update in batches and show the date checked. Missing facts must read as unknown, not as bad. |
| 13 | **Give admins a list of searches that found little or nothing.** Keep each search phrase with a count and a date, no visitor details, and hide phrases seen only once. | 94 of 206 search-page searches found nothing (46%), and 18 of 82 in the quick search (22%); our own checks are included. Research works from a list of three gaps typed in by hand in December (`server/ai/searchGaps.ts`). | The owner when choosing what to add, then searchers | Gaps are filled from what people ask for. Metric: share of searches with no result, and how many listed gaps are closed each month. | M | Medium. People can type private text, so keep it briefly, drop anything like an address or email, and update the privacy page. |
| 14 | **Take "Skill level" off public pages and filters until enough resources have one.** Keep the stored values. | Live: 4,246 of 4,267 resources (99.5%) have no skill level. Resource pages still print "Skill level: Not yet classified" (seen on `/resource/190152`), and search offers the filter. | Everyone reading a resource or filtering a search | Fewer dead ends. Metric: uses of the skill-level filter and how often they end with no result, then no such filter at all. | S | Low. Saved links with `?skillLevel=` must still open. Journeys keep their own difficulty. |
| 15 | **Tell visitors when a resource is part of a learning journey.** Add "Step 3 of FFmpeg Mastery" with a link to that step. | One real enrolment in 28 days and no completion ever. 76 resources are journey steps (live), but the page names the journey only if you came from it (`ResourceDetail.tsx:792-798`). `/resource/185310`, step 1 of FFmpeg Mastery, doesn't mention it. | People who land on a learning resource from search | More journey views. Metric: clicks on the new link, then enrolments against 1 in 28 days. | S | Low. Uses space near the next steps, so place it where it doesn't push them down. |
| 16 | **List the strongest matches first on tag pages,** with title matches ahead of the newest additions. Offer "Newest" as a choice. | Tag pages list newest first. Live, "video-player" opens with TMPlayer, Plays and rpv. Of 2,337 visits landing on tag pages, 4 opened a link (current period, known automation and uncertain screens removed; desktop screens under 500 wide are not removed), though most of those visits are probably automated. Search already ranks title matches first (#522). | Visitors landing on a tag page | More tag visits that open something. Metric: opens per referred tag landing, a figure to record before starting. | M | Medium. The server page and the app must use the same order, and paging must stay stable. |
| 17 | **Name the request in "page failed to load" errors.** Carry the address pattern (never ids or words) from the failed request to the error report. | 101 uncertain visits hit a 403, 89 automated visits a 429, and 13 likely-person visits a 403, all reported as a status only; the 403s were answered by the hosting edge, not the app. `ErrorPage.tsx:108` says the address isn't available there, because `ApiError` doesn't keep it (`queryClient.ts:15`). | Whoever investigates the next outage | Each failure points to a route. Metric: share of `page_load_failed` events that name one (0% now). | S | Low. Reuse the allowlist in `site-error-detail.ts` so nothing private is sent. |
| 18 | **Record server pauses next to database timeouts.** Log how late the server's own timer is running, and the connection pool's state, with each "Database query failed" line. | 50 timeouts of 10 to 22 s with a 10 s limit, all in background work. The likely cause is the host pausing the process, which the logs can't prove (`phase4/D/sheet.md`, D-N2). Nothing measures the pauses today, and the pool is kept only as peak counts, not on the failure line. | The owner; later, visitors, if it leads to a real fix | The cause is settled either way. Metric: share of timeouts that come with a long pause. | S | Low. One extra timer and two fields. It explains the problem and doesn't fix it. |
| 19 | **Keep warnings and errors for 30 days,** in their own small files, while ordinary lines still go after 7. | All logs are deleted after 7 days (`server/lib/logSinkStorage.ts:6`), yet our reports compare 21-day periods. The refused-email and timeout questions could only be answered for one week. | The owner and anyone tracing a fault | Faults can be compared before and after a release. Metric: oldest warning that can still be read. | M | Low to medium. A little more storage. The log reader needs a second location and a longer limit for these lines. |
| 20 | **Let the browser skip drawing cards that are off screen** on tag, topic and search lists (`content-visibility` with a reserved height). | In the mobile profile a tag page keeps the processor busy for 1,839 ms and a subcategory page 1,500 ms, against 752 ms on a resource page. The style isn't used anywhere in `client/src`. | Phone visitors on list pages | Less work before a list responds. Metric: total task time in the mobile profile. The saving is unknown until tried. | S | Medium. Wrong reserved heights would bring back page jumps, which #574 appears to have fixed on tag pages. Check Back, focus and find-in-page. |
| 21 | **Show matches while typing in the home search box,** reusing the quick-search list that Ctrl+K opens. | Of 484 visits landing on home (478 by the documented rule), 40 searched and 35 opened a resource link, so search is well used there (clicks into categories and topics were not counted). The box is a plain form that waits for Enter (`HomePresentation.tsx:635`). Quick search finds nothing 22% of the time, the search page 46%, though the two are used differently. | Home visitors, 52.7% of whom (48 of 91 referred) see one page only | More home visits that reach a resource. Metric: home visits with one page view, and searches that lead to an open. | M | Medium. Load the list only on first focus to protect the script budget. Enter must still open the full results. |
| 22 | **Merge "Favorite" into "Bookmark".** Move existing favorites into bookmarks and keep one save button. | 2 favorites and 2 bookmarks by real accounts in 28 days. Both buttons sit side by side on resource pages: one needs an account, the other works on the device. | Anyone who wants to save a resource; members with two lists | One clear way to save. Metric: saves per resource visit, guests included, against both buttons together today. | M | Medium. Member data moves, so back up first and keep the old table for a while. Recommendations read both lists. The owner should agree first. |
| 23 | **Offer feeds of new resources,** one for the whole site and one per category, for feed readers and chat tools. | No real account has ever turned on the email digest (3 test accounts did). `/feed.xml`, `/rss` and `/atom.xml` all answer 404 live. That developers would prefer feeds is judgment. | Developers who want updates without an account | A way to follow the site. Metric: feed requests per day by reader, and visits tagged as coming from a feed. | M | Low. Cache like other public lists, and include approved resources only. |
| 24 | **Let people try a journey without an account.** Keep completed steps on the device and move them to the account at sign-in. | Starting a journey asks for sign-in first (`JourneyDetail.tsx:622-638`). One real enrolment in 28 days, none completed. Guest bookmarks already work this way (`client/src/lib/guestBookmarks.ts`). | Learners who aren't members | More people start a step. Metric: journeys started and steps completed, guests counted separately. | M | Medium. Merging must not undo a member's progress. Do row 15 first: if few people reach journeys, this won't help. |
| 25 | **Give listed projects a "Listed on Awesome Video" badge** to paste into their README, offered on the contributor's approved items. | 73 submissions by 63 people in 28 days, the busiest member feature. GitHub is the second largest named source (64 visits, 13 opened a resource). No badge exists (`/badge.svg` is 404). That owners would use one is judgment. | Contributors, and people who find the site through their projects | More visits from GitHub. Metric: visits from github.com (64 in 21 days) and visits with the badge's tag. | S | Low. It could attract submissions made only for the badge, so offer it after approval only. |

**Two follow-ups from the sign-out fix, not among the 25.** (1) Finish an unconfirmed sign-out on the next visit (today, someone who ignores the message and closes the browser leaves the session open). (2) The late clean-up should run only for the member who asked to sign out.

**What to start first.** Rows 1, 7 and 8 are small and make pages lighter; 7 should come before 6. Row 10 or 11 should come before judging 2, 9, 15, 16 and 21, because the headline visit counts still hold many bots. Rows 5, 13 and 22 need the owner's agreement on names, privacy wording and member data.

## 5. The bugs

Sources: `phase4/LEDGER.md`, each lane's `phase4/<lane>/results*.md` and `sheet.md`, the PR texts, and the verdicts in `phase4/V/`. Which file proves each row: `phase5/evidence-index.md` (a snapshot; the ledger is newer). A bug counts toward 25 only when it is reproduced, verified by a separate reviewer, merged, live, and checked again on production.

**58 bugs: 36 confirmed on production, 22 live with limited proof, none waiting to be published.** Our own review found that some fixes had been passed by the lead only; each of them (#649, #650, #660, #673, #678, #679) now has a second reviewer. An audit of the captures moved eight rows out of "confirmed"; rows 4, 16, 27, 35 and 38 are back after their production proof was repeated, and rows 7, 13 and 40 stay limited. Rows use the ledger's numbers. "Before" and "After" are local production builds unless a row says otherwise. Releases up to 31 are live (`3fab0bdb4`).

A cause counts once. Rows 39 and 42 ship together but are two faults. The Safari retry fault (row 48) also caused the menu fault found in review of row 33, and is not counted again there. #668 and #681 complete row 21 (#641) and have no rows. #682 and #653 are one bug (row 33), so the ledger's number 57 has no row of its own.

Some of the live captures are written summaries or a single returned value, not screenshots, and most "Before" evidence is local. The live check names the files in `phase5/`.

### Confirmed on production (36)

| # | Bug | Cause (file:line) | Fix | PR and commit | Before | After | Live check |
|---|---|---|---|---|---|---|---|
| 1 | A repeated parameter on public reads gave an error or an empty answer | `server/contracts/inference.ts:289`; `server/api/public.ts:206-208` | The named parameters must be one value | #621, `3216f3873` | `search` twice: 500, also on production | 400, and it names the field | **confirmed**: a repeated `search` or `category` answers 400 (`release-1-live.txt`) |
| 2 | `%00` in the kind-counts category gave a 500 | `server/contracts/endpointSchemas.ts:782`; `install.ts:505-507` | Same check as row 1 | #622, `9c7f59491` | 500, also on production | 400 | **confirmed**: `%00` answers 400 (`release-1-live.txt`) |
| 3 | Removed-resource pages were logged as dead links | `client/src/pages/not-found.tsx:56-57` | Report only pages that are not deliberate removals | #623, `5945f5266` | One dead-link report per opening | None | **confirmed**: two removed pages sent no telemetry request; a missing-page control sent one (`release-2-623-live.txt` and its correction) |
| 4 | A failed Pause, Resume or Unsubscribe looked done | `client/src/components/notifications/NotificationPreferencesCard.tsx:203-211` | Put the touched switches back, then read again | #624, `f63ad8934` | Switches showed Off while the database still had them on | The switch stays On and a retry works (the retry is local). When the action fails, an unsaved flip of a switch it touches is replaced by the saved value (before the round such a flip was lost too) | **confirmed**: Pause, Resume and Unsubscribe on production release 28 (`phase5/reproof-4-b4a21439a.txt`); a retry that works is local |
| 5 | A resource that failed to load was counted as viewed | `client/src/pages/ResourceDetail.tsx:173-186, 516-540` | Count only after the server answers | #625, `e7efab159` | Forced 500: one `resource_viewed` | None; one after a retry. Signed-in view rows also checked | **confirmed**: signed out: a blocked read sent no event, the retry one (`release-3-625-live.txt`) |
| 8 | Identical edit suggestions sent together were all stored | `server/routes/domains/catalog-contributions.ts:1279-1301`; `server/lib/submissionGroups.ts:82-100` | Check for a twin inside the lock | #628, `1f363481e` | 3 at once: 3 rows | Local, 5 at once: 1 row. A member with an unconfirmed email who repeats a pending suggestion now gets 403, not 409 | **confirmed**: 3 identical at once: 201, 409, 409, 1 row; the "5 at once" figure is local (`release-6-live.txt`) |
| 10 | Collection counts disagreed with the cards shown | `server/repositories/CollectionRepository.ts:96-129`; `client/src/pages/Bookmarks.tsx:576-666` | Count what the list shows | #630, `2db9b6473` | "3 saved" above 1 card | 1 and 1 | **confirmed**: one archived save: 1 saved, 1 card; All saved 3 and 3 (`release-6-live.txt`) |
| 12 | A view was not sent when analytics was allowed on the page | `client/src/hooks/use-resource-views.ts:60-73` | Send it once after the choice, not again to Replit | #632, `f15e7e7e0` | No `resource_viewed` after Allow | One per consented tool | **confirmed**: after Allow, GA got the view once and Replit stayed at once; the other tools were not read (`release-5-live.txt`) |
| 14 | A cancelled share was counted as a share | `client/src/pages/ResourceDetail.tsx:542-546` | Count after it succeeds | #634, `dfae19c70` | Closed share sheet: counted | Nothing sent | **confirmed**: closed sheet: no event; completed: one (`release-10-live.txt`) |
| 15 | Undo pulled the page back after the member scrolled | `client/src/hooks/focus-handoff.ts:102-134` | Wheel, touch and scroll keys count as moving on | #635, `3187fda63` | Local: the page jumped from 807 to 2,773 px | Local: it stayed where it was (1,298 px) | **confirmed**: after a 900 px scroll the page stayed at y 3270; focus was not moved. Touch and scroll keys were not tried (`release-10-live.txt`) |
| 16 | Exports and backups were refused while GitHub work ran | `server/ops/heavyWork.ts:32-87` | GitHub work may run beside a read-only job | #636, `841a4baf3` | Export 503 after 2.0 s | Local: 200 in 0.05 s. Production: a backup completed (201) while a GitHub job ran; seeds still wait | **confirmed**: the server log shows a GitHub preview overlapping a backup that was accepted (`phase5/reproof-16.txt`) |
| 17 | Unrelated changes killed pending edit suggestions | `server/repositories/AuditRepository.ts:733-752`; `client/src/components/admin/PendingEdits.tsx:249-254` | Compare only the suggested fields and the status | #637, `9d33136f9` | Featured turned on: approval refused | Approved; a same-field conflict is still refused | **confirmed**: after Featured was turned on, approve 200; a same-field conflict 409 (`release-6-live.txt`) |
| 18 | The CSV export broke rows whose address has a comma | `client/src/components/ui/export-tools.tsx:261-276` | Quote every cell | #638, `a70072b55` | Live: one row had 7 columns, not 5 | Every row has 5 | **confirmed**: 4,268 CSV rows, every one with 5 columns (`release-4-live.txt`) |
| 19 | One bookmark with 20 tags failed a whole bulk tag | `server/repositories/CollectionRepository.ts:404-418` | Refuse that bookmark only, and say why | #639, `41fae9f23` | Nothing tagged | The other one tagged | **confirmed**: 207: the other bookmark tagged, the full one refused (`release-8-live.txt`) |
| 20 | One failed read was recorded twice | `client/src/lib/queryClient.ts:141-163` | Record 0 only when no answer arrived | #640, `edecefbf9` | 500, then 0 | One 500 | **confirmed**: one 500 read: one `api_performance` 500 and one `site_error` (`release-6-live.txt`) |
| 21 | The PDF export garbled lines with arrows or Chinese text | `client/src/components/ui/export-tools.tsx:607, 652` | Spell out arrows; mark other letters `[?]` | #641, `ca6b4419e` | Letter-spaced text past the margin | Inside the margin; Chinese text still not shown; #668 (release 19) keeps accented names and common signs, and #681 (release 22) removes a double space | **confirmed**: PDF of 393 pages: 0 lines in the wrong encoding, 37 before; after #668 and #681, 5 lines with `[?]`, 6 before them (`release-5-live.txt`, `after-668-681.txt`) |
| 23 | "Other" and "Self-hosted" were published to search engines as organizations | `server/og-middleware.ts:1833` | Leave out values that name no organization | #643, `c3450910a` | `"name":"Other"` on production | No provider for those values | **confirmed**: no provider for "Other"; GitHub still named (`release-4-live.txt`) |
| 24 | An admin's old editor wrote over newer changes | `server/routes/domains/admin-content.ts:701-705, 820-822`; `client/src/components/admin/ResourceManager.tsx:529` | Compare with the values the editor opened on | #644, `b86e09aaf` | Saving a title put an old description back | Save refused, and the field is named | **confirmed**: an outdated save 409 and names the field; a current one 200 (`release-6-live.txt`) |
| 27 | Failed search, related and resource reads were never reported | `client/src/lib/queryClient.ts:292-298`; `client/src/lib/failed-read.ts:27-35` | Report from the shared query cache; name the route pattern, not the address | #647, `4b984e394` | No event | One `site_error` each | **confirmed**: the related read was failed inside the browser and one `site_error` was reported (`phase5/reproof-27.txt`) |
| 28 | The GitHub filter missed about 100 GitHub resources | `server/repositories/ResourceRepository.ts:646, 744` | Read the provider from the address when none is stored | #648, `435b28562` | Live: 103 resources with provider "unknown" | Local: filter, counts and pages agree | **confirmed**: `provider=github` returns 2,500 rows, 2,400 on the release before (`release-9-live.txt`) |
| 30 | Amplitude retried queued events after Decline | `client/src/lib/analytics-sdk-options.ts:170-175` (no queue handling before the fix) | Stamp each queued event with the number of refusals so far; upload only current ones (undocumented SDK hook) | #650, `cc6b61f81` (release 23) | 3 uploads in 45 s after Decline; an old event sent after a new Allow | 0, also after a new Allow | **confirmed**: production: 0 old events sent after Decline and Allow; 2 new events accepted once each (`phase5/after-650-650.txt`); second review in three engines, local builds (`phase4/V/650-v1.md`) |
| 32 | A handled link report could be overwritten | `server/routes/domains/link-reports.ts:160` | Change only open reports | #652, `068563a13` (release 22) | Resolved became dismissed | Second action refused | **confirmed**: first action 200, second 409 "already resolved" (`part2-20270102T084558Z-rows.txt`) |
| 33 | The first scripts were over the size budget (one bug with two fixes; ledger rows 33 and 57) | `client/src/app-providers.tsx:37`; `client/src/components/ui/sidebar.tsx:278-301`; the speed-measuring library in the first load | Remove an unused tooltip (#653); load the library after the page starts (#682) | #653, `5fd87f698`; #682, `b4a21439a` (release 28) | Production at `7a2431cb3` (release 26): 621,189 raw, 203,478 gzip and 171,647 brotli, over the limits of 200,000 and 168,000 | Production at `b4a21439a`: 603,860 raw, 197,724 gzip, 167,159 brotli, within all three limits | **confirmed**: production within the limits, and all five speed figures still recorded (`phase5/lead-initial-js-b4a21439a-run2.txt`, `after-682.txt`) |
| 35 | A journey step update with nothing to change gave a 500 | `server/routes/domains/journeys-recommendations.ts:488` | Refuse an empty update with 400 | #655, `b0574aede` (release 21) | 500 | 400 | **confirmed**: an empty update and one with only unknown keys both answer 400, and the steps are unchanged (`phase5/reproof-35.txt`) |
| 38 | The home tag view and error card waited 2 s for counts they do not show | `client/src/pages/Home.tsx:575` | Skip the wait on those views | #657, `2c90096f0` | 2,083 ms | 62 ms | **confirmed**: the error card showed after 179 ms while the counts were held for 8 s (`phase5/reproof-38.txt`) |
| 39 | "Search failed to load" stayed after Back | `client/src/App.tsx:881-883` | Reset on a query change too | #659, `e7736072f` | Dialog left over the page | Gone | **confirmed**: after Back the failure dialog is gone (`after-659-662-659.txt`) |
| 41 | A second sign-in could start during a provider redirect | `client/src/components/auth/CustomSignIn.tsx:188, 380-397` | Hold the form while redirecting | #661, `d65269092` (release 16) | 2 sign-in requests | 1 | **confirmed**: 1 sign-in request after both presses (`after-661.txt`) |
| 42 | An earlier offline failure caused a wrong "server is not responding" card | `client/src/App.tsx:67-89, 460` | Mark only the import that failed offline | #662, `e7736072f` | Wrong card, no reload | One reload and the usual message | **confirmed**: one reload, then the usual message; no loop after 23 s (`after-659-662-662.txt`) |
| 44 | The drawer's focus ring was taller than its rows | `client/src/styles/shell/sidebar-tree.css:372-388` (rule covered the desktop sidebar only) | Apply the same ring to the drawer | #664, `baf2bb39b` (release 15) | Ring 52 px | 36 to 38 px | **confirmed**: focus ring 36 to 38 px on 44 px rows (`after-664-run2.txt`) |
| 45 | Cancel after a failed note save moved focus to the wrong button | `client/src/pages/ResourceDetail.tsx:394` (flag not cleared) | Clear it when the save fails | #665, `2ded1ee24` (release 18) | Focus on Bookmark | Focus on Edit | **confirmed**: after Cancel, focus is on Edit (`part2-20270102T084558Z-665.txt`) |
| 48 | In Safari, an optional part whose file failed once stayed gone until a reload | `client/src/lib/lazy-optional.tsx:25, 40` | Take the retry address from the importer's own `import()` | #670, `83a82dde7` (release 24) | Production, WebKit: the button still missing four pages later | Returns on a later visit (WebKit and Chrome) | **confirmed**: WebKit: the button returns on a later visit with one `?retry=1` (`after-670-webkit.txt`) |
| 49 | Leaving a page while it loaded was counted as a site error | `client/src/lib/failed-read.ts:27`; `client/src/pages/ErrorPage.tsx:109` | Drop a "no response" report when the page is being left | #671, `51d3fb355` (release 17) | `api_error` or `page_load_failed` on a left page | Nothing; dropped connections still reported | **confirmed**: Chrome: nothing recorded for a left page; a dropped connection still recorded (`after-671.txt`). Partial fix: no effect on iOS Safari |
| 50 | Link health described archived links as removed or given a new address, and counted them as approved | `client/src/components/admin/LinkHealthDashboard.tsx:578, 604` (before the fix) | Correct the two sentences | #673, `558505a2c` | Production scan 142: 16 archived links described as moved | Production names them as archived, removed or moved | **confirmed**: production: 16 links named as archived, removed or moved (`phase5/after-673-prod.txt`); second review (`phase4/V/673-v2.md`, `673-v1.md`) |
| 51 | A late "page did not open" notice scrolled the field being typed in off a phone screen | `client/src/components/auth/CustomSignIn.tsx:100, 338` | Do not scroll to the timeout notice while a text field has focus | #675, `ce45cfb51` (release 17) | Local: the field moved from 266 px to 561 px, off screen | Local: it stays at 266 px | **confirmed**: the field stays at 343 px when the notice appears; on the old build it went to 561 px (`before-675.txt`, `after-675.txt`). The 266 px figures are local |
| 54 | In Safari a message covered the button just pressed | `client/src/components/ui/toaster.tsx` | Place the message against the pressed button | #679, `9313812b6` (release 25) | Over the Share button (WebKit) | Above it | **confirmed**: production, WebKit: the message at 409 to 487 px no longer covers Share at 562 to 606 px (`phase5/after-679-webkit.txt`); second review (`phase4/V/679-v1.md`). Not a real Safari or iPhone |
| 59 | In Safari's engine, a page whose own file failed once stayed on the error card, also after "Reload page" | `client/src/App.tsx` (`lazyRoute`): the engine refuses the failed file by its address, even after a reload | After a reload, or in a tab that has already reloaded itself for this, ask for the failed page file once more under a new address, at most once per page load; sign-in is left out | #685, `e8eb835f5` (release 30) | Stays on the error card after "Reload page" (WebKit, local) | The page opens (WebKit, local) | **confirmed** in Safari's engine: "Reload page" opens About after its file failed (`phase5/release-30-live.txt`, `phase4/V/685-v2.md`). Real Safari not tried. A page opened while offline keeps the card |

### Live with limited proof (22)

| # | Bug | Cause (file:line) | Fix | PR and commit | Before | After | Live check |
|---|---|---|---|---|---|---|---|
| 6 | Link health missed some redirects and counted others wrongly | `server/services/linkHealthService.ts:329-343`; `linkRemediation.ts:74` | Keep the browser check's final address; compare parsed addresses | #626, `820334d9c` | Browser-only redirect not listed; upper-case host counted | Listed; not counted. Applying an address change does not fetch the link again | live. The scan due about 22:00 UTC 2027-01-02 is the check; its result is not recorded here (before: job 142, 23 redirects) |
| 7 | "New for you" skipped resources approved long after they were added | `server/services/digestService.ts:356, 360` | Use the approval date | #627, `5faea12b1` | Approved today, added 10 days ago: 0 items | 1 item | live, limited proof: the preview works on production, but its three items would be listed by the old code too (`phase5/reproof-7-3.txt`) |
| 9 | A failed direct import could leave two failed rows and no history | `server/github/syncService.ts:918-926` | Reuse the row; a status write error no longer stops the history | #629, `2d00b1d31` | 2 queue rows, 0 history, 500 | 1 and 1, 422. A database loss at the queue write now answers 200 "partial" instead of 503 | live. Needs a failed import; local proof only |
| 11 | One dropped connection failed a whole link scan | `server/services/linkHealthService.ts:357-368` | Retry both reads | #631, `272a807d9` | Scan `failed` | Scan `completed`, 3 of 3 | live. Needs a dropped connection; local proof. That the scan due about 22:00 UTC 2027-01-02 completed is not recorded here |
| 13 | The list import dropped valid entries without a warning | `server/github/parser.ts:180-203` | Read more line shapes; warn about the rest | #633, `e31e8d9a7` | Local, awesome-rust preview: 1,488 entries | 2,154, with a warning for lines not read | live, limited proof: both recovered entries are in the production log; the old parser was compared locally; warning texts are not logged (`phase5/reproof-13.txt`) |
| 22 | The learning streak used the server's days | `server/routes/domains/user-features.ts:823-837` | Use the member's time zone | #642, `e5a2b4f4a` (release 16) | 1 day for two days in New York | 2 days | live, limited: the page sends the member's zone (`phase5/after-642-prod.txt`); the member has no recent saves |
| 25 | A refused category's error landed on a newer choice | `client/src/components/ui/suggest-edit-dialog.tsx:551-574` | Mark the field only while it holds the value sent | #645, `6ae24912c` (release 18) | The new choice marked wrong | Not marked; message beside Submit | live. Needs a refused category; local proof |
| 26 | The repair plan stayed on the old scan | `client/src/components/admin/LinkHealthDashboard.tsx:326-333` | Refresh the plan when a scan finishes | #646, `80abd8262` | "No scan has finished yet" after a scan | Plan follows each scan | live. Needs a scan that finishes while the page is open; local proof only |
| 29 | Pending discoveries missed a run's last finds | `client/src/components/admin/ResearcherTab.tsx:300-303` | Read the list again when a run ends | #649, `5478872ae` (release 20) | "No pending discoveries" beside "1 pending" | The discovery is listed | live. Shows only with the next real research run |
| 31 | A finished journey stayed "completed" after a required step was added | `server/repositories/LearningJourneyRepository.ts:609-618` (only removal re-read progress) | Work out progress again when steps change | #651, `88e599eb7` (release 21) | "Completed" at 50% | It reopens at 50% | live. Needs a journey enrolment, which no QA run creates; local proof only |
| 34 | Sign-ups never reached Mixpanel, PostHog or Amplitude | `server/clerkAuth.ts:196-198`; `client/src/lib/analytics.ts:313-321` | Send the event from the browser to every tool | #654, `9707584fe` | GA4 and Replit only | One per tool, once | live; admin sign-in works (`phase5/release-12-live.txt`). The event shows only with the next real sign-up |
| 36 | A finished journey's completion date moved on later writes | `server/repositories/LearningJourneyRepository.ts:800` | Keep the first date | #658, `d6509dce6` (release 21) | Three writes, three dates | One date | live. Needs a journey enrolment, which no QA run creates; local proof only |
| 37 | Sign-in form did nothing offline in two places | `client/src/components/auth/CustomSignIn.tsx:167-170, 287` | Reset without the network guard; try an invitation once online | #656, `110cd38d8` (release 16) | "Use a different email" did nothing; invitation never tried | Both work | live; password sign-in works (`phase5/release-16-signin.txt`). The offline cases are local proof |
| 40 | Delete was offered for topics that unpublished resources still use | `client/src/components/admin/GenericCrudManager.tsx:2991-2992` | Lock Delete on the count of every status | #660, `fe3cd2dcf` (release 19) | 0 shown, Delete enabled, then refused | Delete disabled with the reason | live, limited proof: production has no topic with only unpublished resources; the locked button is local proof (`phase5/reproof-40.txt`) |
| 43 | Deleting the only user on the last page left an empty table | `client/src/components/admin/UsersTab.tsx:142` (no page clamp before the fix) | Go back to the last page | #663, `f478f3907` (release 15) | "No users found", no pager | Page 1 with 20 users | live. A production check is not safe: it deletes a real account; local proof |
| 46 | Closing an enrichment run focused an unrelated Retry button | `client/src/components/admin/enrichment/EnrichmentPanel.tsx:53` | Choose the checked option first | #666, `1a5fd9d8d` (release 18) | "Retry" focused | The start form focused | live. Needs a failed request; local proof |
| 47 | With 250 or more digest members, queueing never finished and nobody got a digest | `server/services/digestService.ts:529` | Bracket the opt-in test | #667, `0a28e52f0` | 250 of 251 queued, queries never stopped | 251 queued in 346 ms | live; the digest cycle finishes (`phase5/release-7-live.txt`). The 250-member case is local proof only |
| 52 | A member with a confirmed new primary email was refused on every submission | `server/routes/domains/catalog-contributions.ts` (`refuseUnconfirmedEmail`) | Accept the provider's confirmed primary address for an account that has contributed since the address check began; tell the others what to do | #676, `951999700` (release 29) | Refused, with no way through | Accepted (local) | live, limited proof: the notice code is on production and `/submit` opens for a member without it, nothing was sent; the changed-address case is shown locally (`phase5/release-29-live.txt`). Passed on the third head (`phase4/V/676-recheck.md`). Two limits: a member whose only contributions are older than December 28 is still refused, but can now add the address and send; contributions made while someone was an admin count towards this |
| 53 | A cancelled research run had no closing audit row, and a resumed one had two | `server/ai/researchService.ts` (`cancelJob`); `server/ai/researchAudit.ts` | One writer per run, under a lock | #678, `b83c5fb04` (release 22) | 0 rows and 2 rows | 1 row (a successful end was not run) | live (release 22). Shows with the next cancelled run |
| 55 | On a shared browser the next member saw the former member's private search | `client/src/hooks/useAuth.ts` (`clearSignedInClientState`) | Settle the saved searches on every sign-in answer | #680, `7a2431cb3` (release 26) | The former member's text in the field | Removed | live, limited proof: a search stored before the release is dropped once and a foreign owner mark clears it; a real change of member was not done on production (`phase5/release-26-680-*.txt`, `phase4/V/680.md`) |
| 56 | Sign out can show "signed out" while the session is still active, or do nothing without a message | `client/src/hooks/useAuth.ts:108-115` (before the fix): the page said signed out without the sign-in service confirming it, although the request that ends the session had been lost while our server still answered | Say signed out only when the sign-in service confirms it, else keep a message and "Try again"; if that service's client never loaded, "Try again" reloads | #686, `66362ec5e`; #688, `3fab0bdb4` (release 31) | In WebKit, Chrome and Firefox sign-out can end on "Sign in" with no message while the session stays active; from the account menu and Profile this is so in all three, and from `/logout` in WebKit and Chrome (Firefox not run there). When the sign-in provider never answers, all three show no message for at least 45 s, where the test stopped. The next person to open the site is signed in as the member: in Chrome and WebKit after the tab or the browser was closed, in Firefox after the tab was closed (Firefox after closing the browser: not known). A normal sign-out ends the session in all three | Local: 14 faults by 4 ways of signing out in WebKit and Chrome with no false "signed out" (`phase4/V/686-v4.md`, on `9c853a41d`, before #688 was added); more cases in three engines (`phase4/V/686-v3.md`). #688 was checked on `f43b418aa` in three engines, not with the whole set again (`688-v1.md`) | live with limited proof: release 31. The new code is served, signed-in pages showed no alert and a draft survived a reload; nobody signs out on production, so sign-out itself is shown on local builds only (`phase5/release-31-live.txt`) |
| 58 | "Sign out all devices" left sessions beyond the first 10 signed in while saying "Signed out everywhere" | The list of sessions was read without a limit, so only the first page was ended (`server/routes/domains/auth-user.ts`, the `logout-all` route; review: `phase4/V/684.md`) | End every session | #684, `d953c5070` (release 27) | 12 sessions: 2 stay signed in (local) | 0 stay, also with 35 | live, limited proof: the page and its dialog checked, no sign-out performed (`phase5/release-27-live.txt`) |

### Not live yet (0)

None: no pull request of the round is left open.

### Not reproduced, or not bugs

| Suspect | Result | Evidence |
|---|---|---|
| A search for "chroma key" finds Chrome tools | Not a bug: a missing synonym, which improvement 4 would cover | `phase4/D/results.md` |
| Admin log paging can stick | Not reproduced on production in 84 requests; seen only by calling the function directly | `phase1/D/findings.md` |
| A refused submit field stays off screen | Not reproduced in 6 tries at 390x667; a phone keyboard was not tested | `phase4/C/results.md` |
| A refusal after a redirect judged by the first host | Not reproduced; needs the Internet Archive to refuse a connection | `phase4/D/results.md` |
| 50 database timeouts | No visitor route failed; no code fault found. Measuring server pauses is improvement 18 | `phase4/D/sheet.md` |
| 403 answers on listing pages | Given by the hosting edge, not the app; December's cause not established | `phase4/D/api403.md` |
| Related list repeats a destination | The code gap is real, but 0 such pairs exist in 4,267 live resources | `phase4/D/sheet.md` |
| Stale admin totals, narrow scan timing | Normal caching, or too narrow to matter | `phase4/A/sheet.md` |
| Bulk approval of more than 5,000 items | Dropped as theoretical: it needs more than 5,000 finds | `phase4/PACKAGES.md` |
| `?page=` moves send no page view | Documented as the rule; not a bug | `phase4/PACKAGES.md`, `phase1/F/repro.md` |
| `page_type` spelled two ways | Deliberate; queries must handle both | `phase1/F/repro.md` |
| 271 open review threads | 149 not bugs, 36 already fixed, 70 still hold, grouped into 35 suspects, 9 dormant, 7 need the running app. 21 of the 35 suspects now have a live fix with a row in section 5; the others are listed with them | `phase1/A/threads.md`, `phase1/A/threads-unclear.md` |

## 6. What could not be verified, and why

- **Fixes on production.** 36 rows are confirmed there. 22 more are live with limited proof: they need a fault, timing, account or data that cannot be used safely on production, or a check that is still to run. Row 6's check, the link scan due about 22:00 UTC 2027-01-02, is not recorded here.
- **No live check possible or safe:** row 29 (#649) shows only with a real research run; row 34 (#654) needs a real sign-up; row 43 (#663) needs a real account deleted.
- **What only a real run can show**, after a second review passed: that the last finds of a real research run arrive in the order driven (#649, `phase4/V/649-v2.md`); a research run that ends successfully, and its turns and cost when another server cancels it (#678, `phase4/V/678-v2.md`). The second review of #660 did not cover bulk selection, one topic name under two parents, or a change by someone else while the list is open (`phase4/V/660-v2b.md`).
- **Walk through production** (release 29, `951999700`): no findings, at 390 and 1440 px, signed out in Chrome, with four page types in Safari's engine and four member pages opened. Not real Safari and no phone (`phase5/walk-release-28.md`).
- **Crawlers and browsers.** Crawler pages and browser pages match for every public page type this round touched (38 addresses, `phase5/crawler-match.md`). Repeated on `951999700` with 15 addresses, signed out at 1440 px: all 15 the same, with a control that fails on purpose (`phase5/crawler-match-2.md`). On the final release (`3fab0bdb4`) the 15 are the same again (`phase5/closing-crawler-spot-final.txt`). Two older differences remain: `/?tags=...` gives crawlers the unfiltered home page, and structured data is removed when a page is reached by a link inside the site.
- **Not verified in the merged PRs, up to release 31** (from `phase4/V/` and later checks):
  - **Real Safari, iPhone and touch.** No real Safari or iPhone (#662 and the rest). Real touch input (#624, #635). The phone's or Mac's own share sheet (#634). Phone keyboards and touch scrolling. Safari's engine and Firefox were driven only in some checks, in automated builds: not for #654 (both) or #657 (WebKit), and forced colors in WebKit were not tried for #664.
  - **Screen readers and keyboard.** No real screen reader. Keyboard use of #646, which changed no control, was not driven.
  - **Phone width and admin screens.** 390 px for #625, #632, #638, and the import warning of #633 (captured at 1440 only). The admin pages for #626, #629 and #631 in a browser.
  - **Real sign-in provider and sign-up.** The real sign-up form and social sign-up, which have a human check (#654); the analytics file failing to load during sign-in, and unmounting the component (read in code only). A live member's refusal with 401 (#647), and a default read that turns 401 into signed-out (#640). Requests with an API key (#621). The refusal for an unverified email was not repeated on the last head of #624.
  - **Real email.** No digest or notice was delivered to a mailbox (#627, #667).
  - **Real vendor servers.** Delivery of events was not seen (#623, #632, #640, #647); GA was not seen on the reload rows of #625.
  - **Backup and other work during GitHub jobs.** The catalog reads of validation and link scans beside a GitHub job (#636; a production backup during one did complete, row 16). GitHub sync, import, enrichment and link repair running against a build (#644, #648). The remediation plan during a full-catalog scan (#646).
  - **Real GitHub and real waits.** A fetch from the real GitHub (#629). The 90-minute recovery (#631). The default port in a real link scan (#626). An answer of 503 with `Retry-After` (#647).
  - **Since release 15.** A browser set to a zone other than New York, and streak speed with thousands of saves (#642). Picking by keyboard, and applying an AI suggestion while sending (#645). A real Clerk member (#651, #655, #658), and 1,000 progress updates against the real database (#651). Firefox, Safari, a refused reset and a full offline load (#656). A real browser page-cache restore and the GitHub, Apple and X buttons (#661). A real screen reader and a phone keyboard (#675).
  - **From the later verdicts.** The admin page in a browser (#636). Tag cells beyond 8 awkward rows (#638). The page at 390 px and a Clerk member; the local owner was used (#639). Firefox, Safari, session replay with recording on, the 5-minute diagnostics timer (read in source only) and a later change of the library's transport: the hook is undocumented, so check it on every upgrade (#650). The cause inside WebKit was not established (#670). iPhone Safari newer than the 18.6 simulator, a real phone, Mac Safari and Firefox for Android (#671). A real iPhone with its toolbar and safe area (#679).
  - **Back button (#671).** Pages are sent with `no-store`, so Chrome and Firefox did not keep them for Back in the test; the macOS WebKit engine did (`phase4/V/671.md`).
  - **Speed library loaded later (#682).** Behavior after a back/forward-cache restore is UNVERIFIED: no engine restored the page in either build. Real Safari, a shift caused by a slow font, and how often real visits hide a page before the file arrives (`phase4/V/682-results.md`).
  - **Data and files.** The CSV in Excel, Numbers or Sheets, and a partial category selection (#638). PDF readers other than Chrome's engine (#641). The admin CSV and Markdown exports (#648). How many old pending rows production holds, and the GitHub review queue, which still compares timestamps (#637). Link repair restoring an earlier approval date (#627, read in code). Publishing through the share button's own assertion (#630).
- **Server log after the releases.** Warnings and errors from 05:25 to 09:48Z (releases 1 to 27) showed no new fault against the 4.4 hours before; log lines carry no account or browser, so our own traffic is separated from visitors' by time only (`phase5/logs-after-releases.md`). The 74 database timeout lines from the short-lived extra instance that each publish starts, which serves no request, are a known older item (96 such lines from 12-27 to 12-31), not a bug of this round.
- **Known faults left after this round's releases.**
  - Notifications, small and older than this round: if Pause, Resume or Unsubscribe all fails, an unsaved flip of a switch that action touches is replaced by the saved value, with an error shown; nothing stored is lost.
  - Sign out, during an outage at the sign-in service: the header can show "Sign in" although the session lives (the same on main before the fix, by reading the code). After a reload, or Back from `/logout`, there is no message and no Sign out control until the service answers again; a draft is kept.
  - Sign out: a very late answer can clear a draft that a second member has started meanwhile (the same before the fix).
  - Sign out: an owner session that could not be ended stays valid in that browser for up to 12 hours; the page warns, and Try again ends it.
  - Sign out: search words stay in the open tab's storage until the tab is closed (the same before the fix).
  - Sign out: the `logged_out` count is slightly low in rare cases.
  - Sign out was not tried on a real iPhone.
  - The raw sign-out logs are kept locally and not published; the verdicts named in row 56 are in the archive.
  - Sign out: two Firefox groups were not finished on the final head of #686: three owner tabs, and the expired-token cases.
  - Sign out: after all calls to the sign-in service fail and then recover, Chrome can keep the failure message although the session has ended (the same on main).
  - A message still covers the "Report broken link" button after Send in Safari's engine (390 px, signed in), before and after #679; Chrome and keyboard use are fine. Cause: when the dialog closes, the last pressed button (Submit) is gone and Safari never focused the report button, so `toaster.tsx` has nothing to keep clear. Likely fix, not tried: fall back to the last pressed button still on the page (`phase4/V/679-v1b.md`).
  - If Amplitude's first upload after reconnecting is answered 503, its library drops the events it held offline. This happened before the round too, with no Decline (`phase4/V/650-final.md`).
  - In Safari's engine, a page whose files failed while offline is not requested again, even after a reload; a new tab works. No fix was shipped: the retry broke sign-in, and blocking the request would stop cached pages opening offline (`phase4/B/routes/`). #685 (release 30) covers only a page file that failed on its own; a page opened while offline keeps the card.
  - A finished journey's completion date resets if a step is made required and then optional again. A journey reorder at the same moment as a step edit can answer 503; this happened before the round too (`phase4/V/`).
  - The admin topic lists can keep an old count, and an old Delete state, until the page is reloaded. Deleting the last resource in the Resources tab does refresh them (`phase4/V/660-v2b.md`).
  - On wide screens the reason a Delete is locked shows only on hover and to screen readers, as before this round (`phase4/V/660-v2b.md`).
  - A page left while loading is still counted as an error on iOS Safari (#671 is a partial fix).
  - A fast double press on Resolve shows the success message and "already resolved" together (#652).
  - In Safari's engine, after Decline and then Allow in a second tab, the first tab's next page view does not reach Amplitude. It did so before this round too; the cause was not looked into (`phase4/V/650-v1.md`).
  - The link scan dialog does not mention archived links.
  - The "catalog has grown" hint can stay silent.
  - Japanese text in the PDF export is still shown as `[?]`.
- **Side effects of this run on production.**
  - The signed-in checks of #636, #652, #660 and #665 (run `20270102T084558Z`): audit-log rows that stay, one resource view row of the audit member, one extra backup, and one test resource that was public for a few seconds (no digest ran). The test resource was removed (`phase5/cleanup/20270102T084558Z.txt`).
  - Two false broken-link reports. One for `/resource/185059`, from a simulated 404 in an early try of #640. One possibly for `/r27-no-such-page`, from a check of #623 whose block did not work.
  - One consent banner count (a banner-shown ping during the #632 check).
  - Five audit-log rows of QA run `20270102T062208Z`. Its resource, edits, collection and bookmarks were removed.
  - The audit member's preference revision number moved; the topics were restored and compared equal.
- **Real sign-up form.** It has a human check, which nobody worked around. Development members were made through the sign-in provider's development interface.
- **Sign-up analytics (row 34).** Driven locally with development members. The sign-up form, social sign-up and a submission as the first request were not driven.
- **Real devices.** Real phones and real Safari were not driven in the research either (`phase1/C/findings.md`, `phase4/C/results.md`).
- **Signed-in and admin behavior of earlier PRs.** See "in the live commit only" in section 2.
- **PostHog, GA4, Mixpanel and Search Console.** No working route from here (`phase1/F/findings.md` section 4).
- **Anything older than 7 days in the server logs.** They are deleted.
- **Who the visitors are.** Neither audience rule proves a person, and our own test visits remain in the current period.
- **Exact repeats of the readout.** The section 7 queries were run again and match section 3; some section 3 figures have no saved query (see "What can be run again" there).
- **The phone placement guardrail.** The sample was too small to run it.
- **Topic guides (`75c17f9ad`).** They reached production with release 1. One page was checked at 390 px (`phase5/release-1-guide-390.png`), and the guide pages were read on production in both the crawler and the browser version (`phase5/crawler-match.md`).

## 7. Queries to run again seven days after the last deploy

Source: `phase1/F/findings.md` section 5. The queries the readout actually ran, including referred visits, sources and landing pages, are in `phase2/QUERIES.md`.

Last deploy: 2027-01-02, 11:55:38 UTC (release 31). The re-check is on 2027-01-10. Read full UTC days from 2027-01-03; seven of them are 01-03 to 01-09, complete from 01-10 00:00 UTC.

**How to run them.** Replit Analytics, one SELECT at a time. Replace `F` with the filter below. Add the seven-day window to it, for example `AND created_at >= '<start>' AND created_at < '<end>'`, and compare with the seven days of the same weekdays before the deploy. Leave out the run's own test windows. Each query was run on 2027-01-02, over 12-26 to 01-01, and answered; the missing-page and search queries were then corrected to match section 3 and run again (`phase5/section7-dry-run.txt`). A dry run of this section took 8 read-only questions to Replit's assistant, and all the queries here now match section 3. The earlier forms of Q1, Q3, missing pages and search use failed when `F` sat after a join (`event_data` also has `created_at`), so `F` now filters `website_event` in a subquery. Keep it that way.

**Filter `F`:**
```sql
hostname = 'awesome.video'
AND NOT (toDate(created_at) BETWEEN '2026-12-12' AND '2026-12-18')
AND multiIf(
  (os LIKE 'Windows%' AND screen='1280x1200') OR (os='Mac OS' AND screen='1366x1366') OR (os='Linux' AND screen='1280x1280'), 'likely_automation',
  (os LIKE 'Windows%' AND screen IN ('1280x720','800x600')) OR ((os LIKE 'Windows%' OR os IN ('Mac OS','Linux')) AND toInt32OrZero(splitByChar('x',screen)[1]) BETWEEN 1 AND 499), 'uncertain',
  'likely_person') = 'likely_person'
```

**Q1, LCP p75 by page type** (target: category at most 2,500 ms):
```sql
SELECT pt.string_value AS page_type, quantile(0.75)(v.number_value) AS p75_ms, count() AS samples
FROM event_data v
JOIN event_data m ON m.event_id=v.event_id AND m.data_key='metric_name'
JOIN event_data pt ON pt.event_id=v.event_id AND pt.data_key='page_type'
JOIN (SELECT event_id FROM website_event WHERE F) e ON e.event_id=v.event_id
WHERE v.event_name='performance' AND v.data_key='value' AND m.string_value='lcp'
GROUP BY pt.string_value
```

**Q2, resource visits that go on** (target: at least 12%):
```sql
WITH v AS (SELECT visit_id,
  countIf(event_name='resource_viewed') AS seen_n, minIf(created_at, event_name='resource_viewed') AS seen_at,
  countIf(act) AS acts, maxIf(created_at, act) AS last_act
 FROM (SELECT visit_id, created_at, event_name,
   event_name IN ('resource_next_step_clicked','related_resource_opened','related_category_opened')
   AND event_id NOT IN (SELECT event_id FROM event_data WHERE data_key='surface' AND string_value='tag_single_result') AS act
   FROM website_event WHERE F)
 GROUP BY visit_id)
SELECT countIf(seen_n>0) AS resource_visits, countIf(seen_n>0 AND acts>0 AND last_act>=seen_at) AS went_on FROM v
```

**Home visits with no second page view** (target: at most 60%):
```sql
WITH v AS (SELECT visit_id, argMinIf(url_path,created_at,event_type=1) AS first_path,
  countIf(event_type=1) AS pages, uniqExactIf(url_path,event_type=1) AS paths
 FROM website_event WHERE F GROUP BY visit_id)
SELECT countIf(first_path='/') AS home_visits, countIf(first_path='/' AND pages=1) AS one_view,
  countIf(first_path='/' AND paths=1) AS one_path FROM v
```

**Q3, site errors** (target: under 0.5% of all visits that pass `F`):
```sql
SELECT t.string_value AS error_type, d.string_value AS detail, uniqExact(e.visit_id) AS visits
FROM event_data t JOIN (SELECT event_id, visit_id FROM website_event WHERE F) e ON e.event_id=t.event_id
LEFT JOIN event_data d ON d.event_id=t.event_id AND d.data_key='detail'
WHERE t.event_name='site_error' AND t.data_key='error_type'
GROUP BY t.string_value, d.string_value
```
The target needs the total as well:
```sql
SELECT uniqExact(visit_id) AS all_visits, uniqExactIf(visit_id, event_name='site_error') AS error_visits
FROM website_event WHERE F
```

**Missing pages by reason** (as section 3 counts them: everything but known automation, outage week included; replace `W` with the window):
```sql
SELECT d.string_value AS reason, count() AS events, uniqExact(e.visit_id) AS visits, uniqExact(e.url_path) AS addresses
FROM event_data d JOIN (SELECT event_id, visit_id, url_path FROM website_event
  WHERE hostname = 'awesome.video' AND W
    AND NOT ((os LIKE 'Windows%' AND screen='1280x1200') OR (os='Mac OS' AND screen='1366x1366') OR (os='Linux' AND screen='1280x1280'))) e ON e.event_id=d.event_id
WHERE d.event_name='page_not_found' AND d.data_key='reason' GROUP BY reason
```

**Sources and landing pages** (section 3's open rates by source, such as Google against no referrer, come from the `PEOPLE` query in `phase2/QUERIES.md`, not from this one):
```sql
WITH v AS (SELECT visit_id, argMinIf(url_path,created_at,event_type=1) AS landing,
  argMinIf(referrer_domain,created_at,event_type=1) AS ref, argMinIf(utm_source,created_at,event_type=1) AS utm
 FROM website_event WHERE F GROUP BY visit_id)
SELECT ref, utm, landing, count() AS visits FROM v GROUP BY ref, utm, landing ORDER BY visits DESC LIMIT 100
```

**Search use** (as section 3 counts it: all audiences, outage week left out; replace `W` with the window):
```sql
SELECT s.string_value AS surface, count() AS searches, uniqExact(e.visit_id) AS visits,
  countIf(n.number_value=0) AS zero_results
FROM event_data s JOIN (SELECT event_id, visit_id FROM website_event
  WHERE hostname = 'awesome.video' AND W
    AND NOT (toDate(created_at) BETWEEN '2026-12-12' AND '2026-12-18')) e ON e.event_id=s.event_id
JOIN event_data n ON n.event_id=s.event_id AND n.data_key='result_count'
WHERE s.event_name='search_performed' AND s.data_key='surface' GROUP BY surface
```

**Cookie choice:** the admin report `GET /api/admin/consent?days=7`, granted divided by shown, by device size. `days=7` returns 8 calendar days, and it has no outage or audience filter. It needs an admin session: it was run on 2027-01-02 through the audit admin session and answered 200, with rows per day, outcome, `viewportClass` and template.

### Events whose meaning changes when the fixes go live

Source: `phase4/F/sheet.md` and the PR texts. Record each release time, and do not compare these across it.

| Event | From | Effect on the numbers |
|---|---|---|
| `resource_viewed`, `select_content`, member view rows | #625 | Fall slightly: failed, removed and abandoned loads no longer count. This is the base of Q2, so its rate can rise a little with no change in behavior |
| `resource_viewed`, `select_content` | #632 | Rise in GA4, Mixpanel, PostHog and Amplitude. Replit unchanged |
| `content_shared`, `share` | #634 | Fall: closed share sheets no longer count. Some move from `web_share` to `clipboard` |
| `api_performance` | #640 | GA4 only: status 0 falls to real network failures |
| `site_error` with `api_error`, GA4 `error` | #647 | Will rise, because failed search, related, resource and journey reads start to report; 404 and 410 stop. The error target needs a new baseline |
| `sign_up_completed` | #654 | Will start to arrive in Mixpanel, PostHog and Amplitude; the property is `signup_method`, and ad blockers now block it |
| Dead-link log lines | #623 | Fall: removed resources are no longer logged. `page_not_found` is unchanged |
| `site_error` with `api_error` or `page_load_failed` | #671 (release 17) | Falls: a page left while loading no longer counts. Do not read the fall as fewer failures |
| Every Amplitude event | #650 (release 23) | Falls slightly: events still queued when a visitor declines are no longer uploaded |
| `performance`, `inp` | #682 (release 28) | A click or key press of 40 to 103 ms made before the speed library arrives is lost unless it is the first one, so some visits record a lower value. Values of 104 ms and up are unchanged, so the count of slow interactions (over 200 ms) is not affected |
| `performance`, all five | #682 (release 28) | A visit in which the library file never arrives sends none, and one declined before it arrives sends none (before: FCP and TTFB had already gone to Replit). In Safari and Firefox a page hidden before the file arrives sends no FCP or LCP. On slow connections FCP, TTFB and LCP take the page address and the admin and QA-path check of the moment they are sent |
| `logged_out` | #686 (release 31) | Falls: a sign-out that did not happen is no longer counted. One found out only later is not counted either |
