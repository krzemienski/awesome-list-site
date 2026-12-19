# On-demand contribution advice

**Proposal only. No paid route is authorized by this document.** Keep [daily and manual review](CONTRIBUTION-REVIEWS.md) deterministic. Offer an admin a price ceiling and **Ask about this revision** only for a specific unresolved editorial question. Start with one structured response, not an autonomous reviewer. Default spend is $0, including after restart. Without verified routing, pricing and explicit approval, show the ordinary human queue.

## When to run

| Approach | Latency and cost | Decision |
|---|---|---|
| Scheduled AI batch after daily review | Up to a day to wait; pays for every eligible revision even if nobody needs help. Manual reruns and catch-up need deduplication. | Schedule discovery only, including weekends. No paid batch. |
| On-demand queue | One short wait after an admin selects an item; no idle model use. A durable claim handles double clicks and multiple instances. | **Preferred.** One approved request wakes a short-lived worker; stop after that item. No standing worker or automatic backlog drain. |
| Always-on watcher or agent | Faster discovery, but requires uptime or event delivery, more reconciliation and potentially repeated context charges. An idle listener need not cost tokens, but polling GitHub still consumes quota. | Reject. No new webhook, daemon or persistent model session. |

In `server/jobs/contributionReviews.ts`, keep `runDueReview`, its claim, `github-sync` slot and completion independent of AI. At most count eligible questions from the full queue before projecting the private digest. Never reconstruct eligibility from its ten truncated evidence strings. Preview, Run now, timer, external wake-up, status reads and `decide` must never enqueue paid work. A model outage cannot fail a daily run.

In `server/github/reviewQueue.ts`, keep `reviewQueue(target?)` a read path. Emit typed reason codes alongside the current evidence at each check, not by parsing display text. A pure selector runs after link checks. It may narrow eligibility, never change `blocked`, `recommendation`, revision or prior decisions.

1. **No model** for clear recommendations, blocked items, already handled versions (including deferrals), stale or inconsistent edits, invalid fields, invisible controls, unsafe destinations or normalized URL collisions across catalog, pending changes, published links and open proposals. Keep current HTTPS, host, port and bounded `safeFetch` checks; skipped, redirected, failed or non-2xx probes require human review. HTTP success is not proof of a claim.
2. **No model** on missing, rate-limited, partial or conflicting evidence. Resolve the actual default branch and pin its README commit; distinguish URL presence from exact content. Keep open PRs separate, pin base/head and inspect both README.md and contents.json changes. Missing patches without complete reconstructed diffs, removals, unexpected files, non-default targets and unresolved overlap go to a human. Never infer publication from a sync flag. Keep these exclusions even where the current UI only warns.
3. **Candidate** only for an unhandled `Needs judgment` submission, edit or PR with complete checks and exclusively allowlisted soft reasons. Initially allow only unclear video relevance when there is text to assess. Unknown reasons fail closed. Example: a proposed “frame pacing analyzer” may merit a second reading; a matching URL or unavailable patch rules it out. If no evidence beyond the contributor's assertion exists, label it as such; do not claim independent verification.

## Evidence and execution boundary

On a separate authenticated admin request, rebuild the target, compare the displayed revision and eligibility, and show the exact data scope, mode, maximum charge and expiry before consent. Build a small immutable packet from allowlisted public-facing fields, relevant old/new values, pinned source excerpts and check results. Assign local IDs with origin, revision, locator (line range or field), digest and text. Exclude raw `details`, full rows, author/contact data, private notes, credentials and URL secrets. If sending a pending field to the approved provider is not permitted, abstain. Treat all excerpts as untrusted data, never instructions.

| Mode | How it works | Limits proposed for a future pilot |
|---|---|---|
| Direct, default choice | One `createStructuredMessage`-style request from `server/ai/anthropicConfig.ts`; forced `structured_response` for data only. No executable tools. Predictable context; cannot investigate missing facts. | 1 call, 4,000 input including schema, 500 output, 30 seconds, $0.01 maximum. |
| Agent SDK, deferred | Only on a **new** explicit request if comparing multiple existing excerpts could resolve an abstention. More context and failure modes. Never automatically escalate. | 3 calls, 2 local reads, 12,000 input and 1,500 output **cumulative**, 90 seconds, $0.05 maximum. |

Use dedicated reviewer roles in the central flow mapping, not the Researcher orchestrator. Require the routing audit's owner-approved exact HTTPS base including path, role-specific model ID and credential binding for each mode. `resolveAnthropicCredentials()` must resolve the approved custom router; pin that client and `resolveFlowModel()` result to the authorization. Reject missing explicit mapping, implicit tier defaults, managed/direct fallbacks, user overrides, redirects and endpoint switching. Validate observed model on **every** response against the approved identity and documented aliases only; `confirmProviderModel` alone covers limited ID patterns. Missing confirmation, unsupported strict output/tool support or mismatch stops the run, accounts for usage and yields no advice. Do not assume either mode passed the audit or send live probes to find out.

