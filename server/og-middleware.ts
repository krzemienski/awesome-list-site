import { publicRead } from "./db/publicRead";
import { missingLinks } from "@shared/missing-links";
import { loadListingBranch } from "./services/listingBranch";
import { pageTiming } from "./ops/requestContext";
import type { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { getAboutFaqs } from "@shared/faq";
import { corpusTotalCount, type CorpusCountNode } from "@shared/catalog-counts";
import { MAX_PAGE, parsePageNumber, parseUrlPageStrict } from "@shared/page-param";
import { parseRouteId } from "@shared/route-id";
import { isSearchableQuery, normalizeSearchQuery } from "@shared/searchNormalize";
import { searchCategoryMatches, type SearchCategoryMatch } from "@shared/search-category-matches";
import { readSearchState, searchCanBrowse, searchStateValid, discoveryRedirect, legacyHomeSearchRedirect } from "@shared/discovery-params";
import { listDiscoveryResources, resolveTaxonomyPage } from "./services/public-discovery";
import { getAboutCatalogSummary, MAINTAINER } from "@shared/about-content";
import { adminPageTitle, normalizeAdminTab, type AdminTabId } from "@shared/admin-tabs";
import {
  repositoryDisplayName,
  resolveSiteIdentity,
  siteHost,
} from "@shared/site-identity";
import { config } from "./config";
import { homeHeading, advancedHeading, aboutHeading, submitHeading } from "@shared/page-headings";
import { isPlausiblePublicUrl, isReservedTestHost } from "@shared/validation";
import { legalPolicies, type LegalPolicyPath } from "@shared/legal-policy-content";
import { preferredContactDestination } from "@shared/contact-destination";
import { configuredContactDestinations, configuredSourceRepository } from "./public-contact";
import {
  homeSeoTitle,
  homeSeoDescription,
  categorySeoTitleCore,
  categorySeoDescription,
  advancedSeoTitle,
  advancedTools,
  advancedSeoDescription,
  submitSeoTitle,
  submitSeoDescription,
  clampSeoTitle,
  clampSeoDescription,
  ogImagePath,
  subSubcategorySeoTitleCore,
  subcategorySeoTitleCore,
  subcategorySeoDescription,
  subSubcategorySeoDescription,
  journeysHubDescription,
  resourceSeoDescription,
  journeySeoDescription,
  pagedSeoTitleCore,
  pagedSeoDescription,
  tagDisplayNameBranded,
  tagSeoDescription,
  tagTitleCoreDeduped,
  siteTagline,
  signInSeoDescription,
  signUpSeoDescription,
  authPageHeadings,
  designSystemSeoDescription,
  missingPageSeo,
  removedResourceSeo,
  bookmarksPageSeo,
  continueLearningPageSeo,
  publicCollectionSeo,
  searchPageSeo,
  staticPageHeads,
  type StaticPageHeadPath,
} from "@shared/seo-templates";
import {
  RESOURCE_FORMAT_LABELS,
  RESOURCE_PROVIDER_LABELS,
  RESOURCE_SKILL_LEVEL_LABELS,
} from "@shared/resourceFacets-core";
import { tagScopeIntro, taxonomyScopeIntro } from "@shared/seo-content-templates";
import {
  normalizeTagFilter,
  normalizeTagPathSegment,
  uniqueTags,
  parseTagFilterValues,
  TAG_LANDING_MIN_RESOURCES,
  tagDisplayName,
  tagLandingPath,
} from "@shared/tagNormalize";

import {
  renderHomeContent,
  renderTaxonomyContent,
  renderResourceContent,
  renderResourceBoot,
  renderJourneysContent,
  renderJourneyContent,
  renderCollectionContent,
  renderStaticPageContent,
  renderSearchContent,
  renderCategoriesContent,
  LISTING_PAGE_SIZE,
  findCategory,
  findSubcategory,
  findSubSubcategory,
} from "./seo-content";
import { loadRelatedResources } from "./services/relatedResources";
import {
  buildRemovedResourcePayload,
  removedResourceLinks,
} from "./services/removedResource";
import { stripInternalResourceFields } from "./lib/publicResource";
import { CollectionRepository } from "./repositories/CollectionRepository";
import { ResourceRepository } from "./repositories/ResourceRepository";
import { collectionShareIdSchema } from "@shared/bookmarkCollections";
import { getPublicCacheValue } from "./cache/publicCache";
import { resolveDuplicateTarget } from "./lib/duplicateTarget";
import { UNCACHED_CATALOG_CACHE_CONTROL } from "./http-cache-policy";
import { isDatabaseUnavailableError } from "./db/errors";
import { ServiceUnavailableError } from "./middleware/errors";
import { HOME_DEADLINE_PASSED, loadHomeNav, withinHomeDeadline } from "./home-ssr-data";
import { RESOURCE_DETAIL_MANIFEST_KEY, routeChunkPreloadTags } from "./ssr";
import { createLogger } from "./lib/logger";
import { CLERK_PROXY_PATH } from "./middleware/clerkProxyMiddleware";

/** A corpus-tree node as this file reads it; the tree source itself is untyped. */
type CorpusNode = CorpusCountNode & { name: string; slug: string };

const logger = createLogger("og-middleware");

/**
 * Clerk's browser bundles for the sign-in and sign-up pages. The app loads them
 * only after the entry module, the route chunk and ClerkRuntime have run, so
 * each waits for the one before it (about 0.5 s of serial fetching). Hinting
 * them in the document head starts both downloads at navigation. The URLs and
 * `crossorigin` mode are exactly what clerk-js requests through the proxy, so
 * the hint is consumed rather than fetched twice; if Clerk's default major
 * versions move, the hint only goes unused.
 */
const CLERK_AUTH_PAGE_PRELOADS: { href: string; tag: string }[] = [
  `${CLERK_PROXY_PATH}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`,
  `${CLERK_PROXY_PATH}/npm/@clerk/ui@1/dist/ui.browser.js`,
].map((href) => ({
  href,
  tag: `<link rel="preload" as="script" crossorigin href="${href}">`,
}));

export const SITE_URL =
  process.env.PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://awesome.video";
export const SITE_NAME = "Awesome Video";
const collectionRepo = new CollectionRepository();
const resourceRepo = new ResourceRepository();

export interface RouteMeta {
  title: string;
  description: string;
  url: string;
  image: string;
  imageAlt: string;
  type: "website" | "article";
  keywords?: string;
  /**
   * When true the page is excluded from search: buildMetaTags emits a static
   * `noindex,nofollow` robots tag and omits og:url and, by default, the
   * self-referencing canonical. Cases include:
   *   1. Soft-404s (unknown/non-existent route served as the SPA shell) — these
   *      ALSO get HTTP 404 from the middleware because `found` is false.
   *   2. Valid utility pages with no search value (e.g. /sign-in, /sign-up) —
   *      these stay HTTP 200 because `found` is true; only the index signal is
   *      suppressed. These may still opt in to prerendered body injection
   *      (noindex governs indexing, not readability). Soft-404s get the
   *      same "Page Not Found" body the client renders.
   */
  noindex?: boolean;
  /** Emit a self-canonical independently of indexing, e.g. valid low-count tags. */
  canonical?: boolean;
  /** Opt a valid noindex page into link crawling; soft-404s stay nofollow. */
  follow?: boolean;
  /**
   * R5-050: explicit og:url override that is emitted EVEN on noindex pages.
   * Used by the 404 head so social shares of dead links carry a share target
   * (the site card) while the invalid URL still gets no self-canonical.
   */
  ogUrl?: string;
  /**
   * Route-appropriate JSON-LD structured data (a single schema.org object or an
   * array of them). buildMetaTags emits one `<script type="application/ld+json">`
   * per object. Skipped entirely for soft-404 (noindex) pages so invalid URLs
   * never ship rich-result markup.
   */
  structuredData?: unknown;
}

function isBoundedDependencyFailure(error: unknown): boolean {
  return (
    error instanceof ServiceUnavailableError ||
    isDatabaseUnavailableError(error)
  );
}

function rethrowBoundedDependencyFailure(error: unknown): void {
  if (isBoundedDependencyFailure(error)) throw error;
}

// Crawler-burst saturation — pool acquire-queue timeout (connectionTimeoutMillis)
// or Neon connection-slot exhaustion (SQLSTATE 53300) — is transient by nature:
// the queue drains within a few hundred ms once the burst passes. One short
// retry converts those into successful renders instead of 503ing real crawlers
// mid-burst. The public cache's in-flight rebuild cap is NOT retried here: the
// cache already waits up to 5 s for a slot, so a retry would only double that.
// Lock/statement timeouts (55P03/57014) and connection-loss classes are
// deliberately EXCLUDED: during a genuine outage the first attempt already
// consumes the ~2s bounded-failure windows the resilience gate budgets
// (<6s total), and a retry there would double them.
function isRetryableSaturationFailure(error: unknown): boolean {
  const code = String(
    (error as any)?.code ?? (error as any)?.cause?.code ?? "",
  );
  if (code === "53300") return true; // too_many_connections
  const message = String((error as any)?.message ?? "").toLowerCase();
  return (
    // pg-pool acquire timeout: a full pool, or a wait on a slow new connect (DB may be degraded)
    message.includes("timeout exceeded when trying to connect")
  );
}

// A real browser navigation, as opposed to a crawler or a script: browsers send
// both headers on every top-level page load, and crawlers that fetch plain
// HTML do not send Sec-Fetch-Mode.
function isBrowserNavigation(req: Request): boolean {
  return (
    String(req.headers.accept ?? "").includes("text/html") &&
    String(req.headers["sec-fetch-mode"] ?? "").toLowerCase() === "navigate"
  );
}

/** Short label for why a route resolution was shed, for the "shed" log line. */
function shedReason(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("uncached route resolution capacity")) return "route-gate";
  if (message.includes("rebuild capacity")) return "cache-cap";
  if (message.includes("aborted")) return "aborted";
  return "dependency";
}

function routeResolutionAbortedError(): ServiceUnavailableError {
  return new ServiceUnavailableError("Route resolution request was aborted");
}

function throwIfRouteResolutionAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw routeResolutionAbortedError();
}

async function waitForRouteResolution<T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (!signal) return promise;
  throwIfRouteResolutionAborted(signal);

  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_resolve, reject) => {
    onAbort = () => reject(routeResolutionAbortedError());
    signal.addEventListener("abort", onAbort, { once: true });
  });
  // The resolution's own rejection reason passes through unchanged.
  return Promise.race([promise, aborted]).finally(() => {
    if (onAbort) signal.removeEventListener("abort", onAbort);
  });
}

async function waitForSaturationBackoff(
  delayMs: number,
  signal?: AbortSignal,
): Promise<void> {
  if (!signal) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return;
  }
  throwIfRouteResolutionAborted(signal);

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, delayMs);
    const onAbort = () => {
      clearTimeout(timer);
      reject(routeResolutionAbortedError());
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function resolveRouteWithSaturationRetry(
  url: string,
  urlPath: string,
  signal?: AbortSignal,
): Promise<ResolvedRoute> {
  // One short retry rides out a momentary acquire spike. A second attempt was
  // dropped because each attempt can now wait the full 8 s connect timeout,
  // which keeps the worst case at about 16.5 s.
  const backoffsMs = [250 + Math.floor(Math.random() * 250)];
  for (let attempt = 0; ; attempt++) {
    try {
      throwIfRouteResolutionAborted(signal);
      return await waitForRouteResolution(resolveRoute(url, signal), signal);
    } catch (error) {
      throwIfRouteResolutionAborted(signal);
      if (attempt >= backoffsMs.length || !isRetryableSaturationFailure(error)) {
        throw error;
      }
      const delayMs = backoffsMs[attempt];
      logger.warn(
        "[og-middleware] saturation failure for",
        urlPath,
        `— retry ${attempt + 1}/${backoffsMs.length} in ${delayMs}ms:`,
        String((error as any)?.message ?? error),
      );
      await waitForSaturationBackoff(delayMs, signal).finally(pageTiming()?.start("wait"));
    }
  }
}

/** A resolved route: its metadata plus whether the route actually exists. */
interface ResolvedRoute {
  meta: RouteMeta;
  /** false → unknown route / missing entity → soft-404 (HTTP 404 + noindex). */
  found: boolean;
  /** true → the entity existed publicly and was removed → HTTP 410 instead of 404. */
  gone?: boolean;
  /** Archived resource: the removed page body with a way back into the catalog. */
  goneBodyHtml?: string;
  /** Set → the entity is an archived duplicate: 301 here instead of 410. */
  redirectTo?: string;
  /**
   * Prerendered semantic body HTML for the SPA shell (Task #80), injected into
   * `<!--app-html-->` so non-JS crawlers see real content. Absent for
   * soft-404s (the middleware adds the shared 404 body) and for routes that
   * keep the empty shell.
   */
  bodyHtml?: string;
  /**
   * true → a data lookup failed and the route fell back to generic metadata or
   * a partial body. Served to this request only; the public cache never stores it.
   */
  degraded?: boolean;
}

function abs(path: string) {
  if (!path) return SITE_URL + "/";
  if (path.startsWith("http")) return path;
  return SITE_URL + (path.startsWith("/") ? path : "/" + path);
}

// R4-024/T007: the og-image endpoint resolves the display title/category
// SERVER-SIDE from the route path (never from caller-supplied text params), so
// the only parameter the URL carries is the path itself. The shared
// ogImagePath() builder keeps this byte-identical with the client SEOHead URL.
function ogImage(path: string) {
  return `${SITE_URL}${ogImagePath(path)}`;
}

// Use only the source's preview, never the directory's generated social card.
function resourcePreviewImage(value: unknown, resourceUrl: string): string | undefined {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value) ||
      !isPlausiblePublicUrl(value) || isReservedTestHost(value)) return;
  const url = new URL(value);
  if (url.username || url.password || /\.(local|internal|lan|home|localdomain)$/i.test(url.hostname)) return;
  if (url.href === resourceUrl || url.pathname === "/og-image.png" && url.origin === SITE_URL) return;
  if (/\/(?:favicon|placeholder|spacer|pixel|default-avatar)(?:[.-]|$)/i.test(url.pathname)) return;
  return url.href;
}

// Ranges and free-form estimates belong in the visible summary only.
function courseDuration(estimate?: string | null): string | undefined {
  const match = estimate?.trim().match(/^(?:(\d+)\s*(?:hours?|hrs?|h)\s*)?(?:(\d+)\s*(?:minutes?|mins?|m))?$/i);
  if (!match || (!match[1] && !match[2])) return;
  return `PT${match[1] ? `${match[1]}H` : ""}${match[2] ? `${match[2]}M` : ""}`;
}

