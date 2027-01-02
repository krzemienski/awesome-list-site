/**
 * Data fetching for awesome list
 * 
 * All data is now served from the PostgreSQL database via /api/awesome-list
 * Static JSON files have been deprecated in favor of database-driven content
 */

import { RESOURCE_KIND_VALUES, type ResourceKind } from "@shared/resourceKinds-core";
import { isRealCategory } from "@shared/catalog-counts";
import type { CatalogNav, CatalogNavCategory, CatalogNavNode } from "@shared/catalog-nav";
import { ApiError, apiRequest, catalogRequestCache, isRetryableTransient, responseError, throwIfResNotOk } from "@/lib/queryClient";
import { apiFetch } from "./api-fetch";

/**
 * Fetch the awesome-list payload with a per-attempt timeout and one retry.
 * Surfaces the real failure cause (timeout, HTTP status, parse error) so the
 * ErrorPage shows something more useful than Safari's opaque "Load failed".
 */
const AWESOME_LIST_TIMEOUT_MS = 45_000;
const AWESOME_LIST_MAX_ATTEMPTS = 2;

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await apiFetch(url, { signal: controller.signal, credentials: 'same-origin', cache: catalogRequestCache() });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * An index.html prefetch the query layer would retry (429, or 503 with
 * Retry-After) is thrown, so it waits as asked. Any other non-OK prefetch falls
 * through to a fresh request, as before.
 */
async function throwIfRetryLater(response: Response): Promise<void> {
  if (response.ok) return;
  const error = await responseError(response);
  if (isRetryableTransient(error)) throw error;
}

