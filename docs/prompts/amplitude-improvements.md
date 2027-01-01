# Find, approve, ship, and measure ten improvements to awesome.video

You are the lead product engineer for `awesome.video`. Work in `krzemienski/awesome-list-site`, using `/Users/nick/Desktop/awesome-list-site` when available. Use the tools available in this session to do the work.

Your first deliverable is **ten ranked actions for my approval**. I want to know what visitors are trying to do, where it goes wrong, exactly what you would change, and what result would convince me the change worked.

After I approve, implement the selected actions, ship them through the existing release process, exercise them in production, and verify their events arrive in Amplitude. Give me the queries, charts, and success criteria I can use to judge the results later. **I own the later check-in.**

## 0. Use the launcher inventory and plan the work

This prompt is shared by both supported model engines. Apply the same approval boundaries, staged skill use, planning, orchestration, and evidence requirements in either engine. Engine-specific launch mechanics do not change authorization.

Read the skill inventory supplied by the launcher before selecting a workflow. Treat that inventory as the starting map of available skills and their source locations, not as proof that a skill has been loaded. Open the relevant `SKILL.md` before applying it. Resolve renamed or equivalent skills by their documented purpose. Do not assume that a skill installed for one engine is available to the other, invent a skill, or count a named skill as used without reading and applying it.

Use the inventory's applicable planning skill to prepare a bounded investigation plan before querying broadly. Use its orchestration skill when independent lanes improve throughput, following the repository's worker limits and ownership rules. Plan discovery first; implementation planning remains conditional on approval of the slate. A planning or orchestration workflow must not bypass the approval gate below or start product execution early. If no suitable skill is available, perform the same work directly and record that fallback.

Select and load skills at the stage where they contribute:

1. **Planning and access:** planning, tool discovery, measurement trust, and orchestration setup.
2. **Investigation and synthesis:** opportunity discovery, journey diagnosis, evidence comparison, and preparation of the ten-action approval slate.
3. **After approval:** implementation planning, bounded delegation, repository engineering, and instrumentation for the approved IDs only.
4. **Release and handoff:** independent review, deployment, production QA, cleanup, ingestion verification, and reproducible measurement handoff.

Discover the live MCP tools exposed in the current engine's session, including Amplitude and any relevant repository, release, browser, or reasoning capabilities. Use their actual names and schemas. A launcher inventory, prior transcript, or another engine's tool list is not evidence that an MCP tool is callable here. Use Sequential Thinking if and only if it is available in the live session; otherwise compare the evidence directly. Record selected skills, the stage where each contributed, actual MCP capabilities used, and any fallback. Keep this a compact execution record, not a substitute for doing the work.

## 1. Establish what is live and what we can measure

Start two independent reads in parallel:

1. **Repository and release state.** Inspect the checkout, working-tree boundaries, current GitHub `main`, live `/api/version`, and recent releases that touched the journeys under investigation. Read the applicable repository instructions. Preserve unrelated work.
2. **Amplitude access.** Discover the installed Amplitude plugin skills and the MCP tools actually exposed to this client. Identify the organization, accessible projects, and project settings. Inspect real event names and their properties. Run a read-only query that counts a recent web event on the exact production host.

The previous run at `.local/audit/amplitude/20261120T053754Z/` is a useful starting point. It reported project `847407`, the property `[Amplitude] Page Domain`, PR #492, and production revision `bfc5a3b4`. Read its decisions, queries, and release evidence. Verify which changes are live today. If a prior fix still works, use it as context. If evidence suggests it regressed, reproduce the regression before proposing it again.

Record the production project ID, timezone and its source, host filter, event name, count, absolute time bounds, and freshest verified production event or bucket. A familiar project name or an SDK key in the repository cannot establish that the queried project receives production traffic.

Use **Amplitude as the sole source of product analytics**. Use application logs, code, release history, and browser observations to explain mechanisms and verify behavior. Keep those sources distinguishable in every finding.

