import { AsyncLocalStorage } from "node:async_hooks";
import { publicRead } from "../db/publicRead";
/**
 * The process-local public cache has one policy for every public catalog
 * representation. It never stores moderation/admin/session data.
 *
 * Policy:
 * - schema version is embedded in every key
 * - values expire after their caller-supplied TTL (normally 60 seconds)
 * - an expired entry of the current generation is served for up to
 *   STALE_WHILE_REVALIDATE_MS more while one background load replaces it, so a
 *   quiet-hours request never waits on a database that has gone idle
 * - identical misses coalesce into one loader
 * - invalidation increments a generation and clears all public entries
 * - a write made by another instance clears this process's entries too: a cache
 *   read starts a background catalog-stamp check when the last one is over 30 s
 *   old (no timer, so an idle instance never queries)
 * - a value whose loader was overtaken by an invalidation answers the requests
 *   that were already waiting for it and is never stored; the next request loads again
 * - loader failures are never replaced with invented success data; a failed
 *   background refresh keeps the real previous value only inside that window
 * - committed entries, approximate bytes, and concurrent rebuilds are bounded; a
 *   read made inside a rebuild uses that rebuild's slot
 */
import { ServiceUnavailableError } from "../middleware/errors";
import { afterCommit } from "../db";
import { isDatabaseUnavailableError } from "../db/errors";
import { createLogger } from "../lib/logger";
import { markRequestDatabaseUnavailable, pageTiming, runWithJobContext } from "../ops/requestContext";
import { refreshCatalogStampIfDue } from "./catalogStamp";

const logger = createLogger("public-cache");

export const PUBLIC_CACHE_SCHEMA_VERSION = 1;

export type PublicCacheNamespace =
  | "catalog-body"
  | "catalog-nav"
  | "catalog-taxonomy"
  | "catalog-tree"
  | "route-meta";

export type PublicCacheInvalidationReason =
  | "catalog-stamp"
  | "category-mutation"
  | "journey-mutation"
  | "manual"
  | "resource-mutation"
  | "seed-mutation"
  | "tag-mutation";

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
  bytes: number;
  generation: number;
};

type CacheMetrics = {
  hits: number;
  staleHits: number;
  misses: number;
  coalesced: number;
  rebuilds: number;
  rebuildFailures: number;
  discardedRebuilds: number;
  rejectedRebuilds: number;
};

// ~2,700 legitimate route-meta keys plus ~300 other keys
// (docs/history/reports/prod-ops-2026-11-06 B14); the byte cap below, not this count, bounds memory.
const MAX_ENTRIES = 4096;
// A serialized filtered catalog variant includes the full category tree as
// well as its filtered flat resource list (roughly 1–3 MB depending on the
// branch). The previous 24 MB cap evicted useful hot variants after only a
// handful of filters, defeating Task #327's coalesced 60-second cache. 48 MB
// holds the corpus/tree/nav plus several popular variants, while the bounded
// LRU still protects the process from unbounded memory use.
const MAX_BYTES = 48 * 1024 * 1024;
const MAX_IN_FLIGHT = 64;
// A miss past MAX_IN_FLIGHT waits for a slot instead of failing at once. Each
// in-flight route-meta loader is itself queued behind og-middleware's
// 5-slot/512-waiter resolve gate and finishes in tens of milliseconds, so a cold
// crawl of distinct keys drains in a few seconds; rejecting instantly made the
// 512-deep gate queue unreachable. The waiter count and the wait are both
// bounded, so memory and DB work stay bounded.
const MAX_SLOT_WAITERS = 512;
const SLOT_WAIT_MS = 5000;
// Low traffic spaces requests further apart than the 60 s TTL, and the database
// drops idle connections within about 90 s, so without this window every quiet
// homepage request rebuilt nav, feed and counts on a cold connection (2-10 s,
// capped by the 3.5 s homepage deadline). Mutations and the cross-instance
// catalog stamp still clear entries at once; this only stretches the TTL backstop.
const STALE_WHILE_REVALIDATE_MS = 10 * 60_000;