function defaultMeta(url: string): RouteMeta {
  return {
    title: `${SITE_NAME} — Curated video development resources`,
    description: siteTagline,
    url: abs(url),
    image: ogImage(url),
    imageAlt: `${SITE_NAME} — curated video development resources`,
    type: "website",
    keywords:
      "video development, ffmpeg, hls, dash, video players, encoders, codecs, streaming, video ai, awesome video",
  };
}

// Parse a 1-based ?page= param with the SAME numeric rule as the hydrated
// client (shared/page-param.ts — "1e3" IS 1000, "1e20" caps at the int32
// MAX_PAGE, junk is null) so the crawler pass and the client can never read
// different page numbers out of one URL; anything ≤ 1 or unparseable
// collapses to page 1 so the cache key and rendered slice stay canonical.
function parsePage(url: string): number {
  const q = url.split("?")[1] || "";
  const n = parsePageNumber(new URLSearchParams(q).get("page"));
  return n != null && n > 1 ? n : 1;
}

// Same test as SignInPage: any ?admin switches /sign-in to the owner form.
function isAdminSignIn(url: string): boolean {
  return new URLSearchParams(url.split("?")[1] || "").has("admin");
}

// /admin?tab=<section> opens that tab in the SPA (BUG-074), so its head names it.
function adminTabFromQuery(url: string): AdminTabId | null {
  return normalizeAdminTab(new URLSearchParams(url.split("?")[1] || "").get("tab"));
}

// Active ?tags= / legacy ?tag= filters, parsed with the SAME rule as the
// hydrated client (parseTagsParam -> parseTagFilterValues).
function activeTagFilters(url: string): string[] {
  const q = new URLSearchParams(url.split("?")[1] || "");
  return parseTagFilterValues([...q.getAll("tags"), ...q.getAll("tag")]);
}

// Crawlers visit each of the ~2,700 route URLs about once, so a 60 s TTL never
// hit (4.8% in production). Freshness does not depend on the TTL: every catalog
// write calls invalidatePublicCache(), which clears this namespace.
const ROUTE_META_TTL_MS = 6 * 60 * 60 * 1000;

async function resolveRoute(
  url: string,
  signal?: AbortSignal,
): Promise<ResolvedRoute> {
  const cleanPath = url.split("?")[0].replace(/\/+$/, "") || "/";
  // /search is query-driven with an unbounded key space — never cache it
  // (cache poisoning / unbounded memory). Always bypass the cache.
  if (
    cleanPath === "/search" ||
    (/^\/(category|subcategory|sub-subcategory)\//.test(cleanPath) && url.includes("?")) ||
    // Shared collections are revocable. Never let the metadata cache keep a
    // just-unpublished or deleted collection reachable for another 60 seconds.
    cleanPath.startsWith("/collection/") ||
    // Tag-filtered Home titles name arbitrary tags: unbounded key space.
    (cleanPath === "/" && activeTagFilters(url).length > 0)
  ) {
    return publicRead(() => resolveRouteUncached(url, signal));
  }
  // Only ?page= (and /sign-in's ?admin) differentiate cacheable routes; fold
  // them into the key so page 2 is not served page 1's cached body (BUG-001).
  // All other params are ignored.
  const page = parsePage(url);
  const adminQueryTab = cleanPath === "/admin" ? adminTabFromQuery(url) : null;
  const key = cleanPath === "/sign-in" && isAdminSignIn(url)
    ? "/sign-in?admin"
    : adminQueryTab ? `/admin?tab=${adminQueryTab}`
    : page > 1 ? `${cleanPath}?page=${page}` : cleanPath;
  return getPublicCacheValue({
    namespace: "route-meta",
    key,
    ttlMs: ROUTE_META_TTL_MS,
    load: () => resolveRouteUncached(url, signal),
  });
}

// A taxonomy node with nothing approved in it is a valid page (it shows an
// empty state and links onward) but thin, so it is noindex, follow and left
// out of the sitemap. The count comes from the tree, so approving a resource
// into the node makes it indexable again. LOCKSTEP: client TaxonomyListing
// SEOHead (listing totalAll === 0) and the sitemap's empty-node skip.
function markEmptyTaxonomyNoindex(m: RouteMeta, approvedCount: number): void {
  if (approvedCount > 0) return;
  m.noindex = true;
  m.follow = true;
}

// Soft-404 metadata: a known-shape page rendered for an unknown URL. Marked
// noindex so buildMetaTags drops the self-referencing canonical/og:url and emits
// a static robots noindex tag; the middleware additionally sets HTTP 404.
function notFoundMeta(url: string): RouteMeta {
  const m = defaultMeta(url);
  m.title = `${missingPageSeo.title} — ${SITE_NAME}`;
  m.description = missingPageSeo.description;
  m.image = ogImage("/");
  m.type = "website";
  m.noindex = true;
  // R5-050: dead links shared socially should still preview the site card —
  // point og:url at the home page (never a self-canonical of the bad URL).
  m.ogUrl = SITE_URL + "/";
  return m;
}

// ---------------------------------------------------------------------------
// JSON-LD structured data (Task #78)
//
// The server is the authority for route-appropriate schema.org markup: it is the
// only thing non-rendering crawlers see, and it is injected into the same HTML a
// rendering crawler later hydrates. The client SEOHead deliberately ships NO
// JSON-LD so the two pipelines can never disagree.
// ---------------------------------------------------------------------------

type Crumb = { name: string; path?: string };

function orgSchema() {
  // @id lets any future top-level Organization node dedupe cleanly against this
  // one when it is nested as WebSite.publisher. logo points at the real,
  // publicly-served brand asset (favicon.svg is scalable, so it satisfies the
  // ≥112px logo requirement); founder/sameAs carry verifiable E-E-A-T links
  // only (GitHub) — no fabricated profiles.
  return {
    "@type": "Organization",
    "@id": SITE_URL + "/#organization",
    name: SITE_NAME,
    url: SITE_URL + "/",
    logo: {
      "@type": "ImageObject",
      url: SITE_URL + "/favicon.svg",
    },
    description:
      "A free, curated directory of video development resources — encoders, players, codecs, streaming tools, specifications, and learning materials.",
    founder: {
      "@type": "Person",
      name: MAINTAINER.name,
      url: MAINTAINER.profileUrl,
    },
    sameAs: [
      "https://github.com/krzemienski/awesome-video",
      "https://github.com/krzemienski",
    ],
  };
}

function webSiteSchema(description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL + "/",
    description,
    inLanguage: "en-US",
    publisher: orgSchema(),
    // SearchAction enables the Google sitelinks search box. It targets the
    // in-app /search route; that route is noindex, which is fine — the search
    // box drives users into live results, it does not need the target indexed.
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: SITE_URL + "/search?q={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
  };
}

function breadcrumbSchema(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => {
      const li: Record<string, unknown> = {
        "@type": "ListItem",
        position: i + 1,
        name: it.name,
      };
      // A ListItem URL must be absolute. The final (current) crumb may omit it.
      if (it.path) li.item = abs(it.path);
      return li;
    }),
  };
}

function collectionPageSchema(opts: {
  name: string;
  description: string;
  path: string;
  numberOfItems?: number;
  items?: { name: string; path: string }[];
  firstPosition?: number;
}) {
  const cp: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: opts.name,
    description: opts.description,
    url: abs(opts.path),
    inLanguage: "en-US",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL + "/" },
  };
  if (typeof opts.numberOfItems === "number") {
    cp.mainEntity = {
      "@type": "ItemList",
      numberOfItems: opts.numberOfItems,
      ...(opts.items?.length
        ? {
            itemListElement: opts.items.map((item, index) => ({
              "@type": "ListItem",
              position: (opts.firstPosition ?? 1) + index,
              name: item.name,
              item: abs(item.path),
            })),
          }
        : {}),
    };
  }
  return cp;
}

function webPageSchema(opts: {
  name: string;
  description: string;
  path: string;
  mainEntity?: unknown;
}) {
  const wp: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: opts.name,
    description: opts.description,
    url: abs(opts.path),
    inLanguage: "en-US",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL + "/" },
  };
  if (opts.mainEntity) wp.mainEntity = opts.mainEntity;
  return wp;
}

/** Digits without "+" or leading zeros, as text: a number would round ids above 2^53. */
const plainInteger = (digits: string) => digits.replace(/^\+?0*(?=\d)/, "");

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Old slugs were generated from names like "Standards & Industry" without
 * collapsing separators ("standards--industry"); current slugs collapse them.
 * Look the literal slug up first and tidy only when it is unknown.
 * `findTidied` lets a caller widen the lookup for the tidied slug only.
 */
function findBySlugOrTidied<T>(
  slug: string,
  findLiteral: (slug: string) => T | null | undefined,
  findTidied: (slug: string) => T | null | undefined = findLiteral,
): T | null {
  const literal = findLiteral(slug);
  if (literal) return literal;
  const tidied = slug.replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "");
  return (tidied && tidied !== slug ? findTidied(tidied) : null) ?? null;
}

// F027 first line of defense: cap concurrent UNCACHED route resolutions so a
// crawler burst can never queue more DB work than the pg pool (max 8) can
// absorb inside its 8s acquire window. A 12-way crawl of an all-cold cache
// (exactly what a gate run or a fresh Googlebot sweep is) previously piled up
// enough acquire waiters that a handful of routes 503'd even with the retry
// ladder above — the retry lands while the pool is STILL saturated because the
// crawl keeps pushing. Capping at 5 leaves pool headroom for interactive
// traffic and keeps worst-case acquire waits well inside the 8s window.
// Cached hits never touch this gate. The pending queue is also bounded and
// abort-aware so a burst of unique /search or revocable /collection routes
// cannot retain unlimited promises or later execute work for disconnected
// clients. Slot-transfer release keeps the active count exact.
// An uncached resolution is a few DB selects: ~5 ms locally, ~40 ms in
// production (ops-health). Five slots therefore drain a full 512-deep queue in
// about a second locally and a few seconds in production. The old 32-deep queue
// shed (503) any cold burst past 37 requests, which is every crawler sweep after
// a restart or catalog write.
const UNCACHED_RESOLVE_LIMIT = 5;
const UNCACHED_RESOLVE_MAX_WAITERS = 512;
let uncachedResolveActive = 0;

interface UncachedResolveWaiter {
  resolve: () => void;
  reject: (error: Error) => void;
  signal?: AbortSignal;
  onAbort?: () => void;
}

const uncachedResolveWaiters: UncachedResolveWaiter[] = [];

function routeResolutionCapacityError(): ServiceUnavailableError {
  return new ServiceUnavailableError(
    "Uncached route resolution capacity is temporarily full",
  );
}

function acquireUncachedResolveSlot(signal?: AbortSignal): Promise<void> {
  throwIfRouteResolutionAborted(signal);

  if (uncachedResolveActive < UNCACHED_RESOLVE_LIMIT) {
    uncachedResolveActive++;
    return Promise.resolve();
  }
  if (uncachedResolveWaiters.length >= UNCACHED_RESOLVE_MAX_WAITERS) {
    return Promise.reject(routeResolutionCapacityError());
  }

  return new Promise<void>((resolve, reject) => {
    const waiter: UncachedResolveWaiter = { resolve, reject, signal };
    if (signal) {
      waiter.onAbort = () => {
        const index = uncachedResolveWaiters.indexOf(waiter);
        if (index === -1) return;
        uncachedResolveWaiters.splice(index, 1);
        reject(routeResolutionAbortedError());
      };
      signal.addEventListener("abort", waiter.onAbort, { once: true });
    }
    uncachedResolveWaiters.push(waiter);
  });
}

function releaseUncachedResolveSlot(): void {
  for (;;) {
    const next = uncachedResolveWaiters.shift();
    if (!next) {
      uncachedResolveActive--;
      return;
    }
    if (next.onAbort) {
      next.signal?.removeEventListener("abort", next.onAbort);
    }
    if (next.signal?.aborted) {
      next.reject(routeResolutionAbortedError());
      continue;
    }
    next.resolve(); // transfer the slot; active count remains unchanged
    return;
  }
}

async function resolveRouteUncached(
  url: string,
  signal?: AbortSignal,
): Promise<ResolvedRoute> {
  await acquireUncachedResolveSlot(signal).finally(pageTiming()?.start("wait"));
  try {
    throwIfRouteResolutionAborted(signal);
    const state = { degraded: false };
    const resolved = await resolveRouteUncachedInner(url, state);
    return state.degraded ? { ...resolved, degraded: true } : resolved;
  } finally {
    releaseUncachedResolveSlot();
  }
}