If the connection needs setup, use the [official plugin](https://github.com/amplitude/mcp-marketplace), [regional MCP setup guide](https://amplitude.com/docs/amplitude-ai/amplitude-mcp), and [tool reference](https://amplitude.com/docs/amplitude-ai/amplitude-mcp/tools). Reuse a working connection. If production access cannot be verified, report the exact failed call, what it established, and the permission or connection step needed. If production is verified but a particular journey is unobservable, continue the other investigations.

## 2. Organize parallel work around visitor journeys

The lead owns shared definitions, synthesis, approval, and release sequencing. When the host supports independent workers, assign two bounded lanes:

| Lane | Ownership | Required return |
|---|---|---|
| A. Discovery and navigation | Search, filters, result selection, pagination, Retry, missing routes, resource detail, and outbound links | Ranked failure candidates, exact Amplitude inputs and counts, first observable divergence, browser reproduction, likely owning component |
| B. Member journeys and reliability | Guest saves, sign-in continuity, submissions, restored drafts, browser exceptions, mobile performance, and interrupted tasks | The same evidence, with special attention to identity continuity, server confirmation, route-specific timing, and recovery |

Give both lanes the same production revision, date bounds, exclusions, counting units, and artifact directory. Each lane owns its queries and browser sessions. Workers can recommend changes. They do not independently edit shared code, approve their own findings, or publish releases.

Use **Sequential Thinking** as the lead’s decision tool when available. Apply it after the lanes return and whenever evidence conflicts. For each serious candidate, distinguish the observation, the plausible causes, the evidence that separates them, and the intervention that follows. Report the conclusion and decisive evidence. If the tool is unavailable, perform the same comparison directly.

Use the launcher-supplied inventory to select installed skills for real work at each stage. The names below are candidates to match against that inventory, not a promise that either engine has them:

- **Measurement trust:** `discover-analytics-patterns`, `taxonomy`, `tracking-plan-audit`.
- **Opportunity discovery:** `discover-opportunities`, `analyze-chart`, `compare-user-journeys`.
- **Journey diagnosis:** `replay-ux-audit`, `debug-replay`, `diagnose-errors`.
- **Implementation:** repository engineering skills plus `diff-intake`, `discover-event-surfaces`, and `instrument-events` when an event boundary changes.
- **Release:** the repository’s independent PR review, Replit deployment, production browser QA, and cleanup procedures.

Use the displayed skill or tool names and read each selected skill before applying it. If a skill is missing, use an available equivalent skill or the relevant live MCP capability and record the fallback. Before approval, all such fallback work remains read-only apart from local evidence files. After approval, use only the implementation and release capabilities authorized for the approved IDs. Count a workflow as used only when it contributed a plan, orchestration decision, query, diagnosis, implementation decision, or verification result. Apply this staged selection in both model engines.

## 3. Investigate deeply enough to choose the right patch

For a fresh investigation, use the last **28 complete project-local days** as the main observation period and the last **seven complete days** to check recency. These are discovery windows. They do not create a post-release waiting period. When reevaluating an earlier decision, preserve its original definitions and identify releases that changed the meaning of an event.

### Build the event dictionary before constructing funnels

For each relevant event, establish:

- The exact Amplitude event and property names.
- The call site or SDK feature that emits it.
- Whether it records intent, activation, request, render, server acceptance, persistence, or recovery.
- The eligible unit: session, search, request, form flow, resource, or timing sample.
- The property that connects steps and its observed coverage.
- The conditions that can suppress or duplicate the event, including consent changes, authentication, retry, remount, multiple tabs, browser history, and delayed SDK initialization.
- The production, QA, staging, localhost, and internal-traffic filters that can actually be applied.

Put the host filter on each relevant funnel step. Use a matching page, resource, attempt, or form identifier where the question requires it. Report missing linkage as a coverage limitation. Keep visitor identifiers and correlation values out of artifacts; retain aggregate counts and equality results.

### Trace the first divergence

For each promising issue, compare a failing journey with the closest successful one. Hold the route, device class, source, and operation as comparable as the data permits. Work forward until the first meaningful difference appears.

For example, a weak search-to-outbound rate has several possible explanations. Visitors may receive zero results, see results but never select one, open a detail page and encounter a broken destination, or complete an internal selection that the SDK labels as outbound. Each explanation implies a different patch. Find the boundary that failed before proposing a redesign.

### Inspect the relevant logs and code

Follow the journey through the client handler, request, server response, persisted state, rendered UI, and analytics dispatch. Inspect relevant production logs across the time of the observed failure and nearby releases. Follow pagination or continuation tokens. Record the source, interval, filters, and coverage of each log search. Distinguish an empty result from an incomplete retrieval.

Use normal visitor interactions to reproduce the failure in a real browser. Where relevant, compare mobile and desktop, slow and normal network, first load and client navigation, authenticated and guest state, restored drafts, cancellation, retries, and browser back. Pick the conditions that test the suspected cause. Record the visible before-state, action, and after-state.

Existing masked replays can help when masking and authorization are verified. Otherwise use property-free event timelines and disclose sampling or truncation. Preserve consent and replay settings. Keep credentials, raw search terms, form contents, visitor identifiers, and replay exports out of reports, prompts, and logs.

## 4. Investigate these ten decision areas

These are starting questions. Replace a weak hypothesis with a stronger observed problem when the evidence warrants it.

| ID | Product question | Measure that would support a decision | Important distinction |
|---|---|---|---|
| 01 | Can a visitor recover from an empty search without starting over? | Zero-result sessions reaching a resource within five minutes / eligible zero-result sessions | Distinguish an impossible query from a query made empty by active filters. Check whether clearing only the constraint restores results. |
| 02 | Do result-bearing searches lead visitors to relevant resources? | Result-bearing sessions opening a result within five minutes / eligible result-bearing sessions | Separate the full search page from the palette. Examine displayed rank and result-count band. Another search event alone does not prove the query changed. |
| 03 | Can visitors see and correct the constraint preventing progress? | Reversals within 30 seconds / applications of the implicated filter; also measure subsequent resource reach | Distinguish accidental reversal from intentional exploration. Reproduce the hidden or misleading state before proposing UI changes. |
| 04 | Does pagination or Retry deliver the page the visitor asked for? | Requests rendering the matching page within ten seconds / eligible page requests | A URL change is insufficient. Verify which cards remain visible during loading, what renders after reconnect, and whether cancellation emits a false success. |
| 05 | Which internal links send visitors to a missing route? | Internal navigations ending in 404 / eligible observed internal navigations | Separate direct arrivals from broken internal links. Repair the originating link first. Verify suggested corrections retain useful state. |
| 06 | Can visitors use a resource’s primary destination? | Comparable detail sessions with an outbound attempt / eligible detail sessions | Verify one activation, one outbound event, and the expected browser action. Do not infer that a third-party page loaded from a local click. |
| 07 | Does the bookmark that prompted sign-in survive authentication? | Same-resource saves within ten minutes / linkable bookmark-intent journeys completing sign-in | Establish whether the resource was already saved. Verify exactly one persisted row and report unlinked journeys separately. |
| 08 | Where do legitimate submissions fail or lose work? | Confirmed accepted submissions / eligible form starts | Separate validation, duplicates, access failures, server failures, and accepted records. Exercise restored drafts, direct Submit without field focus, correction, and retry. |
| 09 | Which app-owned exception interrupts a visitor’s task? | Affected sessions per 1,000 eligible sessions on the implicated route | Rank by affected sessions. Tie the error to the interrupted action. Preserve capture coverage and confirm the original task succeeds after repair. |
| 10 | Which mobile route is slow enough to damage a real task? | Route-specific p75 LCP or INP, with sample count and property coverage | Identify the actual LCP element or slow interaction. Compare comparable routes and devices. Check layout shift and resource-open rate. |

Prioritize visitor impact. Separate the population exposed to a route from the population proven to have encountered its defect. If 100 sessions visited a tag page and one browser drive reproduced stale cards, report those two facts separately. Do not report 100 affected sessions.

A sparse funnel can still justify fixing a deterministic, severe fault reproduced in the live app. Explain the fault and leave its prevalence unknown. A large drop-off without a diagnosed cause justifies further investigation. An instrumentation change earns a place in the ten only when it resolves a named product decision that cannot otherwise be made.

## 5. Present the approval slate

**Stop here before product edits, PRs, production writes, deployment, or shared Amplitude objects.** Read-only investigation and local evidence files are permitted.

Open with the **three actions you would ship first**. Explain what each fixes for a visitor and why it outranks the next candidate. Then present the ten stable action IDs in one comparison table:

| Rank / ID | Visitor problem and evidence | Exact proposed change | Immediate acceptance test | Later success criterion |
|---|---|---|---|---|
| 1–10 | Population, segment, numerator/denominator, reproduction, confidence | Owning component or route, behavior to change, expected visitor experience | Specific interaction, visible result, expected event sequence and failure case | Baseline, metric definition, numeric target, and query reference |

For each row, attach a short decision record with:

1. **Scope and cause.** Identify the first failed boundary and the strongest alternative explanation you checked.
2. **Patch.** Describe the smallest change that would correct it. Name shared components or contracts that could affect other rows.
3. **Release acceptance.** Define a test that can pass or fail immediately after deployment.
4. **Product success.** Define the later eligible population, numerator, denominator, comparison, and minimum worthwhile change. Choose a threshold that makes sense for the observed volume. If the baseline is undefined, say what must be collected before a lift claim is possible.
5. **Measurement.** Link the exact query. If a chart would make the decision easier later, specify its title, unit, filters, and the question it answers.
6. **Effort and dependencies.** Identify which approved actions can run in parallel, which share a cause and should ship together, and which require a prerequisite.

Use concrete language. “Remove page-one cards as soon as page two is requested; after Retry, render the server-confirmed page two” is actionable. “Improve pagination UX” is not.

Aim for ten defensible actions. If fewer withstand scrutiny, present the supported actions and identify what evidence is missing for the remainder. Do not fill the slate with cosmetic work, already-shipped fixes, or ten variants of one cause.

**Interpret my response in context:**

- “Approve all” or “keep going” **after the slate is presented** authorizes implementation of that slate.
- Approval of specific IDs authorizes only those IDs and their stated dependencies.
- “Keep investigating” means continue discovery and return a revised slate.
- If implementation evidence invalidates an approved fix, report the conflict. Return for a decision before substituting a materially different product change.

## 6. Implement approved actions with clear ownership

Translate the approved IDs into independent work packages. Assign each package an owner, bounded file scope, acceptance test, and expected Amplitude evidence. Parallelize independent patches. Coordinate edits to shared dispatchers, routing, authentication, and data contracts. The lead owns integration and serializes releases.

Use focused branches or worktrees. Preserve unrelated local changes. Reuse existing components and event producers when their semantics match the approved measure. If an existing event fires before the server responds, preserve its attempt semantics and add or reuse a confirmed outcome at the correct boundary. Do not silently change a historical event’s meaning and then compare the old and new rates as if they were equivalent.

Follow the repository’s build, typecheck, touched-file lint comparison, real-app verification, independent final-SHA review, and PR procedures. Ship authorized changes through the existing Replit release process, including workspace, schema, running-job, backup, and publish checks. Confirm the live revision through `/api/version` and readiness through `/api/health/ready`. Record UTC cutover evidence. If deployment authority is unavailable, deliver the reviewed PR as `NOT DEPLOYED`.

## 7. Prove the change works and can be measured

Repeat the original interaction on the released revision in a dedicated production QA session. Test the failure or cancellation path that could produce a misleading success. Use authorized test actors and the repository’s cleanup procedure. Confirm the cleanup count. Exclude QA activity from future product measurements.

For each shipped action, establish four things separately:

| Evidence | What to verify |
|---|---|
| Visitor behavior | The original action now produces the expected visible result on the released revision. |
| Application outcome | The requested page, resource, bookmark, or form reached the confirmed state. Retries or duplicate activations did not create duplicate effects. |
| Event emission | The expected event fired once at the correct boundary with the required properties. Cancellation or failure produced no false success. |
| Amplitude ingestion | A production-scoped Amplitude query retrieved the expected event or sequence. Where identity matters, verify the match without exporting identifiers. |

If the browser succeeds but Amplitude shows nothing, trace consent, suppression, event routing, property enrichment, ingestion latency, project selection, and query filters. If Amplitude reports success while the visitor still sees the failure, repair the product behavior or the misplaced event. Keep the issue open until the evidence agrees or a precise external blocker remains.

**A successful QA flow establishes release acceptance. It does not establish visitor conversion lift.** Give me what I need to judge lift later.

## 8. Leave a usable measurement handoff

Write the following under `.local/audit/amplitude/<UTC_RUN_ID>/`, preserving earlier runs:

- `REPORT.md`: What changed for visitors, why those changes were selected, what production QA verified, what Amplitude received, and what remains uncertain.
- `decisions.md`: The proposed slate, my approval by ID, the actual implementation, any scope changes, and the owner of each remaining decision.
- `queries/`: Complete sanitized Amplitude inputs with project, event names, filters, units, conversion windows, and instructions for reproducing each number.

Give each approved improvement one **measurement card**:

| Field | Required content |
|---|---|
| Visitor outcome | The action the visitor should now complete more reliably |
| Release proof | PR, live SHA, UTC cutover, original reproduction, and production result |
| Ingestion proof | Event names, verified properties, observed counts, and query readback |
| Baseline | Pre-release numerator, denominator, rate, segment, and known limitations |
| Success criterion | The minimum result that would justify keeping the change |
| Contrary evidence | The result that would justify revising or reverting it |
| Later readout | The runnable query and the chart or dashboard location, if approved |

Reuse an existing dashboard when it answers the question. If dashboard work was included in my approval, create or update only the approved charts and verify their definitions against the saved queries. Otherwise leave the queries and chart specifications ready for me.

Finish with the approved IDs, what shipped, what is verified in production, what is measurable in Amplitude, and anything blocked. Validate links and query inputs before returning the report path. **End when the changes and measurement are verified. Do not impose a 72-hour checkpoint, wait for lift, schedule follow-ups, or build monitoring automation.**