const entries = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();
const slotWaiters: (() => void)[] = [];
// A page's loader reads other cached values (navigation, a listing branch, a
// category's related pool). Those reads belong to a slot the page already holds,
// so they never wait for one: if they did, 64 cold pages would hold every slot
// while each waited for another to finish.
const holdsFlightSlot = new AsyncLocalStorage<true>();
const metrics = new Map<PublicCacheNamespace, CacheMetrics>();
const invalidations: Record<PublicCacheInvalidationReason, number> = {
  "catalog-stamp": 0,
  "category-mutation": 0,
  "journey-mutation": 0,
  manual: 0,
  "resource-mutation": 0,
  "seed-mutation": 0,
  "tag-mutation": 0,
};
let generation = 1;
let bytes = 0;
let evictedLive = 0;
let evictedExpired = 0;

function namespaceMetrics(namespace: PublicCacheNamespace): CacheMetrics {
  const current = metrics.get(namespace) ?? {
    hits: 0,
    staleHits: 0,
    misses: 0,
    coalesced: 0,
    rebuilds: 0,
    rebuildFailures: 0,
    discardedRebuilds: 0,
    rejectedRebuilds: 0,
  };
  metrics.set(namespace, current);
  return current;
}

function fullKey(namespace: PublicCacheNamespace, key: string): string {
  return `public:v${PUBLIC_CACHE_SCHEMA_VERSION}:${namespace}:${key}`;
}

function estimateBytes(value: unknown): number {
  if (typeof value === "string") return Buffer.byteLength(value);
  try {
    return Buffer.byteLength(JSON.stringify(value));
  } catch {
    return 1024;
  }
}

function removeEntry(key: string): void {
  const existing = entries.get(key);
  if (!existing) return;
  bytes = Math.max(0, bytes - existing.bytes);
  entries.delete(key);
}

/**
 * Drops entries too old to be served even as a stale value. An entry inside the
 * stale window stays: a crawl fills the cache with six-hour page entries, and
 * dropping the shared 60-second values (navigation, trees, tags) on every write
 * would make visitors wait for each rebuild. Eviction counts the two kinds
 * apart so the snapshot shows whether usable data is being thrown away.
 */
function sweepExpired(now: number): void {
  for (const [key, entry] of entries) {
    if (entry.expiresAt + STALE_WHILE_REVALIDATE_MS > now) continue;
    removeEntry(key);
    evictedExpired++;
  }
}

function evictToBounds(): void {
  if (entries.size <= MAX_ENTRIES && bytes <= MAX_BYTES) return;
  sweepExpired(Date.now());
  let evicted = 0;
  while (entries.size > MAX_ENTRIES || bytes > MAX_BYTES) {
    const oldest = entries.keys().next().value as string | undefined;
    if (!oldest) break;
    removeEntry(oldest);
    evictedLive++;
    evicted++;
  }
  if (evicted > 0) {
    logger.warn("Public cache evicted live entries", {
      evicted,
      entries: entries.size,
      bytes,
      maxEntries: MAX_ENTRIES,
      maxBytes: MAX_BYTES,
    });
  }
}

function rebuildCapacityError(): ServiceUnavailableError {
  return new ServiceUnavailableError(
    "Public cache rebuild capacity is temporarily full",
  );
}

/**
 * Resolves when an in-flight slot may be free (the caller re-reads cache,
 * coalescing and generation, then tries again) and rejects once the deadline
 * passes or MAX_SLOT_WAITERS callers are already waiting.
 */
function waitForFlightSlot(deadline: number): Promise<void> {
  const remaining = deadline - Date.now();
  if (remaining <= 0 || slotWaiters.length >= MAX_SLOT_WAITERS) {
    return Promise.reject(rebuildCapacityError());
  }
  return new Promise<void>((resolve, reject) => {
    const waiter = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      const index = slotWaiters.indexOf(waiter);
      if (index !== -1) slotWaiters.splice(index, 1);
      reject(rebuildCapacityError());
    }, remaining);
    timer.unref();
    slotWaiters.push(waiter);
  });
}