async function resolveRouteUncachedInner(
  url: string,
  state: { degraded: boolean },
): Promise<ResolvedRoute> {
  const path = url.split("?")[0].replace(/\/+$/, "") || "/";
  let page = parsePage(url);

  // A lookup that failed for a reason other than a bounded dependency failure
  // is swallowed and the route renders without that data. Record it so the
  // public cache serves the result once instead of pinning it for the TTL.
  const tolerateLookupFailure = (error: unknown): void => {
    rethrowBoundedDependencyFailure(error);
    state.degraded = true;
  };

// BUG-004 / BUG-035: static header chrome for HTML-grounded clients (the SPA's
// pre-hydration shell sees an empty top-bar / zero search inputs). Emits the
// same affordances AppHeader.tsx renders after hydration, so crawlers and
// non-JS visitors can find the search form and toggle the navigation drawer.
function homeShellChrome(): string {
  return [
    '<header class="ssr-chrome" data-testid="ssr-home-header">',
    '  <button type="button" aria-label="Toggle navigation menu" data-testid="mobile-drawer-trigger" class="ssr-drawer-trigger">☰</button>',
    '  <form action="/search" method="get" role="search" aria-label="Search resources" class="ssr-search-form">',
    '    <input type="search" name="q" placeholder="Search resources…" aria-label="Search" />',
    '    <button type="submit">Search</button>',
    '  </form>',
    '  <nav aria-label="Primary"></nav>',
    '</header>',
  ].join("\n");
}

 // Home
 if (path === "/" || path === "") {
   const m = defaultMeta(path);
   const activeTags = activeTagFilters(url);
   let categories: { name: string; slug: string; count: number }[] = [];
   try {
      const data = await loadHomeNav();
      const resourceCount = data.totalResources;
      const categoryCount = data.categories.length;
     m.title = homeSeoTitle(resourceCount, activeTags);
     m.description = homeSeoDescription(resourceCount, categoryCount);
     m.image = ogImage("/");
      categories = data.categories.map((c) => ({
       name: c.name,
       slug: c.slug,
        count: c.totalResourceCount,
     }));
    } catch (error) {
      tolerateLookupFailure(error);
    }
    m.structuredData = webSiteSchema(m.description);
   const bodyHtml =
     homeShellChrome() +
     renderHomeContent({
       heading: homeHeading,
       description: m.description,
       categories,
     });
   return { meta: m, found: true, bodyHtml };
 }

  // Public-to-anyone-with-the-link collection. Valid published links return
  // 200 with share-preview metadata but remain noindex; malformed, unknown,
  // archived, deleted, and unpublished identifiers all use the honest 404.
  if (path.startsWith("/collection/")) {
    const segments = path.split("/").filter(Boolean);
    const parsedShareId =
      segments.length === 2 && segments[0] === "collection"
        ? collectionShareIdSchema.safeParse(safeDecode(segments[1]))
        : null;
    if (!parsedShareId?.success) {
      return { meta: notFoundMeta(path), found: false };
    }
    const collection = await collectionRepo.getPublicCollection(parsedShareId.data);
    if (!collection) {
      return { meta: notFoundMeta(path), found: false };
    }
    const m = defaultMeta(path);
    m.title = clampSeoTitle(`${publicCollectionSeo.title} — ${SITE_NAME}`);
    m.description = clampSeoDescription(
      publicCollectionSeo.description(collection.resources.length),
    );
    m.noindex = true;
    m.follow = true;
    m.ogUrl = abs(path);
    m.image = ogImage(path);
    const bodyHtml = renderCollectionContent({
      heading: collection.name,
      description: m.description,
      resources: collection.resources,
    });
    return { meta: m, found: true, bodyHtml };
  }

  // Static page routes (every fixed client route in App.tsx). These always

  // Static page routes

  // Static page routes (every fixed client route in App.tsx). These always
  // resolve to a real page → HTTP 200, even when auth-gated (the SPA renders
  // its own login/permission gate client-side).
  const staticRoutes: Record<string, Partial<RouteMeta>> = {
    "/about": {
      title: `About — ${SITE_NAME}`,
      description: `Learn about ${SITE_NAME} — the web home of the awesome-video curated list by Nick Krzemienski — and awesome-list-site, the open-source platform that powers it.`,
    },
    // BUG-019 (run13): legal pages — indexable + listed in the sitemap.
    // Titles must mirror the client SEOHead titles exactly (two-pass parity).
    "/terms": {
      title: `${legalPolicies["/terms"].heading} — ${SITE_NAME}`,
      description: legalPolicies["/terms"].description,
    },
    "/privacy": {
      title: `${legalPolicies["/privacy"].heading} — ${SITE_NAME}`,
      description: legalPolicies["/privacy"].description,
    },
    // Companion legal/community page — indexable + listed in the sitemap.
    // Title/description mirror the client CodeOfConduct SEOHead exactly
    // (two-pass parity).
    "/code-of-conduct": {
      title: `${legalPolicies["/code-of-conduct"].heading} — ${SITE_NAME}`,
      description: legalPolicies["/code-of-conduct"].description,
    },
    "/advanced": {
      title: advancedSeoTitle,
      description: advancedSeoDescription,
    },
    "/journeys": {
      title: `Learning Journeys — ${SITE_NAME}`,
      description: journeysHubDescription,
    },
    "/submit": {
      title: submitSeoTitle,
      description: submitSeoDescription,
    },
    // Task #307: /login, /register, /forgot-password, /reset-password now 301
    // to the Clerk-backed /sign-in and /sign-up pages (see the redirect block
    // below) — only the new paths carry route metadata.
    "/sign-in": {
      title: `Sign In — ${SITE_NAME}`,
      description: signInSeoDescription,
      // Utility auth page: thin, duplicate content with no search value. Mark
      // noindex so it does not compete in search (buildMetaTags then also drops
      // the canonical/og:url); the route still returns HTTP 200 (found: true).
      noindex: true,
    },
    "/sign-up": {
      title: `Create an Account — ${SITE_NAME}`,
      description: signUpSeoDescription,
      // Utility auth page — noindex for the same reason as /sign-in.
      noindex: true,
    },
    "/logout": {
      title: `Sign Out — ${SITE_NAME}`,
      description: `Sign out of your ${SITE_NAME} account.`,
      // Utility auth page with no search value — noindex, but still found so
      // direct navigations receive HTTP 200 while Clerk completes sign-out.
      noindex: true,
    },
    "/profile": {
      title: `Profile — ${SITE_NAME}`,
      description: `Your ${SITE_NAME} profile, bookmarks, and learning progress.`,
      // Personalized, auth-gated account page — noindex so it stays out of
      // search (buildMetaTags then also drops the canonical/og:url); the route
      // still returns HTTP 200 (found: true).
      noindex: true,
    },
    "/continue-learning": {
      title: `${continueLearningPageSeo.title} — ${SITE_NAME}`,
      description: continueLearningPageSeo.description,
      // Personalized, auth-gated progress summary — noindex like /profile.
      noindex: true,
    },
    "/contributions": {
      title: `Your Contributions — ${SITE_NAME}`,
      description: `Track your resource submissions, edit suggestions, and public impact on ${SITE_NAME}.`,
      // Personalized, auth-gated contributor history — found, but never
      // indexable and never canonicalized.
      noindex: true,
    },
    "/bookmarks": {
      title: `${bookmarksPageSeo.title} — ${SITE_NAME}`,
      description: bookmarksPageSeo.description,
      // Personalized, auth-gated account page — noindex like /profile.
      noindex: true,
    },
    // F021: these two guarded routes had no server meta, so the SPA shell
    // shipped the 404 title and signed-out visitors saw a "Page Not Found"
    // title flash before AuthGuard redirected. Titles mirror the client
    // SEOHead exactly (two-pass parity).
    "/notifications": {
      title: `Notifications — ${SITE_NAME}`,
      description: `Your ${SITE_NAME} updates.`,
      // Personalized, auth-gated page — noindex like /profile.
      noindex: true,
    },
    "/onboarding": {
      title: `Learning Preferences — ${SITE_NAME}`,
      description: `Tell ${SITE_NAME} what you want to learn to personalize recommendations.`,
      // Personalized, auth-gated setup flow — noindex like /profile.
      noindex: true,
    },
    "/settings": {
      title: `Settings — ${SITE_NAME}`,
      description: `Manage your ${SITE_NAME} preferences — appearance, account, security, and saved resources.`,
      // Utility settings hub with no search value — noindex.
      noindex: true,
    },
    "/settings/theme": {
      title: `Theme Settings — ${SITE_NAME}`,
      description: `Customize the look and feel of ${SITE_NAME} — switch fonts and color themes.`,
      // Utility settings page with no search value — noindex.
      noindex: true,
    },
    "/design-system": {
      // Task #346: living design-system showcase (tokens, type scale, core
      // components). Title/description mirror the client SEOHead exactly
      // (two-pass parity). Internal reference page — noindex keeps the
      // indexable set equal to the sitemap.
      title: `Design System — ${SITE_NAME}`,
      description: designSystemSeoDescription,
      noindex: true,
    },
    "/recommendations": {
      // R3-21: count-honest label — recommendations may be rule-based, so the
      // page no longer claims "AI-Powered" (kept in lockstep with the client
      // SEOHead title in Recommendations.tsx — two-pass title parity).
      title: `Personalized Recommendations — ${SITE_NAME}`,
      description: `Personalized video development resource recommendations based on your interests and learning goals.`,
      // Personalized/dynamic content — keep out of the index so the
      // indexable set stays equal to the sitemap.
      noindex: true,
    },
    "/search": {
      title: `${searchPageSeo.titleCore("")} — ${SITE_NAME}`,
      description: searchPageSeo.description,
      // Search results pages are standard noindex (thin/duplicate content).
      noindex: true,
    },
    "/categories": {
      // BUG-007: real overview page listing every top-level category. Indexable
      // (a genuine hub page) — description/counts are filled in dynamically.
      title: `All Categories — ${SITE_NAME}`,
      description: `Browse all categories of curated video development resources on ${SITE_NAME} — players, encoders, codecs, streaming, AI, tools, and more.`,
    },
    "/admin": {
      // Bare /admin opens the Overview tab, so it gets that section's title.
      title: `${adminPageTitle("overview")} — ${SITE_NAME}`,
      description: `${SITE_NAME} admin panel.`,
      // Internal admin panel — noindex; must never appear in search results.
      noindex: true,
    },
  };
  // Run3 audit R3-02: /admin/:section deep-links (e.g. /admin/users) are real
  // client routes that open the matching admin tab — serve them the /admin
  // meta (noindex) instead of a soft-404. The section ids and aliases are the
  // ones AdminDashboard accepts; unknown sections still fall through to 404.
  const adminSection = path.match(/^\/admin\/([^/]+)$/)?.[1];
  // Clerk path routing owns everything under /sign-in/ and /sign-up/
  // (sso-callback after Google, factor-one, verify-email-address, ...); the
  // client renders the same auth page for all of them, so they share its meta.
  const authFlow = path.match(/^\/(sign-in|sign-up)\/[^?#]+$/)?.[1];
  const adminTab = adminSection ? normalizeAdminTab(adminSection)
    : path === "/admin" ? adminTabFromQuery(url) : null;
  const staticKey = adminTab
    ? "/admin"
    : authFlow
      ? `/${authFlow}`
      : path;
  if (staticRoutes[staticKey]) {
    const m = defaultMeta(path);
    Object.assign(m, staticRoutes[staticKey]);
    if (adminTab) m.title = `${adminPageTitle(adminTab)} — ${SITE_NAME}`;
    m.image = ogImage(path);
    let bodyHtml: string | undefined;
    if (path === "/journeys") {
      try {
        const journeys = await storage.listLearningJourneys();
        const published = journeys.filter(
          (j: any) => j.status === "published",
        );
        m.structuredData = [
          collectionPageSchema({
            name: "Learning Journeys",
            description: m.description,
            path,
            numberOfItems: published.length,
            items: published.map((j: any) => ({
              name: j.title,
              path: `/journey/${j.id}`,
            })),
          }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Learning Journeys", path },
          ]),
        ];
        bodyHtml = renderJourneysContent({
          heading: "Learning Journeys",
          description: m.description,
          journeys: published.map((j: any) => ({
            id: j.id,
            title: j.title,
            description: j.description,
          })),
        });
      } catch (error) {
        tolerateLookupFailure(error);
      }
    } else if (Object.hasOwn(legalPolicies, path)) {
      const policyPath = path as LegalPolicyPath;
      const policy = legalPolicies[policyPath];
      bodyHtml = renderStaticPageContent({
        heading: policy.heading,
        description: policy.description,
        policy: {
          path: policyPath,
          contactDestination: preferredContactDestination({
            site: configuredSourceRepository(),
            contact: configuredContactDestinations(),
          }),
        },
        links: Object.entries(legalPolicies).map(([path, policy]) => ({
          path,
          label: policy.heading,
        })),
      });
    } else if (path === "/about" || path === "/advanced" || path === "/submit") {
      let categories: { name: string; slug: string; count: number }[] = [];
      // Run22 BUG-018: FAQ count claim comes from the live catalog total so
      // schema, prerendered body, and hydrated DOM stay truthful together.
      let aboutResourceCount: number | undefined;
      let aboutCategoryCount: number | undefined;
      try {
        const data = await loadHomeNav();
        aboutResourceCount = data.totalResources;
        aboutCategoryCount = data?.categories?.length;
        categories = (data?.categories ?? []).slice(0, 12).map((c) => ({
          name: c.name,
          slug: c.slug,
          count: c.totalResourceCount,
        }));
      } catch (error) {
        tolerateLookupFailure(error);
      }
      // Keep SSR FAQ JSON-LD on the same public-config boundary as the client
      // About page. `config.source.url` is the raw GitHub URL; normalize it to
      // the repository URL that /api/config exposes before deriving the source
      // label, so both callers produce identical FAQ copy.
      const sourceParts = (() => {
        try {
          const parsed = new URL(config.source.url);
          return parsed.pathname.split("/").filter(Boolean);
        } catch {
          return [];
        }
      })();
      const sourceRepoUrl =
        sourceParts.length >= 2
          ? `https://github.com/${sourceParts[0]}/${sourceParts[1]}`
          : undefined;
      const aboutSite = resolveSiteIdentity({
        ...config.site,
        name: config.site.title,
        url: SITE_URL,
        ...(sourceRepoUrl
          ? { repoUrl: sourceRepoUrl, repoBranch: sourceParts[2] }
          : {}),
      });
      const aboutFaqs = getAboutFaqs({
        resourceCount: aboutResourceCount,
        categoryCount: aboutCategoryCount,
        site: aboutSite,
        sourceName: repositoryDisplayName(aboutSite.repoUrl),
      });
      if (path === "/about") {
        // GEO: FAQPage schema (+ breadcrumb) markedly improves citation rates
        // in AI answer engines. The Q&A text is shared verbatim with the
        // client About page (shared/faq.ts) so schema, prerendered body, and
        // hydrated DOM all carry identical content — no cloaking.
        m.structuredData = [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: aboutFaqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          },
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "About", path },
          ]),
        ];
      }
      bodyHtml = renderStaticPageContent({
        heading: path === "/about"
          ? aboutHeading
          : path === "/submit"
            ? submitHeading
            : path === "/advanced" ? advancedHeading : m.title.split(" — ")[0],
        description: m.description,
        advancedTools: path === "/advanced" ? advancedTools : undefined,
        ...(path === "/submit"
          ? {
              paragraphs: [
                "Share a valuable video development tool, library, article, or course with the community. All submissions are reviewed before being published.",
                "You can preview the submission form without an account, but you must sign in to actually submit a resource.",
              ],
              links: [{ path: "/sign-in", label: "Sign in to submit a resource" }],
              // BUG-015: real form markup for non-JS crawlers.
              form: {
                action: "/submit",
                heading: "Submit a resource",
                submitLabel: "Submit resource",
                // BUG-008 (audit 2): no-JS users saw a live-looking form whose
                // POST the server swallowed with a silent 200. Render it
                // read-only with the SAME sign-in prompt the logged-out React
                // UI shows (SubmitResource.tsx alert-login-required copy), so
                // the no-JS page tells the truth: sign in first. Crafted POSTs
                // now get a 405 from the method guard in server/index.ts.
                readOnly: {
                  notice: "The form below is read-only. Please",
                  signInHref: "/sign-in?redirect_url=%2Fsubmit",
                  signInLabel: "sign in",
                  signInSuffix: " to submit a resource.",
                },
                fields: [
                  {
                    name: "title",
                    label: "Title",
                    type: "text" as const,
                    placeholder: "e.g., FFmpeg - Video encoding tool",
                    required: true,
                  },
                  {
                    name: "url",
                    label: "URL",
                    type: "url" as const,
                    placeholder: "https://example.com/resource",
                    required: true,
                  },
                  {
                    name: "description",
                    label: "Description",
                    type: "textarea" as const,
                    placeholder:
                      "Describe what this resource is about and why it's useful...",
                    required: true,
                  },
                  {
                    name: "category",
                    label: "Category",
                    type: "select" as const,
                    required: true,
                    options: categories.map((c) => c.name),
                  },
                  {
                    name: "tags",
                    label: "Tags",
                    type: "text" as const,
                    placeholder:
                      "e.g., video, encoding, streaming (comma-separated)",
                  },
                ],
              },
            }
          : {}),
        ...(path === "/about"
          ? {
              faqs: aboutFaqs,
              about: {
                catalogSummary: getAboutCatalogSummary(
                  siteHost(aboutSite.url) || aboutSite.name,
                  aboutResourceCount,
                  aboutCategoryCount,
                ),
              },
            }
          : {}),
        categories,
      });
    } else if (Object.hasOwn(staticPageHeads, path)) {
      const head = staticPageHeads[path as StaticPageHeadPath];
      bodyHtml = renderStaticPageContent({ heading: head.heading, description: head.lead });
    } else if (path === "/sign-in" || path === "/sign-up") {
      // Noindex utility pages still get a minimal readable body so non-JS
      // crawlers (GPTBot, ClaudeBot, PerplexityBot, Applebot-Extended) see real
      // content instead of an empty SPA shell. noindex governs indexing only —
      // the pages remain crawlable and readable. (Task #307: the interactive
      // form itself is rendered client-side by the auth provider, so no static
      // <form> markup is emitted — password reset lives inside the sign-in
      // flow now, not on a separate token-bearing page.)
      // Headings match what the client hydrates to: Clerk's localized title,
      // or the owner password form that AuthPages shows for /sign-in?admin.
      const isSignIn = path === "/sign-in";
      bodyHtml = isSignIn && isAdminSignIn(url)
        ? renderStaticPageContent({
            heading: authPageHeadings.adminSignIn,
            paragraphs: ["The admin sign-in form requires JavaScript."],
          })
        : renderStaticPageContent({
            heading: isSignIn ? authPageHeadings.signIn : authPageHeadings.signUp,
            description: m.description,
            paragraphs: [
              isSignIn
                ? "Sign in to access your bookmarks, submitted resources, and personalized learning journeys. Forgot your password? Use the reset option on the sign-in form."
                : "Join the community to submit and save resources. A free account lets you bookmark tools, suggest new resources, and track your learning journeys.",
              "The interactive sign-in form requires JavaScript.",
            ],
            links: isSignIn
              ? [
                  { path: "/sign-up", label: "Create an account" },
                  { path: "/submit", label: "Submit a resource" },
                ]
              : [
                  { path: "/sign-in", label: "Sign in" },
                  { path: "/submit", label: "Submit a resource" },
                ],
          });
    } else if (path === "/search") {
      // BUG-002: render real SSR search results for ?q= (still noindex).
      // BUG-007 (audit 2): EXACT client parity — the hydrated Search page calls
      // /api/resources?search=q&page=N&limit=24 and renders the response's
      // `total` (LOCKSTEP: client/src/pages/Search.tsx PAGE_SIZE = 24). The old
      // SSR ignored ?page, capped at limit:50, and reported the capped slice
      // length as the count, so curl and browser disagreed on size, count, AND
      // first item. Same storage call + same page/limit ⇒ same ordering and
      // totals in both passes. /search stays noindex, so out-of-range pages
      // clamp to the last page exactly like the client UI (no 404 needed).
      // audit2 BUG-019: normalize exactly like the API matcher so quote-/
      // whitespace-/control-only queries render the explicit "enter a search
      // term" prompt instead of catalog rows, and the SSR heading always
      // shows the query that was actually matched.
      // C5-API-02: the same minimum as the API and the hydrated page, so a
      // one-letter query never renders a result count the client then hides.
      const searchState = readSearchState(url.split("?")[1] || "");
      const normalizedQuery = normalizeSearchQuery(searchState.q);
      const q = isSearchableQuery(normalizedQuery) ? normalizedQuery : "";
      // Two-pass parity: Search.tsx titles from the same normalized query.
      m.title = `${searchPageSeo.titleCore(normalizedQuery)} — ${SITE_NAME}`;
      let results: { id: number; title: string; description?: string }[] = [];
      let total = 0;
      let sPage = parsePage(url);
      let sTotalPages = 1;
      const canBrowse = searchCanBrowse(searchState);
      if ((q || canBrowse) && searchStateValid(searchState)) {
        try {
          const fetchPage = (p: number) => listDiscoveryResources(url.split("?")[1] || "", p);
          let { resources, total: t } = await fetchPage(sPage);
          sTotalPages = Math.max(1, Math.ceil(t / LISTING_PAGE_SIZE));
          if ((resources ?? []).length === 0 && t > 0 && sPage > sTotalPages) {
            sPage = sTotalPages;
            ({ resources, total: t } = await fetchPage(sPage));
          }
          total = t;
          results = (resources ?? []).map((r: any) => ({
            id: r.id,
            title: r.title,
            description: r.description,
          }));
        } catch (error) {
          tolerateLookupFailure(error);
        }
      }
      let categoryMatches: SearchCategoryMatch[] = [];
      if (q) {
        try {
          categoryMatches = searchCategoryMatches((await loadHomeNav()).categories, q);
        } catch (error) {
          tolerateLookupFailure(error);
        }
      }
      bodyHtml = renderSearchContent({
        query: q,
        results,
        total,
        categoryMatches,
        page: sPage,
        totalPages: sTotalPages,
        browse: canBrowse,
        searchParams: url.split("?")[1] || "",
        invalid: !searchStateValid(searchState),
      });
    } else if (path === "/categories") {
      // BUG-007: overview page listing every top-level category with its count.
      let cats: { name: string; slug: string; count: number }[] = [];
      try {
        const data = await loadHomeNav();
        cats = (data?.categories ?? []).map((c) => ({
          name: c.name,
          slug: c.slug,
          count: c.totalResourceCount,
        }));
      } catch (error) {
        tolerateLookupFailure(error);
      }
      m.structuredData = [
        collectionPageSchema({
          name: "All Categories",
          description: m.description,
          path,
          numberOfItems: cats.length,
          items: cats.map((c) => ({
            name: c.name,
            path: `/category/${c.slug}`,
          })),
        }),
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "All Categories", path },
        ]),
      ];
      bodyHtml = renderCategoriesContent({
        heading: "All Categories",
        description: m.description,
        crumbs: [
          { name: "Home", path: "/" },
          { name: "All Categories", path },
        ],
        categories: cats,
      });
    }
    // R4-059: every indexable static page ships at least WebPage + breadcrumb
    // JSON-LD. Per-path branches above (about/categories/journeys) keep their
    // richer schemas; this fallback only fills the gap for pages that would
    // otherwise emit none (/advanced, /submit, /terms, /privacy, ...).
    if (!m.noindex && !m.structuredData) {
      const pageName = m.title.split(" — ")[0].trim() || SITE_NAME;
      m.structuredData = [
        webPageSchema({ name: pageName, description: m.description, path }),
        breadcrumbSchema([{ name: "Home", path: "/" }, { name: pageName, path }]),
      ];
    }
    return { meta: m, found: true, bodyHtml };
  }

  // /category/:slug — found only if the category exists.
  const catMatch = path.match(/^\/category\/([^\/]+)$/);
  if (catMatch) {
    const slug = safeDecode(catMatch[1]);
    try {
      const found = await loadListingBranch("category", slug);
      if (found) {
        const m = defaultMeta(path);
        const titleCore = categorySeoTitleCore(found.name, slug);
        m.title = `${titleCore} — ${SITE_NAME}`;
        m.image = ogImage(found.path);
        m.type = "website"; // R5-052: listing/detail pages are not articles
        // BUG-007 (audit 2): the SSR list must mirror the hydrated client page
        // EXACTLY — same source (the deduped tree that /api/awesome-list serves
        // to the client), same flatten order, same 24-per-page slice — so curl
        // and the browser show the same count and first item with no
        // post-hydration reflow. (The old BUG-001 listResources() fetch used a
        // different ordering and 100/page; its "truncated tree slice" rationale
        // was stale — the tree builder has no per-node caps.)
        // LOCKSTEP: client/src/pages/Category.tsx treeResources memo.
        const listing = await resolveTaxonomyPage(found, "category", url.split("?")[1] || "", parsePage(url));
        const flat = listing.allResources;
        const { totalPages, page, total } = listing;
        markEmptyTaxonomyNoindex(m, listing.totalAll);
        m.title = `${pagedSeoTitleCore(titleCore, page)} — ${SITE_NAME}`;
        m.description = pagedSeoDescription(
          categorySeoDescription(found.name, slug, total),
          page,
          totalPages,
        );
        const pageResources = listing.resources;
        m.structuredData = [
          collectionPageSchema({
            name: found.name,
            description: m.description,
            path: page > 1 ? `${path}?page=${page}` : path,
            numberOfItems: total,
            items: pageResources.map((r: any) => ({
              name: r.title,
              path: `/resource/${r.id}`,
            })),
            firstPosition: (page - 1) * LISTING_PAGE_SIZE + 1,
          }),
          breadcrumbSchema(found.crumbs),
        ];
        // BUG-012 (audit 2): page 2+ self-canonicalizes (?page=N) instead of
        // pointing at page 1, so paginated listings are indexable; the sitemap
        // lists the same ?page=N URLs (routes.ts) — indexable set == sitemap.
        if (page > 1) {
          m.url = abs(`${path}?page=${page}`);
        }
        const bodyHtml = renderTaxonomyContent({
          heading: found.name,
          description: m.description,
          intro: taxonomyScopeIntro({
            name: found.name,
            level: "category",
            totalResources: listing.totalAll,
            childNames: (found.node?.subcategories ?? [])
              .filter((child: CorpusNode) => corpusTotalCount(child) > 0)
              .map((child: CorpusNode) => child.name),
            formats: flat.map((resource: any) => resource.resourceFormat),
            tagFiltered: activeTagFilters(url).length > 0,
          }),
          crumbs: found.crumbs,
          childKind: "subcategory",
          children: (found.node?.subcategories ?? []).map((s: CorpusNode) => ({
            name: s.name,
            slug: s.slug,
            count: corpusTotalCount(s),
          })),
          resources: pageResources.map((r: any) => ({
            id: r.id,
            title: r.title,
            description: r.description,
          })),
          page,
          totalResources: total,
          basePath: discoveryRedirect(found.path, url.split("?")[1] || ""),
        });
        return { meta: m, found: true, bodyHtml };
      }
    } catch (error) {
      tolerateLookupFailure(error);
      return { meta: defaultMeta(path), found: true };
    }
    return { meta: notFoundMeta(path), found: false };
  }

  // /tag/:slug — real landing pages for every known normalized tag. Tags with
  // fewer than TAG_LANDING_MIN_RESOURCES remain useful/filterable but noindex;
  // the qualifying set is the same one emitted by the sitemap.
  const tagMatch = path.match(/^\/tag\/([^\/]+)$/);
  if (tagMatch) {
    const slug = normalizeTagPathSegment(tagMatch[1]);
    if (!slug) return { meta: notFoundMeta(path), found: false };
    try {
      type TagPage = Awaited<ReturnType<typeof storage.listResources>> & {
        facets?: {
          categories?: Array<{ value: string; count: number }>;
        };
      };
      const fetchTagPage = (n: number) =>
        storage.listResources({
          status: "approved",
          tags: [slug],
          offset: (n - 1) * LISTING_PAGE_SIZE,
          limit: LISTING_PAGE_SIZE,
          facets: ["categories"],
        } as any) as Promise<TagPage>;
      const requestedPage = page;
      // An offset past int4 would fail the query; the total is the same from
      // page 1, and the clamp below picks the real last page.
      let result = await fetchTagPage((page - 1) * LISTING_PAGE_SIZE <= MAX_PAGE ? page : 1);
      if (result.total === 0) {
        return { meta: notFoundMeta(path), found: false };
      }
      const totalPages = Math.max(1, Math.ceil(result.total / LISTING_PAGE_SIZE));
      if (requestedPage > totalPages) {
        // Past the end: serve the last page, like the taxonomy listings.
        page = totalPages;
        result = await fetchTagPage(page);
      }

      const name = tagDisplayNameBranded(slug);
      const canonicalPath = tagLandingPath(slug);
      const m = defaultMeta(canonicalPath);
      m.canonical = true;
      m.title = `${pagedSeoTitleCore(tagTitleCoreDeduped(name), page)} — ${SITE_NAME}`;
      m.description = pagedSeoDescription(
        tagSeoDescription(name, result.total),
        page,
        totalPages,
      );
      m.image = ogImage(canonicalPath);
      m.type = "website";
      if (result.total < TAG_LANDING_MIN_RESOURCES) {
        m.noindex = true;
        m.follow = true;
      } else if (page > 1) {
        m.url = abs(`${canonicalPath}?page=${page}`);
      }

      const pageResources = result.resources;
      const categoryFacets =
        ((result as any).facets?.categories as Array<{ value: string; count: number }> | undefined)
          ?.filter((item) => item.value)
          .slice(0, 6) ?? [];
      const relatedTagCounts = new Map<string, number>();
      for (const resource of pageResources as any[]) {
        for (const value of uniqueTags(resource?.metadata?.tags)) {
          const related = normalizeTagFilter(value);
          if (related === slug) continue;
          relatedTagCounts.set(related, (relatedTagCounts.get(related) ?? 0) + 1);
        }
      }
      const relatedTags = [...relatedTagCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 8);
      const crumbs = [
        { name: "Home", path: "/" },
        { name, path: canonicalPath },
      ];
      if (!m.noindex) {
        m.structuredData = [
          collectionPageSchema({
            name,
            description: m.description,
            path: page > 1 ? `${canonicalPath}?page=${page}` : canonicalPath,
            numberOfItems: result.total,
            items: pageResources.map((resource: any) => ({
              name: resource.title,
              path: `/resource/${resource.id}`,
            })),
            firstPosition: (page - 1) * LISTING_PAGE_SIZE + 1,
          }),
          breadcrumbSchema(crumbs),
        ];
      }
      const bodyHtml = renderTaxonomyContent({
        heading: name,
        description: m.description,
        intro: tagScopeIntro({
          name,
          totalResources: result.total,
          categoryNames: categoryFacets.map((item) => item.value),
          formats: pageResources.map((resource: any) => resource.resourceFormat),
        }),
        introKind: "tag-intro",
        crumbs,
        relatedLinks: [
          ...categoryFacets.map((item) => ({
            name: item.value,
            href: `/category/${item.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
            count: item.count,
          })),
          ...relatedTags.map(([related, count]) => ({
            name: `#${tagDisplayName(related)}`,
            href: tagLandingPath(related),
            count,
          })),
        ],
        resources: pageResources.map((resource: any) => ({
          id: resource.id,
          title: resource.title,
          description: resource.description,
        })),
        totalResources: result.total,
        page,
        basePath: canonicalPath,
      });
      return { meta: m, found: true, bodyHtml };
    } catch (error) {
      tolerateLookupFailure(error);
      return { meta: defaultMeta(path), found: true };
    }
  }

  // /subcategory/:slug — found only if the subcategory slug exists.
  const subMatch = path.match(/^\/subcategory\/([^\/]+)$/);
  if (subMatch) {
    const slug = safeDecode(subMatch[1]);
    try {
      const found = await loadListingBranch("subcategory", slug);
      if (found) {
        const m = defaultMeta(path);
        const categoryName = found.crumbs[1]?.name ?? "Video Development";
        const titleCore = subcategorySeoTitleCore(found.name);
        m.image = ogImage(found.path);
        m.type = "website"; // R5-052: listing/detail pages are not articles
        // BUG-007 (audit 2): mirror the hydrated client page exactly — same
        // tree source, same flatten order, same 24-per-page slice (the old
        // BUG-001 listResources fetch ordered differently at 100/page).
        // LOCKSTEP: client/src/pages/Subcategory.tsx staticResources.
        const listing = await resolveTaxonomyPage(found, "subcategory", url.split("?")[1] || "", parsePage(url));
        const flat = listing.allResources;
        const { totalPages, page, total } = listing;
        markEmptyTaxonomyNoindex(m, listing.totalAll);
        m.title = `${pagedSeoTitleCore(titleCore, page)} — ${SITE_NAME}`;
        m.description = pagedSeoDescription(
          subcategorySeoDescription(found.name, categoryName, total),
          page,
          totalPages,
        );
        const pageResources = listing.resources;
        m.structuredData = [
          collectionPageSchema({
            name: found.name,
            description: m.description,
            path: page > 1 ? `${path}?page=${page}` : path,
            numberOfItems: total,
            items: pageResources.map((r: any) => ({
              name: r.title,
              path: `/resource/${r.id}`,
            })),
            firstPosition: (page - 1) * LISTING_PAGE_SIZE + 1,
          }),
          breadcrumbSchema(found.crumbs),
        ];
        // BUG-012 (audit 2): page 2+ self-canonicalizes (see category branch).
        if (page > 1) {
          m.url = abs(`${path}?page=${page}`);
        }
        const bodyHtml = renderTaxonomyContent({
          heading: found.name,
          description: m.description,
          intro: taxonomyScopeIntro({
            name: found.name,
            level: "subcategory",
            totalResources: listing.totalAll,
            parentNames: found.crumbs.slice(1, -1).map((crumb) => crumb.name),
            childNames: (found.node?.subSubcategories ?? [])
              .filter((child: CorpusNode) => corpusTotalCount(child) > 0)
              .map((child: CorpusNode) => child.name),
            formats: flat.map((resource: any) => resource.resourceFormat),
            tagFiltered: activeTagFilters(url).length > 0,
          }),
          crumbs: found.crumbs,
          childKind: "sub-subcategory",
          children: (found.node?.subSubcategories ?? []).map((s: CorpusNode) => ({
            name: s.name,
            slug: s.slug,
            count: corpusTotalCount(s),
          })),
          resources: pageResources.map((r: any) => ({
            id: r.id,
            title: r.title,
            description: r.description,
          })),
          page,
          totalResources: total,
          basePath: discoveryRedirect(found.path, url.split("?")[1] || ""),
        });
        return { meta: m, found: true, bodyHtml };
      }
    } catch (error) {
      tolerateLookupFailure(error);
      return { meta: defaultMeta(path), found: true };
    }
    return { meta: notFoundMeta(path), found: false };
  }

  // /sub-subcategory/:slug — found only if the sub-subcategory slug exists.
  const subSubMatch = path.match(/^\/sub-subcategory\/([^\/]+)$/);
  if (subSubMatch) {
    const slug = safeDecode(subSubMatch[1]);
    try {
      const found = await loadListingBranch("sub-subcategory", slug);
      if (found) {
        const m = defaultMeta(path);
        // BUG-010 (run14): same-named sub-subcategories (7× "DASH", 2× "FFmpeg")
        // collided on byte-identical titles. Disambiguate with the parent
        // subcategory. LOCKSTEP: client SubSubcategory.tsx SEOHead passes
        // "<name> – <parent>" so both crawl passes see the same title.
        // R5-049: shared builder also dedupes the identical child/parent case
        // ("CDN Integration – CDN Integration" stutter).
        const parentSubName = found.crumbs[2]?.name;
        const titleCore = subSubcategorySeoTitleCore(found.name, parentSubName);
        m.image = ogImage(found.path);
        m.type = "website"; // R5-052: listing/detail pages are not articles
        // BUG-007 (audit 2): mirror the hydrated client page exactly — the
        // node's own tree resources, 24 per page (the old BUG-001 fetch pulled
        // the parent category's approved set at 100/page in a different order
        // and filtered by name).
        // LOCKSTEP: client/src/pages/SubSubcategory.tsx staticResources.
        const listing = await resolveTaxonomyPage(found, "sub-subcategory", url.split("?")[1] || "", parsePage(url));
        const flat = listing.allResources;
        const { totalPages, page, total } = listing;
        markEmptyTaxonomyNoindex(m, listing.totalAll);
        m.title = `${pagedSeoTitleCore(titleCore, page)} — ${SITE_NAME}`;
        m.description = pagedSeoDescription(
          subSubcategorySeoDescription(
            found.name,
            parentSubName ?? "video development",
            total,
          ),
          page,
          totalPages,
        );
        const pageResources = listing.resources;
        m.structuredData = [
          collectionPageSchema({
            name: found.name,
            description: m.description,
            path: page > 1 ? `${path}?page=${page}` : path,
            numberOfItems: total,
            items: pageResources.map((r: any) => ({
              name: r.title,
              path: `/resource/${r.id}`,
            })),
            firstPosition: (page - 1) * LISTING_PAGE_SIZE + 1,
          }),
          breadcrumbSchema(found.crumbs),
        ];
        // BUG-012 (audit 2): page 2+ self-canonicalizes (see category branch).
        if (page > 1) {
          m.url = abs(`${path}?page=${page}`);
        }
        const bodyHtml = renderTaxonomyContent({
          heading: found.name,
          description: m.description,
          intro: taxonomyScopeIntro({
            name: found.name,
            level: "sub-subcategory",
            totalResources: listing.totalAll,
            parentNames: found.crumbs.slice(1, -1).map((crumb) => crumb.name),
            formats: flat.map((resource: any) => resource.resourceFormat),
            tagFiltered: activeTagFilters(url).length > 0,
          }),
          crumbs: found.crumbs,
          resources: pageResources.map((r: any) => ({
            id: r.id,
            title: r.title,
            description: r.description,
          })),
          page,
          totalResources: total,
          basePath: discoveryRedirect(found.path, url.split("?")[1] || ""),
        });
        return { meta: m, found: true, bodyHtml };
      }
    } catch (error) {
      tolerateLookupFailure(error);
      return { meta: defaultMeta(path), found: true };
    }
    return { meta: notFoundMeta(path), found: false };
  }

  // /resource/:id — found only if the resource exists.
  const resMatch = path.match(/^\/resource\/([^\/]+)$/);
  if (resMatch) {
    const raw = safeDecode(resMatch[1]);
    // BUG-033 (audit 2) defense in depth: only the canonical all-digits form
    // resolves. Number("+184847") parses fine, so the old check served a 200
    // duplicate for the "+"-prefixed shape; any non-canonical variant that
    // slips past the middleware normalizer (which 301s it) soft-404s here.
    // Ids past int4 are 404s too, not a failed lookup that falls back to 200.
    const idNum = parseRouteId(raw);
    let gone = false;
    let goneBodyHtml: string | undefined;
    let goneSeo: ReturnType<typeof removedResourceSeo> | undefined;
    if (idNum !== null) {
      try {
        const resource = await storage.getResource(idNum);
        // An archived duplicate with a documented kept row 301s to it. The
        // redirect is deliberately uncached (found:false route-meta is never
        // stored), so a restore or pointer change applies on the next request.
        if (resource?.status === "archived") {
          const keptId = await resolveDuplicateTarget(resource, (id) => storage.getResource(id));
          if (keptId !== null) {
            return { meta: notFoundMeta(path), found: false, redirectTo: `/resource/${keptId}` };
          }
        }
        // B10: an archived resource was public and then removed, so it answers
        // 410 Gone with related links; rejected rows were never public and stay a plain 404.
        gone = resource?.status === "archived";
        if (resource && gone) {
          try {
            const payload = await buildRemovedResourcePayload(resource, await loadHomeNav(), resourceRepo);
            goneSeo = removedResourceSeo(payload.title);
            goneBodyHtml = renderStaticPageContent({
              heading: goneSeo.heading,
              description: goneSeo.lead,
              links: removedResourceLinks(payload),
            });
          } catch (error) {
            tolerateLookupFailure(error);
          }
        }
        // Only approved resources are public/indexable (this mirrors the
        // sitemap, which lists approved resources only). A pending/rejected/
        // archived resource resolves to a soft-404 + noindex, no canonical.
        if (resource && resource.status === "approved") {
          const m = defaultMeta(path);
          m.title = `${resource.title} — ${SITE_NAME}`;
          m.description = resourceSeoDescription(resource.title, resource.description);
          m.image = ogImage(path);
          m.type = "website"; // R5-052: listing/detail pages are not articles
          const crumbs: Crumb[] = [{ name: "Home", path: "/" }];
          // R4-027: the JSON-LD BreadcrumbList must mirror the FULL visible
          // breadcrumb trail (category → subcategory → sub-subcategory), not
          // just the top-level category.
          try {
            const tree = await loadHomeNav();
            const cat = (tree?.categories ?? []).find(
              (c: any) => c.name === resource.category,
            );
            if (cat) {
              crumbs.push({ name: cat.name, path: `/category/${cat.slug}` });
              const subName = (resource as any).subcategory;
              const sub = subName
                ? (cat.subcategories ?? []).find((s: any) => s.name === subName)
                : null;
              if (sub) {
                crumbs.push({
                  name: sub.name,
                  path: `/subcategory/${sub.slug}`,
                });
                const ssName = (resource as any).subSubcategory;
                const ss = ssName
                  ? (sub.subSubcategories ?? []).find(
                      (x: any) => x.name === ssName,
                    )
                  : null;
                if (ss) {
                  crumbs.push({
                    name: ss.name,
                    path: `/sub-subcategory/${ss.slug}`,
                  });
                }
              }
            }
          } catch (error) {
            tolerateLookupFailure(error);
          }
          crumbs.push({ name: resource.title });
          const tags = uniqueTags((resource as any).metadata?.tags).map((name) => ({ name: name.trim() }));
          const format = (resource as any).resourceFormat ?? "unknown";
          const entityTypeByFormat: Record<string, string> = {
            // Directory entries link out to videos rather than hosting playback.
            video: "CreativeWork",
            course: "Course",
            article: "TechArticle",
            book: "Book",
            dataset: "Dataset",
            tool: "SoftwareApplication",
            library: "SoftwareApplication",
            player: "SoftwareApplication",
            sdk: "SoftwareApplication",
            "api-service": "SoftwareApplication",
            platform: "SoftwareApplication",
          };
          const taxonomyCrumbs = crumbs.slice(1, -1);
          const deepestTaxonomy = taxonomyCrumbs.at(-1);
          const provider = (resource as any).provider;
          const image = resourcePreviewImage(resource.metadata?.ogImage, resource.url);
          const resourceEntity: Record<string, unknown> = {
            "@type": entityTypeByFormat[format] ?? "CreativeWork",
            name: resource.title,
            ...(resource.description
              ? { description: String(resource.description).slice(0, 500) }
              : {}),
            url: resource.url,
            ...(provider && provider !== "unknown"
              ? {
                  provider: {
                    "@type": "Organization",
                    name: RESOURCE_PROVIDER_LABELS[provider as keyof typeof RESOURCE_PROVIDER_LABELS] ?? provider,
                  },
                }
              : {}),
            ...(tags.length ? { keywords: tags.map((tag) => tag.name).join(", ") } : {}),
            ...(taxonomyCrumbs.length
              ? {
                  about: taxonomyCrumbs.map((crumb) => ({
                    "@type": "Thing",
                    name: crumb.name,
                    ...(crumb.path ? { url: abs(crumb.path) } : {}),
                  })),
                }
              : {}),
            ...(deepestTaxonomy?.path
              ? {
                  isPartOf: {
                    "@type": "CollectionPage",
                    name: deepestTaxonomy.name,
                    url: abs(deepestTaxonomy.path),
                  },
                }
              : {}),
            ...((resource as any).skillLevel && (resource as any).skillLevel !== "unknown"
              ? { educationalLevel: (resource as any).skillLevel }
              : {}),
            ...(entityTypeByFormat[format] === "SoftwareApplication"
              ? { applicationCategory: "MultimediaApplication" }
              : {}),
            ...(image ? { image } : {}),
          };
          m.structuredData = [
            webPageSchema({
              name: resource.title,
              description: m.description,
              path,
              mainEntity: resourceEntity,
            }),
            breadcrumbSchema(crumbs),
          ];
          // BUG-007: fetch related resources so the SSR body links out to other
          // resources (rendered as raw <a href="/resource/<id>"> links for
          // non-JS crawlers). Mirrors GET /api/resources/:id/related.
          let relatedLinks: { id: number; title: string; description?: string }[] =
            [];
          // The same /related payload the page would otherwise fetch after
          // boot; undefined when it could not be built (the client fetches).
          let relatedBoot: unknown;
          try {
            const related = await loadRelatedResources(resourceRepo, resource as any, 5);
            relatedBoot = related;
            const seen = new Set<number>();
            for (const bucket of [
              related.similar,
              related.prerequisites,
              related.nextSteps,
            ]) {
              for (const item of bucket) {
                const r = item.resource as any;
                if (r?.id != null && !seen.has(r.id)) {
                  seen.add(r.id);
                  relatedLinks.push({
                    id: r.id,
                    title: r.title,
                    description: r.description,
                  });
                }
              }
            }
          } catch (error) {
            tolerateLookupFailure(error);
          }
          const bodyHtml = renderResourceContent({
            heading: resource.title,
            description: resource.description || m.description,
            crumbs,
            url: resource.url,
            provider:
              RESOURCE_PROVIDER_LABELS[
                (resource as any).provider as keyof typeof RESOURCE_PROVIDER_LABELS
              ] ?? "Not yet classified",
            format:
              RESOURCE_FORMAT_LABELS[
                format as keyof typeof RESOURCE_FORMAT_LABELS
              ] ?? "Not yet classified",
            skillLevel:
              RESOURCE_SKILL_LEVEL_LABELS[
                (resource as any).skillLevel as keyof typeof RESOURCE_SKILL_LEVEL_LABELS
              ] ?? "Not yet classified",
            tags: tags.map((tag) => tag.name),
            related: relatedLinks,
          }) + renderResourceBoot({
            resource: stripInternalResourceFields(resource as any),
            related: relatedBoot,
          });
          return { meta: m, found: true, bodyHtml };
        }
      } catch (error) {
        tolerateLookupFailure(error);
        return { meta: defaultMeta(path), found: true };
      }
    }
    const meta = notFoundMeta(path);
    if (goneSeo) {
      meta.title = `${goneSeo.title} — ${SITE_NAME}`;
      meta.description = goneSeo.lead;
    }
    return { meta, found: false, gone, goneBodyHtml };
  }

  // /journey/:id — found only if the journey exists.
  const jMatch = path.match(/^\/journey\/([^\/]+)$/);
  if (jMatch) {
    const raw = safeDecode(jMatch[1]);
    // BUG-033 (audit 2): same strict all-digits rule as /resource/:id — a
    // "+7"-style id must never render a 200 duplicate of /journey/7.
    const idNum = parseRouteId(raw);
    if (idNum !== null) {
      try {
        const journey = await storage.getLearningJourney(idNum);
        // Only published journeys are public/indexable (this mirrors the
        // sitemap, which lists published journeys only). A draft/archived
        // journey resolves to a soft-404 + noindex, no canonical.
        if (journey && journey.status === "published") {
          const m = defaultMeta(path);
          // BUG-035 (run27): ONE title template for every journey. The old
          // "— Learning Journey —" boilerplate survived the SERP clamp only
          // for short names (2 of 5 journeys), so the emitted template
          // differed per record. Emit "<Name> — Awesome Video" for all.
          m.title = `${journey.title} — ${SITE_NAME}`;
          m.description = journeySeoDescription(journey.title, journey.description);
          m.image = ogImage(path);
          m.type = "website"; // R5-052: listing/detail pages are not articles
          const steps = await storage.listJourneySteps(journey.id);
          const logicalStepMap = new Map<number, {
            stepNumber: number;
            title: string;
            description?: string;
            isOptional: boolean;
            hasUnavailableResources: boolean;
            resources: { id: number; title: string; description?: string | null }[];
          }>();
          for (const step of [...steps].sort(
            (a: any, b: any) => a.stepNumber - b.stepNumber || a.id - b.id,
          ) as any[]) {
            let group = logicalStepMap.get(step.stepNumber);
            if (!group) {
              group = {
                stepNumber: step.stepNumber,
                title: step.title,
                description: step.description || undefined,
                isOptional: true,
                hasUnavailableResources: false,
                resources: [],
              };
              logicalStepMap.set(step.stepNumber, group);
            }
            group.isOptional = group.isOptional && Boolean(step.isOptional);
            // The notice stays out of the step description, mirroring the
            // client card, so crawler and hydrated syllabus text stay identical.
            if (step.resource) group.resources.push(step.resource);
            else if (step.resourceId != null) group.hasUnavailableResources = true;
          }
          const logicalSteps = [...logicalStepMap.values()];
          const duration = courseDuration(journey.estimatedDuration);
          m.structuredData = [
            webPageSchema({
              name: journey.title,
              description: m.description,
              path,
              mainEntity: {
                "@type": "Course",
                name: journey.title,
                ...(journey.description
                  ? { description: String(journey.description).slice(0, 500) }
                  : {}),
                provider: orgSchema(),
                ...(journey.difficulty && journey.difficulty !== "unknown"
                  ? { educationalLevel: journey.difficulty }
                  : {}),
                ...(journey.category
                  ? { about: { "@type": "Thing", name: journey.category } }
                  : {}),
                isAccessibleForFree: true,
                ...(duration ? { timeRequired: duration } : {}),
                ...(logicalSteps.length
                  ? {
                      syllabusSections: logicalSteps.map((step: any) => ({
                        "@type": "Syllabus",
                        name: step.title,
                        ...(step.description ? { description: step.description } : {}),
                      })),
                    }
                  : {}),
              },
            }),
            breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Learning Journeys", path: "/journeys" },
              { name: journey.title },
            ]),
          ];
          const bodyHtml = renderJourneyContent({
            heading: journey.title,
            description: journey.description || m.description,
            difficulty: journey.difficulty,
            estimatedDuration: journey.estimatedDuration,
            category: journey.category,
            crumbs: [
              { name: "Home", path: "/" },
              { name: "Learning Journeys", path: "/journeys" },
              { name: journey.title },
            ],
            steps: logicalSteps,
          });
          return { meta: m, found: true, bodyHtml };
        }
      } catch (error) {
        tolerateLookupFailure(error);
        return { meta: defaultMeta(path), found: true };
      }
    }
    return { meta: notFoundMeta(path), found: false };
  }

  // Anything else is an unknown route → soft 404.
   return { meta: notFoundMeta(path), found: false };
}
const META_BLOCK_MARKER = "<!--OG_META_INJECTED-->";

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Render JSON-LD as one <script> per schema object. `<` is escaped to its
// unicode form so a value containing "</script>" can never break out of the
// script element (the standard safe-embedding technique for JSON in <script>).
function renderJsonLd(data: unknown): string {
  const arr = Array.isArray(data) ? data : [data];
  return arr
    .filter(Boolean)
    .map((d) => {
      const json = JSON.stringify(d).replace(/</g, "\\u003c");
      return `\n    <script type="application/ld+json">${json}</script>`;
    })
    .join("");
}

