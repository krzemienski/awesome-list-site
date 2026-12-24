---
name: Tag growth and database load
description: Why tag filters must never normalize every stored tag per request, and how to load-test a query fix
---
Tag filters compare against stored spellings resolved once in memory. Never fold or regex every tag of every resource inside a per-request query.

**Why:** a catalog-wide enrichment run multiplied the tags, and per-row normalization that had been tolerable then held all database connections under crawler traffic. Tag pages, share images and the readiness check failed together, although CPU and memory looked low.

**How to apply:** after any bulk write that grows tags or metadata, check tag pages and share images with parallel requests, not single ones. When comparing old and new servers by curl, require HTTP 200 on both sides: the read limit (shared by servers on one database) returns 429, and two empty bodies compare as equal.

The same rule holds for any per-page ranking over a whole category: prepare it once and cache it. A single request hides this cost (20 ms); 14 parallel requests show it. The `Server-Timing` header on public pages says whether time goes to server, database, cache or waiting.

Test bursts against a freshly started server, with more than 64 different pages opened together by one `curl --parallel-immediate`, one category first and the others after. A warmed cache or a gradual start hides cache-slot deadlocks. A cached value read inside another cached loader must never wait for its own slot.

A crawl keeps the public cache at its byte limit, because page entries live for hours. Judge any cache change with the cache already full (about 4,000 resource pages requested) and wait past the 60-second lifetime. With an empty cache, stale-while-revalidate looks fine even when a full cache defeats it.

Tag counts over the whole approved catalog come from the cached tag vocabulary, never a fresh count. In burst tests, clear the shared rate limiter in the test copy before each run, and measure a suspected cause before fixing it: replacing the SQL tag folding looked right and gained nothing.
