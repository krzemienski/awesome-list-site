# Contribution review — 19 December 2026, 12:32 UTC

[Item ledger](production-decisions-2026-12-19.csv) · [Pinned upstream](https://github.com/krzemienski/awesome-video/tree/392e8fefaea9badf60bb5c7e29b878d673248552)

**177 owner decisions: 18 reject, 2 accept, 157 defer. None applied live.** The owner selected “Record all recommendations as decisions” for this ledger only. Accept research 2370 as a demo and PR 78 for catalog inclusion only. Deferral is not approval. No messages, imports, pushes or merges. No `contribution.decision` records were found in production at review.

| Owner decision | Website | Research | GitHub |
|---|---|---|---|
| Reject | 191487–191492, 191494, 191496–191499, 191501–191502 | — | 73, 90, 132, 154, 183 |
| Accept | — | 2370 | 78 |
| Defer | 191493, 191495, 191500, 191503 | — | Remaining 153 |

MapScan and Lalea arrived after the original inventory. No pending edits. Website recommendations use submitted descriptions, not product tests. Account references are pseudonymous (first 12 hex digits of MD5 of `submitted_by`); match privately by resource ID. Site fingerprints are MD5 of the full production row cast to text, **not** admin revision tokens. Research uses both its row fingerprint and the source repository HEAD. The demo README supports the reporting paths and license, not a performance claim.

## Evidence and priority exceptions

- GitHub open pulls by creation time ascending, 100 per page: 100, 59, **0**. Last cursor page 3 empty; last item #258. Repeated inventories agreed on IDs, heads, users, titles, draft status and bases. All original heads matched. The old CSV had no author baseline; historical changes in account ownership cannot be inferred. Commit signatures are public display names, not proof of identity. Multiple names within #125, #126 and #151 need confirmation. Preserve co-credits. #72 changes attribution from grafov to Eyevinn, not just the URL.
- All target `master`. The API’s recorded base tip can lag current `master`. Both gave the same merge base per head. Git comparisons used complete objects, not PR titles or optional patches. #153 required fetching its exact SHA separately. Raw counts are added lines, removed lines, path. Evidence contains complete changed JSON objects (sorted keys, preserving project order and multiplicity), and zero-context diffs for other files as escaped text. Comparison links pin both endpoints. No standalone JSON project deletions; #72 and #160 replace three records total. #85 and #107 also edit unrelated existing entries. #94 changes the footer newline; #108, #123 and #132 remove blank lines.
- 99 JSON only, 52 README only, 5 both, 3 other. Both-format additions repeat the same descriptions. The [guidelines](https://github.com/krzemienski/awesome-video/blob/392e8fefaea9badf60bb5c7e29b878d673248552/.github/CONTRIBUTING.md) ask for individual source JSON suggestions. Draft #159 addresses a real generation issue: both Ruby predicates use scalar equality but all 2,011 current projects have array categories. Do not regenerate as part of moderation. The schema permits scalar categories too.
- Local three-way conflict checks against the pinned default found conflicts in **58, 81, 85, 87, 89, 90, 91, 94, 96, 99**. Separately, 89 PRs share an insertion point with at least one peer on the same base. These are possible future conflicts, not additional failures. JSON positions count one header record followed by one record per project; Markdown positions are source lines. Recheck after every upstream change.
- Matches screen for normalized URL (case, scheme, www, trailing slash, query and fragment ignored) or title, not identical content. Verify query-dependent links manually. #115 explicitly supersedes #90; #154 narrows #132 but the hub was previously rejected. Do not duplicate site records for #126, #171, #177 or #194. Compare similar names rather than assuming #113/#167 or #222/#230 are duplicates.
- Optional linked-project metadata stopped at HTTP 403 on `GeiserX/jellyfin-encoder` (#79), after four repository reads. Resume there, not at a missing PR page. Primary quota was not exhausted. Third-party availability, adoption, permissions and licensing are not universally verified. No contributor code was executed.

## Decision gate

Decisions apply only to the recorded source, ID and revision. Leave new or changed items undecided. Before any separately authorized action, coordinate an idle window with Main outside paid runs, repeat production and upstream inventories starting at page 1, and compare attribution, content, base and head. Re-review any drift. Use the fresh admin preview, not these fingerprints. Stop on blocked or incomplete items. Website approval publishes; a rejection reason can be contributor-visible. PR decisions are private and not merge permission. Use the research review screen for discoveries. Reload the relevant queue and history, verify persisted status and record evidence in the ledger before counting any action as applied.
