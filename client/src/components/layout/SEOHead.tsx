import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet";
import { announcePageTitle } from "@/lib/page-title";
import { AwesomeList } from "@/types/awesome-list";
import {
  clampSeoTitle,
  clampSeoDescription,
  ogImagePath,
  siteTagline,
} from "@shared/seo-head";

interface SEOHeadProps {
  title?: string;
  description?: string;
  url?: string;
  /**
   * BUG-012 (audit 2): 1-based page number for paginated listing routes. When
   * ≥ 2 (and no explicit `url` override), the canonical + og:url append
   * ?page=N so page 2+ self-canonicalizes exactly like the server's
   * og-middleware pass (two-pass parity). Page 1 stays the clean base URL.
   */
  pageParam?: number;
  image?: string;
  awesomeList?: AwesomeList;
  category?: string;
  resourceCount?: number;
  type?: "website" | "article";
  /**
   * Exclude the page from indexing. Canonical links are omitted by default so
   * error/not-found branches match the server's soft-404 contract.
   */
  noindex?: boolean;
  /** Emit a self-canonical independently of indexing, e.g. valid low-count tags. */
  canonical?: boolean;
  /** Keep links crawlable on an intentionally unindexed public page. */
  follow?: boolean;
  /**
   * R5-050: explicit og:url emitted EVEN when noindex is set. Used by the 404
   * head so dead-link shares still carry a share target (the site card) while
   * the invalid URL gets no self-canonical. Mirrors RouteMeta.ogUrl on the
   * server.
   */
  ogUrl?: string;
  /**
   * Marks a head rendered while the page's data is still loading. It follows
   * the loading-fallback rules (never replaces the server head on first paint)
   * even when the title already names the page.
   */
  loading?: boolean;
}

// R5-022: on the very first client render the SSR head (stamped
// data-react-helmet by og-middleware) is ALREADY correct for the route — a
// transient loading-fallback head would only regress the title to
// "Loading … — Awesome Video" / bare "Awesome Video" inside Google's render
// window. Suppress fallback heads until the first REAL head has committed;
// after that, soft navigations keep their neutral loading titles (BUG-031).
let firstRealHeadCommitted = false;

const SITE_NAME = "Awesome Video";

// Canonical base must match the server SITE_URL (server/og-middleware.ts) so the
// client-hydrated canonical / og:url / og:image never drift to a non-apex host
// (e.g. the old staging subdomain, a www host, or a preview domain). Like the
// server, PUBLIC_SITE_URL wins; Vite projects it into VITE_SITE_URL at build
// time, ignoring any independently maintained legacy client override.
const CANONICAL_BASE = (import.meta.env.VITE_SITE_URL || "https://awesome.video").replace(/\/+$/, "");

// react-helmet registers an instance in UNSAFE_componentWillMount, which React
// 18 also calls for renders it later discards (an interrupted transition or a
// suspended pass). Such an instance never unmounts, so its tags keep winning
// wherever a later page omits that tag — a noindex page (no canonical) then
// shipped a canonical for a route visited earlier. Mounting <Helmet> only
// after this component has committed keeps every registered instance real.
// The layout effect re-renders before paint, so head timing is unchanged.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function useCommitted(): boolean {
  const [committed, setCommitted] = useState(false);
  useIsomorphicLayoutEffect(() => setCommitted(true), []);
  return committed;
}

// The server's structured data describes the address it rendered, only.
const servedPath = typeof window === "undefined" ? "" : window.location.pathname;

function dropServedSchema(): void {
  if (window.location.pathname === servedPath) return;
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach((script) => script.remove());
}

/** A page kept mounted for another address may still get its own title. */
const SAME_TITLE_SETTLE_MS = 300;

