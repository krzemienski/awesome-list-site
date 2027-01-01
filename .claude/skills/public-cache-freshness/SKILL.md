---
name: public-cache-freshness
description: Model-check that awesome.video's public catalog cache (server/cache/publicCache.ts) never serves pre-mutation or uncommitted data after an admin, seed, tag or resource write. Use before committing any change to publicCache.ts, runInTransaction/afterCommit in server/db/index.ts, any invalidatePublicCache() call site, any getPublicCacheValue() loader, or any code that adds a cache read inside a transaction; and when visitors report seeing a deleted or edited resource after the change was saved. One command, about 2 seconds.
---

# Public cache freshness (TLA+)

## What is verified

The public cache holds the catalog tree, nav, home feed, categories, kind counts and route metadata for 60 seconds. It promises:

- **ReaderFresh.** A request that starts after a catalog mutation has returned never gets data from before that mutation.
- **CacheFresh.** No cache entry in the current generation holds data older than a mutation that has returned.
- **NoInFlightLeak.** When no request is waiting, no in-flight loader is left in the map. A leak would fill `MAX_IN_FLIGHT` (64), and every miss would then return 503.
- **NoDirtyRead.** No visitor and no entry ever gets rows from a transaction that has not committed (and may roll back).

Harm if broken: visitors see deleted or edited resources, wrong counts or rolled-back rows for up to 60 seconds (one TTL) on every cached page, or the catalog returns 503.

The model is `scripts/formal/public-cache/PublicCache.tla`. Every action names the lines of code it stands for. Each action is one synchronous segment between two `await`s, because Node runs one at a time. That is what makes the interleavings real.

## Coverage record

Sync commit: **83ff82168774628fea006a16edbd4201f53628e8** (origin/main, 2026-11-03). At this commit the model describes:

| Code | What the model takes from it |
|---|---|
| `server/cache/publicCache.ts` `getPublicCacheValue` | the hit check, `removeEntry`, `flightKey` with the generation, coalescing, the post-await generation check and `continue`, the entry tag `requestGeneration`, finally-delete |
| `server/cache/publicCache.ts` `invalidatePublicCache`, `clearPublicCache` | clear runs through `afterCommit`; it bumps `generation` and clears entries |
| `server/db/index.ts` `runInTransaction`, `afterCommit` | callbacks run after the commit and never on rollback; outside a transaction they run at once |
| all `invalidatePublicCache(` call sites (`rg -n "invalidatePublicCache\(" server`) | each runs after its write was awaited (checked by reading, not modeled per site) |
| `rg -l "getPublicCacheValue\(" server` (LegacyRepository, export-link-health, catalog-contributions, home-feed, home-ssr-data, og-middleware) | loaders are abstracted to "first DB query, then resolve" |

To see whether a change touches verified code:

```bash
git diff --stat 83ff82168774628fea006a16edbd4201f53628e8 -- server/cache/publicCache.ts server/db/index.ts
git diff 83ff82168774628fea006a16edbd4201f53628e8 | rg -n "invalidatePublicCache|getPublicCacheValue|runInTransaction|afterCommit|db\.transaction|withResourcePublication"
```

If either command prints anything, recheck.

## Run it

```bash
bash scripts/formal/public-cache/check.sh            # must print PASS
bash scripts/formal/public-cache/check.sh --mutants  # must print "caught:" five times
```

You need Java 11+ (`/opt/homebrew/opt/openjdk@17/bin/java` on this machine). The first run downloads TLA+ tools v1.7.4 to `~/.cache/awesome-formal/tla-1.7.4/` and checks the SHA-256 on every run. The bounds are 3 readers × 1 request and 2 writers × 1 mutation (commit or rollback), with TTL expiry or eviction possible at any step. That gives about 82k distinct states.

The model does not read the TypeScript. When covered code changes, you mirror the change in `PublicCache.tla` (or pick the matching `Variant`) and run it. A PASS means the model as you left it is safe. It says nothing about code you did not mirror.

`--mutants` proves each property can still fail. It runs five broken copies of the code, and each must be caught:

| Variant | The code change it stands for | Caught by |
|---|---|---|
| `crossgen` | `flightKey` without `${requestGeneration}:` | ReaderFresh |
| `clearBeforeCommit` | `clearPublicCache()` called directly inside a transaction, or `invalidatePublicCache()` placed before the awaited write | CacheFresh |
| `noGenCheckStoreCurrent` | the `generation !== requestGeneration` check removed **and** the entry tagged with the live `generation` | CacheFresh |
| `noFinallyDelete` | the `finally` no longer deletes the inFlight entry | NoInFlightLeak |
| `cacheReadInTx` | a `getPublicCacheValue` call (direct, or via `getAwesomeListFromDatabase`, `loadHomeNav` and the like) inside `runInTransaction`, `db.transaction` or `withResourcePublication` | NoDirtyRead |

A surviving mutant means the model no longer guards that change. Fix the model before you trust a PASS.

Known and intended: removing *only* the post-await generation check, while keeping the entry tagged with `requestGeneration`, is not caught. The tag alone already keeps the old result out of the live generation. A request that overlapped the mutation may still return the older value, which is allowed. The check matters only if someone also changes the tag. Do not delete either one.

## When the check fails

TLC prints a numbered trace of states, ending in the violated invariant. Read it as code steps. Each state has `rs` (requests: `pc`, `reqGen`, `lid` = the loader awaited, `startDone`, `retV` = the version returned), `ws` (writers), `gen` (`generation`), `dbV` (committed writes), `doneV` (the newest mutation that has returned), `entry` and `inFlight`. Retell it, for example: "r1 misses and starts loader 1 at generation 1; loader 1 reads version 0; w1 commits version 1 and clears (generation 2); r2 starts at generation 2 and joins loader 1; r2 returns version 0 although w1 had returned".

Then decide which kind of failure it is:

- **Real bug.** Every step in the trace is something the changed code can do, in that order. Report it as such a story with file:line, and do not weaken the invariant.
- **Modeling error.** A step the code cannot do, for example two awaits treated as one atomic step, or a reader acting while it is still awaiting. Fix the model to match the code and say what was wrong.

## When you change covered code on purpose

1. Edit `PublicCache.tla` to match the new code, in the same commit, and keep the line references in the comments current.
2. If you add a new failure mode (a stale-on-error fallback, a second key family that shares state, a cross-process cache), add a property for it and a mutant to `check.sh` that the property catches.
3. Run both commands. Only when the model describes the code at your new commit, update the sync commit in this file to that commit's SHA.

## Assumptions and what this does not cover

- One Node process. The cache is process-local (`processLocal: true`). Autoscale instances each have their own cache and do not invalidate one another, so another instance can serve pre-mutation data for up to one TTL. That is outside this model.
- A load's freshness is the freshness of its first DB query, and later queries see the same or newer data (one Postgres primary, read-your-writes).
- Loader failures are not modeled. The code rethrows to every coalesced reader and never caches an error. The `MAX_IN_FLIGHT` rejection is not modeled either.
- Bytes accounting and LRU order are not modeled. Eviction is treated as "the entry may disappear at any step".
- Each `invalidatePublicCache` call site was checked by reading at the sync commit. A new call site placed before its write is the `clearBeforeCommit` mutant, and the model only catches it if you mirror it.
- At the sync commit, no transaction body reaches the cache. Check that again for any new `runInTransaction`, `db.transaction` or `withResourcePublication` body.
