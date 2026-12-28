# AI Services

Reference for the AI features in the Awesome Video Resource Viewer. All AI code
lives under `server/ai/`; HTTP handlers are registered in domain files:
enrichment routes in `server/routes/domains/enrichment.ts`, researcher routes in
`server/routes/domains/ai-jobs.ts`,
single-URL Claude analysis in `server/routes/domains/admin-content.ts`, and
recommendation routes in `server/routes/domains/journeys-recommendations.ts`
(all composed by `registerRoutes` in `server/routes.ts`).

AI is **optional**. Every service degrades gracefully when its API key is
missing — the app keeps working, and AI-only actions return a clear
"unavailable" response instead of crashing.

## Providers & keys

| Provider | Used for | Key env vars (first match wins) |
|----------|----------|---------------------------------|
| Anthropic Claude | Enrichment, tagging, single-URL analysis, recommendations text, research/enrichment agents | Router: `ANTHROPIC_BASE_URL` + `ANTHROPIC_AUTH_TOKEN` (bearer) — then `AI_INTEGRATIONS_ANTHROPIC_API_KEY`, then `ANTHROPIC_API_KEY` |
| OpenAI | Vector embeddings (semantic similarity) | `AI_INTEGRATIONS_OPENAI_API_KEY`, then `OPENAI_API_KEY` |

Optional custom endpoints: `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`,
`AI_INTEGRATIONS_OPENAI_BASE_URL`. Encrypted per-run agent config uses
`CONFIG_ENCRYPTION_KEY` (see `server/ai/configCrypto.ts`).

### Single source of truth: `server/ai/anthropicConfig.ts`

Every Claude call — the direct Messages API (`@anthropic-ai/sdk`) **and** the
Claude Agent SDK subprocess behind the Researcher / Enrichment agents —
resolves endpoint, credential and model ids through this one module.

Credential precedence (first match wins; a resolved set carries exactly one
secret, never both):

1. **Router** — `ANTHROPIC_BASE_URL` + `ANTHROPIC_AUTH_TOKEN` (bearer). A base
   URL with `ANTHROPIC_API_KEY` instead is also accepted explicitly.
   A base URL with **no** credential is treated as *not configured* (fail
   closed — it never falls through to the options below).
2. **Managed** — `AI_INTEGRATIONS_ANTHROPIC_API_KEY` + `_BASE_URL`.
3. **Direct** — `ANTHROPIC_API_KEY` against api.anthropic.com.

Model tiers map through env: `ANTHROPIC_DEFAULT_HAIKU_MODEL`,
`ANTHROPIC_DEFAULT_SONNET_MODEL`, `ANTHROPIC_DEFAULT_OPUS_MODEL`,
`ANTHROPIC_DEFAULT_FABLE_MODEL` (router ids look like `cc/claude-opus-5`);
unset tiers fall back to first-party ids. `ANTHROPIC_MODEL` is the primary
model and drives the Researcher orchestrator. Which tier each flow uses lives
in `FLOW_TIERS` (URL analysis / tagging / recommendations / enrichment
= haiku, scout and journey seeding = sonnet, orchestrator = `ANTHROPIC_MODEL`).

Agent SDK runs get a purpose-built subprocess env (`buildAgentEnv`): every
credential key is stripped, then only the resolved router URL + bearer are
re-added. Per-run admin overrides win — a custom base URL only ever travels
with the admin-supplied token (platform credentials never reach a custom
host), and a token-only override always targets `ANTHROPIC_BASE_URL`, even
when the server has no credential of its own; with `ANTHROPIC_BASE_URL` unset
a token-only override is refused (400 at launch, and the env builder throws)
rather than sent to api.anthropic.com.
Subagents (scout) are given the tier **alias** (`sonnet`), which the CLI maps
through `ANTHROPIC_DEFAULT_SONNET_MODEL`; a literal custom id would be
rejected by the CLI's per-agent allowlist. Structured JSON responses use
`createStructuredMessage`: `zodOutputFormat(schema).schema` as the input
schema of one `strict: true` tool, forced with `tool_choice` +
`disable_parallel_tool_use`, then validated with zod (no regex JSON scraping).