// BUG-014: stamp the per-request CSP nonce onto every INLINE <script> and
// <style> in the flushed HTML so they satisfy `script-src 'nonce-<value>'` /
// `style-src 'nonce-<value>'` without the old blanket 'unsafe-inline'. This one
// pass covers three sources of inline code:
//   1. the static client/index.html boot scripts (theme, dev-overlay, fonts),
//   2. the JSON-LD <script type="application/ld+json"> blocks buildMetaTags emits,
//   3. the SSR shell <style> injected via <!--app-html-->.
// Only inline tags are touched: a <script> carrying a `src=` is external and is
// already authorized by 'self' / the explicit host allowlist, so it is skipped
// (and left unmodified). Tags that already declare a nonce are left as-is. The
// nonce value is the base64 string minted in server/index.ts; it is emitted
// verbatim inside a double-quoted attribute, so no escaping beyond the `"`-free
// base64 alphabet is required.
function stampNonce(html: string, nonce: string): string {
  if (!nonce) return html;
  // Inline <script ...> (no src=, no existing nonce=). The negative lookahead on
  // the opening-tag attributes rejects any tag that already has src= or nonce=.
  const withScripts = html.replace(
    /<script(?![^>]*\b(?:src|nonce)=)([^>]*)>/gi,
    `<script nonce="${nonce}"$1>`,
  );
  // Inline <style ...> (no existing nonce=). <style> never has a src, so the
  // only guard needed is against a pre-existing nonce.
  const withStyles = withScripts.replace(
    /<style(?![^>]*\bnonce=)([^>]*)>/gi,
    `<style nonce="${nonce}"$1>`,
  );
  return withStyles;
}