export async function fetchStaticAwesomeList(): Promise<any> {
  // Check if we already have data from SSR
  if (typeof window !== 'undefined') {
    if ((window as any).__INITIAL_DATA__) {
      const data = (window as any).__INITIAL_DATA__;
      (window as any).__INITIAL_DATA__ = undefined;
      return data;
    }

    // BUG-001 (run19): index.html starts this fetch before the bundle parses.
    // Consume it once; on any failure fall through to the normal retry path.
    const early: Promise<Response> | undefined = (window as any).__awesomeListEarlyFetch;
    if (early) {
      (window as any).__awesomeListEarlyFetch = undefined;
      const earlyResponse = await early.catch(() => undefined);
      if (earlyResponse) await throwIfRetryLater(earlyResponse);
      try {
        if (earlyResponse?.ok) {
          return await earlyResponse.json();
        }
      } catch {
        /* fall through to the standard fetch below */
      }
    }
  }

  const url = '/api/awesome-list';
  let lastError: unknown;

  for (let attempt = 1; attempt <= AWESOME_LIST_MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetchWithTimeout(url, AWESOME_LIST_TIMEOUT_MS);
      await throwIfResNotOk(response);
      try {
        return await response.json();
      } catch (parseErr) {
        throw new Error(
          `Invalid JSON from ${url} (got ${response.headers.get('content-type') || 'unknown'} ` +
            `content-type). The dev preview may have returned an HTML auth page instead of the API.`
        );
      }
    } catch (err) {
      lastError = err;
      // The server named a delay: let the query layer wait it out instead of
      // re-requesting after the fixed backoff below.
      if (isRetryableTransient(err)) throw err;
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const isLast = attempt === AWESOME_LIST_MAX_ATTEMPTS;
      if (isLast) {
        // Keep the status so the query layer can honour a 503's Retry-After.
        if (err instanceof ApiError) throw err;
        const why = isAbort
          ? `request timed out after ${AWESOME_LIST_TIMEOUT_MS / 1000}s`
          : err instanceof Error
            ? err.message
            : String(err);
        const message = `Could not load resources from ${url} — ${why} (attempt ${attempt}/${AWESOME_LIST_MAX_ATTEMPTS}).`;
        // A connection-level failure (fetch rejected or timed out) stays a
        // TypeError so ErrorPage's network-failure auto-retry recognises it;
        // HTTP and parse errors stay plain Errors and are not retried.
        if (isAbort || err instanceof TypeError) throw new TypeError(message, { cause: err });
        throw new Error(message);
      }
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/**
 * Run22 BUG-008 — lightweight taxonomy tree for chrome (sidebar/header) and
 * slug resolution. Pages that don't render resource listings use this ~few-KB
 * payload instead of the ~2.7MB corpus.
 */
/** The nav tree contract lives in shared/catalog-nav.ts with its one producer. */
export type AwesomeListNavNode = CatalogNavNode;
export type AwesomeListNav = CatalogNav;

// C8-V1-01: the taxonomy the public site shows (Home, About, /categories,
// sidebar): real categories holding resources, with empty subcategories and
// sub-subcategories pruned. Counts shown to visitors derive from this tree.
export function visibleNavCategories(
  categories: CatalogNavCategory[] | undefined,
): CatalogNavCategory[] {
  const nonEmpty = (node: AwesomeListNavNode) => node.totalResourceCount > 0;
  return (categories ?? [])
    .filter((cat) => isRealCategory(cat.name) && nonEmpty(cat))
    .map((cat) => ({
      ...cat,
      subcategories: (cat.subcategories ?? [])
        .map((sub) => ({
          ...sub,
          subSubcategories: (sub.subSubcategories ?? []).filter(nonEmpty),
        }))
        .filter(nonEmpty),
      subSubcategories: (cat.subSubcategories ?? []).filter(nonEmpty),
    }));
}


/**
 * Routes whose CONTENT needs the full corpus (resource listings / client-side
 * fuzzy browse). Everything else renders from the nav tree + page-scoped
 * APIs. Keep in sync with the inline early-fetch gate in client/index.html
 * and the overlay settle logic in client/src/main.tsx.
 */
export function needsCorpusRoute(pathname: string): boolean {
  // Run23 R-06: '/' and '/categories' render from the nav tree (+ /api/tags);
  // Home lazily pulls the corpus ONLY when a tag filter activates.
  // Run23 NB-010: '/recommendations' removed — anonymous visitors render only
  // /api/recommendations; the authed panel's query pulls the corpus lazily.
  return pathname === '/advanced';
}

export type ListingLevel = "category" | "subcategory" | "sub-subcategory";

export interface AwesomeListListing {
  level: ListingLevel;
  node: { name: string; slug: string };
  parents: {
    category?: { name: string; slug: string };
    subcategory?: { name: string; slug: string };
  };
  page: number;
  pageSize: 24;
  total: number;
  totalPages: number;
  totalAll: number;
  generalCount: number;
  scopeIntro: string;
  scopeIntroTagged: string;
  /** Hand-written guide, only for the topics that have one (server/topicGuides.ts). */
  guide?: {
    title: string;
    description: string;
    heading: string;
    body: string;
    picks: { id: number; title: string; why: string }[];
  };
  scope: {
    ignoredSubcategory: boolean;
    ignoredSubSubcategory: boolean;
    generalIgnored: boolean;
  };
  children: Array<{
    name: string;
    slug: string;
    count: number;
    subSubcategories?: Array<{ name: string; slug: string; count: number }>;
  }>;
  tags: Array<{ tag: string; count: number }>;
  resources: any[];
}

export async function fetchListingPage(
  level: ListingLevel,
  slug: string,
  page: number,
  options: {
    subcategory?: string;
    subSubcategory?: string;
    general?: boolean;
    kind?: ResourceKind | null;
  } = {},
): Promise<AwesomeListListing> {
  const params = new URLSearchParams({ level, slug, page: String(page) });
  if (options.subcategory) params.set("subcategory", options.subcategory);
  if (options.subSubcategory) params.set("subSubcategory", options.subSubcategory);
  if (options.general) params.set("general", "1");
  if (options.kind) params.set("kind", options.kind);
  const url = `/api/awesome-list/listing?${params.toString()}`;
  if (typeof window !== "undefined") {
    const early = (window as any).__awesomeListListingEarlyFetch;
    if (early?.url === url && early.promise) {
      (window as any).__awesomeListListingEarlyFetch = undefined;
      const response: Response = await early.promise;
      await throwIfRetryLater(response);
      if (response.ok) return response.json();
    }
  }
  const response = await fetchWithTimeout(url, AWESOME_LIST_TIMEOUT_MS);
  await throwIfResNotOk(response);
  return response.json();
}

export async function fetchAwesomeListNav(): Promise<AwesomeListNav> {
  // Consume the index.html early fetch once (same pattern as the corpus).
  if (typeof window !== 'undefined') {
    const early: Promise<Response> | undefined = (window as any).__awesomeListNavEarlyFetch;
    if (early) {
      (window as any).__awesomeListNavEarlyFetch = undefined;
      const earlyResponse = await early.catch(() => undefined);
      if (earlyResponse) await throwIfRetryLater(earlyResponse);
      try {
        if (earlyResponse?.ok) {
          return await earlyResponse.json();
        }
      } catch {
        /* fall through to the standard fetch below */
      }
    }
  }
  const response = await fetchWithTimeout('/api/awesome-list/nav', AWESOME_LIST_TIMEOUT_MS);
  await throwIfResNotOk(response);
  return await response.json();
}

// ---------------------------------------------------------------------------
// Resource kind counts (design parity W1)
//
// The kind strip on the canonical home page needs FULL-SET counts (every
// approved resource, independent of pagination), so it must never tally the
// page it happens to have loaded. `GET /api/resources/kinds/counts` answers
// with one grouped SQL statement over the same read-time resolver every
// public resource payload uses for `resolvedKind`.
//
// Every kind has a chip, so the chips always add up to `total`.
// ---------------------------------------------------------------------------

export const KIND_COUNTS_ENDPOINT = "/api/resources/kinds/counts";

/** Response shape of GET /api/resources/kinds/counts. */
export type ResourceKindCounts = Record<ResourceKind, number> & { total: number };

/** Kinds that render as strip chips (enum order = display order). */
export const STRIP_KINDS = RESOURCE_KIND_VALUES;

/**
 * Build the counts URL. `category` accepts a taxonomy slug or an exact
 * category name; blank values are ignored rather than sent as `?category=`,
 * which the server rejects with a 400.
 */
export function kindCountsUrl(category?: string | null): string {
  const scope = category?.trim();
  return scope ? `${KIND_COUNTS_ENDPOINT}?category=${encodeURIComponent(scope)}` : KIND_COUNTS_ENDPOINT;
}

/**
 * Fetch full-set kind counts (optionally scoped to one category). Throws the
 * shared `ApiError` on non-2xx so callers get the same humanized handling as
 * every other API read.
 */
export async function fetchKindCounts(category?: string | null): Promise<ResourceKindCounts> {
  return apiRequest(kindCountsUrl(category), { method: "GET" }) as Promise<ResourceKindCounts>;
}