/** A child of the head, so its effect runs after Helmet has set the title. */
function TitleAnnouncer({ title }: { title: string }) {
  const seen = useRef<{ title: string; path: string } | null>(null);
  const timer = useRef<number>();
  useEffect(() => {
    dropServedSchema();
    const path = window.location.pathname;
    const sameTitle = seen.current?.title === title;
    if (sameTitle && seen.current?.path === path) return;
    seen.current = { title, path };
    window.clearTimeout(timer.current);
    if (sameTitle) timer.current = window.setTimeout(announcePageTitle, SAME_TITLE_SETTLE_MS);
    else announcePageTitle();
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return null;
}

export default function SEOHead({
  title,
  description,
  url,
  pageParam,
  image,
  awesomeList,
  category,
  resourceCount,
  type = "website",
  noindex = false,
  canonical = !noindex,
  follow = false,
  ogUrl,
  loading = false,
}: SEOHeadProps) {
  const committed = useCommitted();
  // R5-022: identify transient loading fallbacks — the "Loading …" titles the
  // pages mount while their data fetch is in flight, and the prop-less
  // <SEOHead /> Home renders while the tree loads.
  const isLoadingFallback =
    loading ||
    (!!title && /^Loading /.test(title)) ||
    (!title && !description && !awesomeList && !category);
  if (isLoadingFallback && !firstRealHeadCommitted) {
    // First paint after SSR: keep the server-rendered head untouched.
    return null;
  }
  if (!isLoadingFallback) firstRealHeadCommitted = true;
  // Generate dynamic SEO data based on the awesome list
  const baseUrl = CANONICAL_BASE;
  // Canonical/og:url must be PATH-ONLY (drop ?query) so filtered views collapse
  // onto a single indexable URL, and must use the fixed apex base (never the
  // live window.location.origin) so a request served from a non-apex host does
  // not hydrate a host-specific canonical that contradicts the server.
  // NOTE: window.location.pathname never includes the query string, so faceted
  // taxonomy pages (search/sort/tag params pushed via replaceState) always
  // canonicalize back to the clean base route — matching the server's behaviour.
  // BUG-012 (audit 2): pagination is the ONE deliberate exception — listing
  // pages pass pageParam so ?page=N (N ≥ 2) self-canonicalizes on both the
  // crawl pass (og-middleware) and the render pass, instead of folding ~80%
  // of listing pages onto page 1.
  const pagedSuffix =
    !url &&
    typeof pageParam === "number" &&
    Number.isInteger(pageParam) &&
    pageParam > 1
      ? `?page=${pageParam}`
      : "";
  const currentUrl =
    url ||
    (typeof window !== 'undefined'
      ? `${CANONICAL_BASE}${window.location.pathname}${pagedSuffix}`
      : CANONICAL_BASE);

  // siteTitle always resolves to the real brand ("Awesome Video") unless an
  // awesomeList override is explicitly passed — which no public page does.
  const siteTitle = awesomeList?.title || SITE_NAME;

  // Idempotent title builder — never produces a double-brand suffix when the
  // page already passes a title that includes the brand.
  const withBrand = (t: string) => (t.includes(SITE_NAME) ? t : `${t} — ${SITE_NAME}`);

  // Generate dynamic title based on page context. R4-025: clamped to the SERP
  // title budget through the SAME shared function the server's buildMetaTags
  // uses, so the crawl-pass and hydrated titles stay byte-identical.
  const pageTitle = clampSeoTitle(
    title
      ? withBrand(title)
      : category
      ? withBrand(`${category} Resources`)
      : SITE_NAME,
  );

  // Generate dynamic description — all public pages supply an explicit
  // description; these fallbacks only fire for transient loading states.
  // R4-026: clamped to the 160-char budget via the shared clamp (parity).
  const pageDescription = clampSeoDescription(description || (
    category
      ? `Discover ${resourceCount || 'curated'} ${category.toLowerCase()} resources on ${SITE_NAME}. Find the best tools, libraries, and frameworks for video development.`
      : awesomeList
      ? `${awesomeList.description || siteTagline} Explore ${awesomeList.resources?.length || 'hundreds of'} carefully curated resources across ${awesomeList.categories?.length || 'its'} categories.`
      : siteTagline
  ));

  // Social sharing image — the SAME path-based PNG URL the server emits
  // (shared ogImagePath builder), so the two passes never advertise different
  // preview images. The endpoint resolves title/category server-side.
  const socialImage =
    image ||
    `${baseUrl}${ogImagePath(
      typeof window !== "undefined" ? window.location.pathname : "/",
    )}`;

  // Extract repository info for additional metadata
  const repoInfo = awesomeList?.repoUrl ? extractRepoInfo(awesomeList.repoUrl) : null;

  if (!committed) return null;

  return (
    <>
    <Helmet defer={false}>
      {/* Basic Meta Tags */}
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      <meta name="keywords" content={generateKeywords(awesomeList, category)} />
      <meta name="author" content={repoInfo ? `${repoInfo.owner} contributors` : `${SITE_NAME} contributors`} />
      <meta name="robots" content={noindex ? `noindex, ${follow ? "follow" : "nofollow"}` : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"} />
      {canonical && <link rel="canonical" href={currentUrl} />}

      {/* Open Graph Meta Tags */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      {noindex
        ? ogUrl && <meta property="og:url" content={ogUrl} />
        : <meta property="og:url" content={currentUrl} />}
      <meta property="og:image" content={socialImage} />
      <meta property="og:image:alt" content={`${siteTitle} - ${pageDescription.substring(0, 100)}...`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_US" />

      {/* Twitter Card Meta Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={socialImage} />
      <meta name="twitter:image:alt" content={`${siteTitle} social preview`} />
      {repoInfo && (
        <meta name="twitter:creator" content={`@${repoInfo.owner}`} />
      )}

      {/* Additional SEO Meta Tags */}
      {/* DS-OK: MR-DS-04/05 — literal required (meta can't read CSS vars); matches DS --accent */}
      <meta name="theme-color" content="#ff3d52" />
      {/* DS-OK: intentional — Windows tile metadata needs a literal color, not a CSS token. */}
      <meta name="msapplication-TileColor" content="#ff3d52" />
      <meta name="application-name" content={SITE_NAME} />
      <meta name="apple-mobile-web-app-title" content={SITE_NAME} />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="mobile-web-app-capable" content="yes" />

      {/* Favicon/apple-touch-icon/manifest links are owned by client/index.html
          (single source — duplicating them here shipped double icon links on
          every hydrated page). apple-touch-icon note (R4-060): must stay raster
          PNG in index.html; iOS ignores SVG touch icons. */}

      {/* Structured Data (JSON-LD) is emitted SERVER-SIDE by og-middleware so a
          single route-appropriate schema is authoritative for crawlers. The
          client deliberately ships none to avoid duplicate/conflicting graphs. */}

      {/* Additional Meta for iMessage and Social Previews */}
      {!noindex && <meta property="al:web:url" content={currentUrl} />}
      {repoInfo && (
        <>
          <meta property="article:author" content={repoInfo.owner} />
          <meta property="article:publisher" content={repoInfo.owner} />
        </>
      )}

      {/* Performance hints. The webfont preconnects and the single canonical
          font request live in the static <head> of client/index.html (the one
          owner of the base font set); nothing font-related is injected here. */}
      <link rel="dns-prefetch" href="//github.com" />
      <link rel="dns-prefetch" href="//api.github.com" />
    </Helmet>
    {!isLoadingFallback && <TitleAnnouncer title={pageTitle} />}
    </>
  );
}

function extractRepoInfo(url: string) {
  const match = url.match(/github\.com\/([^\/]+)\/([^\/\?#]+)/);
  if (match) {
    return {
      owner: match[1],
      repo: match[2]
    };
  }
  return null;
}

function generateKeywords(awesomeList?: AwesomeList, category?: string): string {
  const baseKeywords = [
    "awesome list",
    "curated resources",
    "developer tools",
    "open source",
    "programming resources"
  ];

  if (awesomeList?.title) {
    const title = awesomeList.title.toLowerCase();
    if (title.includes("go")) {
      baseKeywords.push("golang", "go programming", "go libraries", "go frameworks");
    }
  }

  if (category) {
    baseKeywords.push(category.toLowerCase(), `${category.toLowerCase()} tools`);
  }

  if (awesomeList?.categories) {
    // Add top categories as keywords
    baseKeywords.push(...awesomeList.categories.slice(0, 5).map(cat => cat.name.toLowerCase()));
  }

  return baseKeywords.join(", ");
}