/**
 * An unresolved route (soft 404) is never stored: crawler junk would fill the
 * cache. Neither is a degraded one (a lookup failed and the route fell back to
 * generic metadata): it is served once, and the next request retries the lookup
 * instead of inheriting the fallback for the whole TTL.
 */
function isUncacheable(namespace: PublicCacheNamespace, value: unknown): boolean {
  if (namespace !== "route-meta" || typeof value !== "object" || value === null) {
    return false;
  }
  const route = value as { found?: unknown; degraded?: unknown };
  return route.found === false || route.degraded === true;
}

function storeEntry<T>(
  namespace: PublicCacheNamespace,
  key: string,
  value: T,
  ttlMs: number,
  entryGeneration: number,
): void {
  if (isUncacheable(namespace, value)) return;
  const entry: CacheEntry<T> = {
    value,
    expiresAt: Date.now() + ttlMs,
    bytes: estimateBytes(value),
    generation: entryGeneration,
  };
  removeEntry(key);
  entries.set(key, entry);
  bytes += entry.bytes;
  evictToBounds();
}

function releaseFlight(flightKey: string, loader: Promise<unknown>): void {
  if (inFlight.get(flightKey) !== loader) return;
  inFlight.delete(flightKey);
  // Wake every waiter, not one: a woken waiter may hit the cache or join
  // an existing flight and take no slot, and a new arrival may take the
  // freed one. Losers wait again under their original deadline.
  for (const wake of slotWaiters.splice(0)) wake();
}

/**
 * Replaces a stale entry without holding up the request that found it. The load
 * runs in its own job context so its queries are not charged to that request,
 * and a full in-flight table skips the refresh (the next stale read retries).
 */
function refreshInBackground<T>(
  options: { namespace: PublicCacheNamespace; ttlMs: number; load: () => Promise<T> },
  key: string,
  flightKey: string,
  refreshGeneration: number,
  stats: CacheMetrics,
): void {
  if (inFlight.has(flightKey) || inFlight.size >= MAX_IN_FLIGHT) return;
  stats.rebuilds++;
  const loader = runWithJobContext("public-cache-refresh", options.namespace, () =>
    holdsFlightSlot.run(true, () => Promise.resolve().then(options.load)),
  );
  inFlight.set(flightKey, loader);
  loader
    .then(
      (value) => {
        if (generation !== refreshGeneration) {
          stats.discardedRebuilds++;
          return;
        }
        storeEntry(options.namespace, key, value, options.ttlMs, refreshGeneration);
      },
      (error: unknown) => {
        stats.rebuildFailures++;
        logger.warn("Public cache background refresh failed; serving the previous value", {
          namespace: options.namespace,
          error: error instanceof Error ? error.message : String(error),
        });
      },
    )
    .finally(() => releaseFlight(flightKey, loader));
}

type CacheOptions<T> = {
  namespace: PublicCacheNamespace;
  key: string;
  ttlMs: number;
  load: () => Promise<T>;
};

export async function getPublicCacheValue<T>(options: CacheOptions<T>): Promise<T> {
  const stop = options.namespace === "route-meta" ? undefined : pageTiming()?.start("cache");
  try {
    return await readCache(options);
  } finally {
    stop?.();
  }
}

