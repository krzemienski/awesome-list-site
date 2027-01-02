# #678 runs (Lane F, for the lead's verdict)

Builds: main 877f3e8d9 (has #660) and 877f3e8d9 + d196cbd00 merged without conflict, production builds, local databases r27_f_main / r27_f_pr, servers A 5071 and B 5073 on the same database. Admin = local password. AI endpoint = local port 5079 that accepts and never answers, token "local-no-key", every .env key blank, outbound network blocked with sandbox-exec (localhost only). Script: /tmp/claude/r27-f/q/r678.js. "Rows" = research_finished rows for the job.

| Case | main rows | PR rows |
|---|---|---|
| cancel a job no server holds; cancel again | 0, 0 | 1, 1 |
| cancel a running job (holder) | 1 | 1 |
| two cancels at once, ownerless, same server, 20 runs | 0 in 20 | 1 in 20 |
| two cancels at once, ownerless, two servers, 20 runs | 0 in 20 | 1 in 20 |
| two cancels at once, running, same server, 5 runs | 1 in 5 | 1 in 5 |
| two cancels at once, running, holder and other server, 5 runs | 1 in 5 | 1 in 5 |
| A frozen (SIGSTOP 56 s), B admits a new run and reclaims, A resumed | 1 then 2 | 1 then 1 |
| audit insert refused (trigger): ownerless cancel | 200, cancelled, 0 rows | 200 (16 ms), cancelled, 0 rows, ERROR logged |
| audit insert refused: running cancel | 200, 0 rows | 200, 0 rows |
| trigger removed, cancel again | 0 | 0 (the row is not retried) |
| audit table locked 20 s: ownerless cancel | 200 in 4 ms, 0 rows | 200 in 2.2 s (lock_timeout 2 s), 0 rows |
| run that ends by itself, network blocked (status failed, "fetch failed") | 1 | 1 |

Normal SUCCESSFUL end: UNVERIFIED. It needs the run's web search, so it cannot finish with the block on.

## Seen in the runs

- Cancel sent to a server that does not hold the job: main writes nothing until the holder finishes (8 s later), then 1 row with its final figures. The PR writes the row at once from the job row as it stands; the holder's later write is skipped. rowsRightAfter: main [], PR 1; PR row at 03:29:20, holder finished 03:29:28. From the code (not shown here, all usage was 0): turns and cost in that row are the last checkpoint's, not the final ones.
- A refused audit write is logged as ERROR "failed to record research_finished audit" on both builds for a running cancel (no job id on that line), and on the PR also for the ownerless cancel ("... for a cancelled run").

## Lookup cost (678-explain.json)

resource_audit_log has only its primary key. Seq scan, median of 5, local rows about 240 B of jsonb: 1,000 rows 0.4 ms; 10,000 1.3 ms; 100,000 12 ms; 1,000,000 47 ms (393 MB). Production's row count was not read (admin header answered 401).

## Local-model attempts at a successful end (outbound block OFF)

Ollama gemma4 on 127.0.0.1:11434, dummy token; the server also did unauthenticated public GitHub reads. Three tries on each build: reader model cc/claude-haiku-5-5 missing locally (status failed, 1 row each); one stopped on the lead's question; last one with the alias re-added, 70 s wait per build: still "processing" (PR job 67, main job 63) and the servers were stopped. Normal successful end: UNVERIFIED. Alias removed; `ollama list` afterwards is in 678-ollama-list-after.txt.

Files: 678-pr.json, 678-main.json, 678-explain.json.