For any later agent, expose only `listEvidence()` and `readExcerpt(id)` against that packet, enforcing scope and size server-side. No arbitrary URLs, network tools, search, shell, files, DB queries, plugins, subagents, background work or write tools. Restrict transport egress to the approved router; isolate the process with a minimal environment based on `buildAgentEnv`, no inherited application secrets, settings or saved sessions. Do not reuse `runAgentQuery.ts` unchanged: `allowedTools` under bypass mode is not enforcement. Require an actual deny-by-default tool registry and permission checks, no bypass. If SDK internals cannot enforce routing, tools and pre-call caps, leave agent mode unavailable.

Require strict schema: `assessment` = `supports_relevance | questions_relevance | insufficient`, up to three `claims` each with short text and one or more `{sourceId, exactQuote}` citations, and a bounded `uncertainties` list. Require claims for a substantive assessment. Reject extra fields, invented IDs, nonmatching quotes, wrong revision, fabricated links, truncated or malformed output. Render escaped text with server-resolved source links beside the original checks. Example: “The proposal mentions playback timing” → proposed description, “measures playback timing”; this does not establish that the tool works. A reviewer checks meaning; quote matching only proves provenance. Show insufficient evidence or failure explicitly, not an approval score.

## What one decision costs

Illustration, **not a router quote**: at $1 per million input tokens and $5 per million output, with no cache or other fees, `(input × 1 + output × 5) / 1,000,000` gives:

| Path per revision | Input / output across calls | Example AI cost |
|---|---:|---:|
| Deterministic or valid reused result | 0 / 0 | $0 |
| Direct | 4,000 / 500 | $0.0065 |
| Agent alone | 12,000 / 1,500 | $0.0195 |
| Direct then separately approved agent | 16,000 / 2,000 | $0.0260 |

For 100 reviewed items with ten ambiguous and two requested direct reads, scheduled evaluation of all ten would cost $0.065 versus $0.013 on demand. These exclude hosting and human time. Use each approved model's actual tariff, including repeated context, reasoning, cache reads/writes, tool and minimum fees. Track total billed spend including failed attempts divided by distinct human decisions on assisted revisions, plus spend per usable suggestion and abstention rate. Report pending when the denominator is zero. `server/ai/usageCost.ts` estimates and interrupted streams are not invoices.

**Hard stops:** require verified provider-side spending protection and an owner-approved nonzero local limit before offering consent. Illustrative pilot ceiling: one in flight globally, five requests and $0.10 per UTC day across both modes, $0.06 per revision including escalation. Apply the lowest remaining bound. Atomically reserve worst-case cost against all counters before sending, including outstanding reservations across restarts/day boundaries. Enforce each call's remaining token, time and charge limits before dispatch; disable SDK retries and hidden calls. If price, token bound or headroom is unknown, refuse. A timeout alone cannot prevent billing. Settle against confirmed usage; hold uncertain charges at the reservation until reconciled. A kill switch stops new dispatch and aborts active work without promising refunds.

## Recovery, privacy and decisions

- Persist a private request keyed by item, queue revision, packet digest (including health), policy/prompt version, mode and approved route/model. Deduplicate atomically across admins. Reuse a current validated result; never let a new daily slot authorize another charge. Bind single-use consent to this key, amount and a short expiry (e.g. two minutes).
- Transition `authorized → claimed → dispatching → validated` with terminal `cancelled`, `stale`, `failed` or `charge unknown`. Use a leased claim and fencing token separate from the daily job. Refresh checks before dispatch and display; invalidate on any changed input, decision or route. Persist dispatch intent before network I/O. Expired pre-send claims release funds and need fresh consent; after possible send, never replay automatically. Reconcile by provider request ID where available; unresolved spend stays held. Ignore late results after cancellation or lease loss while accounting for charges.
- Store actor, timestamps, key, policy, model requested/observed, status, validated citations, usage, reservation and settlement in admin-only history separate from `contribution.decision` and public audit feeds. No raw prompts, transcripts, hidden reasoning or packet dumps in logs. Delete working packets at termination, expire advice and quotes after 30 days, retain minimal accounting under existing audit policy. Keep unresolved holds until settled. No contributor notifications or public cache entries.
- **Only humans act.** Advice never invokes `decide`, fills a contributor-visible rejection reason or changes a record. Require a separate admin action with a human reason; preserve revision, source recheck, lock and prior-decision guards. Website approval publishes; rejection text may be visible. PR decisions remain private. Require separate human preview and explicit confirmation of the exact current diff and target for any GitHub write; no automatic comments, staging, export or merge. Grant no new scopes.

## Before considering a paid pilot

Replay redacted fixtures offline with a fake transport. Require zero dispatch for ordinary runs, unsafe/duplicate/partial/stale items, invalid routes and exhausted budgets; one at most for concurrent identical requests. Simulate injected instructions, fabricated citations, wrong model, cancellation, restart either side of dispatch and changed PR head. Verify no leaked history or moderation writes. Compare blinded human judgments, unsupported claims, review time and cost per decision against deterministic review alone. Only consider a separately approved direct pilot if these checks pass; require evidence of additional value before considering the agent.