async function readCache<T>(options: CacheOptions<T>): Promise<T> {
  // Not awaited, by design: a due check must not add a database round trip to a
  // cache hit. The one request that finds the check due can still be served the
  // old entry; the clear lands when the check resolves (see catalogStamp.ts).
  runWithJobContext("catalog-stamp", generation, () => refreshCatalogStampIfDue(() => clearPublicCache("catalog-stamp")));
  const key = fullKey(options.namespace, options.key);
  const stats = namespaceMetrics(options.namespace);

  // The loop only repeats after waiting for a slot. A mutation that lands during
  // a rebuild does not repeat it: every request sharing that rebuild arrived
  // before the mutation, and repeating it would keep a visitor waiting for as
  // long as writes arrive faster than the page can be built.
  let slotDeadline: number | undefined;
  for (;;) {
    const requestGeneration = generation;
    const now = Date.now();
    const cached = entries.get(key) as CacheEntry<T> | undefined;
    if (
      cached &&
      cached.generation === requestGeneration &&
      cached.expiresAt > now
    ) {
      stats.hits++;
      pageTiming()?.hit(false);
      // Refresh insertion order for simple LRU eviction.
      entries.delete(key);
      entries.set(key, cached);
      return cached.value;
    }
    if (
      cached?.generation === requestGeneration &&
      now - cached.expiresAt < STALE_WHILE_REVALIDATE_MS
    ) {
      stats.staleHits++;
      pageTiming()?.hit(false);
      entries.delete(key);
      entries.set(key, cached);
      refreshInBackground(options, key, `${requestGeneration}:${key}`, requestGeneration, stats);
      return cached.value;
    }
    if (cached) removeEntry(key);
    stats.misses++;
    pageTiming()?.hit(true);

    const flightKey = `${requestGeneration}:${key}`;
    let loader = inFlight.get(flightKey) as Promise<T> | undefined;
    if (loader) {
      stats.coalesced++;
      const stop = pageTiming()?.start("wait");
      if (stop) void loader.then(stop, stop);
    } else {
      if (inFlight.size >= MAX_IN_FLIGHT && !holdsFlightSlot.getStore()) {
        slotDeadline ??= Date.now() + SLOT_WAIT_MS;
        try {
          await waitForFlightSlot(slotDeadline).finally(pageTiming()?.start("wait"));
        } catch (error) {
          stats.rejectedRebuilds++;
          throw error;
        }
        // A slot may be free, the entry may now be cached or in flight, or a
        // mutation may have moved the generation: decide again from the top.
        continue;
      }
      stats.rebuilds++;
      loader = holdsFlightSlot.run(true, () => publicRead(options.load));
      inFlight.set(flightKey, loader);
    }

    try {
      const value = await loader;
      if (generation !== requestGeneration) {
        stats.discardedRebuilds++;
        return value;
      }

      storeEntry(options.namespace, key, value, options.ttlMs, requestGeneration);
      return value;
    } catch (error) {
      stats.rebuildFailures++;
      if (!(error instanceof ServiceUnavailableError) && isDatabaseUnavailableError(error)) markRequestDatabaseUnavailable();
      throw error;
    } finally {
      releaseFlight(flightKey, loader);
    }
  }
}

export function invalidatePublicCache(reason: PublicCacheInvalidationReason): void {
  // Inside a transaction, clearing now would let a concurrent reader re-cache
  // the pre-commit rows; a rolled-back write needs no invalidation at all.
  afterCommit(() => clearPublicCache(reason));
}

function clearPublicCache(reason: PublicCacheInvalidationReason): void {
  generation++;
  invalidations[reason]++;
  entries.clear();
  bytes = 0;
  logger.info("Public cache cleared", { reason, generation });
}

/** Changes whenever public data changed; a value derived from it is stale once this moves. */
export function getPublicCacheGeneration(): number {
  return generation;
}

export function getPublicCacheSnapshot() {
  return {
    policy: {
      schemaVersion: PUBLIC_CACHE_SCHEMA_VERSION,
      maxEntries: MAX_ENTRIES,
      maxBytes: MAX_BYTES,
      maxInFlight: MAX_IN_FLIGHT,
      staleWhileRevalidateMs: STALE_WHILE_REVALIDATE_MS,
      processLocal: true,
    },
    generation,
    entries: entries.size,
    bytes,
    inFlight: inFlight.size,
    evictions: { live: evictedLive, expired: evictedExpired },
    invalidations: { ...invalidations },
    namespaces: Object.fromEntries(metrics.entries()),
  };
}