export function buildMetaTags(m: RouteMeta): string {
  // R4-025/026: clamp to SERP display budgets (title ≤60, description ≤160) at
  // the single emission choke point so EVERY route complies; the client
  // SEOHead clamps through the same shared functions (two-pass parity).
  const t = escapeHtml(clampSeoTitle(m.title));
  const d = escapeHtml(clampSeoDescription(m.description));
  const u = escapeHtml(m.url);
  const img = escapeHtml(m.image);
  const imgAlt = escapeHtml(m.imageAlt);
  const kw = escapeHtml(m.keywords || "");
  // Soft-404 pages must NOT self-canonicalize the invalid URL and must be
  // explicitly excluded from indexing. Real pages carry an EXPLICIT indexable
  // robots tag (R4-058) whose value mirrors the client SEOHead string exactly.
  const robotsTag = m.noindex
    ? `\n    <meta name="robots" content="noindex, ${m.follow ? "follow" : "nofollow"}" data-react-helmet="true" />`
    : `\n    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" data-react-helmet="true" />`;
  const omitCanonical = !(m.canonical ?? !m.noindex);
  const canonicalTag = omitCanonical
    ? ""
    : `\n    <link rel="canonical" href="${u}" data-react-helmet="true" />`;
  // R5-050: a noindex page may still carry an explicit og:url (the 404 head
  // points it at the site card); otherwise noindex pages omit og:url entirely.
  const ogUrlValue = m.noindex ? m.ogUrl && escapeHtml(m.ogUrl) : u;
  const ogUrlTag = ogUrlValue
    ? `\n    <meta property="og:url" content="${ogUrlValue}" data-react-helmet="true" />`
    : "";
  // Soft-404 pages ship no structured data — rich-result markup must only ever
  // describe a real, indexable page.
  const structuredDataTag =
    m.noindex || !m.structuredData ? "" : renderJsonLd(m.structuredData);
  // R5-022: every title/meta/link tag is stamped data-react-helmet="true" so
  // react-helmet adopts the SSR tags as its own on hydration — its first
  // client render then REPLACES them synchronously (remove-old + insert-new in
  // one task) instead of appending a duplicate set and reconciling later.
  // JSON-LD <script> blocks are deliberately NOT stamped: the client ships no
  // JSON-LD, and a stamped script would be garbage-collected by helmet.
  return `${META_BLOCK_MARKER}
    <title data-react-helmet="true">${t}</title>
    <meta name="description" content="${d}" data-react-helmet="true" />
    ${kw ? `<meta name="keywords" content="${kw}" data-react-helmet="true" />` : ""}${robotsTag}${canonicalTag}
    <meta property="og:type" content="${m.type}" data-react-helmet="true" />
    <meta property="og:site_name" content="${SITE_NAME}" data-react-helmet="true" />
    <meta property="og:locale" content="en_US" data-react-helmet="true" />${ogUrlTag}
    <meta property="og:title" content="${t}" data-react-helmet="true" />
    <meta property="og:description" content="${d}" data-react-helmet="true" />
    <meta property="og:image" content="${img}" data-react-helmet="true" />
    <meta property="og:image:secure_url" content="${img}" data-react-helmet="true" />
    <meta property="og:image:type" content="image/png" data-react-helmet="true" />
    <meta property="og:image:width" content="1200" data-react-helmet="true" />
    <meta property="og:image:height" content="630" data-react-helmet="true" />
    <meta property="og:image:alt" content="${imgAlt}" data-react-helmet="true" />
    <meta name="twitter:card" content="summary_large_image" data-react-helmet="true" />
    <meta name="twitter:site" content="@awesome_video" data-react-helmet="true" />
    <meta name="twitter:title" content="${t}" data-react-helmet="true" />
    <meta name="twitter:description" content="${d}" data-react-helmet="true" />
    <meta name="twitter:image" content="${img}" data-react-helmet="true" />
    <meta name="twitter:image:alt" content="${imgAlt}" data-react-helmet="true" />
    <meta name="theme-color" content="#ff3d52" data-react-helmet="true" />
    <meta name="msapplication-TileColor" content="#ff3d52" data-react-helmet="true" />
    <meta name="application-name" content="${SITE_NAME}" data-react-helmet="true" />
    <meta name="apple-mobile-web-app-title" content="${SITE_NAME}" data-react-helmet="true" />${structuredDataTag}`;
}

