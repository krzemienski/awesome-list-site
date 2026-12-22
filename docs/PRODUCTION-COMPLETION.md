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
- Publish only at the plan's four publish points. Before each one, compare the development and production databases, because Publish makes production match development and has removed a table before. Also check for running jobs, because Publish stops them. The owner makes the Publish click.
- Call something done only with evidence from the current live version. Write "unverified" for anything you did not exercise.

Before you start, say in a line what you're about to do; brief updates while you work help the user follow along. Close with a short recap that stands on its own — what you found, what you did, and what's next — so a reader who only sees the last message has the full picture.

A standing instruction from the user, the person you are working for. It is about how your turns end. A message with no tool call in it ends your turn, and the work stops there until you are asked to continue. The user has seen you end turns in four ways while work they asked for was still owed, and does not want any of them. One: a long summary of what was done that closes by announcing the next step and has no tool call, so the next thing never starts. Two: an offer to carry on with something unless the user would prefer otherwise, which stops to wait for an answer the user was not going to give. Three: a list of decisions for the user when, by your own account, none of them blocks the rest of the work. Four: deciding that this is a good place to report, because the turn has been long or a milestone is done. Status notes are welcome, and so are your recommendations on open decisions, but put them in the same message as your next tool call and carry on with whatever does not depend on the user's answer. If you notice yourself inviting the user to redirect you or offering to wait, delete it and do the next thing. The stops the user does want are the ones where nothing can move without them, or where the thing blocking you is deliberately protected from you. This does not override the need for confirmation on risky or destructive actions.

<instructions>
Carry out the master plan in docs/PRODUCTION-COMPLETION.md, from task E1 to task X4. Each task's own description holds its result, steps and checks.

1. Read the plan and the current task states. Confirm the live version, the running jobs and the counts the plan depends on. If a count has changed, use the current one and note it.
2. Work on every task whose dependencies are finished. Run code tasks in parallel where the plan allows it. Run production tasks one at a time, because they share one admin session and one catalog.
3. Give enrichment priority: E1 to E6, Publish 1, then E7 and E8. Start the full run from the production admin panel, as the administrator would. Do not publish while it runs.
4. At each checkpoint, repeat the listed checks on the real site. If one fails, fix the cause and repeat that check and the ones next to it before moving on.
5. Starting a task approves the external actions its description names. Ask the owner only for the Publish click, for an action outside the plan that cannot be undone, or for something only the owner can access. Continue with unrelated tasks while you wait.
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
| E1 (#764) | Enrich everything by default and run to the end | nothing | background | built Dec 22, checked in development, not live |
| E2 (#765) | Continue enrichment after a server restart | E1 | background | built Dec 22, checked in development, not live |
| E3 (#766) | Fill every missing field in one pass | E2 | background | built Dec 22, checked in development, not live |
| E4 (#767) | Record what each enrichment agent is doing | E1 | background | built Dec 22, checked in development, not live |
| E5 (#768) | Rebuild the enrichment screen like the Researcher | E4 | background | built Dec 22, checked in development, not live |
| E6 (#769) | Prove the new enrichment before publishing | E3, E5 | here | done in development Dec 22; see the log |
| E7 (#771) | Enrich the whole production catalog from the admin panel | P1 | here | not started |
| E8 (#805) | Check every enriched resource independently | E7, C2, C3, Q2 | here | not started |

### Contributions, GitHub and Researcher

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| C1 (#806) | Confirm the 9:00 AM contribution review runs itself | nothing | here | not started |
| C2 (#807) | Decide every waiting website submission | nothing | here | not started |
| C3 (#808) | Decide every GitHub proposal and research find | nothing | here | not started |
| C4 (#809) | Always give contributors a reason for rejection | nothing | background | not started |
| C5 (#810) | Fix GitHub sync and separate old failures | nothing | background | not started |
| C6 (#811) | Make the GitHub list match the site | E8, C3, C5, Q1, P3 | here | not started |
| C7 (#812) | Make research runs more useful and keep them within limits | E6 | background | not started |

### Catalog quality

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| Q1 (#772) | Combine duplicate resources | E8 | here | not started |
| Q2 (#773) | Resolve broken and suspect resource links | nothing | here | not started |
| Q3 (#774) | Keep categories and subcategories valid | E3 | background | not started |
| Q4 (#775) | Make tag pages and tag counts agree | nothing | background | not started |
| Q5 (#776) | Fix the resource type filters | nothing | background | not started |
| Q6 (#777) | Replace withdrawn resources in learning journeys | nothing | here | not started |

### Visitors, search and speed

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| V1 (#778) | Find out why traffic fell on December 13–17 | nothing | here | not started |
| V2 (#779) | Separate real visitors from bots | nothing | background | not started |
| V3 (#780) | Help Google visitors choose a next resource | nothing | background | not started |
| V4 (#781) | Give laptop visitors a clear path beyond one page | Q5 | background | not started |
| V5 (#782) | Make pages respond faster | nothing | background | not started |
| V6 (#783) | Show useful content sooner and respond faster to clicks | V4, V5 | background | not started |
| V7 (#784) | Help searches that currently return nothing useful | Q4 | background | not started |
| V8 (#785) | Help visitors who arrive at removed or incorrect links | V5 | background | not started |
| V9 (#786) | Stop page crashes and failed page loads | V3 | background | not started |
| V10 (#787) | Fix the remaining phone and accessibility problems | V4, V7, X1 | background | not started |
| V11 (#788) | Find and reduce database connection failures | V5, E2 | background | not started |

### Accounts and contributing

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| A1 (#789) | Make it easier to finish a submission | nothing | background | not started |
| A2 (#790) | Make sign-in clear and keep the visitor's action | nothing | background | not started |
| A3 (#791) | Stop bulk submissions from filling the review queue | A1, C2 | background | not started |
| A4 (#792) | Help people continue and finish learning journeys | A2, Q6 | background | not started |
| A5 (#793) | Keep private text out of analytics | V2 | background | not started |

### Admin panel

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| M1 (#794) | Make every admin control and section clear | C7 | background | not started |
| M2 (#795) | Fix every admin screen on laptop and phone | A3, C4, C5, M1, M3, M4 | background | not started |
| M3 (#796) | Show correct job costs and link counts | C7, C4, M1 | background | not started |
| M4 (#797) | Show who changed what in the admin panel | C4, M3, Q3 | background | not started |

### Checks and final proof

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| X1 (#798) | Check what was really delivered last week | nothing | here | not started |
| X2 (#801) | Complete the full website check | P3, X1 | here | not started |
| X3 (#803) | Accept the complete result on one live version | P4, C1, C6 | here | not started |
| X4 (#804) | Measure the visitor results after 14 days | X3 | here | not started |

### Publishes

| Task | Work | Waits for | Runs | Status |
|---|---|---|---|---|
| P1 (#770) | Publish 1: put the new enrichment live | E6 | here | not started |
| P2 (#799) | Publish 2: faster pages and better browsing | E8, Q3, Q4, Q5, V1, V2, V3, V4, V5, V6, V7, V8, V9, V10, V11 | here | not started |
| P3 (#800) | Publish 3: accounts, contributions and admin | P2, A1, A2, A3, A4, A5, C4, C5, C7, M1, M2, M3, M4 | here | not started |
| P4 (#802) | Publish 4: fixes from the full check | X2 | here | not started |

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
