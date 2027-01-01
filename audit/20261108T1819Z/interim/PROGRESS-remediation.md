# Remediation 2026-11-08 — progress

Goal: fix the remaining awesome.video production bugs (#284, #302, #315 B6, D2), one PR each, deployed and proven on https://awesome.video, with no new automation.
Run state also in audit/20261108T1819Z/ (local). Started 2026-11-08T18:50:55Z.

## Baseline (main bfd08f7a, prod 42bf6dc0 → bfd08f7a deploying)
| Bug | Baseline on main / prod | Source |
|---|---|---|
| #284 B12 /api/auth/user | already gated on Clerk session hint: client/src/hooks/useAuth.ts:152-166; prod anonymous home + category nav = 0 requests | S4 capture 2026-11-08, e2e-evidence/20261108T1819Z/s4 |
| #284 B12 /api/config | client staleTime Infinity (client/src/lib/contact.ts:58-67); server Cache-Control private, max-age=300 (server/routes/domains/contact.ts:169); prod home = 1 request, SPA nav = 0 | curl -sI + S4 capture |
| #284 B14 cache | already fixed: MAX_ENTRIES 4096, MAX_BYTES 48MB, sweepExpired + evictions {live, expired} (server/cache/publicCache.ts:55-251); prod health: 1675 entries, live 0, expired 4037 | S4 /api/admin/operations/health |
| #284 B16 watchdog | retry-once exists (orphanJobWatchdog.ts runPeriodicSweep) but retry outcome never logged → exit condition unobservable; prod 2 WARN 11-07 23:22/23:23Z, no success line | S4 logs |
| #302 routes.ts | 505 lines | wc -l on bfd08f7a |
| #315 B6 | archived ids answer 410 (crawler 410s on /resource/190709, /resource/185508 ~704 4xx) | S4 logs |
| D2 backups | scheduled backups errored 11-07 11:05Z and 12:35Z, no cause logged; newest backup 20261108T141011Z | S4 |
| Pool | max 8; peak in 40h logs: no saturation lines | S4 |

## Phases
- [ ] P0 backlog cleanup (issue closes) + F-503 filed as its own issue
- [~] P1 #284: B16 retry-outcome log (branch fix/284-watchdog-retry-outcome); B12/B14 verify-only on prod
- [ ] P2 #302 routes split + logSink flushAt
- [ ] P3 #315 B6 duplicateOf + 301 (owner confirm: migration, backfill)
- [ ] P4 D2 backup outcome log
- [ ] B5 owner decision

## Decisions
- 2026-11-08T18:50:55Z new owner brief supersedes run 20261108T1819Z matrix plan; brief says "Subagents: none" → stopped fix-f503 lane; F-503 (503 bursts to visitors, og-middleware.ts:552 UNCACHED_RESOLVE_MAX_WAITERS) filed as issue, not fixed in this brief's scope.
- 2026-11-08T18:50:55Z #284 B14 needs no change: main already has the brief's target behaviour. Rejected alt: swap to lru-cache — existing code already does TTL sweep + live/expired split; swapping adds a dependency for no observable change (R1 recorded in research note).
- 2026-11-08T18:50:55Z B16 change limited to logging retry outcome (+ retried flag on failure). No new retries.
