# admin-ops-ai sweep notes (in progress)

Start revision: c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc (curl /api/version, Origin sent)
Tab: page 5 (own), 1440x900. Admin confirmed: /api/auth/user -> user.role=admin.

## Enrichment (1440)
- EN-01/02/05 PASS: stats 4d ago / queue 0 idle / $0.05; 34 jobs table populated
- EN-06/07 PASS: Show all 33 jobs <-> Show fewer; Job controls & monitoring expands
- EN-09/10/12 PASS (render only): Filter=Unenriched Only, Batch=10 (1-50), Custom Model & Endpoint has Model/Base URL/Auth Token(encrypted note)
- EN-16 PASS: Start Enrichment confirm shows $15.98 estimate, Cancel closes, job count stays 33, no POST
- EN-17 UNVERIFIED: paid run
- EN-26/27/29/30 PASS (job #24 failed): config, stats, error "Orphaned by server restart", empty graph/events states; Escape closes
## Researcher (1440)
- RS-01..04 PASS render (Write my own textarea, Start from generated brief present)
- RS-06..08 PASS: limits fields; negative budget shows inline error
- RS-10/11/12/15 PASS: override resolves in preview via GET /api/researcher/config?model=...
- RS-14 PASS: plain-http ack text; launch disabled until ack/cleared
- RS-20/21 PASS: Launch confirm ($3.00 cap) Cancel -> no POST /researcher/start (network log only GETs)
- RS-22 UNVERIFIED: paid run
- RS-49 PASS: Approve All (275) dialog, Cancel. RS-50 UNVERIFIED write
- RS-40 PASS: Reject dialog w/ optional reason, Cancel. RS-41/39 UNVERIFIED write
- RS-47 PASS: disclosure -> Review Discoveries(275)/Job History tabs (real click needed; Radix opens on mousedown). RS-51 PASS: Load more (20 of 103)->(40 of 103); Details dialog job #103 (events, cost $5.2697) Escape closes
## Export (1440)
- EX-01..07 PASS: Run Validation/Run Link Check confirms show text, Cancel -> no POST
- EX-08 PASS(completed only): scan #9 completed Oct 27; other states UNVERIFIED (no run)
- EX-12..15 PASS: export-json 200 552KB, export-csv 200 407KB, export 200 310KB, export-opml 200 111KB (each writes a history row, 230 rows total)
- EX-17..20 PASS: history 1-20 of 230, Prev aria-disabled on p1, Next aria-disabled on p12 (221-230)
- EX-21 PASS: "No validation results yet". EX-25 UNVERIFIED (write). EX-26 empty state "No production backups yet" PASS
## Database
- DB-01/13 PASS: 41 tables/92,431 rows/73MB/34 migr 0 pending; 6 key tables. DB-02..04 PASS. DB-06..08 PASS: RESEED gate (foo/reseed disabled, RESEED enabled) Cancel. DB-05/09 UNVERIFIED write
## Users
- US-01/04..07 PASS, US-10..13 PASS (asc/desc), US-14 PASS reveal/mask, US-15..16 PASS (listbox Escape->focus back), US-17/18 PASS under fetch-write-guard (Change user role? dialog, Cancel, 0 writes), US-21/22 PASS, US-20 PASS (self row Admin User: Reveal only), US-24 PASS 1..7
- US-08 PASS download 200 text/csv 135 rows BUT all 135 emails unmasked (gotchas.md says CSV masks emails by design) -> candidate FINDING
- US-19/23 UNVERIFIED write
## Link Health (1440)
- LH-01/04/13/14 PASS (scan #9 Oct 27: 3799+20+7=3826, 99.2%); LH-05/06 PASS Run full check + Run Check Now confirms Cancel (status still completed #9); LH-15..17,19 PASS Open/Resolved/Dismissed (keyboard + click), LH-25 More/Less, LH-28/29 filter (Timeouts -> filtered-empty) PASS; LH-24 recent failures populated
- LH-07..12 UNVERIFIED paid/network scan; LH-20/21/22 Resolve/Dismiss UNVERIFIED (0 open reports)
## Digests
- DG-01/04/05/06/07 PASS (Refresh updates timestamp +1 fetch; transport Available, queue 0, in-app sent 1, no failure codes)
## Audit
- AU-01/04..16 PASS: 17,237 events 25/page, ID filter rejects 0/-5/>int4 w/o request, valid 190384 -> 6 rows, 50 rows -> limit=50, pager 1-25/26-50, row dialog w/ before/after JSON, Escape closes
- NOTE: my own Users-CSV export logged TX#27905/27906 "unmasked emails, CSV" -> unmasking is intentional+audited; gotchas.md still says masked (docs drift)
## Contact submissions
- AU-18/22/24/25/26/27 PASS (1 message QA 698, Enter opens, reveal/mask, mailto), AU-23 single page both buttons disabled
## GitHub
- GH-01/04/05/07/08 PASS (confirms Cancel, 0 blocked writes), GH-10 More (67 jobs), GH-11/12/13 PASS (invalid disables actions; Reset icon restores), GH-19/20 PASS job #45 failed log "Export failed: timeout exceeded when trying to connect"
- GH-06/09 UNVERIFIED write

## Owner-granted paid/write log (2026-10-30)
- Enrichment job #35 (batch 1): est. $0.0556 (lower bound), resource 190396 enriched, cancelled
- Research run #104 ($0.25 cap): $0.2741, budget_stopped, 0 discoveries
- Recommendations refresh: once (?refresh=true 200), cost not reported by UI
- Discoveries: approved #2321 (-> resource 190396 approved, public), rejected #2320
- Total logged ~ $0.33 of $5 cap
