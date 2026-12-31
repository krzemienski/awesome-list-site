# awesome.video master plan

Written December 22, 2026. Replaces every earlier plan, including tasks #760–#763. Work started the same day; each row shows its state and the log holds the evidence. Each task holds its evidence, result, checks and steps.

## Prompt

Written for Claude Opus 5.5 at medium effort.

~~~text
You are the engineer who finishes awesome.video, a public catalog of about 4,176 video-development resources with an admin panel. You work in its Replit workspace. The owner judges the result on https://awesome.video and in its admin panel, so work counts as finished only when it works there.

Rules, each with its reason:

- Take tasks in the order and with the dependencies written in the plan. The owner has seen work jump between topics, so finish and check each task you start, and record a newly found problem under its closest task instead of switching to it.
- Run every AI feature through the owner's configured endpoint and models. Enrichment uses Claude Haiku 5.5 and may spend at most $10 in total, including tests, retries and restarts, because that is the approved limit.
- Enrichment covers every approved resource and keeps going until none is left. The owner rejected runs that stop after ten.
- Keep titles, descriptions and categories that a person edited, because those are deliberate choices.
- Check work by using the real app yourself: click through it in the browser, call the real API and read the saved result. Do not add test suites, checking scripts or mocks, because the owner removed them and wants to see the product work.
- For each checkpoint, have someone or an agent other than the builder repeat the main checks, then confirm the result yourself, because builders overlook their own mistakes.
- Record contribution decisions in the admin panel, and keep contributor credit on GitHub.
- Never print credentials or personal data.
- Release each code task when it is ready, as `RELEASE.md` says; P1 to P4 are milestone checks. When a release changes the schema, compare the development and production databases, because Publish makes production match development and has removed a table before. Do not publish while a job you started or know of is running, because Publish stops it. Replit asks the owner to publish schema changes.
- Call something done only with evidence from the current live version. Write "unverified" for anything you did not exercise.

Before you start, say in a line what you're about to do; brief updates while you work help the user follow along. Close with a short recap that stands on its own — what you found, what you did, and what's next — so a reader who only sees the last message has the full picture.

A standing instruction from the user, the person you are working for. It is about how your turns end. A message with no tool call in it ends your turn, and the work stops there until you are asked to continue. The user has seen you end turns in four ways while work they asked for was still owed, and does not want any of them. One: a long summary of what was done that closes by announcing the next step and has no tool call, so the next thing never starts. Two: an offer to carry on with something unless the user would prefer otherwise, which stops to wait for an answer the user was not going to give. Three: a list of decisions for the user when, by your own account, none of them blocks the rest of the work. Four: deciding that this is a good place to report, because the turn has been long or a milestone is done. Status notes are welcome, and so are your recommendations on open decisions, but put them in the same message as your next tool call and carry on with whatever does not depend on the user's answer. If you notice yourself inviting the user to redirect you or offering to wait, delete it and do the next thing. The stops the user does want are the ones where nothing can move without them, or where the thing blocking you is deliberately protected from you. This does not override the need for confirmation on risky or destructive actions.

<instructions>
Carry out the master plan in docs/PRODUCTION-COMPLETION.md, from task E1 to task X4. Each task's own description holds its result, steps and checks.

1. Read the plan and the current task states. Confirm the live version, the running jobs and the counts the plan depends on. If a count has changed, use the current one and note it.
2. Work on every task whose dependencies are finished. Run code tasks in parallel where the plan allows it. Run production tasks one at a time, because they share one admin session and one catalog.
3. Give enrichment priority: E1 to E6, Publish 1, then E7 and E8. Start the full run from the production admin panel, as the administrator would. Do not publish while it runs.
4. At each checkpoint, repeat the listed checks on the real site. If one fails, fix the cause and repeat that check and the ones next to it before moving on.
5. Starting a task approves the external actions its description names. Ask the owner only for a publish that Replit refuses, for an action outside the plan that cannot be undone, or for something only the owner can access. Continue with unrelated tasks while you wait.
6. After each task, update its row in the plan with the date, live version, what you did, what you saw and anything still unverified.

The work is finished when X3 shows current production evidence for every request in the plan. X4 follows 14 full days later and reports each visitor goal as met, missed or too small to judge.
</instructions>
~~~

## Starting point

- Live version `7e6193ea`. 4,176 approved resources; 40 had a current Haiku 5.5 result on December 22.
- 73 website submissions, 170 GitHub proposals and 6 research finds need decisions.
- December 21 comparison: 2,054 resources only on the site, 161 only in the GitHub list.
- Comparable visitors: 2,010 on December 5–11, 845 on December 18–22. Periods differ in length.
- Resource next-step rate from Google: 6.7% (7 of 105). Goal 12%.
- Research job 127 was running. A Publish would stop it.

## Tasks

