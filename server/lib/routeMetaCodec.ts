/**
 * How a resolved route is held in the public cache, and read back.
 *
 * A page is about 15 KB, so the cache keeps it deflated. Both directions run off
 * the event loop, and concurrent or repeated hits on one stored entry share a
 * single decode.
 */
import { promisify } from "node:util";
import { deflateRaw, inflateRaw } from "node:zlib";

const deflate = promisify(deflateRaw);
const inflate = promisify(inflateRaw);

const MAX_DECODED = 128;

interface Route {
  found: boolean;
  degraded?: boolean;
  meta: object;
}

/** `found` and `degraded` stay readable: the cache decides on them. */
export type PackedRoute<R extends Route> = Pick<R, "found" | "degraded"> & { packed: string };

// Keyed by the stored object, never by URL: the public cache hands out the same
// object on each hit and a new one after any write, so a decode cannot go stale.
const decoded = new Map<object, Promise<unknown>>();

export async function packRoute<R extends Route>(route: R): Promise<PackedRoute<R>> {
  return {
    found: route.found,
    degraded: route.degraded,
    packed: (await deflate(JSON.stringify(route))).toString("base64"),
  };
}

/** The result is shared between requests, so it and its `meta` are frozen. */
async function decode<R extends Route>(packed: string): Promise<R> {
  const route = JSON.parse((await inflate(Buffer.from(packed, "base64"))).toString()) as R;
  Object.freeze(route.meta);
  return Object.freeze(route);
}

export function unpackRoute<R extends Route>(stored: PackedRoute<R>): Promise<R> {
  const shared = decoded.get(stored) as Promise<R> | undefined;
  if (shared) {
    decoded.delete(stored);
    decoded.set(stored, shared);
    return shared;
  }
  const route = decode<R>(stored.packed);
  // The cache never stores the other routes, so their decode cannot be hit again.
  if (stored.found && !stored.degraded) {
    decoded.set(stored, route);
    if (decoded.size > MAX_DECODED) decoded.delete(decoded.keys().next().value!);
    route.catch(() => decoded.delete(stored));
  }
  return route;
}
