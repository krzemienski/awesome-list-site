import { listingNavigation } from "@/lib/listing-navigation";
import StatePanel, { RetryButton } from "@/components/layout/StatePanel";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import "@/styles/pages/taxonomy.css";
import { ArrowLeft } from "lucide-react";
import { Link, Redirect, useLocation, useParams, useSearch } from "wouter";
import SEOHead from "@/components/layout/SEOHead";
import ResourceCard from "@/components/resource/ResourceCard";
import { Button } from "@/components/ui/button";
import { SearchEntryButton } from "@/components/search/SearchEntryButton";
import { Paginator } from "@/components/ui/paginator";
import { PageHeaderSkeleton, ResourceCardSkeleton } from "@/components/ui/skeletons";
import { apiRequest, throwIfResNotOk } from "@/lib/queryClient";
import { trackRelatedResourceOpened, trackTagInteraction } from "@/lib/analytics";
import { resourceAlternatives, type RelatedResponse } from "@/lib/resource-alternatives";
import { pageAdjustedMessage, strictUrlPage } from "@/lib/page-param";
import { slugify } from "@/lib/utils";
import NotFound from "@/pages/not-found";
import { findTagSuggestion } from "@/lib/not-found-suggestion";
import type { Resource } from "@shared/schema";
import { tagScopeIntro } from "@shared/seo-content-templates";
import { MAX_PAGE } from "@shared/page-param";
import {
  pagedSeoDescription,
  pagedSeoTitleCore,
  tagDisplayNameBranded,
  tagSeoDescription,
  tagTitleCoreDeduped,
} from "@shared/seo-templates";
import OfflinePageState from "@/components/layout/OfflinePageState";
import { queryUnavailableReason } from "@/lib/query-availability";
import { scrollBehavior } from "@/lib/scroll-behavior";
import { formatTileCount, tileLabel } from "@/lib/a11y-labels";
import { TAG_MAX_LENGTH } from "@shared/validation-core";
import {
  normalizeTagFilter,
  normalizeTagPathSegment,
  uniqueTags,
  TAG_LANDING_MIN_RESOURCES,
  tagDisplayName,
  tagLandingPath,
} from "@shared/tagNormalize";

const PAGE_SIZE = 24;

interface TagListingResponse {
  resources: Resource[];
  total: number;
  facets?: {
    categories?: Array<{ value: string; count: number }>;
  };
}

function resourceTags(resource: any): string[] {
  return uniqueTags(resource?.tags ?? resource?.metadata?.tags);
}

