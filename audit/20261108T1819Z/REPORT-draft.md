# Run 20261108T1819Z: awesome.video production defects, harness removal, PostHog-led improvements

DRAFT, written 2026-11-08T21:30Z while deploy batch 4 waited on the owner's Publish click. Every line marked PENDING needs post-deploy evidence before this becomes REPORT.md.

## Outcome
All 16 code defects that the run found or inherited are fixed. Each one is independently reviewed and merged to main (#335, #338–#348). Two are proven on production: #336 and the harness removal. #340–#348 are merged but NOT YET LIVE. They wait on one owner Publish click, because #341 adds a nullable column and Replit allows schema publishes only from its website. The run is not done until the PENDING rows below hold.

## Finish lines
| # | Finish line | State | Evidence |
|---|---|---|---|
| 1 | /api/version == origin/main HEAD | NOT MET: prod 5c0d66af, main 496c51c9 (staged, build exit 0, tree equal) | e2e-evidence/replit-deploy/20261108T212612Z |
| 2 | Whole matrix passes | PENDING the final pass after deploy. L1 41/2, L2 39/0, L3 17/3, L4 26/0, L5 57/2, L6 21/3 at bfd08f7a; every FAIL has a merged fix | matrix-L1..L6.tsv |
| 3 | No bug-labelled issue open; #284 closed with 3 conditions | PENDING: #337 closes on deploy. #284 condition 3 needs a retry log line, condition 2 needs 24 h of human page 5xx at 0 | ledger-entries.md |
| 4 | 0 5xx for 2 h after last deploy | PENDING (the window starts at the batch-4 deploy) | |
| 5 | No new PostHog exception groups | WEAK: 0 $exception in 3 h, but the sample is consent-gated (4 $pageview in 3 h) | decisions.tsv |
| 6 | Harness grep empty and build passes | MET at #335 (bfd08f7a); recheck in the final pass | |
| 7 | 0 qa-audit rows | PENDING Wave 4 (after the final pass, which needs the QA member) | L3-accounts.md, L4/L5-writes.md |
| 8 | improvements.md has baseline and target | MET | improvements.md |
| 9 | REPORT.md and ledger entry | PENDING (this draft; ledger goes in via the docs PR) | |

## Fixes (PR → merge SHA)
#335 harness removal → bfd08f7a (live) · #338 navigations not shed (#336) → d9a90bd4 (live, proven) · #339 backup outcome line (D2) → 5c0d66af (live; proof at the next scheduled run after 2026-11-09T14:10Z) · #341 archived duplicates 301 (#337) → 83079b6b · #340 Decline stops Replit counting → 396abf2c · #342 watchdog retry log (#284) → e123be1d · #343 turn cap stopped, not failed → 68ff5fc2 · #344 auth card centring → 20c36511 · #345 one auth.login per session → a7a673b2 · #346 enrichment status guard → b451f455 · #347 re-seed typed confirmation → ac96736a · #348 research status guard → 496c51c9.

## Owner decisions open
1. Publish batch 4 in the Replit Publishing pane.
2. Cloudflare redirect rule for www.awesome.video. It answers 301 with `location: awesome.video` and no scheme, so every www URL loops.
3. The 9 catalog link replacements (cycle-23 table). The owner said agents never apply those PUTs.
4. Repo-name titles: 390 of 4,000. The default is to leave them.
5. #281 scheduled backups stay (escalated, not closed).
6. Rotate the audit admin password, MAILTM_PASSWORD, and the string typed in session bf07af10 if it was real.
7. Orphan audit-c22-member accounts: deleting them falls outside the qa-audit prefix.

## Not done / follow-ups
H-10 dead-link double POST (hypothesis in research/codepaths.md) · H-07 GA4 double page_view (property setting) · H-08 Amplitude after Decline (fresh capture) · H-02 link scan apply vs backup timing · H-11/H-12 admin cosmetics · cross-instance cancel overlap of up to 10 s (bounded by heartbeat) · #302 routes split (parked by the brief).