### Enrichment

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| E1 (#764) | Enrich everything by default and run to the end | nothing | background | partly proven, Dec 31. Not seen or open: No run since the limit all runs share went live; at $0 none can start |
| E2 (#765) | Continue enrichment after a server restart | E1 | background | partly proven, Dec 31. Not seen or open: A restart during a paid production run |
| E3 (#766) | Fill every missing field in one pass | E2 | background | partly proven, Dec 31. Not seen or open: 91 entries without tags (all added Dec 30, after the last run), 155 without subcategory, 449 without a known format |
| E4 (#767) | Record what each enrichment agent is doing | E1 | background | proven, Dec 31 |
| E5 (#768) | Rebuild the enrichment screen like the Researcher | E4 | background | partly proven, Dec 31. Not seen or open: Start confirm: the $0 limit keeps Start disabled (L7-15 UNVERIFIED) |
| E6 (#769) | Prove the new enrichment before publishing | E3, E5 | here | done; confirmed from the log, Dec 31. Not seen or open: No run since the shared limit |
| E7 (#771) | Enrich the whole production catalog from the admin panel | P1 | here | partly proven, Dec 31. Not seen or open: 109 newer entries wait for a paid run; budget used up |
| E8 (#805) | Check every enriched resource independently | E7, C2, C3, Q2 | here | partly proven, Dec 31. Not seen or open: The same 109 entries; no fresh independent check of all entries |

### Contributions, GitHub and Researcher

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| C1 (#806) | Confirm the 9:00 AM contribution review runs itself | nothing | here | proven, Dec 31. Not seen or open: Today's 9:00 AM run is read before the report |
| C2 (#807) | Decide every waiting website submission | nothing | here | waits for the owner, Dec 31. Not seen or open: 192171 Motion Transfer, 192175 Make Viral AI |
| C3 (#808) | Decide every GitHub proposal and research find | nothing | here | waits for the owner, Dec 31. Not seen or open: List PRs 345, 346, 347; issues 291, 322 and older |
| C4 (#809) | Always give contributors a reason for rejection | nothing | background | proven, Dec 31. Not seen or open: An old item without a reason |
| C5 (#810) | Fix GitHub sync and separate old failures | nothing | background | proven, Dec 31. Not seen or open: A real import or export was not confirmed |
| C6 (#811) | Make the GitHub list match the site | E8, C3, C5, Q1, P3 | here | partly proven, Dec 31. Not seen or open: The admin comparison still proposes 1 edit (a dash in TapGrid) and the import preview 1,047 updates, nearly all closing slashes and full stops; PRs 345-347 open; contributor credit not checked again |
| C7 (#812) | Make research runs more useful and keep them within limits | E6 | background | proven, Dec 31. Not seen or open: Six old runs went over their turn cap and are marked so |

### Catalog quality

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| Q1 (#772) | Combine duplicate resources | E8 | here | proven, Dec 31 |
| Q2 (#773) | Resolve broken and suspect resource links | nothing | here | proven, Dec 31. Not seen or open: Some sites refuse the scanner |
| Q3 (#774) | Keep categories and subcategories valid | E3 | here | proven, Dec 31 |
| Q4 (#775) | Make tag pages and tag counts agree | nothing | here | proven, Dec 31. Not seen or open: Ten tag names with odd capitals (cosmetic) |
| Q5 (#776) | Fix the resource type filters | nothing | background | proven, Dec 31 |
| Q6 (#777) | Replace withdrawn resources in learning journeys | nothing | here | proven, Dec 31 |

### Visitors, search and speed

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| V1 (#778) | Find out why traffic fell on December 13–17 | nothing | here | done; most likely cause found, Dec 31. Not seen or open: No notice from the registrar was found; renewal is the owner's |
| V2 (#779) | Separate real visitors from bots | nothing | here | proven, Dec 31. Not seen or open: The "human" group still holds bots that do not say so; only Amplitude marks internal visits |
| V3 (#780) | Help Google visitors choose a next resource | nothing | here | proven, Dec 31. Not seen or open: Whether visitors use it: X4 |
| V4 (#781) | Give laptop visitors a clear path beyond one page | Q5 | here | proven, Dec 31 |
| V5 (#782) | Make pages respond faster | nothing | here | proven, Dec 31. Not seen or open: The host removes Server-Timing |
| V6 (#783) | Show useful content sooner and respond faster to clicks | V4, V5 | background | proven, Dec 31. Not seen or open: Measured in a desktop browser, no real phone |
| V7 (#784) | Help searches that currently return nothing useful | Q4 | background | proven, Dec 31. Not seen or open: "online video converter" lists a podcast editor first |
| V8 (#785) | Help visitors who arrive at removed or incorrect links | V5 | background | proven, Dec 31 |
| V9 (#786) | Stop page crashes and failed page loads | V3 | background | partly proven, Dec 31. Not seen or open: Old browser, extension error loop and outdated files were shown on a local build only (Dec 22) |
| V10 (#787) | Fix the remaining phone and accessibility problems | V4, V7, X1 | background | partly proven, Dec 31. Not seen or open: Real phone, screen reader |
| V11 (#788) | Find and reduce database connection failures | V5, E2 | background | open, Dec 31. Not seen or open: 24 h log of this version ends 2027-01-01 08:39:03Z |

### Accounts and contributing

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| A1 (#789) | Make it easier to finish a submission | nothing | background | proven, Dec 31 |
| A2 (#790) | Make sign-in clear and keep the visitor's action | nothing | background | partly proven, Dec 31. Not seen or open: Finished Google or GitHub sign-in; reset mail on this version (passed on ba268c8) |
| A3 (#791) | Stop bulk submissions from filling the review queue | A1, C2 | background | partly proven, Dec 31. Not seen or open: Three accepted edits, then a refusal (member's limit until Jan 5); a real confirmation mail |
| A4 (#792) | Help people continue and finish learning journeys | A2, Q6 | background | partly proven, Dec 31. Not seen or open: Finishing a step; the test member has none |
| A5 (#793) | Keep private text out of analytics | V2 | background | proven, Dec 31. Not seen or open: An old saved ?q= link still sends its words once; words in the site's own search go to Google and Replit by decision; requests inside browser workers were not recorded |

### Admin panel

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| M1 (#794) | Make every admin control and section clear | C7 | background | proven, Dec 31 |
| M2 (#795) | Fix every admin screen on laptop and phone | A3, C4, C5, M1, M3, M4 | background | partly proven, Dec 31. Not seen or open: M-export: the JSON download holds user accounts and was not pressed |
| M3 (#796) | Show correct job costs and link counts | C7, C4, M1 | background | partly proven, Dec 31. Not seen or open: Cost of a cancelled run and limits after a restart: seen in development only |
| M4 (#797) | Show who changed what in the admin panel | C4, M3, Q3 | background | proven, Dec 31 |

### Checks and final proof

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| X1 (#798) | Check what was really delivered last week | nothing | here | done; confirmed from the log, Dec 31. Not seen or open: The other items are covered by X2, not listed one by one |
| X2 (#801) | Complete the full website check | P3, X1 | here | partly proven, Dec 31. Not seen or open: The results span four versions, repeated wherever a publish reached them; 18 UNVERIFIED results in 7 rows |
| X3 (#803) | Accept the complete result on one live version | P4, C1, C6 | here | open, Dec 31. Not seen or open: V11, and the owner's acceptance |
| X4 (#804) | Measure the visitor results after 14 days | X3 | here | not due, Dec 31. Not seen or open: 14 full days after X3 |

### Publishes

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| P1 (#770) | Publish 1: put the new enrichment live | E6 | here | proven, Dec 31 |
| P2 (#799) | Publish 2: faster pages and better browsing | E8, Q3, Q4, Q5, V1, V2, V3, V4, V5, V6, V7, V8, V9, V10, V11 | here | partly proven, Dec 31. Not seen or open: Its checks V9, V10 and V11 are not complete |
| P3 (#800) | Publish 3: accounts, contributions and admin | P2, A1, A2, A3, A4, A5, C4, C5, C7, M1, M2, M3, M4 | here | partly proven, Dec 31. Not seen or open: A2, A3, A4, M2 and M3 are partly open |
| P4 (#802) | Publish 4: fixes from the full check | X2 | here | proven, Dec 31 |

## Log

### December 22: start of work

- Live version `7e6193ea`, ready. 4,176 approved, 73 pending. Research job 127 had completed.

### December 22: E1 to E6, in development only

All checks were done in the real admin screen or against the running API, with Claude Haiku 5.5.

| Run | What was done | What was seen |
|---|---|---|
| 44 | 16 chosen resources, $0.10 limit, server restarted during the first requests | Taken over after the restart. Interrupted requests counted at their full hold, which reached the limit. 0 saved |
| 45 | Resumed run 44 with $0.50 | 16 of 16 saved in 33 seconds for $0.0174. Includes one website that no longer exists; its link was recorded as broken |
| 46 | 26 chosen resources, restarted after 16 saves, then cancelled | Continued after the restart, 16 saves kept, 10 offered for resume |
| 47 | Resumed run 46 from a phone-sized screen | 10 of 10 saved for $0.0102 |
| 48 | Two resources with the same poor text, one of them edited by a person | The person's text was kept, the other was improved |

- Defects found and fixed: the event log asked for a negative position, total spent included held money, small runs had a limit too low to survive a restart, the cost after a cancel was out of date, and the newest events were out of sight.
- Measured cost is about $0.0011 per resource, so about $4.50 for the whole catalog.
- Development spend counted against the $10: $0.3730, of which $0.3320 is interrupted requests counted at their full hold.
- Unverified: a run that fails completely, a run of thousands of resources, and everything on the live site.

**Spend** (Haiku 5.5 estimates against the $10 limit, as recorded on December 23; not read again since):

| Item | Amount |
|---|---|
| Development | $5.80 |
| Production, runs 43 and 44 | $3.59 |
| Production, runs 45 to 48 | $0.17 |
| Total | about $9.56 |
| Failed run 38, December 18, before the limit was approved | $1.19, not in the total |
| Left | about $0.44, or nothing if run 38 counts |

Until the owner says that run 38 does not count, no paid enrichment starts.

### December 22: V1, why traffic fell on December 13–17

**Cause: the registration of `awesome.video` ran out, so most people could not reach the site.** Confidence: high.

| When (UTC) | Evidence |
|---|---|
| Dec 12, 14:14 | The public domain record gives December 12, 14:14 as the yearly expiry moment (registered 2019-12-12 14:14:10) |
| Dec 12, 14:00–15:00 | Page requests from people fell from 361 an hour to 228, then 23, then 3 |
| Dec 13–17 | No Google visits. The visitor counter and the server's own counter fell together. The server still answered about 36 automatic requests an hour |
| Dec 17, 23:57 | The domain record was changed. It now expires on December 12, 2027 |
| Dec 18, 00:00 | Requests returned within minutes: 206, then 1,729 an hour |

- Website failure: ruled out as the cause. The server kept running and recorded no server errors in the period.
- Tracking failure: ruled out. Two independent counters agree.
- Release: ruled out. The nearest publishes were December 7 and December 18.
- Bots: search and AI crawlers stopped too. The fall was not a change in bot filtering.
- Checked again that evening against platform counts: total requests fell from 1,001 in the hour ending 15:00 on December 12 to 131 in the next, and rose from 45 to 2,473 in the hour after midnight on December 18. Reported availability was 100% throughout.
- Google: visits came back at 8, 12, 39 and 48 a day on December 18–21, against 70–92 on December 5–11. The 22nd had 46 by 22:00 UTC.
- The recovery is uneven. From December 8–11 to 18–21, visits a day from Google fell from 11.5 to 3.2 in the US and from 9.2 to 2.2 in India, but only from 2.8 to 2.2 in Germany. Python Video Converter (189825) and Video Media Samples (189761) brought about 40 visitors each on December 1–12 and none since.
- The pages are not the reason. Of 254 public pages with a Google visit on December 5–12, 251 return 200, allow indexing and are in the sitemap. Two were withdrawn on purpose (185037, 188700), one was combined with another entry (185440), and search pages are never indexed by design. 50 of the 255 pages, counting one private page, have had a Google visit since.
- Likely, medium confidence: Google dropped or lowered pages while the address did not work, and is adding them back gradually.
- Unknown: whether Google lowered any ranking because of the gap. Google Search Console access is needed to tell. The domain carries a Google verification record, so a property probably exists. Look at indexed pages, crawl errors for December 12–18, and impressions and position for 189825 and 189761.
- Unverified: what visitors saw during the gap. No saved copy or registrar notice was found, so the expiry is inferred from matching times and the domain record.
- The registry still marks the domain "auto renew period", a normal 45-day window. The owner should confirm at the registrar that the renewal is paid.
- Prevention: automatic renewal and a valid payment method at the registrar (Squarespace Domains). Only the owner can check this. No code change is needed.
- The comparison of December 5–11 with December 18–22 includes the recovery days, so it does not measure the website's own quality.

### December 22: V2, separating visitors from bots

On branch `wave2` (`31cc74283`). It goes live with Publish 2. The full rule and query are in `docs/ANALYTICS.md` on that branch.

- The first rule counted most bots as people. The new rule also uses exact desktop screen sizes. December 1–22:

| Group | Visitors | From another site | Acted on a page |
|---|---|---|---|
| Likely automation | 8,094 | 0 | 0 |
| Uncertain | 947 | 36 | 9 |
| Likely people | 3,675 | 1,069 | 432 |

- Same weekdays, December 5–7 against 19–21: likely people 782 to 427, uncertain 186 to 166, likely automation 197 to 587. From Google, likely people fell from 233 to 100.
- "Likely people" is an upper limit. On December 18–21, 230 of its 587 visitors were in China or Singapore, and about 2 of those came from another site.
- The admin Overview shows two equal 14-day periods with the rule. The server cannot see screen size, so its first group is named "Likely people, plus unmarked bots".
- Defect found and fixed: the new privacy filter on `wave2` removed the PostHog project key, so PostHog would have rejected every event after Publish 2. The live site does not have this filter.
- Checked in a browser: nine system and screen pairs got the expected group. Page type and the missing-page event went out to GA4, Mixpanel, Amplitude and PostHog.
- About a dozen test events from `localhost` reached the live GA4, Mixpanel and Amplitude projects on December 22.
- Unverified: PostHog storing a fixed event (vendor hosts were blocked for that check), and everything on the live site.

### December 22: V3, a next resource for Google visitors

Google landings on resource pages, December 1–22 without 12–18:

| Screen | Visits | Used a top choice | Saw two or more pages |
|---|---|---|---|
| Phone | 246 | 9 | 42 |
| Tablet | 29 | 1 | 2 |
| Laptop and wider | 655 | 34 | 104 |

- Why it was missed: on phones the choices sat after the description. On laptops more than half of the choice clicks (28 of 50) went to the second and third, so the one-choice version already on `wave2` would have removed them.
- Now three choices sit directly under the main link at every size. Each says why it is there, and the first also shows a line of its description.
- Ranking gives extra weight to shared tags, and more to rare ones. Very broad tags such as `video` no longer count. The reason names the shared tags, then the shelf, instead of loose words.
- Showing and using the choices are separate events: `resource_next_step_shown` and `resource_next_step_clicked` (`docs/ANALYTICS.md`).
- Checked in a production build against a copy of the 4,229 live resources: ten Google landing pages at 390 and 1366 px, one choice clicked on each. All 20 opened the right page, and the main link stayed visible above the choices.
- Still weak: SoX, because few audio entries share its tags. Some descriptions copied from GitHub read poorly.
- Not checked: whether more visitors continue. That needs the live site after Publish 2.

### December 22: V4, a next step for laptop visitors

Laptop visits (1,024 px and wider), November 24 to December 22 without December 12–18, known bots removed:

| Visits | Number | Saw two or more pages |
|---|---|---|
| All | 3,875 | 307 (8%) |
| China and Singapore, landing on a resource | 1,160 | 1 |
| Other countries, from another site, landing on a resource | 1,022 | 152 (15%) |
| Other countries, from another site, landing on home | 72 | 34 (47%) |

- Much of the one-page figure is silent traffic that looks automated, so page changes alone cannot remove it.
- People who go on from home open a subcategory (56) more often than a category (21), and the laptop sidebar already lists every category. Home now offers the four largest topics and a link to all categories, in the space the category buttons used.
- Subcategory pages with more than one page of results offer up to five tags to narrow by (three on phones), until a filter is on.
- Category pages now end with the other categories. A topic with no neighbours, such as FFmpeg, offers its parent's neighbours.
- Back, two defects fixed: broken preview images moved the restored position (20 px on a normal page, 255 px with every image failing), and keyboard users were sent to the page title instead of the link they had used.
- `listing_link_clicked` now also records where the link sits, and covers the sidebar. `home_category_link_clicked` is retired (`docs/ANALYTICS.md`).
- Checked in a production build with a copy of the 4,229 live resources: five browsing tasks with mouse and keyboard at 1366 px, then by click at 390 px. Every page-to-page return landed on the same pixel with filters and page number kept.
- Not checked: a touch screen, and whether more visitors continue. The second needs the live site after Publish 2.

### December 22: V5, faster first responses

The live log for December 22, 16:00–23:12 UTC gave 1,506 slow database queries. That is a sample: the log tool returns at most 100 per half hour, and every half hour was full. 1,018 were for tag pages, 248 for share images and 202 for the filtered resource list. Typical time: 1.8 to 2.3 seconds.

Both builds ran in production mode on one machine with a copy of the 4,229 live resources. Times are seconds to the first byte:

| First requests, nothing cached | Live build | `wave2` |
|---|---|---|
| 20 tag pages, 14 at once (median) | 6.35 | 0.21 |
| 20 tag share images, 14 at once (median) | 6.22 | 0.28 |
| 28 resource pages, 14 at once (median) | 0.27 | 0.10 |
| 120 resource pages, 100 at once (median) | 1.86 | 1.04 |
| Media Tools, first request after a start | 0.77 | 0.16 |

- Repeated requests take 0.02 seconds or less on both builds. Share images are the exception, at about 0.08, because the picture is drawn each time.
- Public pages on `wave2` send a `Server-Timing` header that divides the delay into server, database, cache and waiting. Media Tools on its first request: server 38 ms, database 67, cache 36, waiting 17.
- Main cause: every tag request cleaned up every tag of every resource inside the database. The fix is already on `main` (`e7220e56e`) but not live.
- Second cause: category pages waited for the whole catalog. On `wave2` they read only their own branch. Only admin exports, checks and the full-catalog API still read everything.
- Third cause, found by the new header: each resource page read and ranked its whole category again. The category is now prepared once and shared (`c7565b471`). Before this change `wave2` was slower than the live build here (0.34 against 0.27).
- Review found a fault that these runs missed, now fixed (`c5af2167f`). When 64 or more new pages arrived at once on an empty cache, they used every rebuild slot and then waited for each other. A burst of 170 resource pages on a fresh server gave 107 errors (503) and waits up to 10.7 seconds. After the fix all 170 answered 200, the slowest in 1.6 seconds, and so did 127 listing pages.
- The share image takes its count from the shared catalog total. The picture is identical on both builds and shows 4229.
- Unchanged: related lists for 40 resources, and the order of resources on a tag, a category and two subcategory pages.
- Not checked: the live site, where the database is farther away and the server pauses when idle. Real visitor times need Publish 2.

### December 22: V6, content sooner and faster clicks

Commit `414edb260` on `wave2`. Production build, copy of the 4,229 live resources, first visit with no cookie choice, empty browser cache. Phone profile: 390 px, processor slowed 4 times, slow 4G. Seconds until the largest content appears:

| Page | Before | After |
|---|---|---|
| Home | 2.63 | 2.10 |
| Media Tools category | 2.94 | 1.76 |
| Encoding Tools subcategory | 2.39 | 1.69 |
| HLS tag | 2.56 | 1.74 |
| Resource page | 1.85 | 1.69 |
| Search | 4.25 | 1.72 |
| About | 2.10 | 1.75 |

- Page content was the largest item in every load, never the cookie message. That covers these pages and sign-in, categories and journeys on the phone, and eight pages at 1366 and 1920 px (sign-in and subcategory were not loaded at laptop size). The laptop runs came before the last small edits.
- Cause of the slow start: the browser fetched data, fonts and scripts ahead of the style sheets that hold back the first paint.
- Home on the same phone profile, time from tap to the next frame:

| Action | Before (ms) | After (ms) |
|---|---|---|
| Open a link | 224–504 | 24–40 |
| Submit the Home search | 240 | 16–40 |
| Open search again | 192–224 | 48–56 |
| Open the menu | 152 | 104–144 |
| Type filters | 24–48 | 32–48 |
| Account menu | 152 | 64–128 |

- Cause of the slow taps: the next page was built inside the tap itself. The tapped link now dims first and the page follows. The new page still takes as long to build.
- Taps made as soon as the page loaded also worked. Double tap, Enter, Ctrl+Enter, Back with its scroll position, and heading focus behave as before.
- Also found: opening Search froze the page for more than a second on a laptop, because each of thousands of tags searched the whole tag list. Blocking time fell from 1,077 ms to 31.
- One reading of 544 ms while typing in search came straight after a screenshot. Thirteen later keys took 40–72 ms.
- Still open: category, subcategory and tag pages have one busy period of about 0.6 to 0.7 seconds while they become interactive on the phone profile. A tap in that moment waits.
- Unverified until Publish 2: the live site and real visitors' phones.

### December 22: C2, waiting website submissions

- All 73 waiting submissions were decided in production. The live queue now returns 0.
- Approved: Lalea Subtitle Tools (191503) and photo-walkthrough (191540). Both public pages return 200.
- Rejected with a reason the contributor can see: 71. They are clinics, trades, agencies, general software and commercial AI generators.
- Two sources could not be read: favoriteindia.com blocks automated visits and payedly.com returned only a redirect page. Both were decided from the sender's own description (a restaurant, and printing software).

### December 22: X1, what was really delivered

Checked on live version `7e6193ea`, signed out in a browser at 390 and 1366 pixels, and through the live API.

| Item | Result | Evidence | Task for what is left |
|---|---|---|---|
| G01 missing releases | working | Live version is newer than both changes | none |
| G02 search filter moves results on phones | working | First result stays at 724 px after choosing a filter | none |
| G03 search window shows no matching categories | broken | "hls", "ffmpeg" and "encoding" list resources only | fixed on `wave2` Dec 22 (V7); not live |
| G04 contact window buttons out of reach | working | Opened with a real click; every button is inside the screen at both sizes | none |
| G05 sharing image reads the whole catalog | broken in code | Answers in 0.1–0.9 s, but still loads every resource to print a count | fixed on `wave2` Dec 22 (V5); not live |
| G06 database connections drop | cause found | 30 days of logs: full connection pool from tag lookups, servers paused between requests, and harmless idle drops | tag fix on `main`, reconnect fixes on `wave2` Dec 23 (V11); not live |
| G07 resource pages hang | not seen | 21 of 21 pages answered, first byte in 0.05–0.45 s; no server timing header exists | header added and pages made faster on `wave2` Dec 22 (V5); not live |
| G08 sign-in autofill | working | Email and current-password hints are set | none |
| G09 links to `/resource/null` and `/tag/video.j` | fixed on `wave2` | Tag clean-up cut the last letter off ".js" names, which made `/tag/video.j`. What made `/resource/null` was not seen, but the site can no longer build it; not live | V8 |
| G10 slow category pages | fixed on `wave2` | Slow phone: main content at 1.8 s, was 2.9; not live | V6 |
| G11 spoken names differ from visible labels | broken | "+2 more" is read as "Show 2 more tags"; the sort control has the same problem | V10 |
| G12 analytics gaps | not measurable yet | The code sends the page type; receipt was not checked | V2 |
| G13 research runs over their limit | broken | Jobs 108, 110 and 115 show 5 of 3, 4 of 3 and 3 of 2 turns | C7 |
| G14 GitHub list out of date | broken | Last sync July 20; 38 of 49 jobs failed | C5, C6 |
| G15 unknown format, provider and level | broken | Still "unknown" on most resources | E7 |
| G16 cut-short and duplicate titles | broken | "Mp" (185629) and "Dl" (185582) are the two cut-short titles | titles corrected Dec 22; duplicates in Q1 |
| G17 old waiting submissions | working | The queue is empty | none |
| G18 broken links | resolved | See Q2 below | Q2 |
| G19 accounts without email confirmation | not checked | It is an account-service setting | A2 |
| G20 signed-in and admin screens never audited | not checked | | X2 |
| G21 visitor results | not measurable yet | Needs a full period after the outage | X4 |
| G22 old branches | still there | 96 branches | no visitor effect; left alone |
| G23 unused style rule | fixed on `wave2` | Unused heading styles removed; not live | V6 |

Last week's six workstreams:

| Workstream | Result |
|---|---|
| Measurement | Live. Receipt by the analytics services not checked (V2) |
| Category page speed | Held last week, no change was needed |
| Related resources | Working: crawler order and page order come from one list. Placement on phones was held (V3) |
| Home category links | Working: the four largest categories are on the first phone screen |
| Error recovery | Held last week. Removed pages answer 410 and offer a category, a subcategory and three resources. Wrong addresses answer 404 |
| Search | Working: title matches first, matching categories above the results |

Release checks from the old drafts, all working on the live site: withdrawn resources do not appear in journeys 6, 9 and 10; a repeated recommendation setting answers 400; a missing journey answers 404; a reserved test address is refused with a message on the address field; the five latest exports show the right state.

### December 22: C3, GitHub proposals and research finds

- All 171 open proposals have a recorded decision in production: 64 approved, 107 rejected with a reason that names the contributor. The admin list and GitHub hold the same 171 open proposals. Nothing was merged, closed or commented on; that is C6.
- The approved proposals added 64 resources. Each public page answered 200 with the right title.
- 58 was rejected because it would break the documentation build. 118 was rejected because no public source was found for its "open source" claim.
- For C6: take only the new entry from 246, because the file also rewrites unrelated text. Check the effect of 159 on the generated list before merging. 160 is a correction to two addresses.
- Research finds: 11 approved (191642–191652), 2 rejected with a reason.
- Unverified: the decisions were read back through the live API, not looked at in the admin screen.

### December 22: Q2, broken and suspect links

- 56 listed: 29 were already withdrawn, 27 were published. Four more published links led to a "not found" page that answers 200, which the check does not notice.
- 19 now have the current official address. Four of them were renamed because the product or page changed: VaporCut, Liivo Cloud, Dolby Vision for Content Creators, and EU AVMSD General Principles and Accessibility.
- 11 were retired. Five lead visitors to the resource that replaces them (186243, 188413, 189829, 190686, 190688). Six had no replacement and answer 410 (184853, 185037, 185279, 185637, 189236, 190800).
- Two were confirmed working and kept (184843, 185265). One withdrawn resource works again and was restored (185547).
- The two cut-short titles are now "mpn" and "dl (Node.js DASH and HLS downloader)".
- Every changed resource page and its new address was opened after the change.
- Fresh check, job 127, 17:39–18:16 UTC: all 4,276 links checked, 4,236 healthy, 39 broken, 1 suspect. The counts include links changed or retired while it ran.
- Moved links from the checks of December 22: 102 now have the current address, three of them an archive.org copy because the original is gone (185275, 186257, 189146). Nine were renamed with the product or page.
- 11 were combined with an existing entry, because the new address was already listed, and lead visitors there: 185391, 185440, 185771, 185858, 186383, 186384, 186415, 186465, 189074, 189347, 189539. Step 6 of journey 9 now uses 185996.
- Three were retired because the content is gone (answer 410): Azure Media Services (185321), ISE Broadcast AV Summit (189575) and a removed Kahana article (189792).
- 13 archive.org links are marked as fine for the checker. archive.org refuses connections from our servers, so the check would have hidden them. Each copy was opened another way and shows a saved page.
- The other flagged links stay as they are: bot challenges and ordinary language or landing redirects. Unverified: the SoX page (184937) and the SlideShare deck (185829) block automated reading. SlideShare redirects to the matching deck.
- For the owner: UrgiClinic (191408) and SunHost Resorts (191410) are published but have nothing to do with video. They were approved on December 18, so they were left in place.

### December 22: Q6, learning journeys

- No step in the five published journeys points to a withdrawn resource.
- Two poor matches were replaced: the FairPlay step in "DRM & Content Protection" linked a Widevine library and now links Apple's FairPlay overview (188993). The players step in "Video Streaming Fundamentals" links "Demystifying HTML5 Video Player" (185654).
- Journeys 6, 9 and 10 were opened at 1366 and 390 pixels. No page is wider than the screen.
- Checked again that evening: all 81 entries in the five journeys point to published resources and show a title and link. Of the 76 different links, 65 answered directly. The other 11 refused or timed out from our server, and their pages opened through a separate page reader.
- Weakest matches, left in place: the PlayReady lesson lists three vendor product pages rather than an implementation guide, and the edge computing lesson in journey 9 includes a paper on ad insertion.
- Unverified: how the journeys look to a signed-in learner with saved progress.

### December 22: P1, first publish

- Before: every table in the December 21 production backup exists in development, which has one more (`contribution_checkpoints`). Table names and totals were compared, not each column. No enrichment, research or link job was running.
- After, at 15:59 UTC: the live version is `36d4cdc66`, readiness answers 200, and the run, progress, graph and coverage requests answer 200.
- The admin code served by the live site contains the new run view and starts with "Everything" selected.
- Coverage: 3,009 of 4,243 complete, 1,234 left. Run 43 can be resumed.
- Signed in to the production admin panel at 1366 and 390 pixels: the new screen opens with "Everything" selected, 4,243 resources and Start enabled. No page is wider than the screen. Nothing was started.

### December 22: E7, the whole production catalog

Started from the production admin screen on version `36d4cdc66`, with Claude Haiku 5.5.

| Run | Scope | Result | Cost |
|---|---|---|---|
| 43 (older version) | Everything, 4,243 | 3,009 saved, then stopped by us because it slowed the live pages | $2.58 |
| 44 | Resumed run 43, 1,234 left, $1.50 limit, 17:20–17:35 UTC | 1,234 saved, 0 failed, 0 skipped; ran to the end by itself | $0.99 |

- Coverage: 4,243 of 4,243 complete. All have a description, tags and a provider.
- Haiku 5.5 spend: about $9.39 of the $10 (production $3.59, development $5.80). This leaves out $1.19 from the failed run 38 on December 18. About $0.61 is left.
- Public pages: ten answered 200 during the run; five of them were opened in a browser at 1366 or 390 pixels.
- Exceptions: skill level is unknown for 4,223, format for 485, and 184 have no subcategory. A level or format is saved only when the page supports it.
- Speed: most pages stayed under 2 seconds during the run, but several uncached resource pages took 4–12 seconds and one took 25. Afterwards the slowest of 25 took 2.5 seconds. Left for V5 and V11.
- Unverified, left for E8: that edits made by people were kept in production, and link results from run 43, which could record an unconfirmed link as working.

### December 22: Q3, categories and subcategories

- Every way of saving a resource (add, edit, approve, submit, suggested edits, research, enrichment and GitHub import) now goes through one rule: each level must exist in the category tree under the level above it. The rule is on `wave2` and ships with Publish 2. It needs no database change.
- In the development app, wrong categories, subcategories and sub-subcategories were refused with a message on the field. Valid ones were saved with the tree's own spelling. In the editor, changing the category clears the old subcategory and offers only its real children.
- In production, one published entry (aomanalyzer) moved to "Comparative Analysis of Codecs". Nine others had a nonexistent or blank level cleared. All 4,594 entries now have a real path, and all nine category counts match their entries.
- An admin signed in with the owner password got an error from the public submit form. Fixed on `wave2`.
- A GitHub import was only run as a preview, not as a real import.

### December 22: tag pages overloaded the database

- From about 18:30 UTC, tag pages, tag-filtered lists and share images failed with 5xx. Each tag request rebuilt the spelling of every tag on every resource, several times over. Enrichment had added many more tags, so these requests held every database connection.
- Tag filters now compare against the stored spellings, looked up once a minute. On the same development database, 212 comparisons of old and new gave identical results, and 24 requests at a time went from a 6.9 s median to 0.69 s.

### December 22: Q4, tag pages and tag counts

- The rule is on `wave2` and ships with Publish 2. It changes how tags are read. It changes no stored data and needs no database change.
- About 50 tags in the production catalog were split over two spellings, such as "live streaming" (134) and "livestreaming" (3). Each now has one page and one count. Names ending in "s", such as AES, Keras and CocoaPods, are no longer cut short.
- In the development app, all 2,066 tag counts matched the filter panel, and 157 tags opened as filters returned the same number. "Codec", "codecs" and "Codecs" all showed 30 on the tag page, in search and on Home.
- The database version of the rule and the shared version agreed on all 7,753 tag spellings, including every one in production.
- 193 production resources store one tag in two spellings. They now show it once and count once. The stored lists are unchanged.
- Older links redirect once to the right page. Exceptions: `/tag/vcm`, `/tag/nat`, `/tag/wma`, `/tag/vca`, `/tag/ace` and `/tag/fom` are terms of their own, so they no longer lead to VCMS, NATS, WMAS, VCAS, ACES and FOMS.
- Unverified until Publish 2: the live site.

### December 22: Q5, resource type filters

- The code is on `wave2` and ships with Publish 2. Home shows seven types with live counts, including the new Guides and a visible Other. Events holds only events; forums moved to Other and recordings to Guides.
- The start-up refresh that corrects existing types ran past the 8-second database limit and changed nothing, because it searched the whole edit history once per resource. It now searches it once and finishes in milliseconds.
- In the real app on a copy of the development database, all seven filters matched their counts and added up to 1,816. A type chosen in the admin screen survived a restart while about 480 automatic types were corrected. No resource's updated date changed.
- For the live catalog of 4,229, the rules give Tools 2,132, Libraries 846, Standards 219, Events 63, Protocols 35, Guides 866 and Other 68. Every Events, Other and Protocols title was read, plus 20 from each other type. A few misfiled entries remain, such as "How Do I Become an ANSI Member" under Standards.
- Migration 0064 must be applied with Publish 2, before the new code starts. After publishing, look for "Resource kinds refreshed" in the logs.
- Unverified until Publish 2: the live site.

### December 22: V7, searches that returned nothing useful

- The code is on `wave2` and ships with Publish 2. It needs no database change and sends no searches to paid AI.
- Every search term found in Replit Analytics was repeated in the search page and quick search, on a copy holding all 4,229 live resources. The records do not mark which seven of the 19 recent searches returned nothing, so the full list was used. Quick-search terms are recorded only when the visitor went on to the search page.
- Failed matching, now fixed: "st2110" went from 19 loose guesses to 17 exact results, "compressor" from 2 to 148, "online video converter" from 2 to 38, "linear tv" from 1 to 9, "RTSP player" from 3 to 5 and "NDI" from 1 to 3. "sdi" went from 247 unrelated results to the 2 that mention it. Resources are also found by their tags.
- Real gaps: NDI, SDI and RTSP players. They are saved in `server/ai/searchGaps.ts`, and the research brief now lists their two topics first. Each drops off once the site's own search finds enough resources (8, 8 and 10), and loses its priority after three recent runs find nothing.
- Most other recorded terms, such as "Peanuts" and "Taco Bell", are not video subjects. Both searches say nothing matches and offer categories or a full search. The search page also links to the submit form.
- "hls", "ffmpeg" and "encoding" now list matching categories in quick search.
- The review caught searches with small words losing their exact results. Fixed and rechecked: "hls and dash" gives 191, "players for rtsp" 5, "video to mp4" 49 and "over the top" 39, all exact.
- Still weak: "Merve" and "ott api" show loosely related results labelled as not exact.
- Unverified: a real research run using the saved gaps, and the live site until Publish 2.

### December 22: V8, removed and incorrect links

- The code is on `wave2` and ships with Publish 2. It needs no database change.
- Live now: four removed resources redirect (301) to the same product or project: Vantage Transcode (185508 to 185184), libebur128 (190635 to 186382), Video Complexity Analyzer (190676 to 191461) and the P.1204.3 reference software (190675 to 185078). Each was opened signed out in a browser. To undo one, clear `duplicateOf` on the archived row.
- No replacement was set for the Kaltura entries, the CVPR 2024 paper, L-SMASH, JPEG AI, the CMSD specification or the Vimeo article, because no confirmed match was found. They stay "No longer listed".
- Removed pages now suggest entries matching the removed name, then the nearest related ones. Before, they showed the newest in the category. Some third choices are still loose: "Kaltura Video Player" also offers "Bitmovin Advertising".
- `/tag/video.j`, `node.j`, `next.j`, `express.j` and `react.j` redirect to the ".js" tag. `/category/media-tools/ads--qoe/quality--testing` redirects to Quality & Testing, and `/home` to the home page.
- `/resource/null`, unknown resource numbers and unknown tags still answer 404, with a search link and categories. `/tag/deployment` is a real page again.
- Checked on a production build with a copy of the development database (1,811 approved): 23 addresses for status and redirect, with six of them opened in a browser with JavaScript off and three with it on. Neither the live sitemap (5,344 links) nor the new one contains a bad address.
- Also fixed from the V7 review: short names such as "av1" and "v2" no longer match unrelated text, because only the last word of a phrase may be half-typed. In the copy, "av1" gives 38 results, "h264" 48, "st2110" 5 and "d3" 2; "r2" and "v2" have no exact match.
- Unverified: what first produced `/resource/null`, and everything except the four replacements on the live site until Publish 2. 187567 and 187173 have no record left, so they stay 404.

### December 22: V9, page crashes and failed page loads

- The code is on `wave2` and ships with Publish 2. It needs no database change.
- The 2,345 errors on `/resource/189825` fit a visitor's browser extension, not a fault in the page. The records show one computer type, about 19 errors a second and no site file. A test extension that breaks on every request produced about 1,840 error reports in 8 seconds on the live page: each report made a request, and each request caused the next error. The page itself stayed readable. The visitor's actual extension is not known.
- With the new build and the same extension, one session sends one report, and it reads "TypeError in browser extension". Outside errors are still reported.
- A second fault was found and was ours. Browsers older than Chrome 92 lack a built-in function the site calls, so resource pages showed "Something went wrong". In a real Chrome 91, the live home page and resources 184937 and 189869 showed that screen. This matches the repeated Android crashes on 184937. With the new build in the same browser, home, 184937, a tag page, a category, search and submit all open.
- Outdated files: tabs were left open while a different build replaced the old one, whose files then answered 404. Opening a category and a tag page each reloaded once and showed the page, with one report. Opening quick search also reloaded the page once, with one report; whether the search box reopened with the typed words was not checked. With a file made permanently unavailable, the page reloaded once, then showed "This page failed to load" with a Reload button, which worked once the file was back.
- Unverified: the visitors' own phones, Safari, and the live site until Publish 2. In Chrome 91 some styling is still wrong: list bullets show and the consent bar is see-through.

### December 23: V11, database connection failures

- Three different faults looked alike in 30 days of production logs.
  1. Full connection pool (from about 23:07 UTC on December 22, still seen December 23 at 06:18): each tag lookup compared every tag on every resource and held all 8 connections. Tag pages, resource lists, related resources and share images waited or failed. The fix is on `main` and not live. A fresh build of `main` answered 120 such requests sent together, all without error, the slowest in 2.8 s.
  2. Servers paused between requests (December 12-17, about 380 timeouts): nearly all were progress saves from a link scan. The change that keeps a server awake during a job has been live since December 22, and very few have occurred since.
  3. Idle drops (554 on December 17, 21-30 an hour): these fit the database closing unused connections while the domain was expired and traffic was near zero. No harm was seen.
- Not known: what closed any particular connection on the database side. Production's own session list could not be read.
- On `wave2`: public lists, search, journeys, sitemap and share images now repeat a read once after a dropped connection, and a link scan repeats each of its steps. Timeouts and a full pool are not repeated, because that adds load. No database change is needed.
- Checked in development by closing the server's connections about every half second: before, 8 of 80 list and search requests failed; after, 2 of 280 requests to public addresses failed, both searches that lost their connection twice. In the browser, a tag page, a category and four searches opened normally during a scan.
- Checked with real admin jobs started from the admin panel, with connections closed 89 times: a link scan checked all 1,816 links and finished; an enrichment run saved 9 of 9 resources. An earlier enrichment run failed 9 of 9 because the AI router's tunnel was down (error 530), not because of the database.
- Unverified: the live site until these ship, and research runs during a dropped connection.

### December 23: A1, finishing a submission

- Signed-out link entry, the return to the draft after sign-in, and the shared duplicate message were already on `wave2`. This task checked them and closed the gaps below.
- Fixed: the duplicate check missed other spellings of an address. It now matches http or https, with or without `www.` and a trailing slash, and any letter case on GitHub. The submit form, suggested edits and the admin add and edit forms all use it. A published resource is preferred over a rejected copy, so the link opens a real page.
- Fixed: signing out now also clears a link saved on the device. A new `link_duplicate` step records that a signed-out visitor met a duplicate.
- Checked in the browser, signed out: an invalid and an empty link are refused with a message; a duplicate shows "View existing resource"; a new link survives a reload, going to sign-in and coming back; after sign-in it is in the form.
- Checked signed in as the owner: title, link, description and category survive a reload; the submission arrived as pending; submitting the same address in another spelling was refused. Suggest edit, admin edit and admin add each show the message with a link to the existing resource. Adding a trailing slash to a resource's own address still saves. The test row was deleted.
- Analytics: with consent, `link_duplicate` and `link_saved` were queued for Google Analytics with only the step name and ordinary page details, not the link.
- Unverified: an ordinary member's sign-in and submission (no member account was available, so the owner's was used), approval of an old suggested edit whose address has since been taken, delivery to the analytics tools, and the live site.
- Known limit: a reserved address such as example.com passes the signed-out step and is refused only after sign-in.

### December 23: A2, clear sign-in that keeps the visitor's action

- The site's own sign-in form and the wait-for-sign-in clicks were already on `wave2`. This task checked them and closed the gaps below.
- Fixed: a visitor can now reset a forgotten password inside the site's form: email, 6-digit code, new password, then back to the page they came from. Before, they had to start again on a second form. Saving a new password signs out the account's other devices, and the form says so.
- Fixed: errors were all shown as one general message with keyboard focus lost. A wrong password, unknown email or wrong code now appears under its own field, with focus in that field.
- Fixed: on a slow connection the sign-in page could show "Can't check your sign-in status" and stay there after sign-in had loaded. It now says sign-in is slow and continues by itself.
- Fixed: a click made while sign-in was loading gave no sign that it was received. After 0.6 seconds a notice says the action will continue, and it stays until the action runs. Returning members on slow connections are given 15 seconds, not 5, before being treated as signed out.
- Fixed in code only: provider buttons could stay disabled after a failed redirect or after pressing Back.
- Checked in the browser with a test member, at 390 and 1280 pixels: password, email code and new-device code sign-in; reset with a wrong code and a too-short password; return to the original page. Slow 3G was used at both sizes.
- Checked clicks before sign-in had loaded, on fast or slow 3G: favorite, bookmark, report and starting a journey each completed for a member. A visitor's report, favorite and suggested edit asked for sign-in, and a bookmark was saved on the device. A visitor whose old session had ended was asked to sign in.
- Recommendation feedback saved for a member. Its buttons appear only after sign-in has loaded, so an early click could not be made.
- Google, GitHub and Apple opened their own sign-in pages. X was sent to x.com, which did not load in the test browser.
- Unverified: completing sign-in with any provider; sign-up beyond the "Verify you are human" check; a real password manager (only the field names and types it reads were checked); the live site.

### A4: learning journeys (Dec 23, 2026)

**Not verified: where the 20 production starts stopped.** Production database reads were refused ("requires an authenticated user"), so no per-member stopping point was read. The changes below come from walking the journeys as a member in development. Repeat the read when it works, and compare after release.

What the walk found, and the change (`9a08591d7` on `wave2`):
- Opening a step's resource led away from the journey, with only suggestions for other resources. The resource page now says "Return to step N of (journey)" when it was opened from a step. The link survives a reload and does not appear on ordinary visits. It is not carried into a new tab.
- The save message sent members to Continue Learning, but no menu linked there. It is now in the account menu and the sidebar for members. The message also names the next step.
- The completion card at the bottom of the page had no next action. It now offers another journey.

Seen working on a production build as a member: start from the listing and from the journey page; open a resource and return; leave and resume from Continue Learning (account menu and sidebar) and from the listing ("Continue at step 2"); finish all 6 steps; undo and redo a step after finishing; reload; "Completed · Review" in the listing. The return link also works signed out. Menus, resource and resume were checked at 390 px, finishing at 1280 px.

Events seen in the browser with vendors blocked: `journey_start`, `journey_first_step_completed`, `journey_step_complete` (once per step), `journey_complete`, and `journey_returned` on a later visit. Opening a resource never counted as progress.

Left alone: Home stays the same for members and visitors by earlier decision, so it shows no journey reminder. A visitor who signs in from a journey returns to it and must still press Start.

### A5: private text in analytics (Dec 23, 2026)

Most of the protection was already on `wave2`. This task checked it by reading what the browser sends, and closed what it found (`4479882ce`).

Method: a local production build, a test member, and marker text as the member's name, API key label, collection name and bookmark note. Every request to Google Analytics, Mixpanel, PostHog and Amplitude was unpacked, session recordings included.

- None of the four markers left the browser, across creating, publishing and opening the shared collection, saving and editing notes, creating a key and opening its revoke dialog, and the account, settings and contribution pages.
- Found and fixed: both recorders sent the page address with its query, which can hold search words or one-time codes. Amplitude also repeated it in a request header, and recorded labels unmasked on elements added after the page loaded. No private label was seen that way, but nothing prevented it.
- Amplitude accepted the cleaned recordings (status 200) in a signed-out visit.
- Withdrawing consent: no vendor request afterwards from either open tab, after a reload, or on profile and bookmarks. A first-time visitor who declined sent none. Allowing again started collection.
- Search words are still collected on purpose, as the tracking plan says.
- Unverified: the live site; Replit's own page views, which do not run locally; names and emails stored by vendors before this change, which it does not erase.
- About a dozen test-member events reached the real vendor accounts before blocking worked, plus the one signed-out visit.

### X1: checked again on the current version (Dec 23, 2026)

The December 22 table above was made on `7e6193ea`, signed out. This check used `36d4cdc66`, the version live now, signed out and signed in, at 390 and 1366 pixels. "Fixed on `wave2`" is not delivered: visitors still see the old behavior until Publish 2.

| Item | Result now | Current evidence | Task for what is left |
|---|---|---|---|
| G01 missing releases | working | Live version is newer than both changes | none |
| G02 search filter moves results on phones | working | First result at 597 px before and after choosing Media Tools; 403 px on a laptop | none |
| G03 search window shows no matching categories | broken | "hls" lists resources only; "encoding" lists categories after the resources | V7, in P2 |
| G04 contact window buttons out of reach | working | Opened with a real click; all three buttons are inside the screen at both sizes | none |
| G05 sharing image reads the whole catalog | broken in code | Answers in 0.3 s; the lighter version is not live | V5, in P2 |
| G06 database connections drop | broken | Cause found, fix not live | V11, in P2 |
| G07 resource pages hang | not seen | 21 of 21 pages answered, first byte in 0.05–0.49 s; no server timing header yet | V5, in P2 |
| G08 sign-in autofill | working | Email and current-password hints at both sizes | none |
| G09 `/resource/null` and `/tag/video.j` | broken | Both answer 404 as they should; the fix for what builds the links is not live | V8, in P2 |
| G10 slow category pages | not measured again | The faster version is not live | V6, in P2 |
| G11 spoken names differ from visible labels | broken | List under V10 below | V10 |
| G12 analytics gaps | working | One visit with consent: Google accepted the page type, speed and "page not found" events, and Replit's counter accepted speed events with the page type. Amplitude, Mixpanel and PostHog do not get these by design. Error events were not triggered: unverified | X4 for the numbers |
| G13 research runs over their limit | broken | Jobs 108, 110 and 115 still show 5 of 3, 4 of 3 and 3 of 2 | C7 |
| G14 GitHub list out of date | broken | Last sync July 20; 38 of 49 jobs failed; about 2,390 entries against 4,229 | C5, C6 |
| G15 unknown format, provider and level | partly working | Of 4,229: all have tags, 483 have no format, no provider is unknown. Level is unknown on 4,209, because it is saved only when the page states it | E8 |
| G16 cut-short and duplicate titles | partly working | "mpn" and "dl (Node.js DASH and HLS downloader)" are live | duplicates in Q1 |
| G17 old waiting submissions | came back | 14 new ones since the queue was emptied, oldest under a day | C2, A3 |
| G18 broken links | mostly working | 9 listed resources still have a link marked broken, 1 suspect | reviewed in Q2; task 815 for archive.org |
| G19 accounts without email confirmation | broken | The account service reports email confirmation at sign-up as off | A3 |
| G20 signed-in and admin screens never audited | partly working | All 19 admin screens and 9 member screens opened at both sizes: no error, no endless loading, nothing wider than the screen. Buttons were not used | M2, X2 |
| G21 visitor results | not measurable yet | Needs a full period after the outage | X4 |
| G22 old branches | still there | 97 branches; no visitor effect | none; left alone |
| G23 unused style rule | not live | No visitor effect | V6, in P2 |

| Workstream | Result now |
|---|---|
| Measurement | Working, and receipt seen (G12) |
| Category page speed | Held: no change was made. Later work is V6 |
| Related resources | Working: "More like this" shows at both sizes, after the description on a phone. Whether visitors use it is measured in X4 |
| Home category links | Working: four largest categories inside the first screen at both sizes |
| Error recovery | Held: no change was made. A removed page says "No longer listed" and offers its category, a subcategory and three resources |
| Search | Working on the search page: title matches first, matching categories above. The quick search window is G03 |

Release checks from the old drafts: a repeated recommendation setting is refused, a missing journey answers 404, and journeys 6, 9 and 10 load. The refused test address was not sent again (last seen working Dec 22).

To pick up when these tasks start:
- **V10:** G02 and G04 already work, so leave them. Still wrong: "+3 more" (read as "Show 3 more tags"), "+2" in the sidebar, page numbers ("2", read as "Go to page 2"), the Sort menu on search, the category menus on `/journeys` and `/advanced`, "#4K" tags ("Filter by tag 4K"), and "Conduct" in the footer ("Code of Conduct"). The sidebar's "live" label was not checked.
- **C2:** decide submissions 191653–191666.
- **A3:** also decide the account service's own setting. The app check alone leaves unconfirmed accounts able to save and suggest.
- **E8:** the admin screen shows 4,127 complete and 102 unfinished, although run E7 saved everything. The likely reason is links and titles changed afterwards; confirm it.
- **M1:** on Sub-Subcats, both the Subcategories tab and the Settings menu look open.
- **M2:** the overview says "0 admins" among active users while an admin is signed in. Check what it counts.
- Left for X2: a member account other than the owner's, and using the buttons on each screen.

This check changed nothing in the catalog. It added one consented visit to the analytics accounts.

### V10 result, Dec 23 (on `wave2`, not live)

Checked in the real app on a production build, at 390 (touch) and 1366 (mouse), and by keyboard.

| Item | Result |
|---|---|
| "+N more" tags, search Sort menu, `/advanced` menus | Already fixed on `wave2` by earlier tasks; confirmed, not changed |
| Card tags | Fixed: "#Color Grading" is read as "#Color Grading: filter by this tag" (or "browse resources with this tag") |
| Sidebar "+1" | Fixed: read as "+1 nested group in Ads & QoE", with open or closed announced |
| `/journeys` category menu | Fixed: read as "Filter by category: All Categories", and the chosen value is read after a change |
| My contributions and bookmarks menus | Same problem, found in this task and fixed; checked signed in as a test member |
| Page numbers and footer "Conduct" | Left alone: "Go to page 2" and "Code of Conduct" already contain the visible words |
| "live" label | The sidebar was already right on `wave2`: it says "Catalog unavailable" when the catalog cannot load. The footer kept saying "live" after a failed refresh; fixed |
| Contact window (G04) | Still works: both buttons reachable and focus returns after Escape |

UNVERIFIED: a real phone and a real screen reader. Touch was emulated in Chrome, and names were read from the browser's accessibility tree. The phone search filter (G02) was not repeated; X1 saw it working live.

### C1 result, Dec 23

The schedule works. Nothing was changed, and no manual run was started.

| Seen | Result |
|---|---|
| GitHub run 51076531109, started by the schedule, Dec 22 9:01 AM New York | Succeeded; the site answered 204 at 9:02 AM |
| Production admin panel, Approvals, "Digests and run history" | One digest for Dec 22: complete, 9:02 AM New York, 178 contributions, 169 need judgment, 9 recommendations |
| Three later scheduled catch-up runs that day (10:41 AM, 1:40 PM, 5:41 PM) | Succeeded and added no second digest |

The task said to check the first run after it started. The Dec 22 run was used instead: it was the first 9:00 run after the two manual runs, and it already met the finish line. The Dec 23 run was not due yet, so it is UNVERIFIED. C2 opens the same screen and should show a Dec 23 digest if it starts after 9:00 AM.

### December 23: C2, new waiting submissions

- 15 submissions (191653 to 191667) had arrived since December 22. Each source was opened in a browser, then decided in the production Approvals panel. After a reload the panel shows "0 submissions awaiting review".
- All 15 were rejected with a reason the contributor can see. The audit log holds each reason, and each resource page returns 404.
  - Not related to video (10): What Shoes Are These, Find Perfect Gifts, White Screen App, DailyPlay.ai, LightDrop, SoloStub, NutritionLabel.online, InstantBracket, AI Producer Tag Generator, SynastryScore.
  - Commercial consumer video or image services with nothing to build on (3): EraseVideo AI, CreateVision AI, LivePhotoNow.
  - Close calls (2), both invited to submit again: Blurveil (video blurring is in beta; mainly photo privacy) and OpenVFX (open source, but describes itself as game effects, shows no video production example, and its repository was created December 13).
- 12 of the 15 came from one sender. The sender was not a reason for any decision.
- No item was approved or deferred, so there was no new public page to open.
- Unverified: how the reason looks to a contributor, because no contributor account was used.

### December 23: A3, bulk submissions

- On `wave2` (`840a689a6`), not live. `wave2` already held a shared weekly limit, the email check on new submissions and grouping in the review inbox. A3 filled the gaps.
- **Limit:** three submissions in seven days per sender, organization (email domain) or website, across accounts. Dots and `+tags` in mailbox names count as one sender. Approved submissions no longer count, so accepted contributors keep going. Shared mail services are not treated as one organization; the list was extended.
- **Message:** the form keeps the entries, gives the date the next one is accepted and links to About for larger contributions.
- **Email:** unconfirmed members cannot submit or suggest an edit. They confirm with a 6-digit code under the form, then send.
- **Review:** the pending table puts related items together under "N related submissions · same sender or website". Decisions stay individual. Nothing is rejected automatically.
- **Checked** in the running app with seven disposable development accounts (rows and accounts deleted afterwards):
  - A normal submission was accepted. An unconfirmed one was refused, confirmed in the form at 390 px, then accepted.
  - Three company accounts sent at once with one place left: one accepted, two refused.
  - The fourth from two spellings of one Gmail address was refused; so was the fourth for one website from another sender.
  - Rejecting an item did not free a place; approving one did.
  - The pending table was viewed at 1366 and 390 px. The review inbox's data showed the same groups.
- **Production senders, read-only:** 69 of 289 accounts share one company domain and sent about 51 of the rejected submissions listed since December 18. One other domain sent about 22. This limit would hold each to three a week.
- UNVERIFIED: the live site, delivery of a real confirmation email (Clerk test codes were used), and confirming a code inside the suggest-edit dialog (its message was seen; the panel is the same one).
- Remaining gap: suggested edits have no shared limit, only the email check.

### December 23: C3, new GitHub proposals and conflicts

- Fresh list: 176 open proposals on GitHub, the same 176 in the admin queue, on the same commits. The 170 decisions from December 22 still apply to the current versions. Six proposals were new or changed.
- Those six were opened and checked against every catalog status, then decided:
  - 274 approved in part: the EDL and FCPXML viewer is live as resource 191668. A test edit list was read correctly and its damaged line was reported by number. Its LUFS meter and subtitle converter were left out because the catalog lists tools for both.
  - 254, 272, 273, 275 and 276 rejected with a reason. 254 changed after its first rejection. 276 is part of YAMS, already listed as 191580.
- After a reload, the production Approvals screen shows a last decision on all 176: 65 approved, 111 rejected. The only item without one is the README comparison, which is C6. This also closes the December 22 "not looked at in the admin screen" note.
- All 72 resources named in the approvals are published. No research find is waiting: 191642, 191643 and 191652 were checked and are published.
- **Conflicts for C6.** GitHub reports 10 proposals that conflict with the current list:
  - Rejected, so close without merging: 58, 81, 85, 89, 90, 94, 96, 99.
  - Approved, already on the site: 87 (191638) and 91 (191637). Do not merge these; the site-to-GitHub export adds both. 87 must use the new address, `lid-labs/hevc.js`.
- For C6, merge only part of 274: the EDL entry.
- The contributor's name is in each decision, not on the resource itself.
- Found: the daily review alert says "169 need judgment" although every proposal has a decision. It does not subtract decided items.
- UNVERIFIED: the entries and links behind the 170 earlier decisions were not opened again. NoSub (273) and M3U.codes (254) were judged from their pages; the playlist tests there gave no result.
- Nothing on GitHub was merged, closed or commented on.

### December 23: E8, every enriched resource checked

Production, version `36d4cdc66`. Counts after the last run (10:06 UTC):

| Where | Approved resources | With a current result |
|---|---|---|
| Admin enrichment screen | 4,230 | 4,230 |
| Database, counted from saved results | 4,230 | 4,230 |
| Public API and sitemap | 4,230 | not shown there |

- No resource needs to be listed as an exception. All have a title, description, tags, category and provider.
- Four more runs from the admin panel covered items approved after E7, links that run 43 may have wrongly recorded as working, and corrected entries: run 45 (103 saved, $0.0652), 46 (186, $0.0865), 47 (29, $0.0155) and 48 (1, $0.0010). None failed.
- Haiku 5.5 spend: about $9.56 of the $10. About $0.44 is left.
- No title or description written by a person was replaced since E7 began. All 333 titles and 22 descriptions that changed were read.
- Pages: the builder opened about 63. A separate checker opened 66 others from all nine categories, then 31 again after the corrections.
- Corrected by hand in the first round: 24 entries.
- Corrected by hand after the check: 29 titles or descriptions, plus 84 entries where only the format was missing. Repeated mistakes were descriptions that held only the first line or subtitle of an article, titles that were only a repository or file name, and missing formats on videos, articles, papers and ISO standards. Unknown formats fell from 462 to 365.
- Wrong statements removed: DCVC in PyTorchVideoCompression (190359) and Zig bindings in FFmpeg Packaged for Zig (189334).
- Defect found, not fixed: a tag removed in the admin editor stays in the separate tag table, so the next enrichment puts it back. It happened on 190359 and 191651, which were corrected again after their run. 263 approved resources have a tag in that table that the page does not show; how many are removals is not known.
- For the owner: about 20 entries approved together on December 18 (between 191407 and 191438) look unrelated to video, such as clinics, a sewer repair company, a fish shop and catering. They were left published. Only the two named under Q2 were read in full.
- Unverified: the checker could not read eight sources that block automated reading (185091, 185275, 186300, 188979, 189106, 189146, 190122 and 185922; the last was read another way) or the text of three PDFs (185997, 190039, 190726). About 37 of the first 63 pages were opened but not compared with their source. Resources outside the samples were counted, not read.

### December 23: Q1, duplicate resources

All 4,230 published resources were compared by address, final address after redirects, title, repository, paper, draft, standard, archive copy and package. 64 were combined, which leaves 4,166 published. No title alone decided a pair: each source was opened or read first.

| Why they are the same | Retired → kept |
|---|---|
| Same page | 190019→189530, 185425→189080, 185448→184989, 190661→185457, 188322→189160 |
| Archive copy of the same page | 188796→188805 |
| Same paper | 189785→190062, 189521→184844, 189290→189981, 189285→189875, 189225→190133, 188067→188785, 189964→188380, 188303→190074, 189872→190632 |
| Same paper, journal page | 188977→188785 |
| Same RFC | 189360→186367 |
| Same draft | 188766→186299, 188902→185436 |
| Older copy of the same specification | 188996→188002 |
| Older version of the same recommendation | 189542→188757 |
| Same recommendation | 189541→188763 |
| Same specification | 189561→190037 |
| Same standard; its link opened an unrelated one | 186368→186249 |
| Copy of the same repository | 188684→188463, 189628→191447, 189046→188341, 184918→184917, 190009→189525, 189442→189627, 189340→188387, 189319→185773, 188634→188241, 187968→184963, 186264→186265, 184852→189526, 184851→184829, 189937→186818, 189845→189926 |
| Archived copy that points to the kept repository | 187995→186374 |
| Mirror of the same repository | 184907→186372, 186377→184896 |
| Same podcast | 188415→185847, 189951→188659, 188985→188659 |
| Same course | 184774→189399 |
| Same book | 188775→189830 |
| Same document | 189030→188323 |
| Same article | 185399→185283 |
| Same video channel | 190674→186399 |
| Package page of the same project | 188764→188117, 188765→188251, 188953→189690, 188677→188208, 188676→189676, 188951→190874, 188334→188387, 188925→188647, 189218→186182, 189058→186000, 188916→189428, 185271→185764, 189896→190854 |
| Unofficial site presented as the official documentation | 190342→190653 |

What was seen in production:

- All 64 retired links were opened in a browser. Each one lands on the kept resource with the right title. The 27 pairs combined in November still lead to a working page too.
- None of the retired resources was a journey step. All resources used in the five journeys answer 200.
- The public total and the sitemap both show 4,166 resources, and no retired one is in the sitemap.
- 186399 now links the working Demuxed channel (`youtube.com/@Demuxed`); its old channel address no longer exists. 184844 was renamed so its title says which paper it links.
- 190342 was listed as the official MediaMTX documentation, but mediamtx.net is an unofficial site that offers its own download. The project's own pages link only to mediamtx.org (190653).
- 186368 was listed as the DASH standard, but its link opened a standard about machine vibration.

Recorded as different, so both stay:

- A repository and its project website, a paper and its code, a specification and its overview page (about 82 pairs with matching names, such as Shotcut, Owncast, MediaMTX and WebTorrent).
- Copies of a repository that have their own work: 189682, 189337, 189299, 189167, 188667, 188647, 188430, 188231, 189901, 189886, 189839, 188119, 188421.
- Projects with the same name by different authors: 189043/190841/188372, 189157/188692, 188166/188097/188091, 190760/190759, 189096/188102, 188390/188117, 190879/188988, 189639/189250, 191650/188628, 189527/189953, 188250/189848, 189616/186059, 185687/185676, 185600/190771, 185975/185578, 186564/184882, 185999/185574, 188619/188387, 186418/190010.
- Editions of the DASH standard: 185777 (third), 186249 (fourth), 186298 (fifth). ISO marks all three as withdrawn and lists a 2026 edition.
- The Media over QUIC working copy (188900) and the published draft (188690), because the entry says it is ahead of the draft.
- Older threefive code under its former account (185370) and the current code (190854).
- 189834/186364 (two versions of the EME specification), 185356/185278, 188806/188899, 189673/190730, 189663/186032, 184845/184896 (a page and its parent, or two different pages).

**Saved items.** Bookmark and favorite lists show published resources only, so a member's save on a retired entry is hidden until the next publish. On `wave2`:

- Combining two resources now moves bookmarks (with notes, tags and collections), favorites and journey steps to the kept one. Migration `0065_move_duplicate_saves` does the same for everything combined earlier.
- Saving a retired resource saves the kept one. Saves on a signed-out visitor's device switch to the kept one too.
- Seen in development with a test member: the old code hid a bookmark and a favorite; after the migration both were back with the note, and a journey step pointed to the kept resource. A second combination moved the note, collection and favorite at once. The test records were removed.

Unverified:

- How many members have a save on a retired entry. The production database refused the read.
- Members' bookmarks in production, until Publish 2. Check then that the migration ran.
- 188437, a repository copy whose comparison was not available. It stays.
- The Bitmovin, ACM and ISO pages refuse a plain request. They were read through a page reader.

### December 23: P2, before the publish

- `wave2` is merged into `main`. It also holds the account work A1–A5 and some admin fixes, because the commits build on each other. They go live with this publish; P3 still checks them.
- Database: production and development have the same 45 tables, 433 columns and the same number of keys, checks and indexes. The expected change is one check rule on `resources` that adds the type "guides".
- Migration 0065 moves saved items from combined resources to the kept ones. A production backup was taken first: `20261223T103613Z-c034618d`, 45 tables, 210,117 rows. It holds 20 bookmarks and 7 favorites.
- No link, enrichment, research or GitHub job was running in production.
- The merged build was used in production mode on the development database: 14 visitor pages and all 19 admin screens at 1366 and 390 pixels. No page was wider than the screen and no server error was logged. Old links, search, quick search, type counts and the Back position worked.

### December 28: signed-out checks on the live site

Two agents checked version `ccd37f9b` signed out, in desktop Chrome at 390, 768 and 1280 px: 44 checks passed, 1 failed, 1 was not run. The main agent repeated 11 addresses and 6 searches from the first group.

- **Failed (V5):** live pages do not send the `Server-Timing` header. The same code sends it when run locally, so the hosting layer probably removes it. The cause is not confirmed.
- **Not run (V6):** time to first content at 768 px.
- **Speed:** first byte for 20 addresses was 0.31 s in the middle and 0.52 s at worst. First content took 2.3 s or less.
- **Weak searches (V7):** "online video converter" lists a podcast editor first, and "sdi" finds one resource.
- **Not recorded:** a safety check blocked the export of the network logs, so there is no list of requests.
- Later the same day #579 to #582 went live as `b6dfb4da`. Seven pages at 390 and 1280 px loaded without errors, and a next choice opened the right page. The other checks above were not repeated on that version.

**Contributions.** Thirteen entries were published on December 27 and 28 that are not on GitHub. Each source was opened. Ten do not fit the catalog and the owner asked for their removal: 191715, 191716, 191717, 191727, 191741, 191768, 191769, 191770, 191771 and 191805. They were still public at the last check. Three stay: 191753, 191767 and 191811. Who approved them is not known.

**Shared limit (E1).** `ENRICHMENT_TOTAL_LIMIT_USD` refuses a run that could pass the limit all runs share (#578). It was checked locally without paid requests. The production value starts at `0`, which refuses every start and resume, until the owner decides whether run 38 counts.

**Missing evidence.** The 241-item checklist is not in the repository, the Replit workspace or on the machine used. The descriptions of tasks #764 to #812 are in the Replit workspace, in `.local/tasks/`.

### December 30: signed-out pass on the live site

Version `471bb43b`, signed out, desktop Chrome at 390, 768 and 1280 px. Two agents checked 18 groups: 15 passed. Of the 3 marked failed, 1 was a site defect and 2 were mistakes in the instructions (Share copies a link and opens no dialog; the rejected entry 191715 answers 404, not 410).

- **Defect (V4):** choosing a filter on a listing and pressing Back returned near the top of the list. The loading state shortened the page before the position was saved. Fixed for every filter on `task/listing-back-position`: locally, Back after a tag, kind, page or resource click returned to 1800 px exactly, and the old code returned to 558.
- **Tag names (Q4):** NDI, SDI, MXF, EDL and others were shown as "Ndi" and so on. Added on the same branch.
- **Speed (V5, V6):** first byte for 20 addresses was 0.28 s in the middle and 0.67 s at worst. Largest content appeared in 0.75 s or less.
- **Counts:** the API lists 4,173 different resources, and so do the sitemap and the GitHub list.
- **Keyboard at 768 px:** only the first four Tab stops were checked. The full keyboard run covered 390 and 1280 px.
- **Analytics (A5):** no request after declining, but the site also turns analytics off for automated browsers, so this alone proves little.

**Changed since December 28.** Fixes #584 to #588 and #590 are live. So is the shared spending limit (#578, #589), set to $0. Eight of the ten entries marked for removal are gone; 191741 and 191769 are still public with new descriptions. GitHub proposals 292, 293, 320, 321 and 326 to 330 are closed; 337, 338 and 339 are new and undecided. The results of the full checks behind #584 to #590 were not available for this log.

**X3 is not met.** The signed-in checks still need access, and any release starts the final pass again.

### December 31: full pass, final fixes and the 49-task table

Live version `3b70150a` (#596), since December 31, 08:39:03 UTC. The table above was filled that day, then corrected after an independent agent tried to disprove it.

**The full check (X2).** All 241 checklist items and the 19 admin screens at two widths have a result: 636 of 654 passed, 18 could not be fully shown, none failed. A second agent then tried to disprove the table: several claims were corrected, and 11 results that a release had touched were repeated. The results come from four versions (`ba268c8a`, `32690a52`, `0198afba`, `3b70150a`). Every item that a later release touched was repeated on that release.

**Released.** #586 to #591 and #594 to #596. The last three:
- #594: searches with extra everyday words ("best hls tool") find results and say what was searched instead; Back closes a dialog and keeps the place in the list; "More" in the admin panel stays on screen; Google Signals is off.
- #595: on a phone, the sign-in message and a refused field on the submit page are brought into view.
- #596: words typed in "Search your contributions" no longer reach Google and Replit. They were in the page address (`?q=`), which the automatic page views send. The address now carries a random key (`?find=`), the words stay in the tab, and sign-out forgets them. Found by repeating the member privacy check (A5).

**Data, read December 31.** 4,267 public entries, no duplicate address. The GitHub list has the same 4,267 entries and no word differs in any title or description. The import preview would still rewrite 1,047 entries, nearly all for a closing slash or full stop. 109 entries added since the last enrichment run are not enriched; 91 of them have no tags. That needs a paid run, and the shared limit is $0.

**Speed.** First byte, middle value: tag pages 0.42 s, category pages 0.27 s, resource pages 0.28 s (1.62, 0.34 and 0.36 s on December 27 before release 1).

**Still to read:** the error log of the first 24 hours of `3b70150a`, until January 1, 2027, 08:39:03 UTC (V11).

**Not shown on the live site:** a paid run (start, restart, a full one), a finished Google or GitHub sign-in, a new account and its confirmation mail, finishing a journey step, a real phone, a screen reader, old browsers, and the account data export.

### December 31: releases after the full pass

Each line: what was checked on the live site, and what was not.

- #598 (`95d321b6`), link check time: after a cancelled scan "Next due" is the last completed scan plus 24 hours (January 1, 19:38:53 UTC), the time the scheduler really uses.
- #599 (`2ae08e59`), research "Approve all": approves only the finds that were on screen. Tried on a local copy with a third find arriving late. Not yet tried live, because no find was waiting.
- #600 (`b4054df6`), admin messages: GitHub shows 52 finished jobs, the same as its history; a users export that fails says so; the enrichment search says "No resources match." with nothing chosen. Not tried live: a busy server, which was tried on a local copy.
- #603 (`b2d2d1ad`), Link Health counts: with a cancelled scan as the newest, the cards show scan #137 and 0 broken at 1366 and 390; the text says that 16 were recorded and none is listed any more.
- #602 (`5d070ded`), import preview of our own list: 11 updates instead of about 1,048, none added, nothing written.

**Server log, December 31 08:39 to 20:40 UTC.** No failed request. Two error records, both 08:43 UTC and both one failed database query of the enrichment restart check, which tried again by itself. 708 warnings that the page cache was full; 10 warnings of enrichment database retries; the rest are refused bot requests and removed entries.

## What can run in tandem

A step starts when all tasks it waits for finish. Tasks on the same line do not wait for each other.

1. E1, C1, C2, C3, C4, C5, Q2, Q4, Q5, Q6, V1, V2, V3, V5, A1, A2, X1
2. E2, E4, V4, V7, V8, V9, A3, A4, A5
3. E3, E5, V6, V10, V11
4. E6, Q3
5. P1, C7
6. E7, M1
7. E8, M3
8. Q1, M4, P2
9. M2
10. P3
11. C6, X2
12. P4
13. X3
14. X4

- Background tasks on one line can run at the same time.
- Tasks marked “here” run one at a time. They share the production admin session and the main workspace.
- Tasks that change the same files are ordered by their dependencies.
- No Publish or full link scan runs during E7.

## Checkpoints

| Checkpoint | After | Must be true before continuing |
|---|---|---|
| 0. Approval | This plan | Old tasks are archived and the owner starts the new tasks |
| 1. Enrichment is ready | E6, then P1 | A real development run passes ten items, survives a restart and finishes; the new screen is live |
| 2. Catalog is enriched | E8 | Every approved resource has a current result or a listed exception; admin, database and at least 50 public pages agree; spend is at most $10 |
| 3. Browsing is live | P2 | Every included visitor and catalog check passes on one live version |
| 4. Accounts and admin are live | P3 | Visitor, member and administrator paths work, including all 19 admin screens |
| 5. Lists agree | C6 | A fresh site-to-GitHub comparison proposes no change |
| 6. Full check | X2, then P4 | All 241 checklist items have a current result and confirmed defects are fixed live |
| 7. Final proof | X3 | Every request below has current production evidence |
| 8. Visitor results | X4 | A 14-day report says met, missed or too small to judge for each goal |

If a checkpoint fails, fix the cause and repeat that check and the ones next to it. Later tasks that depend on it wait. Unrelated tasks continue.

## How work is checked

1. The builder uses the finished task in the real app.
2. Someone or an agent other than the builder repeats the main checks.
3. After Publish, the live version is confirmed and the same checks are repeated in production.
4. The task row records the date, version, what was seen and anything unverified.

No test suites, checking scripts or mocks are used.

## Where each request is covered

| Request | Tasks |
|---|---|
| Enrich everything, let agents work to completion, use the Researcher's kind of view, run it from the production admin panel | E1–E8, P1 |
| Improve the project from analytics | V1–V11, A1–A5, X4 |
| Finish last week's missing work | X1, then its matching task |
| Finish the contribution backlog and daily review | C1–C4, A3 |
| Make GitHub match the site | C5, C6 |
| Improve research quality and content | C7, Q1–Q6, E3 |
| Check every admin screen | M1–M4, X2 |
| Verify the entire result in production | E8, P2–P4, X2, X3 |

## Old tasks

66 old tasks can be archived: 62 drafts and the 4 accepted tasks #760–#763. Useful work moved as follows:

| Old task | New task |
|---|---|
| #760, #741 | C1 |
| #761, #742 | C3 (and C2 for #761) |
| #762 | E7, E8 |
| #763 | C6, X3 |
| #164, #697 | C5 |
| #204 | Q4 |
| #216 | A1 |
| #595 | Q3 |
| #596 | C4 |
| #597 | Q6 |
| #600, #603, #632 | M3 |
| #610 | M1 |
| #618, #699 | M2, M4 |
| #653, #655 | A5 |
| #668, #677 | Q5 |
| #678 | V10 |
| #679 | A2 |
| #694 | V6 |
| #203, #599, #608, #624, #625, #627, #631, #633, #674, #693, #695, #696 | X1 |
| #214 | P3 (test records are cleaned up after use) |

The others are intentionally dropped: #205, #210, #226, #430, #433, #436, #459, #488–#497, #533, #534, #594, #601, #602, #609, #634, #669, #739 and #740. Most add automated checks or tooling that the owner asked not to add. The rest are not needed for these requests.
