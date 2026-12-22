---
name: Background work on Autoscale
description: Why long jobs slowed visitors and themselves, and the two rules that prevent it
---
Autoscale gives the server CPU only while a request is open. A long job on an otherwise idle server freezes with open transactions, locks and timers.

**Why:** on 2026-12-22 a catalog-wide enrichment made p95 rise to 2–8 s with CPU at only 6–9%. The sign was query timeouts firing late (15.3 s for a 10 s limit), exactly when the next request arrived. Holding requests open by hand cut slow queries from 74 to 11 in two minutes, removed the failed ones and tripled the save rate. Dev never freezes, so dev timings hide this.

**How to apply:**
- Every new long-running job must take an instance hold while it runs (`server/ops/requestHold.ts`). Each hold shows up in platform latency as one 4-minute request; below about 60 requests per 10 minutes that alone can raise p95.
- A job that writes many times a minute must not clear the public cache on each write; let the 30-second catalog check publish its changes.
- Low CPU plus slow trivial queries means a frozen server, not a small pool or slow database.
- Even with the hold, a 12-agent run made isolated uncached resource pages take 4–25 s (home stayed fast). Run catalog-wide jobs when traffic is low.