**The Researcher does not use these fallbacks.** Research runs resolve their
configuration strictly in `server/ai/researchRunConfig.ts` (see "Research
agent" below): a missing `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`,
`ANTHROPIC_MODEL` or scout tier variable refuses the launch instead of
falling back to another credential source or a first-party model id. Every
other flow (enrichment, URL analysis, tagging, recommendations) keeps the
shared resolver unchanged.

`GET /api/health/ai` (admin shape) returns `config` — a secret-free snapshot
(endpoint kind/host, tier models, per-flow models) that the Researcher and
Enrichment panels use for their placeholders. `?deep=1` performs a real
round-trip.

- Embeddings: **`text-embedding-3-small`** (1536 dimensions).

## Module map (`server/ai/`)

| File | Responsibility |
|------|----------------|
| `claudeService.ts` | Singleton Claude client: caching, rate limiting, SSRF-safe URL analysis, cost tracking |
| `enrichment*.ts` | Batch enrichment runs (see "EnrichmentService" below) |
| `tagging.ts` | `generateResourceTags()` — Claude-based tag generation |
| `urlScraper.ts` | `fetchUrlMetadata()` — fetch page title/description/OG/favicon |
| `embeddingService.ts` | OpenAI embeddings + cache (singleton `embeddingService`) |
| `recommendationEngine.ts` | Personalized recommendations, hybrid AI + rule-based scoring (singleton `recommendationEngine`) |
| `recommendations.ts` | Recommendation scoring helpers + `generateAIRecommendations()` |
| `researchService.ts` | AI research agent that discovers new candidate resources (singleton `researchService`) |
| `webResearch.ts` | `WebResearchService` helper used during research |
| `agentRuntime.ts` | Agent config parsing, model resolution, base-URL validation/preflight |
| `agentEvents.ts` | Structured agent event log (`research` / `enrichment` jobs) |
| `runAgentQuery.ts` | Thin wrapper over `@anthropic-ai/claude-agent-sdk`'s `query()` |
| `configCrypto.ts` | Encrypt/decrypt per-run agent credentials |
| `promoteEnrichmentSuggestions.ts` | Promote accepted enrichment suggestions onto resources |

## ClaudeService — core client

`server/ai/claudeService.ts` exposes the singleton `claudeService`
(`ClaudeService.getInstance()`). Notable public methods:

- `isAvailable()` — true when an Anthropic key is configured.
- `generateResponse(prompt, systemPrompt?, model?)` — core completion call.
- `analyzeURL(url)` — SSRF-guarded fetch + Claude analysis of a page.
- `generateEmbedding(text)` — delegates to the embedding path.
- `batchProcess(...)` — process multiple prompts with concurrency control.
- `testConnection()` — makes one tiny live call to verify connectivity.
- `getStats()` / `getCostStats()` / `resetCostStats()` — cache + cost telemetry.
- `calculateCost(model, inputTokens, outputTokens)` / `clearCache()`.

**Caching (in-memory Maps, LRU-style eviction):** a response cache (~1 hour TTL)
for repeated prompts and an analysis cache (~24 hour TTL) for URL analysis.

**Rate limiting & safety:** requests are throttled with a minimum interval, and
`analyzeURL` blocks private/loopback/link-local targets (SSRF protection) before
fetching. Cost is accumulated per model in `getCostStats()`.

## EnrichmentService — batch enrichment

A run is a background job in `enrichment_jobs`, with one `enrichment_queue` row
per resource. Twelve agents work through the queue in batches (default 10) until
every resource is saved, skipped or has failed three times.

| File in `server/ai/` | Responsibility |
|---|---|
| `enrichmentService.ts` | Start, take over, cancel and end runs |
| `enrichmentRun.ts` | Live state of one run: phase, agents, money held and spent |
| `enrichmentAgent.ts` | Read the pages of a batch and make one Agent SDK request |
| `enrichmentFields.ts`, `enrichmentSave.ts` | Rules for each field, and the save |
| `enrichmentBudget.ts` | Request holds, total spend and the shared limit |
| `enrichmentProgress.ts` | Numbers for the run view |
| `enrichmentRecovery.ts`, `enrichmentCoverage.ts` | Resume preview, and which resources have a complete result |

- **Fields.** Every save records an outcome per field: `saved`, `kept` or
  `not_determinable`. Titles and descriptions a person wrote are never replaced.
  Subcategories must already exist. Format and skill level need a quote from the page.
- **Link check.** `metadata.linkCheck.state` is `ok`, `moved`, `suspect`, `broken` or
  `unknown`. A timeout, block or server error that a browser-like recheck cannot settle
  is `unknown`, and its field outcome is `not_determinable`. Link Health scans keep their
  own rule and pass such links.
- **Unreadable page.** After three tries the request uses the stored title, description
  and tags. A new description is not saved.
- **Spending limit.** Money is held in the database before each request is sent.
  A request whose cost is never reported counts at its full hold.
- **Shared limit.** With `ENRICHMENT_TOTAL_LIMIT_USD` set, a start or resume is refused
  (409) when its limit does not fit in what all runs have left. Held money counts. A run
  that no longer fits after a restart ends as `budget_stopped`.
- **Restart.** The next server takes over within about 30 seconds. Interrupted
  requests count at their full hold and their unsaved resources go back in the queue.
- **Stop rules.** A run ends early at its limit, when cancelled, or after 24
  batches in a row that save nothing.

### Recovery and usage

The Haiku tier defaults to `cc/claude-haiku-5-5` on this router and
`claude-haiku-5-5` without an override. The [migration guide](https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide)
allows forced tools; the three structured consumers force a single strict
response tool and validate the result. Do not send sampling parameters.
[Pricing](https://platform.claude.com/docs/en/about-claude/pricing) changes
above 100,000 input tokens **per request**, including cache hits and writes.
Do not reprice historical 4.5 jobs or treat an SDK estimate as an invoice.

An ended run shows a resume form. The POST takes `fingerprint` from the current
GET detail response and a new `budgetUsd`. The server rechecks the scope and
creates one new run over what is not yet saved, with `metadata.continuedFrom`.
A stale confirmation gets a 409. Each submission commits the resource, audit,
counters and queue result together.

**Incident evidence (2026-12-18 UTC):** Job 38 ran 22:17:08–23:32:07.
Queue IDs 20902–21121 had 220 matching resource timestamps and distinct audits.
The 22nd SDK result arrived at 23:30:36; job estimate $1.1908 vs $1.1909
summing individually rounded events. Resource 190715 was queue ID 21128,
seventh in preparation for batch 23. No lifecycle event for that batch.
Rows 21122–23905 had no matching saves, audits or retries. The resource SELECT
escaped preparation and triggered job-wide closeout. The stored wrapper did
not preserve the driver cause; deployment logs were unavailable. A timeout,
disconnect or SQLSTATE cannot be inferred from the query text.

**Shared runtime (Agent SDK 0.3.310):** Each batch uses a fresh, disposable
query and closes it on exit. Only the supplied MCP servers are available.
The runner surfaces SDK retries and interrupts a query after five minutes
without progress, independently of admin cancellation. It uses the latest
cumulative cost and per-model token totals once per query. Missing or zero
cost falls back to streamed estimates and cannot authorize another batch.
Each batch gets at most the remaining job budget. The SDK checks estimated
spend between calls, so allow headroom for an in-flight call; this is not a
hard billing limit. Count only committed receipts matching the current
resource and provider response, not assistant prose or existing tags.

Provider comes from the address. A repository-name title or stock description is
rewritten only when no person wrote it, and the audit entry keeps the old value under
`replaced`. A subcategory must belong to the resource's current category. A resource
without field outcomes counts as unfinished.

## Embeddings (OpenAI)

`server/ai/embeddingService.ts` generates 1536-dim `text-embedding-3-small`
vectors for semantic similarity, with an in-memory cache. `isAvailable()`
returns false (and features are skipped) when no OpenAI key is set.

## Recommendations

`server/ai/recommendationEngine.ts` (singleton `recommendationEngine`) produces
personalized recommendations using a hybrid AI + rule-based approach with a
multi-factor score (skill match, goals match, resource-type match, popularity,
and semantic similarity when embeddings are available). `recommendations.ts`
holds the pure scoring helpers (`calculateSkillMatch`, `calculateGoalsMatch`,
`calculateTypeMatch`, `buildRecommendationReason`) plus
`generateAIRecommendations()` and rule-based
fallbacks. When AI is unavailable the engine falls back to rule-based scoring.

## Research agent

`server/ai/researchService.ts` (singleton `researchService`) runs an AI agent
(via `runAgentQuery.ts` → Claude Agent SDK) that searches GitHub for new
candidate resources and records them as **discoveries** for admin review.
One orchestrator (`ANTHROPIC_MODEL`) delegates web searches to up to two
parallel **scout** subagents (Sonnet 5.5, search_primary_sources only) and owns four
in-process tools: `get_coverage_gaps`, `get_existing_resources`,
`check_duplicate`, `save_discovery`.

Supporting modules:

| Module | Role |
|---|---|
| `researchRunConfig.ts` | Strict endpoint / credential / model resolution + preflight |
| `researchPhases.ts` | Typed `phase` / `scout_start` / `scout_end` events |
| `delegationTracker.ts` | One start + one end per delegation, web searches per scout, concurrency cap |
| `researchDedup.ts` | URL normalization, project-level near-duplicates, mid-run refresh |
| `usageCost.ts` | Lower-bound cost from streamed per-model usage when no SDK result arrives |
| `shared/researcherContract.ts` | Types shared by server, admin UI and the guided researcher view |

### Run configuration (no silent fallbacks)

With the launch form's advanced fields empty, a run uses exactly:

| What | Source | Missing → |
|---|---|---|
| Endpoint | `ANTHROPIC_BASE_URL` | launch refused (`missing_env`) |
| Credential | `ANTHROPIC_AUTH_TOKEN` (bearer) | launch refused; `ANTHROPIC_API_KEY` is not used for research |
| Orchestrator model | `ANTHROPIC_MODEL` | launch refused |
| Scout model | `sonnet` alias → `ANTHROPIC_DEFAULT_SONNET_MODEL` | launch refused (the CLI would otherwise silently pick its own model) |

Per-run overrides go through the same rules:

| Override | Runs as | Refused when |
|---|---|---|
| Base URL + token | the override URL with the override token | no token (`override_token_required`); plain `http://` without `allowInsecureHttp: true` (`insecure_http_unconfirmed`); invalid or private host, or a query string or fragment in the URL (`invalid_base_url`) |
| Token only | `ANTHROPIC_BASE_URL` with the override token | `ANTHROPIC_BASE_URL` unset (`missing_env`) |
| Orchestrator model | the given id | — |
| Scout model = orchestrator model | `inherit` | — |
| Scout model = tier alias (`haiku`, `sonnet`, `opus`, `fable`) | that alias | its `ANTHROPIC_DEFAULT_<TIER>_MODEL` is unset (`missing_env`) |
| Scout model = the id a `ANTHROPIC_DEFAULT_<TIER>_MODEL` maps to | that tier's alias | — |
| Any other scout model id | — | always (`unsupported_scout_model`): the CLI's per-agent allowlist would swap it for its own default |

Overrides are labelled as overrides in the job row (`resolved_config`), the
first log line, the API and the admin UI. The launch dialog asks for
`allowInsecureHttp` with a checkbox. `POST /api/enrichment/start` applies the
same plain-http rule and returns 400 `insecure_http_unconfirmed` without it.
`resolved_config.endpoint.baseUrl` is
recorded without credentials, query string or fragment (an override URL with
either is refused). When the agent
starts, the runner checks that the subprocess env's endpoint host equals
`resolved_config.endpoint.host` and refuses the run otherwise; the agent log
then records `Agent endpoint: <host>`.

The run row stores the resolution as `research_jobs.resolved_config`
(migration 0058), and the first agent-log line states it, for example:

```
Research started. Endpoint router.hack.ski (router via ANTHROPIC_BASE_URL) · Orchestrator cc/claude-opus-5-5 (ANTHROPIC_MODEL) · Scout cc/claude-sonnet-5-5 (sonnet via ANTHROPIC_DEFAULT_SONNET_MODEL). Budget: $1.5, …
```

### Accounting

- **Turns** — sum distinct streamed API turns across the sequential planning, reader, investigator and evaluator stages. Each gets only the remaining budget and turns. A stage result is not a job verdict. Historical delegated runs counted only orchestrator turns.
- **Tokens** — streamed usage deduplicated by `message.id` (the SDK repeats a
  turn's usage on every content-block message).
- **Cost** — `research_jobs.cost_basis` says where `estimated_cost_usd` came
  from: `reported` (SDK `total_cost_usd`), `lower_bound` (a cancel/abort
  emits no result, so the cost is priced from the agents' streamed per-model
  usage) or `unknown` (no model that ran has a known price). The streamed
  usage takes each message's final `message_delta` counts
  (`includePartialMessages`): assistant messages only carry the
  `message_start` snapshot, which put 52 output tokens next to the SDK's 5,317
  on job 3. Even with full token counts the stream misses model calls made
  inside tools (WebSearch), so it is only a lower bound: on job 6 it priced
  to $0.5174 against the reported $1.1390 for the same run (tokens matched:
  3,726 vs 3,716 out). Prices in `usageCost.ts` come from
  https://platform.claude.com/docs/en/about-claude/pricing (read 2026-10-25).
  The admin UI shows "lower bound" next to such costs.
- **Discovery target** — reaching "Stop after N" no longer aborts the SDK
  query. Further saves are refused, the orchestrator is told to end its turn,
  and the SDK's own result (real turns + cost) closes the run. An abort after
  90 s is only a backstop.

### Researcher run contract (for the guided researcher view)

**`GET /api/researcher/config`** (admin) — what a launch would use, resolved
exactly as `POST /api/researcher/start` resolves it. Optional query params
preview overrides: `model`, `scoutModel`, `baseUrl` (validated like start),
`hasAuthToken=1`, `allowInsecureHttp=1`, `categories` (JSON array of zero to two distinct catalog names, also accepted by the brief endpoint). POST uses the array directly; legacy `categoryFocus` accepts one name. The token itself is never sent.

```json
{
  "success": true,
  "config": {
    "version": 1,
    "endpoint": { "host": "router.hack.ski", "baseUrl": "https://router.hack.ski", "scheme": "https", "source": "env" },
    "credential": { "source": "env", "label": "router via ANTHROPIC_BASE_URL", "tokenLast4": null },
    "orchestrator": { "model": "cc/claude-opus-5-5", "source": "ANTHROPIC_MODEL" },
    "scout": { "value": "sonnet", "model": "cc/claude-sonnet-5-5", "source": "ANTHROPIC_DEFAULT_SONNET_MODEL" },
    "overrides": { "baseUrl": false, "authToken": false, "model": false, "scoutModel": false, "insecureHttp": false },
    "preflight": { "ok": true, "issues": [] }
  }
}
```

`preflight.issues[]` items are `{ code, message, variable? }` with `code` one
of `missing_env`, `override_token_required`, `insecure_http_unconfirmed`,
`invalid_base_url`, `unsupported_scout_model`. `POST /api/researcher/start` returns the same `config` on
success, and on a refused launch returns
`400 { success: false, code, message, config }` without creating a job.
`GET /api/researcher/jobs/:id` includes `resolvedConfig` and `costBasis`.

**Events** — `GET /api/researcher/jobs/:id/events?afterSeq=N` returns
`agent_events` rows ordered by `seq`. Besides the existing types, research
runs emit:

| `eventType` | `actor` → `targetActor` | `detail` |
|---|---|---|
| `phase` | `orchestrator` | `{ phase, previous, trigger, outcome? }` |
| `scout_start` | `orchestrator` → `scout` | `{ scoutIndex, taskId, toolUseId, description, concurrent }` |
| `scout_end` | `scout` → `orchestrator` | `{ scoutIndex, taskId, toolUseId, status, durationMs, webSearches, candidateUrls }` |

- `phase` ∈ `planning` (run start, `get_coverage_gaps`,
  `get_existing_resources`), `scouting` (a scout started), `verifying`
  (`check_duplicate`), `saving` (`save_discovery`), `finishing` (always last;
  `outcome` is the terminal status: `completed`, `cancelled`,
  `budget_stopped`, `turn_stopped` or `failed`). Phases repeat as the orchestrator moves
  between gaps; an event is emitted only on change.
- `scout_end.status` ∈ `completed`, `failed`, `aborted` (still running when
  the run stopped). Every `scout_start` gets exactly one `scout_end`.
- `trigger` values: `run_started`, `scout_started`, `tool:<name>`,
  `run_ended`, `run_error` (the agent query threw: budget-cap error result or a failure).

### Engine findings (October 2026)

Sources read: Anthropic, "How we built our multi-agent research system"
(https://www.anthropic.com/engineering/multi-agent-research-system);
LangChain open_deep_research (https://github.com/langchain-ai/open_deep_research,
now archived); GPT-Researcher (https://github.com/assafelovic/gpt-researcher);
Stanford STORM (https://github.com/stanford-oval/storm); dzhng/deep-research
(https://github.com/dzhng/deep-research); Jina node-DeepResearch
(https://github.com/jina-ai/node-DeepResearch); Hugging Face open deep research
(https://huggingface.co/blog/open-deep-research); Agent SDK sessions
(https://code.claude.com/docs/en/agent-sdk/sessions).

Adopted:

- **Parallel scouts, capped at 2.** Gaps are independent searches, the case
  Anthropic's write-up says multi-agent wins on; open_deep_research also caps
  concurrency (`max_concurrent_research_units`) and answers overflow with an
  error instead of queueing. The cap is enforced in the PreToolUse hook
  (`maxConcurrentDelegations`), and each delegation must target a different
  gap so scouts do not repeat searches (Anthropic's vague-brief finding).
- **Structured scout reports.** Scouts end with a JSON candidate list
  (url, title, description, fits_gap, evidence, caveat). Only completed reports
  with an exact URL and matching quote from this run's GitHub results grant
  save eligibility. See researchEvidence.ts. This checks provenance, not truth.
- **Stronger dedup.** `check_duplicate` refreshes known URLs from rows added
  after the run started (another run's saves, new submissions) and reports
  `sameProjectAs` when the catalog or queue already has the same GitHub/GitLab
  project or its GitHub Pages site (dzhng's `visitedUrls`, the
  open_deep_research unique-URL rule). The known-URL set can lag, so
  `save_discovery` re-reads `resources` and `research_discoveries` for the
  exact normalized URL before it inserts. If that read fails, the save is
  refused with `retry: true`; it never falls back to the in-memory set.

  Accepted limits:
  - *Check-then-insert race.* There is no lock between that read and the
    insert. Only one research run is admitted at a time
    (`admitResearchJob`), so two runs cannot race each other. A manual
    submission landing in that gap can still produce one duplicate
    `pending_review` discovery. Approval re-checks the normalized URL against
    `resources` and refuses it (409), so it never becomes a duplicate
    resource. A per-URL advisory lock in `save_discovery` would not close
    this: submissions do not take that lock.
  - *Near-duplicates inside the refresh window.* `sameProjectAs` comes from
    the in-memory set, which refreshes at most every 5 s, so it can miss a
    same-project URL saved moments earlier. It is advice to the model; the
    save gate checks the exact normalized URL, and admins review every
    discovery.
  - *Unindexed save-time lookup.* That lookup is `ILIKE '%host/path%'` on
    both tables, which cannot use the `url` index. It runs once per save
    (`check_duplicate` uses the in-memory set), over about 2k resources and
    a small discovery table, so it costs a few ms. The proper fix is a stored
    normalized-URL column with an index (a migration). That column also
    fixes stored rows whose URL spells the host or default port differently
    from the normalized form, which this pattern misses.
- **Phase / scout events** derived from the message stream at no extra model
  cost (dzhng `onProgress`).
- **Confidence rubric** in the orchestrator prompt (primary source,
  maintained, fills a gap, depth; penalties for listicles/content farms and
  same-project hits), after Anthropic's source-quality heuristics. No
  separate judge pass: admins already review every discovery.

Rejected:

- **Session resume after a restart.** `resume` needs the CLI transcript on
  the same machine (Autoscale instances do not share it) and the in-process
  MCP bridge does not survive a restart; replaying a run cut off mid-delegation
  is also unsafe. The one-shot sweep at server boot marks such runs failed;
  saved discoveries survive.
- **LLM source curation / judge pass** (GPT-Researcher's curator is off by
  default, costs a call per batch, and the admin queue already reviews).
- **Embedding similarity for near-duplicates** — the project-key match covers
  the observed repo-vs-docs case without a vector dependency.

Budget: none of the surveyed projects publishes a dollar or turn limit for an
Opus-class orchestrator; all cap iterations. Measured on `cc/claude-opus-5`
with haiku scouts (2026-10-25): one saved discovery cost $1.14 in 8 turns
(job 6, target 1); a target of 2 hit a $1.50 cap after 11 turns ($1.59
reported, job 3). Most of the spend is the orchestrator re-reading its large
cached system prompt (taxonomy + saturated domains) every turn. The launch
form now defaults to a $3.00 cap and 40 turns (was $1.00 / 15, which cannot
finish even a two-discovery run). On production (2026-10-26, same models
through `router.hack.ski`), a target-2 run on the defaults saved two
discoveries in 9 turns for $1.32 (job 64), and runs 2, 9 and 11 saved
discoveries for $0.43–$0.47. A $0.30 cap ended
`budget_stopped`, and a cancel reported $0.28 as a lower bound. These costs
differ by deployment, so the launch form takes its low-budget warning from
the job history it loads: a cap below the cheapest completed or
budget-stopped run that saved a discovery gets the warning, and with no such
run the threshold is $1.25. Enrichment
jobs store their estimated cost in `metadata.agent.estimatedCostUsd`, which
the admin enrichment panel shows: 30 resources on haiku cost $0.21 (job 33),
and 10 resources cost $0.04 (job 34).

### SDK versions (October 2026)

`@anthropic-ai/claude-agent-sdk` 0.3.310 and `@anthropic-ai/sdk` 1.3.0.

- sdk 1.0.0's only breaking change is the default API version 2026-10-21
  (`anthropic-version` header); its types drop `temperature`/`top_p`/`top_k`
  from Messages params. The app sends none of them. `zodOutputFormat` from
  `@anthropic-ai/sdk/helpers/zod` (zod 4), `strict: true` tools, forced
  `tool_choice` with `disable_parallel_tool_use`, and `authToken` +
  `apiKey: null` are unchanged (installed `CHANGELOG.md`, `client.d.ts`,
  `resources/messages/messages.d.ts`).
- agent-sdk 0.3.272 → 0.3.310: `AgentInput` still has `run_in_background`,
  `model` and `isolation` (the PreToolUse sync-delegation rewrite still
  applies); `PreToolUseHookSpecificOutput` still takes `updatedInput` and
  `permissionDecision`; `task_started` still carries `subagent_type` and now
  `tool_use_id`; the result still has `num_turns`, `total_cost_usd`, `usage`,
  `terminal_reason`. The package ships no CHANGELOG; the typings diff
  (`sdk.d.ts`, `sdk-tools.d.ts`) is the record. The GitHub releases page
  (https://github.com/anthropics/claude-agent-sdk-typescript/releases, read
  2026-10-25) lists two default changes in 0.3.302: fork subagents are on by
  default, and an omitted `permissionMode` starts in `default` on third-party
  providers. The researcher passes `permissionMode: "bypassPermissions"` and an
  explicit `agents: { scout }`, and real runs after the upgrade still delegate
  to `scout`.

### Single loop or subagents (October 2026)

Anthropic's article "Building agents: When to fold subagents into your main
agent loop"
(https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop)
and its kit (https://github.com/anthropics/single-agent-loop-kit) recommend
folding most subagents into one loop that loads skills and tools on demand.
They keep a subagent only when it earns its own context: large reads, parallel
or independent exploration in fresh contexts, or tool overload.

The kit's audit (`skill/steps/00-audit.md`), applied to the researcher with
real run data, gives the scout the `as-tool` verdict:

- It works from one brief, returns a structured candidate list, and never
  talks to the user.
- Two scouts explore different gaps in parallel fresh contexts, which is the
  article's own example of a subagent worth keeping.
- Each scout call reads about 12k input tokens (lower bound from the event
  stream). The orchestrator reads about 117k–137k per run, most of it the
  cached system prompt.

The scouts stay. The server now validates individual report rows and keeps
caveats in the review reasoning. The cost impact of the revised prompts has
not been measured. Earlier job prices above are historical, not forecasts.

## HTTP API surface

All routes are admin-only (`isAuthenticated` + `isAdmin`) unless noted.

**Single-URL analysis**
- `POST /api/claude/analyze` — analyze one URL (rate-limited via `aiLimiter`).

**Enrichment**
- `POST /api/enrichment/start`
- `GET /api/enrichment/jobs`
- `GET /api/enrichment/jobs/:id`
- `POST /api/enrichment/jobs/:id/resume`
- `GET /api/enrichment/jobs/:id/progress` — phases, queue, agents, spend, latest saves, failures
- `GET /api/enrichment/jobs/:id/graph` — events counted per actor and target
- `GET /api/enrichment/jobs/:id/events?limit&afterSeq&beforeSeq`
- `DELETE /api/enrichment/jobs/:id`
- `GET /api/admin/enrichment/coverage`
- `POST /api/admin/enrichment/backfill-suggestions`

**Research agent**
- `GET /api/researcher/config` — resolved run configuration + preflight (see "Researcher run contract")
- `POST /api/researcher/start`
- `GET /api/researcher/jobs`
- `GET /api/researcher/jobs/:id`
- `GET /api/researcher/jobs/:id/events`
- `DELETE /api/researcher/jobs/:id`
- `GET /api/researcher/discoveries`
- `POST /api/researcher/discoveries/:id/approve`
- `POST /api/researcher/discoveries/:id/reject`

**Recommendations** (public unless noted)
- `GET /api/recommendations/init`
- `GET /api/recommendations`
- `POST /api/recommendations`
- `POST /api/recommendations/feedback` *(authenticated)*
- `POST /api/recommendations/:resourceId/feedback` *(authenticated)*

**Health**
- `GET /api/health/ai` — reports AI availability. A deep check makes one tiny
  live Claude call to verify connectivity; do not point automated monitors at
  deep mode. (General app health is `GET /api/health`.)

## Graceful degradation

- No Anthropic key → `claudeService.isAvailable()` is false; enrichment,
  tagging, single-URL analysis, and the research agent return an unavailable
  status and the rule-based recommendation fallback is used.
- No OpenAI key → embeddings are skipped; similarity-based ranking falls back to
  the non-embedding factors.

## Related documentation

- [Admin Guide](./ADMIN-GUIDE.md) — Enrichment, Researcher, and Journeys tabs.
- [Architecture](./ARCHITECTURE.md) — where AI sits in the overall stack.
- [Environment](./ENVIRONMENT.md) — full env-var reference.


## Agent SDK reference and Researcher operating notes (2026-12-18)

[Model IDs](https://platform.claude.com/docs/en/about-claude/models/overview) · [Anthropic's research system](https://www.anthropic.com/engineering/multi-agent-research-system) · [SDK index](https://code.claude.com/docs/llms.txt)

- Opus 5.5 plans, compares evidence to catalog gaps and decides what to save. Sonnet 5.5 scouts use separate contexts. Both use medium effort; the lead requests adaptive thinking on recognized 5.5 IDs. Custom models retain SDK defaults. A custom lead without a scout override still means inherit.
- The server allocates one or two independent search slots, alternates priority, and rotates gap topics. Opus plans up to two GitHub queries per slot. A Researcher-only Haiku 5.5 binding reads each bounded batch without tools. Sonnet investigates ambiguities against original material; only Opus evaluation has catalog tools. No recursive delegation. The admin usage summary groups streamed model messages and SDK stage totals by role.
- A discovery target continues beyond the minimum duration until met or stopped. Three consecutive rounds without confirmed saves stop as exhausted. Five minutes without model or tool activity stops as stalled even if the process is heartbeating. Missing turn or spend accounting prevents another stage. A cancelled or reclaimed job cannot accept late saves.
- Search skips archived, disabled and forked repositories. For the first two eligible results per search, the server requests up to 2,400 characters of README context from GitHub with a five-second timeout. Missing excerpts leave only the description. Third-party text is untrusted. There is no general web browser or paper retrieval.
- A report has at most 12 entries. Empty, malformed or unmatched entries add no eligible URLs. A quote must be at least 16 characters and match the returned description or README after whitespace normalization. The exact repository URL, quote, last push and scout caveat accompany the reasoning. These are claims for human review, not proof of maintenance or a successful install.
- To verify access, inspect the admin launch preview, then with cost approval run a one-discovery target and check the job's actual model usage, scout events, source quote and pending status. Preview checks configuration, not provider availability. Do not approve a resource solely on the model score.

### Official SDK pages

All 32 Agent SDK pages from the index at retrieval time. Links point to the current upstream Markdown rather than a vendored copy; installed TypeScript declarations determine which options this build supports.

- [Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview.md)
- [Quickstart](https://code.claude.com/docs/en/agent-sdk/quickstart.md)
- [Migrate to Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/migration-guide.md)
- [Troubleshoot the Agent SDK](https://code.claude.com/docs/en/agent-sdk/troubleshooting.md)
- [Configure your agent](https://code.claude.com/docs/en/agent-sdk/configuration.md)
- [Examples](https://code.claude.com/docs/en/agent-sdk/examples.md)
- [How the agent loop works](https://code.claude.com/docs/en/agent-sdk/agent-loop.md)
- [Use Claude Code features in the SDK](https://code.claude.com/docs/en/agent-sdk/claude-code-features.md)
- [Work with sessions](https://code.claude.com/docs/en/agent-sdk/sessions.md)
- [Persist sessions to external storage](https://code.claude.com/docs/en/agent-sdk/session-storage.md)
- [Send messages to a running agent](https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode.md)
- [Handle approvals and user input](https://code.claude.com/docs/en/agent-sdk/user-input.md)
- [Stream responses in real-time](https://code.claude.com/docs/en/agent-sdk/streaming-output.md)
- [Get structured output from agents](https://code.claude.com/docs/en/agent-sdk/structured-outputs.md)
- [Give Claude custom tools](https://code.claude.com/docs/en/agent-sdk/custom-tools.md)
- [Connect to external tools with MCP](https://code.claude.com/docs/en/agent-sdk/mcp.md)
- [Scale to many tools with tool search](https://code.claude.com/docs/en/agent-sdk/tool-search.md)
- [Subagents in the SDK](https://code.claude.com/docs/en/agent-sdk/subagents.md)
- [Modifying system prompts](https://code.claude.com/docs/en/agent-sdk/modifying-system-prompts.md)
- [Extend agents with skills](https://code.claude.com/docs/en/agent-sdk/skills.md)
- [Plugins in the SDK](https://code.claude.com/docs/en/agent-sdk/plugins.md)
- [Configure permissions](https://code.claude.com/docs/en/agent-sdk/permissions.md)
- [Intercept and control agent behavior with hooks](https://code.claude.com/docs/en/agent-sdk/hooks.md)
- [Rewind file changes with checkpointing](https://code.claude.com/docs/en/agent-sdk/file-checkpointing.md)
- [Track cost and usage](https://code.claude.com/docs/en/agent-sdk/cost-tracking.md)
- [Observability with OpenTelemetry](https://code.claude.com/docs/en/agent-sdk/observability.md)
- [Track todos](https://code.claude.com/docs/en/agent-sdk/todo-tracking.md)
- [Hosting the Agent SDK](https://code.claude.com/docs/en/agent-sdk/hosting.md)
- [Securely deploying AI agents](https://code.claude.com/docs/en/agent-sdk/secure-deployment.md)
- [Agent SDK reference - TypeScript](https://code.claude.com/docs/en/agent-sdk/typescript.md)
- [TypeScript SDK V2 session API (removed)](https://code.claude.com/docs/en/agent-sdk/typescript-v2-preview.md)
- [Agent SDK reference - Python](https://code.claude.com/docs/en/agent-sdk/python.md)
