# Live-state map (Phase 1), production 68bf81287, 2027-01-01/02

"Works" = seen on production this run. "In the live commit" = ancestry only, behavior not seen.

| Area | State | Evidence |
|---|---|---|
| PRs #504-#620 | 117: 113 live, #620 merged and not live (docs only), 3 closed (#564, #592, #593), 0 open | A/findings.md; counts rechecked by lead with gh and git |
| Publishing | version = 68bf81287, ready 200; nothing with a runtime purpose is waiting | B/findings.md |
| JS budget (#525) | zod still out, but OVER budget again: 203,177 gzip / 171,276 brotli | lead re-measured |
| Measurement (#504) | page_type, reason, detail in live code; page_type seen on attempted events | B, F/repro.md |
| Resource next steps (#496, #521) | works | B, C |
| Home category links (#520) | retired 2026-12-22 (f257e4368); home shows "Largest topics" (subcategories) instead. Lane C read these as #520; they are not | A, B |
| Missing pages (#526, #537) | 410 works; tag suggestion in the live commit only | B |
| Search (#522, #594, #607) | works: title first, category links, phrases, Back | B, C |
| #608-#612 visitor parts | works: contact buttons, tag names, chip removal, focus after Back | B |
| #602-#605, #613, #619, offline Retry | in the live commit only | B |
| #606, #615-#618, admin parts of #594, #608, #612, #614 | in the live commit only (needs admin sign-in) | B |
| Other PRs in the table | in the live commit only | A/findings.md |
| Never merged | integration-r4 (chunk_reload_recovered, server_ms, non_resource_matches), phone rail, related-pool speed-up | A |
| Issues | #77 owner decision; #281 partly done; #283 parked; #302 mostly done | A |
| Sitemap and crawler | 39/39 sampled pages good; 14 routes and 3 resources match after hydration | C, D |
| Logs | 7 days kept; 50 database timeouts of 10-22 s, last 12-31, route not logged | D |

## Mobile profile
Production 68bf81287, 390x844 @2x, 150 ms, 1.6 Mbps, 4x CPU, no cache; median of three loads (resource: four, one LCP outlier of 2872 ms kept). Repeatable with the drivers in phase1/B.

| URL | LCP ms | Ready ms | CLS |
|---|---|---|---|
| / | 1508 | 3329 | 0 |
| /category/players-clients | 1636 | 3253 | 0 |
| /subcategory/adaptive-streaming | 1588 | 3194 | 0 |
| /tag/streaming | 1136 | 3399 | 0 |
| /resource/190152 | 1394 | 2807 | 0 |

## Bug candidates for Phase 4
REPRODUCED:
1 JS budget (lead) · 2 repeated params on public reads: 500 or silent empty 200 (lead saw the 500; empties by Lane D) · 3 %00 on kind counts -> 500 (lead)
4 F-7 failed resource counted as viewed · 5 B2 failed search/related/resource reads never reported · 6 F-6 api_performance counted twice (4-6: Lane F in a browser; lead checked captures and code)
DECIDE WHETHER A BUG: no page_viewed on ?page= moves; resource_viewed not replayed after Accept; B4.
SUSPECTS, NOT REPRODUCED: E1-E16 (E/findings.md) · H1-H30 (A/threads.md) · B1 sign-up header · A-suspect 2 Amplitude queue after refusal · D-3 removed pages logged as dead links.
Overlaps: A-suspect 1 = H2; A-suspect 4 = H3; A-suspect 5 = H19; A-suspect 6 = H7. E13 never seen on production.
