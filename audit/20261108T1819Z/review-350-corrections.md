# review-350 corrections to PR #350 (to apply after probe-320 returns)
1. PR count: 13, not 15.
2. Matrix: 218 rows (L1 43, L2 38, L3 20, L4 31, L5 62, L6 24): 212 PASS, 5 CARRIED, 1 RECLASSIFIED, 0 FAIL. Drop "remaining rows".
3. Outcome: 11 proven on prod; #339 and #342 deployed, proof pending a real event; #346 and #348 proven by TLA+ and review, not on prod.
4. Finish line 3 NOT MET: #284 is open with the bug label; conditions 1 and 2 have prod evidence, condition 3 is code-only.
5. Finish line 2: also P336-01 INCONCLUSIVE, P336-05 PARTIAL, P340-B8b FAIL (GA4, owner-side).
6. Finish line 5: 0 $exception in the 3 h read at about 20:38Z; capture on at 19:47:38Z; not re-read since.
7. Finish line 6: builds recorded per PR body; decisions.tsv explicit for #340, #342, #343, #349.
8. #284 condition 3: UNOBSERVED on production.
9. Title and improvements: "identified (none shipped)".
10. Ledger: R-ENRICH-RACE / R-RESEARCH-RACE "FIXED (code), no prod proof"; R-284c3 "DEPLOYED, proof pending".
12. Use "the qa-audit-2026-10-29 Gmail alias" instead of the full address.
13. /api/version equaled origin/main at ff4d51bf before this docs PR merged.
