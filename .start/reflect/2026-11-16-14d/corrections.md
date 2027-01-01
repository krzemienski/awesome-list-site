# Validator corrections (lead spot-checked 13 qa-cleanup.ts line refs against the file: all match)

## 3ohzb7 — keep Diff B only; drop Diff A
- Count: 56 direct owner logins in 11 sessions + 27 refresh-owner.sh calls (NOT "111 in 20").
- Citations that do NOT hold, remove: f84183a0 e1e89d7d (pasted ssh command, not a credential); d62dd71e 4af93a92 (scout summary).
- 82f7baa7 toolu_01KsHC6X: partial — ProofPunk T3 block is real but on a DATABASE_URL grep, not an owner login; describe accordingly.
- Held: 8ad9e093 abba1b4e, 8868e0f0 1605df08, 5c792597, 543e4b78, 8dc6c0d9 420834e2, bf07af10 dd74021c (content not printed).
- Reason Diff A dropped: its "stop and report" conflicts with the owner's never-blocked rule.

## te4f81 — keep, with corrections
Recounts: 326 qa-rows calls in 32 sessions (not 131 in 30); 184 chrome-devtools 60 s stalls in 78 sessions (not 252; ~3.1 h, not ~4 h); 27 snapshot-path denials (not 24).
Session fix: take_snapshot denial toolu_014PkpS7GkR1FCGrouJ1UYAe is in 74592e8a, not b9d3557a.
qa-cleanup.ts line refs: :34 QA_PREFIX and :35 QA_BACKUP_MAX_AGE_MS keep; :55-58 -> :67-70 (deleteBodySchema .strict()); :84-85 -> :221-222; :75-97 -> :87-101 (checkBackup; 409s at :93,:95,:98,:101); QA_CLEANUP_USER_IDS (:57-59,134-135,156-157) -> :73, :167, :211; :177 -> :230; never deletable :149-151 -> :201-202 (+ doc comment :16); :164-167 -> :233-235; delete route :209.
SKILL.md hunk headers: hunk 1 "@@ -131,3 +131,12 @@" -> "@@ -131,4 +131,14 @@"; hunk 2 "@@ -137,3 +146,4 @@" -> "@@ -137,3 +147,4 @@".
Held citations: 65b42e56 01Jq6xD1, b9d3557a 019JwjxgZ, d0a7afa2 01QgCELM, b686cf50 012pw1Po, 74592e8a 014PkpS7, f7dc80fa 01QiSwpv.
Open owner question: QA delete needs a backup <10 min old; standing approval covers one backup POST per deploy. Recommend extending to one backup POST per QA-cleanup batch.

## Dropped (for the report's "dropped in validation" section)
- senlyi: dead section confirmed (0/1,746 spawns used 'Wait for'), but re-issues followed turns ending in owner to-do lists; rules already in global CLAUDE.md + memory. Deletion-only hygiene acceptable.
- 94sryb: 11 real commands piped (4 ask, 7 pass, all as tabled); over 6,680 calls the hook would ask 64 times in 18 sessions, 0 denies; no non-QA prod row hit; cited db:push is sanctioned; citation slip toolu_01QGCGn8... belongs to df420bc6.
- 50prbk: step-1 block ran 98x, refused once (agent-written); no reset --hard in skill or over ssh; 101/251 merges already pin sha; no moved-head merge.
