# Phase 2 readout (in progress)
Current = 2026-12-05..2027-01-01 without 12-12..12-18 (21 days). Previous = 2026-11-07..12-04 without 11-14..11-20 (21 days, same weekdays). UTC.

## Phone placement (Amplitude, consented phone visitors, outside the owner's city, not internal)
Clean days only: 12-02..12-11 = 8 landers, 2 clicked; 12-19..12-27 02:31Z = 9 landers, 0 clicked. Total 2 of 17 (11.8%, 95% Wilson about 3% to 34%). Rule needs 60 landers: NO VERDICT. Guardrail not run: the sample is too small for it.
Charts: t6i6dyg9, ftn4rzq5 (unsaved drafts).

## Server documents, class "human" by user agent (/api/admin/traffic)
Previous 168,511; current 280,610 (+67%). This class includes automation with ordinary user agents, so it is NOT a visitor count. Our own runs fall in 12-27..01-01, the busiest days.

## Consent, current period (/api/admin/consent)
Shown 59,515; granted 124; declined 133; dismissed 32. Phones: shown 776, granted 54 (7.0%), declined 36. Desktop: shown 58,523, granted 56 (0.1%), which fits mostly automated desktop traffic.

## Product use, last 28 days, "real" by the report's own estimate (/api/admin/usage)
Submissions 73 by 63 people; sign-ins 81 people; bookmarks 2; favorites 2; collections 0; edit suggestions 0; journey enrolments 1, completed 0 ever.
Digest opt-ins: 0 real, 3 test, all time. So E11 (needs 250) cannot affect anyone today.

## Replit Analytics (visits, landing, LCP, errors, missing pages, search): pending; agent busy at the first try

## Submissions refused for an unconfirmed email (production logs, 7 days; Lane D, phase4/D/sheet.md)
52 accounts refused on POST /api/resources. 19 later submitted, every one refused BEFORE its first success (20 to 514 s earlier), so the confirm panel works. 33 did not succeed in the log window. QA overlap, by heuristic: 8 accounts wholly in QA windows, 8 partly, 36 outside. No sign that D-N1 (changed email) caused any of them. "Real person" is not proven for the 36.
Improvement idea: confirm the email earlier, or make the step easier to finish.

## Visits (Replit Analytics, queried 2027-01-02; raw rows)
| period | audience | visits | page views | home | home 1 view | home 1 path | resource visits | went on | error visits | search visits | outbound visits |
|---|---|---|---|---|---|---|---|---|---|---|---|
| current | likely_person | 8212 | 10484 | 478 | 301 | 314 | 3997 | 100 | 38 | 66 | 498 |
| current | uncertain | 896 | 973 | 47 | 39 | 42 | 48 | 5 | 54 | 2 | 16 |
| current | likely_automation | 89743 | 60583 | 53 | 53 | 53 | 1044 | 0 | 103 | 0 | 0 |
| previous | likely_person | 4138 | 6104 | 398 | 281 | 302 | 2895 | 138 | 46 | 43 | 455 |
| previous | uncertain | 820 | 951 | 21 | 17 | 19 | 58 | 9 | 3 | 2 | 17 |
| previous | likely_automation | 5771 | 2554 | 67 | 67 | 67 | 1480 | 0 | 1 | 0 | 0 |

Targets, likely_person, current vs previous:
- Home visits with one page view: 301/478 = 63.0% vs 281/398 = 70.6%. Target <= 60%: NOT MET, improved.
- Resource visits that go on: 100/3997 = 2.5% vs 138/2895 = 4.8%. Target >= 12%: NOT MET, lower. Caution: likely_person still holds bots with ordinary screens, and resource visits grew 38% while the count going on fell.
- Visits with a site_error: 38/8212 = 0.46% vs 46/4138 = 1.11%. Target < 0.5%: met, narrowly. Caution: visits doubled, B2 means some failures are never reported, and our own test visits at year end are not removed.
"Went on" uses Lane F's definition (resource_next_step_clicked, related_resource_opened except tag_single_result, related_category_opened), wider than December's, so do not compare with 7.3%.

## Real-visitor speed, current period, likely_person (p50 / p75, samples)
| page_type | LCP ms | INP ms | CLS |
|---|---|---|---|
| home | 1502 / 2171 (312) | 80 / 178 (184) | 0 / 0.001 (258) |
| category | 1586 / 3691 (38) | 16 / 120 (9) | 0 / 0.005 (28) |
| subcategory | 2784 / 4120 (35) | 40 / 88 (19) | 0.004 / 0.02 (31) |
| sub_subcategory | 2884 / 4136 (7) | 8 / 8 (1) | 0.013 / 0.015 (6) |
| tag | 3596 / 5036 (45) | 84 / 140 (12) | 0.049 / 0.271 (44) |
| resource | 1762 / 2675 (1166) | 56 / 104 (785) | 0.002 / 0.007 (937) |
| search | 1064 / 1332 (27) | 36 / 40 (4) | 0.003 / 0.003 (12) |
| other | 1356 / 2194 (294) | 56 / 98 (88) | 0.002 / 0.004 (289) |
Category LCP p75 = 3.69 s against a target of <= 2.5 s: NOT MET, but only 38 samples from 29 visits. uncertain: 1 sample.
Tag pages are the worst: LCP p75 5.0 s, CLS p75 0.271 (45 and 44 samples). Checking whether the CLS predates #574 (2026-12-27).