// Strip any existing <title>, og:*, twitter:*, name="description"/keywords, canonical
// from the HTML <head>, then inject the new block immediately after <head>.
function rewriteHead(html: string, meta: RouteMeta): string {
  // Remove existing title, description, keywords, canonical, og:*, twitter:* meta
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name=["']description["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']keywords["'][^>]*>/gi, "")
    .replace(/<link\s+rel=["']canonical["'][^>]*>/gi, "")
    .replace(/<meta\s+property=["']og:[^"']+["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']twitter:[^"']+["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']theme-color["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']msapplication-TileColor["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']application-name["'][^>]*>/gi, "")
    .replace(/<meta\s+name=["']apple-mobile-web-app-title["'][^>]*>/gi, "");

  // Inject right after <head ...>
  out = out.replace(/<head([^>]*)>/i, `<head$1>\n    ${buildMetaTags(meta)}`);
  return out;
}

/**
 * T007/R4-024: server-side resolution of the OG image card text from a route
 * path. The /og-image endpoints call this instead of trusting caller-supplied
 * ?title=/?category= text, so the card can never be made to render attacker
 * text for a real awesome.video URL. Returns null (→ brand default card) for
 * unknown routes and noindex pages.
 */
export async function resolveOgImageMeta(
  path: string,
): Promise<{ pageTitle: string; category?: string; kicker?: string } | null> {
  if (!path || path === "/") return { pageTitle: SITE_NAME };
  const r = await resolveRoute(path);
  if (!r.found || r.meta.noindex) return null;
  const pageTitle = r.meta.title.split(" — ")[0].trim() || SITE_NAME;
  let category: string | undefined;
  let kicker: string | undefined;
  if (path.startsWith("/category/")) category = kicker = "Category";
  else if (path.startsWith("/sub-subcategory/")) category = kicker = "Topic";
  else if (path.startsWith("/subcategory/")) category = kicker = "Subcategory";
  else if (path.startsWith("/resource/")) {
    category = "Resource";
    kicker = "Resource";
    // Run22 BUG-027: the kicker reflects the resource's REAL category
    // (server-resolved from the stored row — never caller-supplied text)
    // instead of the generic page-type label.
    const idNum = Number(path.split("/")[2]);
    if (Number.isInteger(idNum) && idNum > 0) {
      const resource = await storage.getResource(idNum);
      if (resource?.category) kicker = resource.category;
    }
  } else if (path.startsWith("/journey")) {
    category = kicker = "Learning Journeys";
  }
  return { pageTitle, category, kicker };
}

/**
 * SPA routes whose last segment is an id or slug, not a file name. A dot in it
 * ("/journey/1.5", "/category/foo.bar") must not turn the page into a
 * static-asset request: it still gets the resolver's 404 page with app chrome.
 */
export function isEntityRoutePath(urlPath: string): boolean {
  return /^\/(?:resource|journey|category|subcategory|sub-subcategory|tag)\/[^\/]+$/.test(urlPath);
}

// Express middleware that intercepts HTML responses and rewrites <head> with
// route-specific OG/Twitter/SEO tags. Mount BEFORE any HTML-serving middleware
// (vite dev middlewares or static index.html fallback).
export function ogInjectionMiddleware() {
  return async function ogInject(req: Request, res: Response, next: NextFunction) {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const urlPath = (req.originalUrl || req.url).split("?")[0];

    // Reject malformed percent-encoding before anything else. Vite's dev
    // transform middleware (in server/vite.ts, which we cannot edit) calls
    // decodeURI() on the raw path and throws a URIError on malformed input;
    // because this middleware is async, that downstream throw becomes an
    // unhandledRejection that crashes the dev process. Guarding here — ahead of
    // the API/asset skip block — keeps EVERY malformed GET/HEAD path (page,
    // asset, or API-shaped) away from the crashing decoder, and answers the SEO
    // contract (404 + noindex, no canonical) for malformed page URLs.
    try {
      decodeURI(urlPath);
    } catch {
      const m = notFoundMeta(urlPath);
      res
        .status(404)
        .set("Content-Type", "text/html; charset=utf-8")
        .end(
          `<!doctype html><html lang="en"><head><meta charset="utf-8">\n    ${buildMetaTags(m)}</head><body></body></html>`,
        );
      return;
    }

    // R4-028: /index.html is the same document as / — canonicalize before the
    // extension-based asset skip would let it fall through as a "file".
    if (urlPath === "/index.html" || urlPath === "/index.htm") {
      return res.redirect(301, "/");
    }

    // Skip API + Vite internals + static assets (have a file extension)
    if (
      urlPath.startsWith("/api") ||
      urlPath.startsWith("/@") ||
      urlPath.startsWith("/src/") ||
      urlPath.startsWith("/node_modules") ||
      (/\.[a-z0-9]+$/i.test(urlPath) && !/^\/(?:tag|tags|categories|search)\//.test(urlPath) && !isEntityRoutePath(urlPath))
    ) {
      return next();
    }

    const originalUrl = req.originalUrl || req.url;
    const rawQuery = originalUrl.slice(urlPath.length + 1);
    const withQuery = (target: string, query = rawQuery) => target + (query ? `?${query}` : "");
    // Fold page-one cleanup into listing redirects, preserving other filters.
    const listingParams = new URLSearchParams(rawQuery);
    const firstPage = listingParams.get("page") === "1";
    if (firstPage) listingParams.delete("page");
    const listingQuery = firstPage ? listingParams.toString() : rawQuery;
    const trimmedPath = urlPath.replace(/\/+$/, "");
    const pluralResource = /^\/resources\/(\d+)$/i.exec(trimmedPath);
    if (pluralResource) {
      return res.redirect(301, withQuery(`/resource/${plainInteger(pluralResource[1])}`));
    }

    // R4-009 + R4-062: canonicalize URL-shape variants that render the same
    // page — trailing slashes ("/about/") and letter-case drift ("/About",
    // "/Category/Encoding-Codecs") 301 to the canonical lowercase, no-slash
    // form. Case redirects only fire when the lowercased path actually
    // resolves, so genuinely unknown mixed-case URLs still soft-404.
    // Resolve decoded taxonomy identity BEFORE generic case handling. Escape
    // bytes are not slug letters; %2D and %2d both redirect to the tree path.
    const taxonomyVariant = trimmedPath.match(/^\/(categories|category|subcategory|sub-subcategory)\/([^/]+)$/i);
    if (taxonomyVariant) {
      try {
        const tree = await loadHomeNav();
        const level = taxonomyVariant[1].toLowerCase();
        const identity = safeDecode(taxonomyVariant[2]).toLowerCase();
        const findAtLevel = (slug: string) =>
          level === "category" || level === "categories" ? findCategory(tree, slug)
          : level === "subcategory" ? findSubcategory(tree, slug)
          : findSubSubcategory(tree, slug);
        const match = findBySlugOrTidied(
          identity,
          findAtLevel,
          (slug) => findAtLevel(slug) ?? findCategory(tree, slug)
            ?? findSubcategory(tree, slug) ?? findSubSubcategory(tree, slug),
        );
        if (match && urlPath !== match.path) {
          return res.redirect(301, withQuery(match.path, listingQuery));
        }
      } catch {
        // Preserve dependency fail-open behavior; never guess a canonical.
      }
      if (taxonomyVariant[1].toLowerCase() === "categories") {
        return res.redirect(301, withQuery(`/category/${encodeURIComponent(safeDecode(taxonomyVariant[2]))}`, listingQuery));
      }
    }
    // Normalize both tag spellings before a trailing-slash redirect can fire.
    const tagVariant = /^\/(tags?)\/([^/]+)$/i.exec(trimmedPath);
    if (tagVariant) {
      const canonical = normalizeTagPathSegment(tagVariant[2]);
      const target = canonical ? tagLandingPath(canonical) : `/tag/${encodeURIComponent(safeDecode(tagVariant[2]))}`;
      // The host decodes these before the app sees them: compare both spellings
      // as one, or /tag/lambda%40edge redirects to itself forever.
      const asHostSends = (path: string) => path.replace(/%(?:40|2C|24)/gi, decodeURIComponent);
      if (asHostSends(target) !== asHostSends(urlPath) && (canonical || tagVariant[1].toLowerCase() === "tags")) {
        return res.redirect(301, withQuery(target, listingQuery));
      }
    }
    // Tolerant redirects for URL shapes that circulate but were never routes.
    const aliasTarget = (path: string) => discoveryRedirect(path, path === "/search" ? rawQuery : listingQuery, { keepCampaign: true });
    // Nested /category/:cat/:sub and /category/:cat/:sub/:topic deep links 301
    // to the flat page of their last segment when it exists; unknown ones fall through
    // to the normal resolver and get the standard 404 treatment. Legacy
    // double-hyphen slugs are tidied the same way as the single-level block.
    // Any letter case and a trailing slash are accepted here, ahead of the
    // generic shape redirect, so every spelling takes one hop.
    const nestedSubMatch = trimmedPath.match(/^\/category\/[^\/]+(\/[^\/]+)?\/([^\/]+)$/i);
    if (nestedSubMatch) {
      const subSlug = safeDecode(nestedSubMatch[2]).toLowerCase();
      try {
        const found = findBySlugOrTidied(
          subSlug,
          (nestedSubMatch[1] ? findSubSubcategory : findSubcategory).bind(null, await loadHomeNav()),
        );
        if (found) {
          return res.redirect(301, aliasTarget(found.path));
        }
      } catch {
        // tree lookup failed — fall through to the resolver's fail-open path
      }
      logger.warn("[og-middleware] unresolvable nested category path:", urlPath);
    }
    {
      const trimmed =
        urlPath.length > 1 ? urlPath.replace(/\/+$/, "") || "/" : urlPath;
      let redirectTo: string | null = trimmed !== urlPath ? trimmed : null;
      if (/[A-Z]/.test(trimmed) && !trimmed.startsWith("/tag/") && !taxonomyVariant) {
        const lower = trimmed.toLowerCase();
        try {
          if ((await resolveRoute(lower)).found) redirectTo = lower;
        } catch {
          // resolution failed — fall through without a case redirect
        }
      }
      if (redirectTo) {
        // Open-redirect guard: a request path like "//evil.com/" would emit a
        // protocol-relative Location ("//evil.com") that browsers treat as an
        // external host. Collapse any leading slash/backslash run to a single
        // "/" so the Location header can only ever be same-origin.
        redirectTo = redirectTo.replace(/^[\/\\]+/, "/");
        return res.redirect(301, withQuery(redirectTo));
      }
    }

    const searchPath = /^\/search\/([^/]+)$/.exec(urlPath);
    if (searchPath) {
      const searchParams = new URLSearchParams(rawQuery);
      searchParams.set("q", safeDecode(searchPath[1]));
      return res.redirect(301, discoveryRedirect("/search", searchParams.toString(), { keepCampaign: true }));
    }
    if (urlPath === "/home") {
      return res.redirect(301, withQuery("/"));
    }
    if (urlPath === "/collections") {
      return res.redirect(301, withQuery("/bookmarks"));
    }
    // Slug tolerance for single-level /category/:slug where the slug actually
    // belongs to a subcategory or sub-subcategory — 301 to the canonical page
    // (mirrors the client-side tolerance in Category.tsx). Real category slugs
    // resolve normally below; unknown slugs fall through to the soft-404.
    const flatCatMatch = urlPath.match(/^\/category\/([^\/]+)$/);
    if (flatCatMatch) {
      const maybeSlug = safeDecode(flatCatMatch[1]);
      try {
        const tree = await loadHomeNav();
        const isCategory = (tree?.categories ?? []).some(
          (c: any) => c.slug === maybeSlug,
        );
        if (!isCategory) {
          if (findSubcategory(tree, maybeSlug)) {
            return res.redirect(301, aliasTarget(`/subcategory/${encodeURIComponent(maybeSlug)}`));
          }
          if (findSubSubcategory(tree, maybeSlug)) {
            return res.redirect(301, aliasTarget(`/sub-subcategory/${encodeURIComponent(maybeSlug)}`));
          }
        }
      } catch {
        // tree lookup failed — fall through to the resolver's fail-open path
      }
    }
    // BUG-028 (audit 2): the same cross-level tolerance for the OTHER two
    // taxonomy prefixes. /subcategory/ffmpeg (a shape the site itself linked
    // historically) is really a sub-subcategory → 301 to the canonical level
    // instead of hard-404ing; slugs that exist at no level still fall through
    // to the resolver's 404.
    const flatSubMatch = urlPath.match(/^\/subcategory\/([^\/]+)$/);
    if (flatSubMatch) {
      const maybeSlug = safeDecode(flatSubMatch[1]);
      try {
        const tree = await loadHomeNav();
        if (!findSubcategory(tree, maybeSlug)) {
          if (findSubSubcategory(tree, maybeSlug)) {
            return res.redirect(
              301,
              aliasTarget(`/sub-subcategory/${encodeURIComponent(maybeSlug)}`),
            );
          }
          if ((tree?.categories ?? []).some((c: any) => c.slug === maybeSlug)) {
            return res.redirect(
              301,
              aliasTarget(`/category/${encodeURIComponent(maybeSlug)}`),
            );
          }
        }
      } catch {
        // tree lookup failed — fall through to the resolver's fail-open path
      }
    }
    const flatSubSubMatch = urlPath.match(/^\/sub-subcategory\/([^\/]+)$/);
    if (flatSubSubMatch) {
      const maybeSlug = safeDecode(flatSubSubMatch[1]);
      try {
        const tree = await loadHomeNav();
        if (!findSubSubcategory(tree, maybeSlug)) {
          if (findSubcategory(tree, maybeSlug)) {
            return res.redirect(
              301,
              aliasTarget(`/subcategory/${encodeURIComponent(maybeSlug)}`),
            );
          }
          if ((tree?.categories ?? []).some((c: any) => c.slug === maybeSlug)) {
            return res.redirect(
              301,
              aliasTarget(`/category/${encodeURIComponent(maybeSlug)}`),
            );
          }
        }
      } catch {
        // tree lookup failed — fall through to the resolver's fail-open path
      }
    }
    // /?q=term was silently rendering the homepage; 301 it to the real search
    // results page so search is a first-class, linkable route (VG-4).
    if (urlPath === "/") {
      const rawUrl = req.originalUrl || req.url;
      const queryStart = rawUrl.indexOf("?");
      if (queryStart !== -1) {
        const target = legacyHomeSearchRedirect(rawUrl.slice(queryStart + 1));
        if (target) return res.redirect(301, target);
      }
    }
    // Fixed-target redirects drop the visitor's query but keep campaign tags.
    const withCampaign = (to: string) => {
      const tags = new URLSearchParams();
      new URLSearchParams(rawQuery).forEach((value, key) => { if (key.startsWith("utm_")) tags.append(key, value); });
      const query = tags.toString();
      return query ? `${to}${to.includes("?") ? "&" : "?"}${query}` : to;
    };
    // /recommendations is now a real page (see staticRoutes) — no redirect.
    // /settings is now a real hub page (see staticRoutes) — no redirect.
    if (/^\/journey\/?$/.test(urlPath)) {
      // Bare /journey (no id) — canonical listing is /journeys. Exact-match so
      // this never hijacks the /journey/:id detail route.
      return res.redirect(301, withCampaign("/journeys"));
    }
    // R5-051: ONE bare-prefix policy — taxonomy prefixes without a slug 301
    // to the category index (/categories), not home or a 404. /tag is included
    // because the client treats the bare path as a known route.
    if (
      urlPath === "/category" ||
      urlPath === "/subcategory" ||
      urlPath === "/sub-subcategory" ||
      urlPath === "/tag"
    ) {
      return res.redirect(301, withCampaign("/categories"));
    }
    // R5-042: submissions moved into the profile — keep the legacy URL alive.
    // The auth gate in server/index.ts then 302s anonymous visitors to
    // /sign-in?redirect_url=… exactly like a direct /profile visit.
    if (urlPath === "/submissions") {
      return res.redirect(301, withCampaign("/profile?tab=submissions"));
    }
    if (urlPath === "/favorites") {
      // Run17 BUG-055: favorites and bookmarks are different collections — the
      // old 301 → /bookmarks sent users to the wrong list. Canonical home for
      // favorites is the profile Favorites tab (client route mirrors this).
      return res.redirect(301, withCampaign("/profile?tab=favorites"));
    }
    if (urlPath === "/account") {
      // /account was never a route; canonical is the profile page (BUG-016).
      return res.redirect(301, withCampaign("/profile"));
    }
    // Task #307: the legacy auth pages 301 to the Clerk-backed routes. A
    // validated relative ?next= return path is carried over as Clerk's
    // ?redirect_url= so old links keep returning users to their page.
    const legacyAuthTarget = (to: "/sign-in" | "/sign-up") => {
      const next = new URL(req.originalUrl, "http://x").searchParams.get("next");
      const safeNext = next && /^\/(?![/\\])/.test(next) ? next : null;
      return withCampaign(safeNext ? `${to}?${new URLSearchParams({ redirect_url: safeNext })}` : to);
    };
    // BUG-009 / R3-08: /auth/* and /signup were never routes either; every
    // alias shares the same ?next= carry-over (mirrors client LegacyAuthRedirect).
    const legacyAuthAliases: Record<string, "/sign-in" | "/sign-up"> = {
      "/login": "/sign-in",
      "/forgot-password": "/sign-in",
      "/reset-password": "/sign-in",
      "/auth/login": "/sign-in",
      "/register": "/sign-up",
      "/auth/register": "/sign-up",
      "/signup": "/sign-up",
    };
    const legacyAuthTo = legacyAuthAliases[urlPath];
    if (legacyAuthTo) {
      return res.redirect(301, legacyAuthTarget(legacyAuthTo));
    }
    // Run3 audit R3-09: more circulating URL shapes that were never
    // routes — 301 them to their canonical pages instead of soft-404ing.
    if (urlPath === "/explore" || /^\/resource\/?$/.test(urlPath)) {
      // /explore and bare /resource (often seen with ?q=term) — canonical is
      // the search page; carry the query through. Exact-match so this never
      // hijacks the /resource/:id detail route.
      return res.redirect(
        301,
        aliasTarget("/search"),
      );
    }
    // Run22 BUG-007: non-canonical /resource/:id shapes — leading zeros
    // ("/resource/0185020") and encoded whitespace ("/resource/185020%20",
    // "%09") — previously rendered the SAME page as the canonical URL and
    // self-canonicalized the invalid variant (duplicate-content trap). 301
    // any segment that normalizes to a different plain integer; segments
    // that are not numeric at all still fall through to the soft-404 path.
    // BUG-033 (audit 2): a leading "+" ("/resource/+184847") is the same
    // class — Number("+184847") parses, so that shape alone served a 200
    // duplicate while every sibling variant 301'd. The normalizer regex now
    // admits an optional "+" (plainInteger strips it), and /journey/:id gets the
    // identical treatment (same duplicate-content class of route).
    {
      const idPathMatch = urlPath.match(/^\/(resource|journey)\/([^\/]+)$/);
      if (idPathMatch) {
        const prefix = idPathMatch[1];
        const rawSeg = idPathMatch[2];
        const cleaned = safeDecode(rawSeg).trim();
        if (/^\+?\d+$/.test(cleaned)) {
          const normalized = plainInteger(cleaned);
          if (rawSeg !== normalized) {
            const qs2 = (req.originalUrl || req.url).split("?")[1];
            return res.redirect(
              301,
              `/${prefix}/${normalized}${qs2 ? `?${qs2}` : ""}`,
            );
          }
        }
      }
    }
    // BUG-008: the no-hyphen /subsubcategory/:slug 301s to the canonical
    // /sub-subcategory/:slug (a circulating URL shape that was never a route).
    const noHyphenSubSub = urlPath.match(/^\/subsubcategory\/([^\/]+)$/);
    if (noHyphenSubSub) {
      return res.redirect(
        301,
        aliasTarget(`/sub-subcategory/${encodeURIComponent(safeDecode(noHyphenSubSub[1]))}`),
      );
    }

    // BUG-003 (run19): legacy per-import duplicate slugs (`hls-sc2241`,
    // `ffmpeg-sc2226`, …) were consolidated into their canonical bare slugs.
    // 301 any suffixed URL whose node no longer exists to the bare slug —
    // but only when the bare-slug node is real, so unknown suffixed slugs
    // still fall through to the soft-404.
    const scSuffixSubSub = urlPath.match(/^\/sub-subcategory\/([^\/]+)$/);
    if (scSuffixSubSub) {
      const rawSlug = safeDecode(scSuffixSubSub[1]);
      const bare = rawSlug.match(/^(.+)-sc\d+$/);
      if (bare) {
        try {
          const tree = await loadHomeNav();
          if (!findSubSubcategory(tree, rawSlug) && findSubSubcategory(tree, bare[1])) {
            return res.redirect(301, aliasTarget(`/sub-subcategory/${encodeURIComponent(bare[1])}`));
          }
        } catch {
          // tree lookup failed — fall through to the resolver's fail-open path
        }
      }
    }

    // BUG-027 (audit 2): honest ?page= handling on indexable listing
    // prefixes. An explicit ?page=1 duplicates the param-less canonical → 301
    // (other params preserved); anything the SHARED strict rule
    // (shared/page-param.ts parseUrlPageStrict — the exact verdict the
    // hydrated client renders as the same 404 page) doesn't
    // accept as a canonical page spelling (0, -1, abc, 2.5, 1e3, 007 …) is a
    // page-1 render with a notice on every listing, /tag included.
    // Out-of-range pages clamp onto the last page inside the resolver, which
    // knows totalPages.
    // /search keeps the client's clamp behaviour on purpose (noindex, lenient
    // parsePageNumber on both passes), and every other route ignores ?page.
    let pageParamStripped: string | null = null;
    if (/^\/(?:category|subcategory|sub-subcategory|tag)\/[^\/]+$/.test(urlPath)) {
      if (firstPage) return res.redirect(301, withQuery(urlPath, listingQuery));
      const params = listingParams;
      const rawPage = params.get("page");
      if (rawPage !== null) {
        if (parseUrlPageStrict(rawPage).kind !== "page") {
          // Not a canonical page spelling, so serve page 1 (canonical
          // carries no ?page) like the client, which shows a page-adjusted
          // notice. Applies to /tag too, same as the taxonomy listings.
          params.delete("page");
          const rest = params.toString();
          pageParamStripped = `${urlPath}${rest ? `?${rest}` : ""}`;
        }
      }
    }

    let meta: RouteMeta;
    let notFound = false;
    let gone = false;
    let goneBodyHtml: string | undefined;
    // Task 592 V20: set when route resolution hit a bounded dependency failure
    // for a non-navigation HTML client — the SPA shell is still served (with
    // HTTP 503 + Retry-After) so the client can render its own error card.
    let dependencyUnavailable = false;
    let bodyHtml: string | undefined;
    // Route-chunk hints for pages main.tsx renders only once their chunk is in.
    let headPreload: { href: string; tag: string }[] =
      urlPath === "/sign-in" || urlPath === "/sign-up" ? CLERK_AUTH_PAGE_PRELOADS : [];
    const routeResolutionAbort = new AbortController();
    const abortRouteResolution = () => routeResolutionAbort.abort();
    req.once("aborted", abortRouteResolution);
    res.once("close", abortRouteResolution);
    try {
      // Pass the full URL (with ?page=/?q=) so the resolver can paginate and
      // render search results; resolveRoute keys its cache on path + page.
      const resolution = resolveRouteWithSaturationRetry(
        pageParamStripped ?? (req.originalUrl || req.url),
        urlPath,
        routeResolutionAbort.signal,
      );
      // The homepage shares one response deadline with the SSR step: its nav
      // lookup can wait a full cold connect, which would hold the request past
      // the hosting limit before the SPA fallback is reached.
      const resolved = urlPath === "/" ? await withinHomeDeadline(res, resolution) : await resolution;
      if (resolved === HOME_DEADLINE_PASSED) {
        logger.warn("[og-middleware] homepage metadata not ready by the response deadline; serving the default shell");
        res.locals.shed = true;
        res.locals.shedReason = "deadline";
        // defaultMeta("/") is the real homepage title, description and
        // canonical, so a crawler that arrives on a cold instance still
        // indexes the homepage instead of reading a noindex shell.
        meta = defaultMeta(urlPath);
        notFound = false;
      } else if (resolved.redirectTo) {
        const qs = (req.originalUrl || req.url).split("?")[1];
        res.setHeader("Cache-Control", UNCACHED_CATALOG_CACHE_CONTROL);
        return res.redirect(301, resolved.redirectTo + (qs ? `?${qs}` : ""));
      } else {
        meta = resolved.meta;
        notFound = !resolved.found;
        gone = resolved.gone === true;
        goneBodyHtml = resolved.goneBodyHtml;
        bodyHtml = resolved.bodyHtml;
        if (resolved.found && bodyHtml && /^\/resource\/\d+$/.test(urlPath)) {
          headPreload = await routeChunkPreloadTags(RESOURCE_DETAIL_MANIFEST_KEY);
        } else if (resolved.found && bodyHtml && /^\/(category|subcategory|sub-subcategory)\//.test(urlPath)) {
          const route = urlPath.startsWith("/category/") ? "Category" : urlPath.startsWith("/subcategory/") ? "Subcategory" : "SubSubcategory";
          headPreload = await routeChunkPreloadTags(`src/pages/${route}.tsx`);
        }
      }
    } catch (e) {
      if (req.aborted || res.destroyed) return;
      if (isBoundedDependencyFailure(e)) {
        if (e instanceof ServiceUnavailableError) res.locals.shed = true;
        res.locals.shedReason = shedReason(e);
        logger.warn(
          "[og-middleware] bounded dependency failure for",
          urlPath,
          String((e as any)?.message ?? e),
        );
        // Task 592 V20: an HTML client used to get a raw JSON body here, so
        // a visitor saw `{"message":…}` instead of the app's catalog error
        // card + Retry. HTML clients now get the SPA shell: a real browser
        // navigation with 200 (#336), anything else with 503 + Retry-After
        // (crawlers treat 5xx as transient and ignore the body). Non-HTML
        // clients — including the cheap cache-admission rejection probed by
        // the resilience gate — keep the generic JSON 503.
        if (!String(req.headers.accept ?? "").includes("text/html")) {
          return res
            .status(503)
            .set("Retry-After", "1")
            .json({ message: "Service is temporarily unavailable" });
        }
        meta = defaultMeta(urlPath);
        notFound = false;
        if (isBrowserNavigation(req)) {
          // A real visitor is never answered with a 5xx for our own capacity
          // limit: the shell boots the SPA, which fetches its own data. The
          // degraded shell carries a generic title and no prerender, so it is
          // noindex and (like every buffered document) no-store. Flagging it
          // shed keeps it visible: index.ts logs a "shed" line with the
          // client class and reason even though the status is no longer 5xx.
          res.locals.shed = true;
          meta.noindex = true;
        } else {
          dependencyUnavailable = true;
        }
      } else {
        logger.warn("[og-middleware] meta lookup failed for", urlPath, e);
        // Fail open: never demote a real page to 404 on a transient lookup error.
        meta = defaultMeta(urlPath);
        notFound = false;
      }
    } finally {
      req.off("aborted", abortRouteResolution);
      res.off("close", abortRouteResolution);
    }

    if (notFound && goneBodyHtml) {
      bodyHtml = goneBodyHtml;
    } else if (notFound) {
      bodyHtml = renderStaticPageContent({
        heading: missingPageSeo.heading,
        description: missingPageSeo.lead,
        links: [...missingLinks(urlPath), { path: "/categories", label: "Browse all categories" }],
      });
    }


    // Wrap res.end / res.write to capture HTML and rewrite it.
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    const chunks: Buffer[] = [];
    let isHtml: boolean | null = null;

    function checkHtml() {
      if (isHtml !== null) return isHtml;
      const ct = String(res.getHeader("content-type") || "");
      isHtml = ct.includes("text/html");
      return isHtml;
    }

    res.write = function (chunk: any, ...args: any[]): boolean {
      if (chunk && checkHtml()) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        return true;
      }
      return (origWrite as any)(chunk, ...args);
    } as any;

    res.end = function (chunk?: any, ...args: any[]): any {
      if (chunk && checkHtml()) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      // Soft-404: the downstream SPA handler (vite dev catch-all / static
      // sendFile) hard-codes status 200. Because this middleware buffers the
      // HTML and only flushes via origEnd below, headers are NOT yet sent here —
      // so overriding the status now makes the 404 stick. Done in og-middleware
      // (which already runs before the SPA fallback and owns the HTML rewrite)
      // rather than in the framework-managed server/vite.ts.
      if (notFound && checkHtml() && !res.headersSent) {
        res.statusCode = gone ? 410 : 404;
      }
      if (dependencyUnavailable && checkHtml() && !res.headersSent) {
        res.statusCode = 503;
        res.setHeader("Retry-After", "1");
      }
      if (checkHtml() && chunks.length) {
        try {
          let html = Buffer.concat(chunks).toString("utf-8");
          // Only rewrite if it looks like a full HTML document
          if (/<head[\s>]/i.test(html)) {
            html = rewriteHead(html, meta!);
          }
          // Task #80: inject prerendered semantic content into the SPA shell so
          // non-JS crawlers (GPTBot, ClaudeBot, Googlebot's
          // pre-render) see real headings, summaries, and internal links.
          // Noindex routes (utility pages, soft-404s) are included on purpose:
          // noindex governs indexing, not readability, and bodyHtml is only ever
          // assigned to routes that deliberately opt in. main.tsx calls
          // createRoot().render() on boot, which REPLACES this content — we
          // never set __INITIAL_DATA__, so there is no hydration step (and no
          // mismatch). The function form of replace() avoids `$`
          // special-sequence interpretation in titles/descriptions.
          if (bodyHtml && html.includes("<!--app-html-->")) {
            html = html.replace("<!--app-html-->", () => bodyHtml!);
          }
          // A resource page paints its held server markup in a metric-matched
          // fallback face, so the font preloads only compete with the
          // render-blocking stylesheets for the first paint (measured: first
          // paint 300 ms later on a throttled phone). The faces still load
          // when the text uses them.
          if (bodyHtml && /^\/resource\/\d+$/.test(urlPath)) {
            html = html.replace(/<link rel="preload" href="\/fonts\/[^>]*>\s*/g, "");
          }
          const hints = headPreload
            .filter(({ href }) => !html.includes(`href="${href}"`))
            .map(({ tag }) => tag)
            .join("");
          if (hints && html.includes("</head>")) {
            html = html.replace("</head>", () => `${hints}</head>`);
          }
          // BUG-014: stamp the per-request CSP nonce onto every inline
          // <script>/<style> now that the head rewrite and SSR body injection
          // are both applied. res.locals.cspNonce is set by the security-header
          // middleware in server/index.ts (always, even in dev); when it is
          // absent (should not happen) stampNonce is a no-op and the HTML is
          // returned unchanged.
          const cspNonce = String((res.locals as any)?.cspNonce || "");
          if (cspNonce) {
            html = stampNonce(html, cspNonce);
          }
          const buf = Buffer.from(html, "utf-8");
          res.setHeader("content-length", buf.length);
          // July 2026 audit BUG-003 (run8): this HTML embeds a per-request CSP
          // nonce, so it must never be cached-and-revalidated — a 304 would pair
          // a stale-nonce body with a fresh-nonce CSP header and block every
          // inline script. Strip sendFile's template-based validators and mark
          // the document no-store (headers are not yet sent here; hashed
          // /assets/* bypass this buffer and keep long-lived caching).
          res.removeHeader("etag");
          res.removeHeader("last-modified");
          res.setHeader("Cache-Control", "no-store");
          return (origEnd as any)(buf, ...args);
        } catch (e) {
          logger.warn("[og-middleware] rewrite failed", e);
          // The security middleware has already issued a nonce-based CSP.
          // Even when metadata rewriting fails, return a body whose inline
          // boot scripts/styles carry that request's nonce rather than an
          // otherwise healthy SPA that cannot execute its own bootstrap.
          const fallback = Buffer.concat(chunks).toString("utf-8");
          const cspNonce = String((res.locals as any)?.cspNonce || "");
          const stamped = cspNonce ? stampNonce(fallback, cspNonce) : fallback;
          const buf = Buffer.from(stamped, "utf-8");
          res.setHeader("content-length", buf.length);
          res.removeHeader("etag");
          res.removeHeader("last-modified");
          res.setHeader("Cache-Control", "no-store");
          return (origEnd as any)(buf, ...args);
        }
      }
      // Task #327: HEAD responses for HTML documents carry no body chunks, so
      // they skip the buffered-rewrite branch above — and used to leak
      // sendFile's template validators (ETag/Last-Modified) plus a cacheable
      // default Cache-Control, contradicting the GET contract. Nonce'd HTML is
      // no-store on every method.
      if (req.method === "HEAD" && checkHtml()) {
        res.removeHeader("etag");
        res.removeHeader("last-modified");
        res.setHeader("Cache-Control", "no-store");
      }
      return (origEnd as any)(chunk, ...args);
    } as any;

    next();
  };
}
