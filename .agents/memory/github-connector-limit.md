---
name: GitHub connector request limit
description: How many GitHub requests can run at once through the Replit connector, and why review reads are paged small
---
The Replit GitHub connector allows 10 requests a second for the whole repl; development and production share it. Exceeding it returns a 429 that the contribution review treats as a GitHub limit and pauses all reviews for a minute.

**Why:** listing 100 pull requests takes GitHub about 2 s, so a long run of review decisions tripped the production p95 alert. Reading 8 small pages at once was fastest but broke the limit on the second request; 4 at once stays under it.

**How to apply:** keep any parallel GitHub reads to about 5 at once including neighbours, and test two calls back to back. When a latency alert fires, check endpoint metrics first: a sweep of admin decisions can cause it while visitor pages stay fast.
