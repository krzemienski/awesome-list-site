# Awesome.Video enrichment comparison · 19 December 2026

**Keep Haiku 5.5 for the library. Don't automatically reroute difficult items.** Sonnet improved one net classification in 14 opportunities and added no verified fields. Opus improved three net but twice reduced OBS Studio to an encoding tool. GPT‑6 Luna was cheapest at listed rates and tied Opus for usable results, but changed categories on two items and filled a codec field with a process. None of these results warrants changing the production workflow.

## Observations

Two passes on the same eight public excerpts, including one intentional title-only abstention per pass. U = specific, supported classifications among the 14 non-sparse opportunities. Stability = identical path across passes including REVIEW. Scores are sums of two completed blind assessments of 40 points each; the same evaluator scored both runs. Latency is mean measured client time per eight-item batch including failed calls, not per resource or full job time.

Model (aliases) | Score /80 | Parent /14 | U /14 | Stable /8 | Mean s | Input / output tokens | Usage USD | USD/U
---|---:|---:|---:|---:|---:|---:|---:|---:
Haiku 5.5 B,G | 71 | 14 | 9 | 7 | 22.54 | 5412 / 10367 | 0.0057247 | 0.000636
Sonnet 5.5 D,E | 73 | 14 | 10 | 6 | 10.52 | 2706 / 3033 | 0.035742 | 0.003574
Opus 5.5 C,H | 74 | 12 | 12 | 8 | 12.21 | 2706 / 2828 | 0.067384 | 0.005615
GPT‑6 Luna A,F | 74 | 13 | 12 | 6 | 17.79 | 1282 / 1620 | 0.0009382 | 0.000078

**Cost basis:** $0.1097889 in metered list-price usage against a separate $3 cap. Actual reported input and output (including thinking) × router USD/million rates respectively 0.1/0.5, 2/10, 4/20, 0.1/0.5, divided by U for unit costs. No reported cache use; Luna cache writes unknown. No USD charge header returned; these are costs calculated from actual usage, not verified invoice charges or subscription debits. [Receipts](responses.json) include every response, requested IDs, provider echoes, stop reasons, elapsed milliseconds and usage. Null cost means no x-cost-usd; usageUsd is calculated. All echoes matched after removing cc/ or cx/. The router listed cu/gemini-4-neon and cursor/gemini-4-neon without pricing, and no direct Gemini credentials were available. Excluded rather than risk unbounded charges. Luna was the priced independent alternative.

**Failures matter:** all started with 1,800 output tokens. Haiku twice spent all 1,800 on thinking and returned no rows (8.635 and 8.305 s). Only those failures were retried with 6,000 tokens (13.705 and 14.442 s, both complete). At the original limit Haiku had zero usable results and undefined cost per success. With just the successful calls it cost $0.000406/U. Other models completed both first attempts. Summed request times omit the interval before manual retries. This does not establish a production token limit problem.

## Paired examples

[Exact inputs](prompt.txt) · [Source links, resource IDs and preselected answers](key.md) · [Blind deductions](blind.md). Paths below show pass one / two where different.

Source | Haiku | Sonnet | Opus | Luna
---|---|---|---|---
rav1e, AV1 encoder | Open Source Encoder Projects | Encoding & Codecs only | Software Codecs | Software Codecs / Open Source Encoder Projects
RFC 8216, informational HLS protocol | Specs & Standards | Adaptive Streaming Standards / Specs & Standards | Adaptive Streaming Standards | Adaptive Streaming Standards
OpenH264, explicitly bidirectional | Software Codecs / Open Source Encoder Projects | Software Codecs | Software Codecs | Software Codecs
OBS, capture + compositing + streaming | Effects & Compositing Tools | Media Tools / Effects & Compositing Tools | Encoding Tools | Effects & Compositing Tools / Encoding Tools

- All rejected the stale live-server hint for OBS. Opus consistently chose a secondary capability. Haiku twice inferred open source from a rav1e excerpt that never said it. This is missing evidence, not proof rav1e is proprietary.
- All eight answers interpreted `srt` as subtitles, not transport, recognized the FFmpeg tutorial, retained DASH and HLS for Shaka, and abstained on the stripped mpv title. All 56 non-sparse tag sets were relevant under a permissive synonym rule. Specificity differed: Sonnet D gave `FFmpeg, libav, C, command line`, omitting the tutorial intent. Only Luna F tagged both H.264 directions. Every completed answer still extracted both directions in the dedicated field.
- **New structured data:** each model recovered 14/14 predefined field instances across two passes: tutorial BSD-3-Clause, OBS GPL v2 or later, OpenH264 BSD plus six OS and H.264 encode/decode, rav1e AV1 encode and Shaka v5.3.9 release date. All also identified browser as Shaka's platform. No missing reference fields or invented dates. Sonnet D put `open-source` in a license slot and Luna A put `video encoding` in a codec slot. A release is dated evidence, not proof of ongoing maintenance. No model had a unique verified addition.

## Decision and limits

The production snapshot counted 4,158 approved resources, none marked Haiku 5.5 at observation. The latest job (38) reported Haiku **4.5**, 220 successes, $1.1908 and failed status; it is not a compatible pilot. No production writes, queue operations or default changes. These are single Messages calls with a reduced taxonomy and public first-party excerpts, not Agent SDK runs. The live scraper reads page metadata, not README bodies or release APIs; live enrichment asks for tags, paths and confidence, preserves existing tags and does not ask for these extra fields. A stronger model alone cannot supply missing evidence. This study did not test persistence or measure new live tags.

**Scenario, not a forecast:** at the measured batch mix, cost × 4,158/16 gives $1.49 Haiku ($0.95 without the initial truncations), $9.29 Sonnet, $17.51 Opus or $0.24 Luna. Real agent overhead, retries, source lengths and routing can change these amounts substantially. If the library exactly mirrored these eight cases, net gains over Haiku would be about 260 usable classifications for Sonnet and 780 for Opus or Luna (1 or 3 per 16 attempted), zero extra reference fields. A second Sonnet pass on 10% would add about $0.93 and yield ~26 net better classifications **only** at that same replacement rate. No measured benefit for a targeted subset can be extrapolated reliably.

There are eight purposively chosen cases, not 16 independent samples. Model names were randomly masked per pass until scores were recorded; style, usage and retries could still hint at identity. One evaluator, no inter-rater estimate. If broad S2 is acceptable for the RFC, Haiku rises to 11 usable and Sonnet to 11. Accept E3 for multi-purpose OBS and Opus rises to 14. One disputed case can reverse the ranking.

**Rule:** keep Haiku; on a title-only page, missing evidence, contradictory path or unsupported field, retrieve primary evidence first, then request human review if unresolved. Don't use confidence alone (Luna chose OBS E3 at 0.91). Consider paid escalation only after a larger paired trial on flagged records shows at least 10 percentage points more usable classifications without more unsupported claims. Keep extraction separate and require a source per field.