function TagAlternatives({ match }: { match: Resource }) {
  const id = String(match.id);
  const { data, isLoading } = useQuery<RelatedResponse>({
    queryKey: ["/api/resources", id, "related"],
    queryFn: () => apiRequest(`/api/resources/${id}/related`) as Promise<RelatedResponse>,
    retry: false,
  });
  const { top } = resourceAlternatives(data);
  if (!isLoading && !top.length) return null;
  return (
    <section className="taxonomy-children" aria-labelledby="broader-resources" data-nav-area="related" aria-busy={isLoading}>
      <h2 id="broader-resources">Beyond this tag</h2>
      {isLoading ? <p role="status">Looking for alternatives…</p> : (
        <div className="taxonomy-child-grid">
          {top.map((item, index) => (
            <Link key={item.id} href={`/resource/${item.id}`} className="taxonomy-child card hoverable"
              onClick={() => trackRelatedResourceOpened(item.id, id, index + 1, item.score, "tag_single_result")}>
              <span>{item.title}
                <span className="mt-1 block text-xs font-normal text-muted-foreground">{item.explanation}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default function TagLanding() {
  const [, navigate] = useLocation();
  const { slug: rawSlug = "" } = useParams<{ slug: string }>();
  const slug = normalizeTagPathSegment(rawSlug);
  // A ?page= the server cannot honour (malformed, below 1, or past the end)
  // shows page 1 or the last page with a notice, like the taxonomy listings.
  const search = useSearch();
  const rawPage = new URLSearchParams(search).get("page");
  const urlPage = strictUrlPage(rawPage);
  const page = urlPage ?? 1;
  // The API 400s an offset past int4; such a page is past the end like any
  // other, so fetch page 1 to learn the total and clamp from there.
  const offset = (page - 1) * PAGE_SIZE <= MAX_PAGE ? (page - 1) * PAGE_SIZE : 0;
  // Bound to the tag and page it describes, so a pager click or another tag drops it.
  const [pageNotice, setPageNotice] = useState<{ message: string; resultSet: string } | null>(null);
  const currentResultSet = `${slug}|${page}`;
  // The API rejects over-length tags with a 400 that no retry can fix; the
  // server already answers such URLs 404, so the page must agree.
  const tagIsQueryable = Boolean(slug) && slug.length <= TAG_MAX_LENGTH;
  const url = `/api/resources?tags=${encodeURIComponent(slug)}&limit=${PAGE_SIZE}&offset=${offset}&facets=categories`;
  const listing = useQuery<TagListingResponse>({
    queryKey: [url],
    queryFn: async () => {
      const early = (window as any).__tagListingEarlyFetch;
      if (early?.url === url && early.promise) {
        (window as any).__tagListingEarlyFetch = undefined;
        const response = await early.promise;
        await throwIfResNotOk(response);
        return response.json();
      }
      return apiRequest(url, { method: "GET" });
    },
    enabled: tagIsQueryable,
    staleTime: 60_000,
    // No placeholderData: a page not yet cached is pending (skeleton, or the
    // offline panel while paused), so the previous page's cards never sit
    // under a URL and pager that already name another page. Cached pages
    // still render at once, offline included.
  });

  const listedTotal = listing.data?.total;
  const pastLastPage = listedTotal !== undefined && listedTotal > 0
    && page > Math.max(1, Math.ceil(listedTotal / PAGE_SIZE));
  const notFound = !tagIsQueryable || listedTotal === 0;
  // The tag vocabulary is fetched only for an unknown tag, to offer the closest
  // real one. No real tag exceeds TAG_MAX_LENGTH, so a much longer slug cannot
  // be within edit distance of one: skip the fetch and the scan.
  const canSuggest = notFound && slug.length <= TAG_MAX_LENGTH + 2;
  const vocabulary = useQuery<{ tags: { tag: string; count: number }[] }>({
    queryKey: ["/api/tags"],
    staleTime: 1000 * 60 * 5,
    enabled: canSuggest,
  });
  const vocabularyTags = vocabulary.data?.tags;
  const tagSuggestion = useMemo(
    () => (canSuggest ? findTagSuggestion(vocabularyTags, slug) : undefined),
    [canSuggest, vocabularyTags, slug],
  );

  const notice = pageNotice?.resultSet === currentResultSet ? pageNotice.message : null;
  useEffect(() => {
    if (pageNotice && pageNotice.resultSet !== currentResultSet) setPageNotice(null);
  }, [pageNotice, currentResultSet]);

  // Replace a page the server also corrects, so Back never returns to it.
  useEffect(() => {
    if (!slug) return;
    const lastPage = listedTotal === undefined ? null : Math.max(1, Math.ceil(listedTotal / PAGE_SIZE));
    const target = rawPage !== null && urlPage === null ? 1 : pastLastPage ? lastPage : null;
    if (target === null) return;
    setPageNotice({ message: pageAdjustedMessage(urlPage === null ? rawPage ?? "" : page, target), resultSet: `${slug}|${target}` });
    const params = new URLSearchParams(search);
    if (target > 1) params.set("page", String(target)); else params.delete("page");
    const rest = params.toString();
    navigate(`${tagLandingPath(slug)}${rest ? `?${rest}` : ""}`, { replace: true });
  }, [slug, rawPage, urlPage, page, pastLastPage, listedTotal, search, navigate]);

  // One view event per tag visit, once the real (non-placeholder) total is in,
  // matching category_viewed on the taxonomy pages.
  const viewedTagRef = useRef<string | null>(null);
  useEffect(() => {
    if (notFound || listedTotal === undefined) return;
    if (viewedTagRef.current === slug) return;
    viewedTagRef.current = slug;
    trackTagInteraction(slug, "landing_viewed", "tag_page", listedTotal);
  }, [listedTotal, notFound, slug]);

  // After a page change, wait for the new page: the intro above the count is
  // built from its resources and can change height. Then bring the count to
  // the top and focus it so a screen reader announces the new range.
  const resultsCountRef = useRef<HTMLHeadingElement>(null);
  const paginationRef = useRef<HTMLDivElement>(null);
  const pendingResultsFocusRef = useRef(false);
  useEffect(() => {
    if (!pendingResultsFocusRef.current || !listing.data) return;
    pendingResultsFocusRef.current = false;
    // The request can outlast the click that started it. Only take focus when
    // it is still unclaimed (body/removed node, as when the offline panel's
    // retry unmounts) or inside the paging UI; a visitor who moved to another control keeps it.
    const active = document.activeElement;
    const unclaimed = !active || active === document.body || !active.isConnected;
    if (!unclaimed && !paginationRef.current?.contains(active)) return;
    resultsCountRef.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    resultsCountRef.current?.focus({ preventScroll: true });
  }, [listing.data]);

  // A page change the visitor started can land on the offline panel, which is
  // far shorter than the 24 cards it replaced: the viewport would be left past
  // the end, on the footer. When focus is unclaimed (its pager link just
  // unmounted) or still in the pager, bring the panel up and focus Retry; a
  // visitor who moved to another control keeps both focus and scroll. A direct visit never sets the flag.
  const offlinePanelRef = useRef<HTMLDivElement>(null);
  const showingOffline = queryUnavailableReason(listing) === "offline";
  useEffect(() => {
    const panel = offlinePanelRef.current;
    if (!showingOffline || !pendingResultsFocusRef.current || !panel) return;
    const active = document.activeElement;
    const unclaimed = !active || active === document.body || !active.isConnected;
    if (!unclaimed && !paginationRef.current?.contains(active)) return;
    panel.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    panel.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }, [showingOffline]);

  const canonicalPath = tagLandingPath(slug);
  if (slug && window.location.pathname !== canonicalPath) {
    return <Redirect to={`${canonicalPath}${search ? `?${search}` : ""}`} replace />;
  }

  if (notFound) return <NotFound reason="tag_unknown" suggestion={tagSuggestion} />;
  if (showingOffline) {
    return <OfflinePageState onRetry={() => void listing.refetch()} testId="tag-offline" panelRef={offlinePanelRef} />;
  }
  // isPending, not isLoading: offline the fetch is paused (isLoading false),
  // which fell through to the no-data 404 below.
  if (listing.isPending || pastLastPage) {
    // The key keeps React from reusing the skeleton grid's element as the Browse
    // row, which sits 260px higher and would count as a layout shift.
    return (
      <div key="loading" className="taxonomy-page taxonomy-page--tag" aria-busy="true">
        <div className="taxonomy-loading-header"><PageHeaderSkeleton /></div>
        <div className="taxonomy-grid">
          {Array.from({ length: 9 }).map((_, index) => <ResourceCardSkeleton key={index} />)}
        </div>
      </div>
    );
  }
  if (listing.error) {
    return (
      <StatePanel tone="error" label="Error · unavailable" title="Couldn't load this tag" headingLevel={1}
        testId="tag-error"
        actions={<>
          <RetryButton onRetry={() => void listing.refetch()} testId="button-retry-tag" />
          <Button asChild variant="outline">
            <Link href="/categories" data-testid="link-tag-error-categories">Browse categories</Link>
          </Button>
        </>}>
        Something went wrong while fetching resources with this tag. Please try again.
      </StatePanel>
    );
  }

  const data = listing.data;
  if (!data || data.total === 0) return <NotFound reason="tag_unknown" />;
  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  const name = tagDisplayNameBranded(slug);
  const titleCore = tagTitleCoreDeduped(name);
  const description = tagSeoDescription(name, data.total);
  const categories = (data.facets?.categories ?? []).filter((item) => item.value).slice(0, 6);
  const relatedTags = (() => {
    const counts = new Map<string, number>();
    for (const resource of data.resources) {
      for (const value of resourceTags(resource)) {
        const related = normalizeTagFilter(value);
        if (!related || related === slug) continue;
        counts.set(related, (counts.get(related) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8);
  })();
  const intro = tagScopeIntro({
    name,
    totalResources: data.total,
    categoryNames: categories.map((item) => item.value),
    formats: data.resources.map((resource) => resource.resourceFormat),
  });
  const noindex = data.total < TAG_LANDING_MIN_RESOURCES;
  const makeHref = (nextPage: number) =>
    nextPage > 1 ? `${canonicalPath}?page=${nextPage}` : canonicalPath;

  return (
    <div className="taxonomy-page taxonomy-page--tag" onClickCapture={listingNavigation}>
      <SEOHead
        title={pagedSeoTitleCore(titleCore, page)}
        description={pagedSeoDescription(description, page, totalPages)}
        category={name}
        resourceCount={data.total}
        pageParam={page}
        noindex={noindex}
        canonical
        follow={noindex}
      />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Button asChild variant="ghost" size="sm" className="taxonomy-back">
          <Link href="/categories"><ArrowLeft size={12} aria-hidden="true" />Browse</Link>
        </Button>
        {/* Tag landers rarely continue; site search is the most common next
            page from a landing, and the header's phone control is icon-only. */}
        <SearchEntryButton method="listing_page_button" surface="tag_page" />
      </div>
      {/* Task #379 (uxv2-14): the tag total is stated once, in the results
          heading below. */}
      <header className="taxonomy-header">
        <div className="eyebrow taxonomy-eyebrow"><span aria-hidden="true">#</span>TAG · {name.toUpperCase()}</div>
        <h1 className="taxonomy-title page-title">{name}</h1>
        <section aria-labelledby="tag-scope-heading" data-seo-section="tag-intro">
          <h2 id="tag-scope-heading" className="sr-only">About this collection</h2>
          <p className="taxonomy-description">{intro}</p>
          {/* The full related-topics section sits under the list; nearly every
              tag lander left before reaching it, so name the closest few here. */}
          {data.total !== 1 && (categories.length > 0 || relatedTags.length > 0) && (
            <p className="mt-2 max-w-prose text-sm leading-7 text-muted-foreground" data-nav-area="related_shortcut" data-testid="tag-related-shortcut">
              Related:{" "}
              {[
                ...relatedTags.slice(0, 3).map(([related]) => ({ href: tagLandingPath(related), label: `#${tagDisplayName(related)}` })),
                ...categories.slice(0, 1).map((category) => ({ href: `/category/${slugify(category.value)}?tags=${encodeURIComponent(slug)}`, label: `Narrow to ${category.value}` })),
              ].map((item, index) => (
                <span key={item.href}>
                  {index > 0 && ", "}
                  <Link href={item.href} className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4 hover:opacity-80">{item.label}</Link>
                </span>
              ))}
              {" · "}
              <a href="#related-topics-heading" className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4 hover:opacity-80">All related topics</a>
            </p>
          )}
        </section>
      </header>
      <div className="taxonomy-results-layout">
        <div className="taxonomy-results-heading-row">
          <h2 ref={resultsCountRef} tabIndex={-1} id="tag-results-heading" data-testid="text-results-count" data-total={data.total}>
            Resources ({data.total})
          </h2>
        </div>
        {notice && (
          <div role="status" data-testid="notice-page-adjusted" className="rounded border p-3 text-sm">
            {notice}
            <button type="button" className="btn ghost ml-2 min-h-8 max-lg:min-h-11" onClick={() => { setPageNotice(null); resultsCountRef.current?.focus({ preventScroll: true }); }}>Dismiss</button>
          </div>
        )}
        <div className="taxonomy-grid" data-nav-area="results">
          {data.resources.map((resource, index) => (
            <ResourceCard
              key={`${resource.id}-${index}`}
              variant="taxonomy"
              resource={{
                id: String(resource.id),
                name: resource.title,
                url: resource.url,
                description: resource.description ?? "",
                category: resource.category,
                tags: Array.from(new Set([slug, ...resourceTags(resource).map(normalizeTagFilter)])),
              }}
              fullResource={resource}
            />
          ))}
        </div>
        {totalPages > 1 && (
          <div className="taxonomy-pagination" data-nav-area="pagination" ref={paginationRef}>
            <Paginator
              currentPage={page}
              totalPages={totalPages}
              makeHref={makeHref}
              onNavigate={(nextPage) => {
                pendingResultsFocusRef.current = true;
                // Pager links stay clean; the visitor's own address keeps its campaign tags.
                const target = new URLSearchParams(nextPage > 1 ? { page: String(nextPage) } : {});
                new URLSearchParams(search).forEach((value, key) => { if (key.startsWith("utm_")) target.append(key, value); });
                navigate(`${canonicalPath}${target.size ? `?${target}` : ""}`);
              }}
            />
          </div>
        )}
      </div>
      {data.total === 1 && data.resources[0] && <TagAlternatives match={data.resources[0]} />}
      {data.total === 1 && !categories.length && !relatedTags.length && (
        <Button asChild variant="outline"><Link href="/categories">Browse other categories</Link></Button>
      )}
      {/* Task #379 (uxv2-13): this chip wall used to sit between the intro and
          the results, so on a 375px viewport the first screen was topics rather
          than resources. Related topics are a "where next" affordance, so they
          belong after the list the visitor came for. The crawler HTML in
          server/seo-content.ts emits the same section in the same position. */}
      {(categories.length > 0 || relatedTags.length > 0) && (
        <section className="taxonomy-children" aria-labelledby="related-topics-heading" data-nav-area="related" data-seo-section="related-topics">
          <h2 id="related-topics-heading">Explore related topics</h2>
          {relatedTags.length > 0 && (
            <p className="text-sm text-muted-foreground" data-testid="related-tag-scope-note">
              Tag counts show matches on this page, not totals for the linked tags.
            </p>
          )}
          <div className="taxonomy-child-grid">
            {categories.map((category) => (
              <Link key={category.value} href={`/category/${slugify(category.value)}?tags=${encodeURIComponent(slug)}`} className="taxonomy-child card hoverable" aria-label={tileLabel(category.value, category.count)}>
                <span>{category.value}</span>{" "}<span className="chip mono">{formatTileCount(category.count)}</span>
              </Link>
            ))}
            {relatedTags.map(([related, count]) => (
              <Link key={related} href={tagLandingPath(related)} className="taxonomy-child card hoverable" aria-label={tileLabel(`#${tagDisplayName(related)}`, count, "among this page's resources")}>
                <span>#{tagDisplayName(related)}</span>{" "}<span className="chip mono">{formatTileCount(count)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}