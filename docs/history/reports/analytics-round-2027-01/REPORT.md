# Analytics round, January 2027

**DRAFT, state of 2027-01-02.** The bug table and the release facts change until the last deploy.

The request: map what is live, read the analytics, suggest 25 improvements without building them, and fix and ship 25 bugs.

**Evidence.** File names such as `phase2/READOUT.md` are relative to the run's evidence folder, which is not on `main`. Where a figure has no file beside it, it comes from the file named at the top of its section. All times are UTC.

## 1. Outcome

<!-- LEAD: fill in after the last release. -->
> **TO FILL:** final production commit and time; number of bugs live and confirmed out of 25; releases made; what the owner needs to decide.

At the time of this draft, the last release recorded here is `c3450910a`, and 6 bugs are live and confirmed (`phase5/`).

## 2. Live-state map

Source: `phase1/LIVE-STATE.md`, for production `68bf81287` on 2027-01-01 and 01-02, before this run's first release. "Works" means seen on production in this run. "In the live commit" means the code is there, but nobody saw it behave.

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

**Mobile profile before the fixes** (`phase1/B/mobile-profile.md`): production `68bf81287`, 390x844, 150 ms latency, 1.6 Mbps, 4x slower processor, no cache. Median of three loads; the resource page has four, including one 2,872 ms outlier that was kept.

| Page | LCP ms | Ready ms | CLS |
|---|---|---|---|
| `/` | 1508 | 3329 | 0 |
| `/category/players-clients` | 1636 | 3253 | 0 |
| `/subcategory/adaptive-streaming` | 1588 | 3194 | 0 |
| `/tag/streaming` | 1136 | 3399 | 0 |
| `/resource/190152` | 1394 | 2807 | 0 |

> **TO FILL:** the same profile after the last release, with the same drivers.

## 3. Analytics readout

Source: `phase2/READOUT.md`; the SQL behind it is in `phase2/QUERIES.md`. The admin figures were recomputed from `phase2/admin-*.json` for this report and match.

### Periods and audience

- **Current:** 2026-12-05 to 2027-01-01, without 12-12 to 12-18, when the domain did not resolve (21 days).
- **Previous:** 2026-11-07 to 12-04, without 11-14 to 11-20 (21 days, same weekdays).
- **Documented rule (`likely_person`):** everything except known automation and uncertain screens (`docs/ANALYTICS.md`, "Audience estimates and comparisons"). It is an upper limit: bots with ordinary screens remain in it.
- **Referred visits:** a check on that rule. Only visits sent by another site or a search engine, without known automation or uncertain screens. Visits with no referrer opened a resource link 1.0% of the time (71 of 6,949); Google visits did so 32% of the time (384 of 1,194). These source counts (6,949 plus 1,345 referred, 8,294 visits) do not drop desktop screens under 500 wide; the documented rule gives 8,212.
- **Our own traffic:** the run's test visits at the end of December are not removed.

### The four targets

| Target | Documented rule: previous | Documented rule: current | Referred: previous | Referred: current | Result |
|---|---|---|---|---|---|
| Home visits with one page view, at most 60% | 281/398 = 70.6% | 301/478 = 63.0% | 66/112 = 58.9% | 48/91 = 52.7% | Not met by the documented rule, but improved. Met by referred visits, on a small sample |
| Resource visits that go on, at least 12% | 138/2,895 = 4.8% | 100/3,997 = 2.5% | 131/1,456 = 9.0% | 89/1,215 = 7.3% | **Not met, and lower, by both** |
| Visits with a site error, under 0.5% | 46/4,138 = 1.11% | 38/8,212 = 0.46% | 10/1,640 = 0.61% | 3/1,345 = 0.22% | Met by both; narrowly by the documented rule |
| Category page LCP p75, at most 2,500 ms | Not read | 3,691 ms (38 samples) | Not read | Not read | **Not met**, on few samples |

- The two "go on" columns use slightly different definitions. The documented-rule query leaves out links from single-result tag pages; the referred query keeps them and ignores order. Compare each only with its own previous period. Neither compares with December's 7.3%, which counted fewer events.
- The error rate is probably too low: failed search, related and resource reads were never reported (suspect B2, section 5).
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

Release facts: `phase1/A/findings.md`; readings: `phase2/READOUT.md`. Timing alone does not prove a cause.