## Speed before and after the 2026-12-27 releases (all but likely_automation)
| page | LCP p75 before -> after (samples) | CLS p75 before -> after (samples) |
|---|---|---|
| tag | 5487 -> 4364 (34, 15) | 0.272 -> 0.002 (33, 15); loads over 0.1: 18 of 33 -> 0 of 15 |
| category | 3930 -> 2968 (12, 27) | 0.006 -> 0.001 (12, 17) |
| subcategory | 3919 -> 4072 (18, 18) | 0.048 -> 0.005 (15, 16) |
| resource | 2772 -> 2472 (832, 354) | 0.01 -> 0.002 (651, 302) |
#574 (home and tag pages no longer jump) fits the tag CLS result. Small samples except resource. The after period includes our own test browsers.

## site_error by type and detail, 12-05..01-01 (includes the outage week)
- page_load_failed api 403: 101 uncertain visits (12-18..12-20), 13 likely_person (12-08..12-09).
- page_load_failed api 429: 89 likely_automation (12-30 22:50..23:02). api 500: 6 likely_automation (12-29). network: 5 likely_person.
- api_error /api/home network: 66 events, 53 likely_person visits (12-10..12-28).
- unhandled_promise_rejection TypeError: 4221 events in 3 likely_person visits; 1656 events in 1 uncertain visit. Error 5/1, unrecognized 3/1.
- route_crash: /submit twice (12-27), /resource/184937 once (12-12, with a javascript_error).
- chunk_load_failed: 10 visits outside likely_automation, 8 in it, various chunks.
Lane C is tracing these (phase4/C/field-errors.md).

## Missing pages by reason, 12-05..01-01 (not likely_automation): events / visits / distinct paths
resource_missing 625 / 623 / 514; route_unknown 27 / 20 / 16; resource_removed 18 / 18 / 15; tag_unknown 12 / 12 / 9.

## Sources (visits / one page / opened a resource link), current period, known automation and uncertain screens removed
none 6949 / 6550 / 71 (1.0%); google.com 1194 / 997 / 384 (32%); github.com 64 / 32 / 13; duckduckgo 12/11/6; brave 12/8/8; bing 8/6/1; gemini 6/4/2; others under 10.
Reading: visits without a referrer hardly ever open a link, so most are probably automated. Referred visits are the better sign of people.

## Landing pages (visits / one page / opened a link / searched)
resource 4652/4416/444/16; tag 2337/2323/4/0; home 484/307/35/40; subcategory 216/194/6/2; sub-subcategory 149/142/0/0; category 141/125/3/1; submit 137/75/0/1; search 9/9/0/2.

## Search use (all audiences)
search page 206 searches, 54 visits, 94 with no result (46%); palette 82 searches, 27 visits, 18 with no result (22%). Our own checks are included, and filter changes count again.

## Targets on referred visits only (another site or a search engine sent them; known automation and uncertain screens removed)
| Measure | Current (21 d) | Previous (21 d) | Target |
|---|---|---|---|
| Visits | 1345 | 1640 (-18%) | - |
| Home visits with one page view | 48/91 = 52.7% | 66/112 = 58.9% | <= 60%: met, small sample |
| Resource visits that go on | 89/1215 = 7.3% | 131/1456 = 9.0% | >= 12%: not met, lower |
| Resource visits that open the resource | 419/1215 = 34.5% | 416/1456 = 28.6% | - |
| Visits with a site_error | 3/1345 = 0.22% | 10/1640 = 0.61% | < 0.5%: met |
Query: simplified "went on" (any next-step, related resource or related category event in the visit, any order, tag_single_result included).
Headline rows stay the documented likely_person rule; referred visits are a check on it, because 99% of no-referrer visits open nothing.
Missing pages: all 625 resource_missing events have no referrer, over 514 paths: guessed or stale addresses, not broken links from other sites.
PHASE 2 CLOSED: all four field targets have a current value.

## The api 403 errors on listing pages (Lane D, phase4/D/api403.md)
Answered by the hosting edge (Google Frontend, HTML body), not by our app. A normal visitor gets 200 today. A script tag in the Referer or in a cookie still gives 403. The cause of the 114 December visits is NOT established: the logs no longer reach back that far. Not counted as a bug.
