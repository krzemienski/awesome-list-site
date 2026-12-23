import type { Resource } from "@shared/schema";

/** Longest duplicate chain followed before giving up (A -> B -> C ...). */
export const MAX_DUPLICATE_HOPS = 5;

type ResourceLookup = (id: number) => Promise<Resource | undefined>;

/**
 * Follow an archived duplicate's `duplicateOf` pointers to the first approved
 * row. Returns that row's id, or null when the chain ends on a row that is not
 * approved, has no pointer, is missing, loops back on itself, or is longer than
 * MAX_DUPLICATE_HOPS. A null keeps the caller's existing 410/404 answer.
 */
export async function resolveDuplicateTarget(
  start: Pick<Resource, "id" | "status" | "duplicateOf">,
  getResource: ResourceLookup,
): Promise<number | null> {
  if (start.status !== "archived") return null;
  const seen = new Set<number>([start.id]);
  let nextId = start.duplicateOf;
  for (let hop = 0; hop < MAX_DUPLICATE_HOPS && nextId != null; hop++) {
    if (seen.has(nextId)) return null;
    seen.add(nextId);
    const next = await getResource(nextId);
    if (!next) return null;
    if (next.status === "approved") return next.id;
    if (next.status !== "archived") return null;
    nextId = next.duplicateOf;
  }
  return null;
}

/**
 * Other ways to write the same address: http or https, with or without "www."
 * and a trailing slash. The path, query and fragment stay as given.
 */
export function addressSpellings(url: string): string[] {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return [url];
  }
  const bareHost = parsed.host.replace(/^www\./, '');
  const path = parsed.pathname.replace(/\/+$/, '');
  const rest = parsed.search + parsed.hash;
  return ['https', 'http'].flatMap(scheme =>
    [bareHost, `www.${bareHost}`].flatMap(host =>
      [path, `${path}/`].map(p => `${scheme}://${host}${p}${rest}`)));
}

/** Public responses may only link to a published row, never a pending submission. */
export function duplicateUrlResponse(conflictingResourceId: number | null) {
  const message = conflictingResourceId
    ? 'This address belongs to an existing resource. Edit that resource or use a different address.'
    : 'This address has already been submitted. Check your contributions or use a different address.';
  return {
    error: 'duplicate_url', field: 'url', fieldErrors: { url: message },
    message, conflictingResourceId, conflict: true,
  };
}

export async function publicDuplicate(row: Resource | undefined, lookup: ResourceLookup) {
  return duplicateUrlResponse(!row ? null : row.status === 'approved' ? row.id : await resolveDuplicateTarget(row, lookup));
}