| Change seen | What shipped nearby | How far the data goes |
|---|---|---|
| Tag page CLS p75 0.272 to 0.002; loads over 0.1 went from 18 of 33 to 0 of 15 | #574, 2026-12-27: home and tag pages no longer jump | Fits the fix. Few samples; the later part includes our own browsers |
| LCP p75 before and after 12-27: tag 5,487 to 4,364 ms (34, 15); category 3,930 to 2,968 (12, 27); subcategory 3,919 to 4,072 (18, 18); resource 2,772 to 2,472 (832, 354) | The 2026-12-27 releases together | Only the resource page has a large sample. No single PR can be credited |
| Home visits with one page view fell | #520 (12-04) added category links, later replaced by topics (12-22); #574 | Cannot be separated. The retired buttons are not proposed again |
| Resource visits that go on fell | #521 (12-04), the 12-27 layout change and #582 (12-28) changed the next-step choices | No cause established. The documented-rule count of resource visits also grew 38%, probably with bots |
| Site errors fell | #581 (12-28) reloads once per build; repeated errors are sent once since `e5ae2d9b8` | No cause established, and some failures were not reported |

### Other readings

- **Phone placement: no verdict.** 2 of 17 phone landers clicked (11.8%, 95% interval about 3% to 34%). The rule needs 60. Consented Amplitude visitors on clean days only.
- **Cookie choice:** shown 59,515; allowed 124; declined 133; dismissed 32. Phones: 54 of 776 allowed (7.0%). Desktop: 56 of 58,523 (0.1%), which fits mostly automated traffic.
- **Server page requests, class "human":** 168,511 to 280,610 (+67%). This includes bots with ordinary browser names, so it is not a visitor count.
- **Member features, 28 days, estimated real accounts:** 73 submissions by 63 people; 81 people signed in; 2 bookmarks; 2 favorites; 0 collections; 0 edit suggestions; 1 journey enrolment; no journey completed ever; no real digest opt-in ever.
- **Unconfirmed email:** 52 accounts refused in 7 days; 19 later submitted, 33 did not in that window; 36 fall outside our test windows but are not proven to be people (`phase4/D/sheet.md`).
- **Search (all audiences, our checks included):** search page 94 of 206 with no result (46%); quick search 18 of 82 (22%).
- **Missing pages, 12-05 to 01-01:** 625 missing-resource events over 514 addresses, all without a referrer, so guessed or stale addresses. Removed resources 18, unknown routes 27, unknown tags 12.
- **Errors, 12-05 to 01-01, outage week included:** `/api/home` network failures in 53 likely-person visits, 48 of them in the outage week (12-12 to 12-18) and 5 in the other three weeks, so the outage explains nearly all (count by day run on 2027-01-02); the same label was also recorded when a visitor only left a loading page (#671, not merged at this draft); 403 on page loads in 101 uncertain and 13 likely-person visits, answered by the hosting edge and not by the app, cause not established (`phase4/D/api403.md`).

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
| 9 | **Show the guide's advice on the resource pages it recommends.** On a picked resource, add "Our pick for: …" with a link to the guide. | The nine new guides hold 50 picks, each with a written reason (`server/topicGuides.ts`), shown only on the topic pages. In the current period 4,652 visits landed on resources, against 365 on subcategories and sub-subcategories together. | People landing on a recommended resource | More visits from those pages to the guide. Metric: clicks on the new link, and the go-on rate of picked resources before and after. | S | Low. Only 50 pages, so the sample will be small. |
| 10 | **Count referred people separately in the admin traffic report.** Record whether a page request came from another site, as a yes/no count only. | The server's "human" count rose 67% to 280,610, while referred visits fell 18% to 1,345. 6,949 visits had no referrer and only 1.0% opened a link; Google visits opened one 32% of the time. The report warns about this but can't split it (`AudienceReport.tsx`). | The owner, when judging whether a change worked | Overview shows a number that follows people, not bots. Metric: the referred count moves with Replit's referred visits week by week. | M | Medium. Needs a new value or column in `traffic_hourly`, so a schema review if a column. Some real visits send no referrer. |
| 11 | **Judge phone changes on all referred phone visits,** using Replit Analytics, not only visitors who accepted cookies. Write the new rule and sample size into `docs/ANALYTICS.md`. | The phone-placement test needs 60 visitors and has 17, so there is no verdict. Only 54 phone visitors allowed analytics in the period (7.0% of 776 banners). Replit already receives these events without that choice. | The owner; phone visitors, because decisions get made | Phone tests reach their sample. Metric: days needed to reach 60 referred phone landings. | S | Low. No code. Replit has less detail per visitor. Visitors who declined must stay excluded. |
| 12 | **Show whether a GitHub project is alive:** stars, last update and license on resource pages and cards. Refresh through the scan that already visits the links. | 2,400 of 4,267 resources (56%) are GitHub projects (live provider count). A sample of 100 carries no such facts. The research job already reads stars and last push for new finds (`researchService.ts:894-896`) but the pages never show them. | Developers choosing between tools | Visitors can rule out dead projects sooner. Metric: resource-open rate on GitHub pages with the facts against those without (34.5% for all referred resource visits now). | L | Medium. GitHub limits requests, so update in batches and show the date checked. Missing facts must read as unknown, not as bad. |
| 13 | **Give admins a list of searches that found little or nothing.** Keep each search phrase with a count and a date, no visitor details, and hide phrases seen only once. | 94 of 206 search-page searches found nothing (46%), and 18 of 82 in the quick search (22%); our own checks are included. Research works from a list of three gaps typed in by hand in December (`server/ai/searchGaps.ts`). | The owner when choosing what to add, then searchers | Gaps are filled from what people ask for. Metric: share of searches with no result, and how many listed gaps are closed each month. | M | Medium. People can type private text, so keep it briefly, drop anything like an address or email, and update the privacy page. |
| 14 | **Take "Skill level" off public pages and filters until enough resources have one.** Keep the stored values. | Live: 4,246 of 4,267 resources (99.5%) have no skill level. Resource pages still print "Skill level: Not yet classified" (seen on `/resource/190152`), and search offers the filter. | Everyone reading a resource or filtering a search | Fewer dead ends. Metric: uses of the skill-level filter and how often they end with no result, then no such filter at all. | S | Low. Saved links with `?skillLevel=` must still open. Journeys keep their own difficulty. |
| 15 | **Tell visitors when a resource is part of a learning journey.** Add "Step 3 of FFmpeg Mastery" with a link to that step. | One real enrolment in 28 days and no completion ever. 76 resources are journey steps (live), but the page names the journey only if you came from it (`ResourceDetail.tsx:792-798`). `/resource/185310`, step 1 of FFmpeg Mastery, doesn't mention it. | People who land on a learning resource from search | More journey views. Metric: clicks on the new link, then enrolments against 1 in 28 days. | S | Low. Uses space near the next steps, so place it where it doesn't push them down. |
| 16 | **List the strongest matches first on tag pages,** with title matches ahead of the newest additions. Offer "Newest" as a choice. | Tag pages list newest first. Live, "video-player" opens with TMPlayer, Plays and rpv. Of 2,337 visits landing on tag pages, 4 opened a link, though most of those visits are probably automated. Search already ranks title matches first (#522). | Visitors landing on a tag page | More tag visits that open something. Metric: opens per referred tag landing, a figure to record before starting. | M | Medium. The server page and the app must use the same order, and paging must stay stable. |
| 17 | **Name the request in "page failed to load" errors.** Carry the address pattern (never ids or words) from the failed request to the error report. | 101 uncertain visits hit a 403, 89 automated visits a 429, and 13 likely-person visits a 403, all reported as a status only; the 403s were answered by the hosting edge, not the app (`phase4/D/api403.md`). `ErrorPage.tsx:108` says the address isn't available there, because `ApiError` doesn't keep it (`queryClient.ts:15`). | Whoever investigates the next outage | Each failure points to a route. Metric: share of `page_load_failed` events that name one (0% now). | S | Low. Reuse the allowlist in `site-error-detail.ts` so nothing private is sent. |
| 18 | **Record server pauses next to database timeouts.** Log how late the server's own timer is running, and the connection pool's state, with each "Database query failed" line. | 50 timeouts of 10 to 22 s with a 10 s limit, all in background work. The likely cause is the host pausing the process, which the logs can't prove (`phase4/D/sheet.md`, D-N2). Nothing measures this today. | The owner; later, visitors, if it leads to a real fix | The cause is settled either way. Metric: share of timeouts that come with a long pause. | S | Low. One extra timer and two fields. It explains the problem and doesn't fix it. |
| 19 | **Keep warnings and errors for 30 days,** in their own small files, while ordinary lines still go after 7. | All logs are deleted after 7 days (`server/lib/logSinkStorage.ts:6`), yet our reports compare 21-day periods. The refused-email and timeout questions could only be answered for one week. | The owner and anyone tracing a fault | Faults can be compared before and after a release. Metric: oldest warning that can still be read. | M | Low to medium. A little more storage. The log reader needs a second location and a longer limit for these lines. |
| 20 | **Let the browser skip drawing cards that are off screen** on tag, topic and search lists (`content-visibility` with a reserved height). | In the mobile profile a tag page keeps the processor busy for 1,839 ms and a subcategory page 1,500 ms, against 752 ms on a resource page. The style isn't used anywhere in `client/src`. | Phone visitors on list pages | Less work before a list responds. Metric: total task time in the mobile profile. The saving is unknown until tried. | S | Medium. Wrong reserved heights would bring back page jumps, which #574 appears to have fixed on tag pages. Check Back, focus and find-in-page. |
| 21 | **Show matches while typing in the home search box,** reusing the quick-search list that Ctrl+K opens. | Of 484 visits landing on home (478 by the documented rule), 40 searched and 35 opened a link, so search is the most used way on. The box is a plain form that waits for Enter (`HomePresentation.tsx:635`). Quick search finds nothing 22% of the time, the search page 46%, though the two are used differently. | Home visitors, 52.7% of whom (48 of 91 referred) see one page only | More home visits that reach a resource. Metric: home visits with one page view, and searches that lead to an open. | M | Medium. Load the list only on first focus to protect the script budget. Enter must still open the full results. |
| 22 | **Merge "Favorite" into "Bookmark".** Move existing favorites into bookmarks and keep one save button. | 2 favorites and 2 bookmarks by real accounts in 28 days. Both buttons sit side by side on resource pages: one needs an account, the other works on the device. | Anyone who wants to save a resource; members with two lists | One clear way to save. Metric: saves per resource visit, guests included, against both buttons together today. | M | Medium. Member data moves, so back up first and keep the old table for a while. Recommendations read both lists. The owner should agree first. |
| 23 | **Offer feeds of new resources,** one for the whole site and one per category, for feed readers and chat tools. | No real account has ever turned on the email digest (3 test accounts did). `/feed.xml`, `/rss` and `/atom.xml` all answer 404 live. That developers would prefer feeds is judgment. | Developers who want updates without an account | A way to follow the site. Metric: feed requests per day by reader, and visits tagged as coming from a feed. | M | Low. Cache like other public lists, and include approved resources only. |
| 24 | **Let people try a journey without an account.** Keep completed steps on the device and move them to the account at sign-in. | Starting a journey asks for sign-in first (`JourneyDetail.tsx:622-638`). One real enrolment in 28 days, none completed. Guest bookmarks already work this way (`client/src/lib/guestBookmarks.ts`). | Learners who aren't members | More people start a step. Metric: journeys started and steps completed, guests counted separately. | M | Medium. Merging must not undo a member's progress. Do row 15 first: if few people reach journeys, this won't help. |
| 25 | **Give listed projects a "Listed on Awesome Video" badge** to paste into their README, offered on the contributor's approved items. | 73 submissions by 63 people in 28 days, the busiest member feature. GitHub is the second largest named source (64 visits, 13 opened a resource). No badge exists (`/badge.svg` is 404). That owners would use one is judgment. | Contributors, and people who find the site through their projects | More visits from GitHub. Metric: visits from github.com (64 in 21 days) and visits with the badge's tag. | S | Low. It could attract submissions made only for the badge, so offer it after approval only. |

**What to start first.** Rows 1, 7 and 8 are small and make pages lighter; 7 should come before 6. Row 10 or 11 should come before judging 2, 9, 15, 16 and 21, because the headline visit counts still hold many bots. Rows 5, 13 and 22 need the owner's agreement on names, privacy wording and member data.

## 5. The bugs

Sources: `phase4/LEDGER.md`, each lane's `phase4/<lane>/results*.md` and `sheet.md`, the PR texts, and the verdicts in `phase4/V/`. A bug counts toward 25 only when it is reproduced, verified by a separate reviewer, merged, live, and checked again on production.

**Count at this draft: 47 bugs. 6 live and confirmed, 6 live with the check open, 35 not live yet (6 of them merged).** Rows use the ledger's numbers. "Before" and "After" are local production builds unless a row says otherwise. A row that says "open at" has no merge yet.

| # | Bug | Cause (file:line) | Fix | PR and commit | Before | After | Live check |
|---|---|---|---|---|---|---|---|
| 1 | A repeated parameter on public reads gave an error or an empty answer | `server/contracts/inference.ts:289`; `server/api/public.ts:206-208` | The named parameters must be one value | #621, `3216f3873` | `search` twice: 500, also on production | 400, and it names the field | **confirmed** (`phase5/release-1-live.txt`) |
| 2 | `%00` in the kind-counts category gave a 500 | `server/contracts/endpointSchemas.ts:773`; `install.ts:505-507` | Same check as row 1 | #622, `9c7f59491` | 500, also on production | 400 | **confirmed** (same file) |
| 3 | Removed-resource pages were logged as dead links | `client/src/pages/not-found.tsx:52` | Report only pages that are not deliberate removals | #623, `5945f5266` | One dead-link report per opening | None | **confirmed** (`phase5/release-2-623-live.txt` and its correction) |
| 4 | A failed Pause, Resume or Unsubscribe looked done | `client/src/components/notifications/NotificationPreferencesCard.tsx:203-211` | Put the touched switches back, then read again | #624, `f63ad8934` | Switches showed Off while the database still had them on | The switch stays On and a retry works | not live yet (merged) |
| 5 | A resource that failed to load was counted as viewed | `client/src/pages/ResourceDetail.tsx:173-186, 516-540` | Count only after the server answers | #625, `e7efab159` | Forced 500: one `resource_viewed` | None; one after a retry. Signed-in view rows also checked | **confirmed**, signed out (`phase5/release-3-625-live.txt`) |
| 6 | Link health missed some redirects and counted others wrongly | `server/services/linkHealthService.ts:329-343`; `linkRemediation.ts:74` | Keep the browser check's final address; compare parsed addresses | #626, `820334d9c` | Browser-only redirect not listed; upper-case host counted | Listed; not counted | live, check open: the next scheduled scan |
| 7 | "New for you" skipped resources approved long after they were added | `server/services/digestService.ts:356, 360` | Use the approval date | #627, `5faea12b1` | Approved today, added 10 days ago: 0 items | 1 item | not live yet |
| 8 | Identical edit suggestions sent together were all stored | `server/routes/domains/catalog-contributions.ts:1279-1301`; `server/lib/submissionGroups.ts:82-100` | Check for a twin inside the lock | #628, `1f363481e` | 3 at once: 3 rows | 5 at once: 1 row | live, check open: signed-in check |
| 9 | A failed direct import could leave two failed rows and no history | `server/github/syncService.ts:918-926` | Reuse the row; a status write error no longer stops the history | #629, `2d00b1d31` | 2 queue rows, 0 history, 500 | 1 and 1, 422 | live, check open: needs a failed import |
| 10 | Collection counts disagreed with the cards shown | `server/repositories/CollectionRepository.ts:96-129`; `client/src/pages/Bookmarks.tsx:576-666` | Count what the list shows | #630, `2db9b6473` | "3 saved" above 1 card | 1 and 1 | not live yet |
| 11 | One dropped connection failed a whole link scan | `server/services/linkHealthService.ts:357-368` | Retry both reads | #631, `272a807d9` | Scan `failed` | Scan `completed`, 3 of 3 | live, check open: the drop cannot be forced; the scheduled scan must finish |
| 12 | A view was not sent when analytics was allowed on the page | `client/src/pages/ResourceDetail.tsx:530-540` | Send it once after the choice, not again to Replit | #632, `f15e7e7e0` | No `resource_viewed` after Allow | One per consented tool | not live yet |
| 13 | The list import dropped valid entries without a warning | `server/github/parser.ts:180-203` | Read more line shapes; warn about the rest | #633, open at `600a56967` | awesome-rust preview: 1,488 entries | 2,154, with a warning for lines not read | not live yet |
| 14 | A cancelled share was counted as a share | `client/src/pages/ResourceDetail.tsx:542-546` | Count after it succeeds | #634, open at `a5d6dbbcb` | Closed share sheet: counted | Nothing sent | not live yet |
| 15 | Undo pulled the page back after the member scrolled | `client/src/hooks/focus-handoff.ts:102-134` | Wheel, touch and scroll keys count as moving on | #635, open at `8cffd435a` | The page jumped from 807 to 2,773 px | It stayed where it was (1,298 px) | not live yet |
| 16 | Exports and backups were refused while GitHub work ran | `server/ops/heavyWork.ts:32-87` | GitHub work may run beside a read-only job | #636, open at `e5e7eef40` | Export 503 after 2.0 s | 200 in 0.05 s; seeds still wait | not live yet |
| 17 | Unrelated changes killed pending edit suggestions | `server/repositories/AuditRepository.ts:733-752`; `client/src/components/admin/PendingEdits.tsx:249-254` | Compare only the suggested fields and the status | #637, `9d33136f9` | Featured turned on: approval refused | Approved; a same-field conflict is still refused | live, check open: signed-in check |
| 18 | The CSV export broke rows whose address has a comma | `client/src/components/ui/export-tools.tsx:261-276` | Quote every cell | #638, `a70072b55` | Live: one row had 7 columns, not 5 | Every row has 5 | **confirmed** (`phase5/release-4-live.txt`) |
| 19 | One bookmark with 20 tags failed a whole bulk tag | `server/repositories/CollectionRepository.ts:437` | Refuse that bookmark only, and say why | #639, open at `32e46d5dd` | Nothing tagged | The other one tagged | not live yet |
| 20 | One failed read was recorded twice | `client/src/lib/queryClient.ts:141-163` | Record 0 only when no answer arrived | #640, `edecefbf9` | 500, then 0 | One 500 | not live yet (merged) |
| 21 | The PDF export garbled lines with arrows or Chinese text | `client/src/components/ui/export-tools.tsx:606, 651` | Spell out arrows; mark other letters `[?]` | #641, `ca6b4419e` | Letter-spaced text past the margin | Inside the margin; Chinese text still not shown | not live yet |
| 22 | The learning streak used the server's days | `server/routes/domains/user-features.ts:823-837` | Use the member's time zone | #642, open at `ec4ad86ef` | 1 day for two days in New York | 2 days | not live yet |
| 23 | "Other" and "Self-hosted" were published to search engines as organizations | `server/og-middleware.ts:1831` | Leave out values that name no organization | #643, `c3450910a` | `"name":"Other"` on production | No provider for those values | **confirmed** (`phase5/release-4-live.txt`) |
| 24 | An admin's old editor wrote over newer changes | `server/routes/domains/admin-content.ts:668`; `client/src/components/admin/ResourceManager.tsx:529` | Compare with the values the editor opened on | #644, `b86e09aaf` | Saving a title put an old description back | Save refused, and the field is named | live, check open: signed-in check |
| 25 | A refused category's error landed on a newer choice | `client/src/components/ui/suggest-edit-dialog.tsx:551-574` | Mark the field only while it holds the value sent | #645, open at `bf3a9684d` | The new choice marked wrong | Not marked; message beside Submit | not live yet |
| 26 | The repair plan stayed on the old scan | `client/src/components/admin/LinkHealthDashboard.tsx:326-333` | Refresh the plan when a scan finishes | #646, open at `ab25ddffe` | "No scan has finished yet" after a scan | Plan follows each scan | not live yet |
| 27 | Failed search, related and resource reads were never reported | `client/src/lib/queryClient.ts:162-172` | Report from the shared query cache | #647, open at `f89a76f12` | No event | One `site_error` each | not live yet |
| 28 | The GitHub filter missed about 100 GitHub resources | `server/repositories/ResourceRepository.ts:645, 743` | Read the provider from the address when none is stored | #648, open at `e584fbc76` | Live: 103 resources with provider "unknown" | Local: filter, counts and pages agree | not live yet |
| 29 | Pending discoveries missed a run's last finds | `client/src/components/admin/ResearcherTab.tsx:300-303` | Read the list again when a run ends | #649, open at `ef2fde904` | "No pending discoveries" beside "1 pending" | The discovery is listed | not live yet. A live check needs a paid run |
| 30 | Amplitude retried queued events after Decline | `client/src/lib/analytics-sdk-options.ts:170-175` (no queue handling) | Drop queued uploads without consent (undocumented SDK hook) | #650, open at `db81cb28e` | 3 uploads in 45 s after Decline | 0 | not live yet |
| 31 | A finished journey stayed "completed" after a required step was added | `server/repositories/LearningJourneyRepository.ts:609-618` (only removal re-read progress) | Work out progress again when steps change | #651, open at `4138dacfc` | "Completed" at 50% | It reopens at 50% | not live yet. Would need an admin change to real journeys |
| 32 | A handled link report could be overwritten | `server/routes/domains/link-reports.ts:160` | Change only open reports | #652, open at `a948d32b1` | Resolved became dismissed | Second action refused | not live yet |
| 33 | The first scripts were over the size budget | `client/src/app-providers.tsx:37`; `client/src/components/ui/sidebar.tsx:278-301`; `AppHeader.tsx:119-162` | Remove an unused tooltip; load the account menu after first paint | #653, open at `def598629` | 199,545 gzip, 168,330 Brotli (local) | 181,468 and 153,326 (local) | not live yet |
| 34 | Sign-ups never reached Mixpanel, PostHog or Amplitude | `server/clerkAuth.ts:196-198`; `client/src/lib/analytics.ts:313-321` | Send the event from the browser to every tool | #654, open at `75665331e` | GA4 and Replit only | One per tool, once | not live yet. No QA sign-up on production; only the next real sign-up shows it |
| 35 | A journey step update with nothing to change gave a 500 | `server/routes/domains/journeys-recommendations.ts:488` | Refuse an empty update with 400 | #655, open at `0be664906` | 500 | 400 | not live yet |
| 36 | A finished journey's completion date moved on later writes | `server/repositories/LearningJourneyRepository.ts:800` | Keep the first date | #658, open at `2cdcecf50` | Three writes, three dates | One date | not live yet |
| 37 | Sign-in form did nothing offline in two places | `client/src/components/auth/CustomSignIn.tsx:167, 275-277` | Reset without the network guard; try an invitation once online | #656, open at `110cd38d8` | "Use a different email" did nothing; invitation never tried | Both work | not live yet |
| 38 | The home tag view and error card waited 2 s for counts they do not show | `client/src/pages/Home.tsx:575` | Skip the wait on those views | #657, open at `b610528c6` | 2,083 ms | 62 ms | not live yet |
| 39 | "Search failed to load" stayed after Back | `client/src/App.tsx:879` | Reset on a query change too | #659, open at `3aaaa4f51` | Dialog left over the page | Gone | not live yet |
| 40 | Delete was offered for topics that unpublished resources still use | `client/src/components/admin/GenericCrudManager.tsx:2981-2982` | Lock Delete on the count of every status | #660, open at `bed43e7c9` | 0 shown, Delete enabled, then refused | Delete disabled with the reason | not live yet |
| 41 | A second sign-in could start during a provider redirect | `client/src/components/auth/CustomSignIn.tsx:188, 380-397` | Hold the form while redirecting | #661, open at `6d1e8cf82` | 2 sign-in requests | 1 | not live yet |
| 42 | An earlier offline failure caused a wrong "server is not responding" card | `client/src/App.tsx:67-89, 460` | Mark only the import that failed offline | #662, open at `b4ff82918` | Wrong card, no reload | One reload and the usual message | not live yet. A live check is not safe: it needs a removed script file |
| 43 | Deleting the only user on the last page left an empty table | `client/src/components/admin/UsersTab.tsx:142` (no page clamp) | Go back to the last page | #663, open at `fac84e241` | "No users found", no pager | Page 1 with 20 users | not live yet. A live check is not safe: it deletes a real account |
| 44 | The drawer's focus ring was taller than its rows | `client/src/styles/shell/sidebar-tree.css:372-388` (rule covered the desktop sidebar only) | Apply the same ring to the drawer | #664, open at `523be8d86` | Ring 52 px | 36 to 38 px | not live yet |
| 45 | Cancel after a failed note save moved focus to the wrong button | `client/src/pages/ResourceDetail.tsx:393` (flag not cleared) | Clear it when the save fails | #665, open at `a046a2602` | Focus on Bookmark | Focus on Edit | not live yet |
| 46 | Closing an enrichment run focused an unrelated Retry button | `client/src/components/admin/enrichment/EnrichmentPanel.tsx:53` | Choose the checked option first | #666, open at `58811608f` | "Retry" focused | The start form focused | not live yet. A live check needs a failed request; local proof |
| 47 | With 250 or more digest members, queueing never finished and nobody got a digest | `server/services/digestService.ts:523` | Bracket the opt-in test | #667, open at `db20717ee` | 250 of 251 queued, queries never stopped | 251 queued in 346 ms | not live yet. Nobody is affected today: production has no real opt-ins |

**Being worked on, not counted:**
- D-N1: a member who changed their email can be refused for good.
- H19: private contribution searches survive sign-out in another tab.
- D-N6: "chroma key" finds Chrome tools.

### Not reproduced, or not bugs

| Suspect | Result | Evidence |
|---|---|---|
| E13: admin log paging can stick | Not reproduced on production in 84 requests; seen only by calling the function directly | `phase1/D/findings.md` |
| H8: a refused submit field stays off screen | Not reproduced in 6 tries at 390x667; a phone keyboard was not tested | `phase4/C/results.md` |
| H28: a refusal after a redirect judged by the first host | Not reproduced; needs the Internet Archive to refuse a connection | `phase4/D/results.md` |
| D-N2: 50 database timeouts | No visitor route failed; no code fault found. Measuring server pauses is improvement 18 | `phase4/D/sheet.md` |
| 403 answers on listing pages | Given by the hosting edge, not the app; December's cause not established | `phase4/D/api403.md` |
| H29: related list repeats a destination | The code gap is real, but 0 such pairs exist in 4,267 live resources | `phase4/D/sheet.md` |
| H22, H30: stale admin totals, narrow scan timing | Normal caching, or too narrow to matter | `phase4/A/sheet.md` |
| E7, H7 | Dropped: need more than 10 sessions, and more than 5,000 finds | `phase4/PACKAGES.md` |
| `?page=` moves send no page view | Documented as the rule; not a bug | `phase4/PACKAGES.md` |
| B5: `page_type` spelled two ways | Deliberate; queries must handle both | `phase1/F/repro.md` |
| 271 open review threads | 149 not bugs, 36 already fixed, 70 still hold (H1 to H35), 9 dormant, 7 need the running app | `phase1/A/threads-unclear.md` |

## 6. What could not be verified, and why

- **Most fixes on production.** 6 rows are confirmed there. Rows 9 and 11 need a fault that cannot be forced.
- **No live check possible or safe:** row 29 (#649) needs a paid research run; row 34 (#654) needs a real sign-up; row 42 (#662) needs a removed script file; row 43 (#663) needs a real account deleted.
- **Limits the verifiers recorded** (`phase4/V/`, PRs #621 to #644):
  - Not driven in a browser: #621 and #622 (no client change), the admin pages for #626, #629 and #631, and the suggestion dialog for #628. #621 was not tried with an API key.
  - Analytics delivery to real vendor servers: not seen for #623, #632 and #640. For #625, GA was not seen on the reload rows.
  - Not tried: real touch input (#624); 390 px for #625, #632 and #638; opening the CSV in a spreadsheet program, and a partial category selection (#638); PDF readers other than Chrome's engine (#641).
  - #626: the default port in a real scan. #627: the email channel, and the earlier approval date that link repair restores. #629: a fetch from the real GitHub. #630: one part of publishing through the share button. #631: the 90-minute recovery.
  - #633: the import warning in the admin preview at both widths. #637: how many old pending rows production holds, and the GitHub review queue, which still compares timestamps.
  - #640: a default read that turns a 401 into signed-out. #644: GitHub sync, enrichment and link repair running against the build.
- **Real sign-up form.** It has a human check, which nobody worked around. Development members were made through the sign-in provider's development interface (`phase4/BUILD.md`).
- **Sign-up analytics (row 34).** Driven locally with development members. The sign-up form, social sign-up and a submission as the first request were not driven.
- **Real devices.** Phone keyboards, touch scrolling, Safari and Firefox were not driven (`phase1/C/findings.md`, `phase4/C/results.md`).
- **Signed-in and admin behavior of earlier PRs.** See "in the live commit only" in section 2.
- **PostHog, GA4, Mixpanel and Search Console.** No working route from here (`phase1/F/findings.md` section 4).
- **Anything older than 7 days in the server logs.** They are deleted.
- **Who the visitors are.** Neither audience rule proves a person, and our own test visits remain in the current period.
- **Exact repeats of the readout.** The SQL is saved in `phase2/QUERIES.md`, but this report did not run it again.
- **The phone placement guardrail.** The sample was too small to run it.
- **Topic guides (`75c17f9ad`).** They reached production with release 1. One page was checked at 390 px (`phase5/release-1-guide-390.png`).

## 7. Queries to run again seven days after the last deploy

Source: `phase1/F/findings.md` section 5. The queries the readout actually ran, including referred visits, sources and landing pages, are in `phase2/QUERIES.md`.

> **TO FILL:** last deploy time, and the seven full UTC days to read.

**How to run them.** Replit Analytics, one SELECT at a time. Replace `F` with the filter below. Add the seven-day window to it, for example `AND created_at >= '<start>' AND created_at < '<end>'`, and compare with the seven days of the same weekdays before the deploy. Leave out the run's own test windows. When the findings were written, `F` and the queries after Q3 had not been executed.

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
JOIN website_event e ON e.event_id=v.event_id
WHERE v.event_name='performance' AND v.data_key='value' AND m.string_value='lcp' AND F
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
FROM event_data t JOIN website_event e ON e.event_id=t.event_id
LEFT JOIN event_data d ON d.event_id=t.event_id AND d.data_key='detail'
WHERE t.event_name='site_error' AND t.data_key='error_type' AND F
GROUP BY t.string_value, d.string_value
```

**Missing pages by reason:**
```sql
SELECT d.string_value AS reason, count() AS events, uniqExact(e.visit_id) AS visits
FROM event_data d JOIN website_event e ON e.event_id=d.event_id
WHERE d.event_name='page_not_found' AND d.data_key='reason' AND F GROUP BY reason
```

**Sources and landing pages:**
```sql
WITH v AS (SELECT visit_id, argMinIf(url_path,created_at,event_type=1) AS landing,
  argMinIf(referrer_domain,created_at,event_type=1) AS ref, argMinIf(utm_source,created_at,event_type=1) AS utm
 FROM website_event WHERE F GROUP BY visit_id)
SELECT ref, utm, landing, count() AS visits FROM v GROUP BY ref, utm, landing ORDER BY visits DESC LIMIT 100
```

**Search use:**
```sql
SELECT s.string_value AS surface, count() AS searches, uniqExact(e.visit_id) AS visits,
  countIf(n.number_value=0) AS zero_results
FROM event_data s JOIN website_event e ON e.event_id=s.event_id
JOIN event_data n ON n.event_id=s.event_id AND n.data_key='result_count'
WHERE s.event_name='search_performed' AND s.data_key='surface' AND F GROUP BY surface
```

**Cookie choice:** the admin report `GET /api/admin/consent?days=7`, allowed divided by shown, by device size.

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
