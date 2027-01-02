import { listingNavigation } from "@/lib/listing-navigation";
import { currentScrollKey } from "@/lib/nav-history";
import StatePanel from "@/components/layout/StatePanel";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Paginator } from "@/components/ui/paginator";
import AdvancedFilter from "@/components/ui/advanced-filter";
import SearchFilters, { ActiveFilters, sortLabels } from "@/components/search/SearchFilters";
import ResourceCard from "@/components/resource/ResourceCard";
import { ResourceListRow, ResourceCompactCard } from "@/components/resource/resource-view-modes";
import { ViewModeToggle, isLayoutViewMode, type ViewMode } from "@/components/ui/view-mode-toggle";
import { ResourceCardSkeleton } from "@/components/ui/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import SEOHead from "@/components/layout/SEOHead";
import {
  categorySeoDescription,
  categorySeoTitleCore,
  pagedSeoDescription,
  pagedSeoTitleCore,
  subcategorySeoDescription,
  subcategorySeoTitleCore,
  subSubcategorySeoDescription,
  subSubcategorySeoTitleCore,
} from "@shared/seo-templates";
import NotFound from "@/pages/not-found";
import { findTaxonomySuggestion } from "@/lib/not-found-suggestion";
import { findNavNode } from "@/lib/nav-lookup";
import ErrorPage from "@/pages/ErrorPage";
import { useHeldError } from "@/hooks/useHeldError";
import OfflinePageState from "@/components/layout/OfflinePageState";
import { queryUnavailableReason } from "@/lib/query-availability";
import { resolveSiteIdentity } from "@shared/site-identity";
import "@/styles/pages/taxonomy.css";
import { pageAdjustedMessage, strictUrlPage } from "@/lib/page-param";
import { safeGetItem, safeSetItem } from "@/lib/safeStorage";
import { normalizeTag, parseTagsParam } from "@/lib/tags";
import { MAX_TAG_FILTERS, TAG_LIMIT_MESSAGE, tagDisplayName } from "@shared/tagNormalize";
import { toast } from "@/hooks/use-toast";
import { apiRequest, ApiError } from "@/lib/queryClient";
import { useDebounce } from "@/hooks/useDebounce";
import { useContactConfig } from "@/lib/contact";
import { normalizeSearchQuery } from "@shared/searchNormalize";
import { fetchAwesomeListNav, fetchListingPage, type AwesomeListNav, type ListingLevel } from "@/lib/static-data";
import type { ResourceSearchFacets } from "@shared/resourceFacets-core";
import { RESOURCE_KIND_LABELS, RESOURCE_KIND_VALUES, type ResourceKind } from "@shared/resourceKinds-core";
import { trackCategoryView, trackFilterUsage, trackSearch, trackSortChange, trackTagInteraction } from "@/lib/analytics";

const PAGE_SIZE = 24;
type Props = { level: ListingLevel };
import { CATEGORY_GLYPHS as categoryMarks } from "@/lib/category-glyph";
import { scrollBehavior } from "@/lib/scroll-behavior";
import { formatTileCount, tileLabel } from "@/lib/a11y-labels";

/** The sort the listing applies, or null for one /search would also reject
 *  (same sortLabels vocabulary). A rejected sort stays in state and the URL so
 *  ActiveFilters shows the shared "Unsupported sort" chip instead of hiding it. */
function acceptedSort(value: string): string | null {
  const normalized = value.toLowerCase();
  if (normalized === "default" || normalized === "relevance") return "default";
  if (Object.hasOwn(sortLabels, normalized)) return normalized;
  if (normalized === "name" || normalized === "asc") return "name-asc";
  if (normalized === "desc") return "name-desc";
  return null;
}

const parseSort = (raw: string | null) => (raw ? acceptedSort(raw) ?? raw : "default");

interface TaxonomyFilterSnapshot {
  /** Normalized search text, so an intended state is matched against the settled one. */
  search: string;
  tags: string[];
  provider: string;
  format: string;
  skillLevel: string;
  sort: string;
  selection: string;
  kind: ResourceKind | null;
}

function taxonomyFilterSignature(next: TaxonomyFilterSnapshot) {
  return JSON.stringify([
    next.search,
    next.selection,
    next.tags.map(normalizeTag).sort(),
    next.provider,
    next.format,
    next.skillLevel,
    next.sort,
    next.kind,
  ]);
}

function parseKindParam(value: string | null): ResourceKind | null {
  return value && (RESOURCE_KIND_VALUES as readonly string[]).includes(value)
    ? value as ResourceKind
    : null;
}

// fetchListingPage answers an unknown top-level slug with a 404 ApiError, so an
// invalid category/subcategory renders the not-found page instead of the
// transient "Please try again" error state.
function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

// Both listing queries key the node at [1] (level) and [2] (slug). Paging,
// filtering and sorting one node holds its previous result on screen; another
// node's heading, cards, totals and facets must never render under this one.
function holdWithinNode(level: ListingLevel, slug: string) {
  return <T,>(previous: T | undefined, previousQuery?: { queryKey: readonly unknown[] }) =>
    previousQuery?.queryKey[1] === level && previousQuery.queryKey[2] === slug ? previous : undefined;
}

function routeFor(level: ListingLevel, slug: string) {
  return `/${level === "category" ? "category" : level === "subcategory" ? "subcategory" : "sub-subcategory"}/${slug}`;
}

function samePath(a: string, b: string) {
  const norm = (p: string) => {
    const trimmed = p.length > 1 ? p.replace(/\/+$/, "") : p;
    try {
      return decodeURIComponent(trimmed);
    } catch {
      return trimmed;
    }
  };
  return norm(a) === norm(b);
}
interface ListingUrlState {
  searchTerm: string;
  selection: string;
  general: boolean;
  tags: string[];
  provider: string;
  format: string;
  skillLevel: string;
  sort: string;
  kind: ResourceKind | null;
  page: number;
  view: ViewMode;
}

/** The canonical query string for the listing's visible state. */
function listingQuery(state: ListingUrlState): URLSearchParams {
  const next = new URLSearchParams();
  if (state.searchTerm.trim()) next.set("search", state.searchTerm);
  if (state.selection !== "all" && !state.general) next.set("subcategory", state.selection);
  if (state.tags.length) next.set("tags", state.tags.join(","));
  if (state.provider) next.set("provider", state.provider);
  if (state.format) next.set("format", state.format);
  if (state.skillLevel) next.set("skillLevel", state.skillLevel);
  if (state.sort !== "default") next.set("sortBy", state.sort);
  if (state.kind) next.set("kind", state.kind);
  if (state.page > 1) next.set("page", String(state.page));
  if (state.general) next.set("filter", "general");
  if (state.view !== "grid") next.set("view", state.view);
  return next;
}

function resourceNoun(count: number): string {
  return count === 1 ? "resource" : "resources";
}

/**
 * Rows for what the loaded category header holds (eyebrow, title, three-line
 * description, count chips). Their heights sum to the .taxonomy-loading-header
 * reserve, so the header lands without a shift and without a blank band.
 */
function TaxonomyHeaderSkeleton() {
  return (
    <div className="taxonomy-loading-header">
      <Skeleton className="h-[22px] w-48 max-w-full" />
      <Skeleton className="h-[62px] w-80 max-w-full" />
      <div className="taxonomy-loading-description">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <Skeleton className="h-[27px] w-56 max-w-full" />
    </div>
  );
}

export default function TaxonomyListing({ level }: Props) {
  const { slug = "" } = useParams<{ slug: string }>();
  const [location] = useLocation();
  const search = useSearch();
  const { data: publicConfig } = useContactConfig(true);
  const siteName = publicConfig ? resolveSiteIdentity({ name: publicConfig.site.title }).name : "the catalog";
  const params = new URLSearchParams(search);
  const [page, setPage] = useState(() => strictUrlPage(params.get("page")) ?? 1);
  const [searchTerm, setSearchTerm] = useState(params.get("search") ?? "");
  const [tags, setTags] = useState(() => parseTagsParam(params));
  const [provider, setProvider] = useState(params.get("provider") ?? "");
  const [format, setFormat] = useState(params.get("format") ?? "");
  const [skillLevel, setSkillLevel] = useState(params.get("skillLevel") ?? "");
  const [kind, setKind] = useState<ResourceKind | null>(() => parseKindParam(params.get("kind")));
  const [sort, setSort] = useState(() => parseSort(params.get("sortBy") || params.get("sort")));
  const [view, setView] = useState<ViewMode>(() => {
    const fromUrl = params.get("view");
    if (isLayoutViewMode(fromUrl)) return fromUrl;
    const saved = safeGetItem("awesome-list-view-mode");
    return isLayoutViewMode(saved) ? saved : "grid";
  });
  // Bound to the result set (filters, search, page) it describes, so it stops
  // showing as soon as any of those change.
  const [pageNotice, setPageNotice] = useState<{ message: string; resultSet: string } | null>(null);
  const initialGeneral =
    params.get("filter") === "general" || params.get("view") === "general" || params.get("subcategory") === "__general__";
  const [selection, setSelection] = useState(initialGeneral ? "__general__" : params.get("subcategory") ?? "all");
  const [general, setGeneral] = useState(initialGeneral);
  const [toolsOpen, setToolsOpen] = useState(params.get("tools") === "1");

  // Every navigation (link, Back/Forward) reaches this mounted listing as a
  // new route key. Rehydrate from it during render, not in an effect: the
  // commit delivering the URL would otherwise run the URL-sync effect on the
  // previous route's state and overwrite the requested URL.
  const routeKey = `${routeFor(level, slug)}?${search}`;
  const [hydratedRoute, setHydratedRoute] = useState(routeKey);
  const stateQuery = listingQuery({ searchTerm, selection, general, tags, provider, format, skillLevel, sort, kind, page, view });
  if (toolsOpen) stateQuery.set("tools", "1");
  // Campaign tags stay in the address, as on /tag and /search.
  params.forEach((value, key) => { if (key.startsWith("utm_")) stateQuery.append(key, value); });
  if (hydratedRoute !== routeKey) {
    setHydratedRoute(routeKey);
    // C8-V1-02: wouter reports our own canonicalising rewrite (?sort=asc ->
    // ?sortBy=name-asc) back as a navigation; state already matches it, and
    // rehydrating would wipe the page-clamp notice set just before it.
    if (routeKey !== `${routeFor(level, slug)}?${stateQuery}`) {
      const nextGeneral =
        params.get("filter") === "general" ||
        params.get("view") === "general" ||
        params.get("subcategory") === "__general__";
      setToolsOpen(params.get("tools") === "1");
      setSearchTerm(params.get("search") ?? "");
      setSelection(nextGeneral ? "__general__" : params.get("subcategory") ?? "all");
      setGeneral(nextGeneral);
      setTags(parseTagsParam(params));
      setProvider(params.get("provider") ?? "");
      setFormat(params.get("format") ?? "");
      setSkillLevel(params.get("skillLevel") ?? "");
      setKind(parseKindParam(params.get("kind")));
      setSort(parseSort(params.get("sortBy") || params.get("sort")));
      setPage(strictUrlPage(params.get("page")) ?? 1);
      setPageNotice(null);
      const nextView = params.get("view");
      setView(isLayoutViewMode(nextView) ? nextView : "grid");
    }
  }

  const normalizedSearch = normalizeSearchQuery(searchTerm);
  const debouncedSearch = normalizeSearchQuery(useDebounce(searchTerm, 300));
  const serverSearchActive = debouncedSearch.length > 0;
  const serverFilterActive = Boolean(debouncedSearch || tags.length || provider || format || skillLevel || kind || sort !== "default");
  const pageOptions = useMemo(() => {
    if (level === "category") {
      const [subcategory, subSubcategory] = selection.split(" › ");
      return {
        // A child name is only unique within its parent. Send both identities
        // so the server can validate and scope “Parent › Child” deep links.
        subcategory: selection !== "all" && selection !== "__general__" ? subcategory : undefined,
        subSubcategory: subSubcategory || undefined,
        general,
        kind,
      };
    }
    return {
      subcategory: level === "subcategory" && selection !== "all" && selection !== "__general__" ? selection : undefined,
      general,
      kind,
    };
  }, [general, kind, level, selection]);

  // Shared with the sidebar (same key), so the "Did you mean" lookup on an
  // unknown slug costs no extra request.
  const { data: nav } = useQuery<AwesomeListNav>({
    queryKey: ["awesome-list-nav"],
    queryFn: fetchAwesomeListNav,
    staleTime: 1000 * 60 * 60,
  });
  const listing = useQuery({
    queryKey: ["awesome-list-listing", level, slug, page, pageOptions],
    queryFn: () => fetchListingPage(level, slug, page, pageOptions),
    staleTime: 60_000,
    placeholderData: holdWithinNode(level, slug),
  });
  const listingData = listing.data;
  const taxonomySearchUrl = useMemo(() => {
    if (!listingData) return "";
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      facets: "true",
    });
    if (debouncedSearch) query.set("search", debouncedSearch);
    if (level === "category") {
      query.set("category", slug);
      if (general) query.set("generalScope", "category");
      else if (selection !== "all" && !listingData.scope.ignoredSubcategory) {
        const [subcategory, subSubcategory] = selection.split(" › ");
        query.set("subcategory", subcategory);
        if (subSubcategory && !listingData.scope.ignoredSubSubcategory) {
          query.set("subSubcategory", subSubcategory);
        }
      }
    } else if (level === "subcategory") {
      if (listingData.parents.category?.slug) query.set("category", listingData.parents.category.slug);
      query.set("subcategory", slug);
      if (general) query.set("generalScope", "subcategory");
      else if (selection !== "all" && !listingData.scope.ignoredSubcategory) {
        query.set("subSubcategory", selection);
      }
    } else {
      if (listingData.parents.category?.name) query.set("category", listingData.parents.category.name);
      if (listingData.parents.subcategory?.name) query.set("subcategory", listingData.parents.subcategory.name);
      query.set("subSubcategory", listingData.node.name);
    }
    if (tags.length) query.set("tags", tags.join(","));
    if (provider) query.set("provider", provider);
    if (format) query.set("format", format);
    if (skillLevel) query.set("skillLevel", skillLevel);
    if (sort !== "default" && acceptedSort(sort)) query.set("sort", sort);
    if (kind) query.set("kind", kind);
    return `/api/resources?${query.toString()}`;
  }, [debouncedSearch, format, general, kind, level, listingData, page, provider, selection, skillLevel, slug, sort, tags]);
  // The unfiltered listing renders from /api/awesome-list/listing alone; the
  // faceted /api/resources response only feeds the (closed-by-default)
  // filter panel and the filtered result set. Fetch it once either is in
  // play instead of on every listing load — it cost a request plus a full
  // listing re-render on the mobile critical path.
  const taxonomySearchEnabled = Boolean(taxonomySearchUrl) && (serverFilterActive || toolsOpen);
  const taxonomySearch = useQuery<{
    resources: any[];
    total: number;
    search?: { mode: "fts" | "fuzzy"; suggestion?: string };
    facets?: ResourceSearchFacets;
  }>({
    queryKey: [taxonomySearchUrl, level, slug],
    queryFn: () => apiRequest(taxonomySearchUrl, { method: "GET" }),
    enabled: taxonomySearchEnabled,
    meta: { errorPage: true },
    staleTime: 60_000,
    placeholderData: holdWithinNode(level, slug),
  });
  // The faceted result set is keyed by everything but the page. While its
  // held placeholder belongs to another scope (a search just typed over the
  // unfiltered facets), its total and page count describe the wrong set.
  const searchScope = taxonomySearchUrl.replace(/page=\d+&/, "");
  const settledSearchScope = useRef("");
  useEffect(() => {
    if (taxonomySearch.data && !taxonomySearch.isPlaceholderData) settledSearchScope.current = searchScope;
  }, [searchScope, taxonomySearch.data, taxonomySearch.isPlaceholderData]);
  // The unfiltered listing has the same gap when its subcategory or kind changes.
  const listingScope = JSON.stringify([level, slug, pageOptions]);
  const settledListingScope = useRef("");
  useEffect(() => {
    if (listing.data && !listing.isPlaceholderData) settledListingScope.current = listingScope;
  }, [listing.data, listing.isPlaceholderData, listingScope]);
  const countsPending = serverFilterActive
    ? taxonomySearch.isLoading || (taxonomySearch.isPlaceholderData && settledSearchScope.current !== searchScope)
    : listing.isPlaceholderData && settledListingScope.current !== listingScope;
  const total = serverFilterActive ? taxonomySearch.data?.total ?? 0 : listingData?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const resources = useMemo(
    () => serverFilterActive ? taxonomySearch.data?.resources ?? [] : listingData?.resources ?? [],
    [listingData?.resources, serverFilterActive, taxonomySearch.data?.resources],
  );
  const name = listingData?.node.name;
  const parentCategory = listingData?.parents.category;
  const parentSubcategory = listingData?.parents.subcategory;
  const displayName = name;
  // A facets error cached from an earlier panel opening must not replace a
  // healthy listing once the query is idle again (e.g. Back to this page with
  // the panel closed): only a live, enabled request can fail the page.
  const taxonomySearchError = taxonomySearchEnabled ? taxonomySearch.error : null;
  // A 400 means the link carries a filter value the API rejects (a stale or
  // edited deep link). The listing itself loaded, so keep the page and offer
  // the recovery /search offers; Retry would only repeat the same 400.
  const invalidFilters = taxonomySearchError instanceof ApiError && taxonomySearchError.status === 400 ? taxonomySearchError : null;
  // Held through the refetch so ErrorPage (and its retry budget) outlives it.
  const pageError = useHeldError(
    listing.error ?? (taxonomySearchError && !invalidFilters ? taxonomySearchError : null),
    listing.isFetching || taxonomySearch.isFetching,
    JSON.stringify([level, slug, page, pageOptions, taxonomySearchUrl]),
  );
  const loading = listing.isLoading && !listingData && !pageError;
  // Placeholder cards belong to the previous page or scope; never show them
  // under a URL that asks for another one.
  const resultsLoading = serverFilterActive
    ? taxonomySearch.isLoading || taxonomySearch.isPlaceholderData
    : listing.isPlaceholderData;
  // While the debounce lags the URL's search, neither total describes the
  // URL, so page recovery waits.
  const searchSettled = debouncedSearch === normalizedSearch;
  const paginationReady = searchSettled && (serverFilterActive
    ? Boolean(taxonomySearch.data && !taxonomySearch.isPlaceholderData)
    : Boolean(listingData && !listing.isPlaceholderData));
  const resultsQuery = serverFilterActive ? taxonomySearch : listing;
  const offline = queryUnavailableReason(listing) === "offline" ||
    queryUnavailableReason(resultsQuery) === "offline" ||
    (resultsQuery.isPlaceholderData && resultsQuery.isPaused);
  const lastTrackedSearchIntentRef = useRef("");
  const trackedCategoryViewRef = useRef("");
  const resultsRef = useRef<HTMLDivElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toolsToggleRef = useRef<HTMLButtonElement>(null);
  const pendingResultsFocusRef = useRef<false | "if-lost" | "always">(false);
  const pendingPageScrollRef = useRef<number | null>(null);
  const outgoingScrollRef = useRef<{ scrollKey: string; offset: number } | null>(null);
  const offlineRouteRef = useRef<string | null>(null);
  const pendingAnalyticsRef = useRef<{
    signature: string;
    type: string;
    value: string;
    kind: "filter" | "sort" | "tag";
    tagAction?: "apply" | "remove";
  } | null>(null);
  const currentFilterState = { search: normalizedSearch, tags, provider, format, skillLevel, sort, selection, kind };
  const currentFilterSignature = taxonomyFilterSignature(currentFilterState);
  const resultSetKey = (forPage: number) => JSON.stringify([currentFilterSignature, searchTerm, view, forPage]);
  const currentResultSet = resultSetKey(page);
  const notice = pageNotice?.resultSet === currentResultSet ? pageNotice.message : null;
  useEffect(() => {
    if (pageNotice && pageNotice.resultSet !== currentResultSet) setPageNotice(null);
  }, [pageNotice, currentResultSet]);
  // "if-lost": a filter control that is still on screen keeps focus; the results
  // heading takes it only when the control went away (a removed chip).
  const filterSheetOpenRef = useRef(false);
  const requestResultsFocus = (mode: "if-lost" | "always" = "if-lost") => {
    pendingResultsFocusRef.current = mode;
    rememberScroll();
  };
  // Where the visitor was when they chose a page or filter, for Back. Read at
  // the click: the loading state shortens the document before the URL changes,
  // and the browser then moves the page up.
  const rememberScroll = () => {
    const scrollKey = currentScrollKey();
    outgoingScrollRef.current = scrollKey ? { scrollKey, offset: window.scrollY } : null;
  };

  // Task #393: GA4 `category_view` / Mixpanel `category_viewed`. Keyed on the
  // node being viewed, so paging, filtering and re-renders never re-fire it,
  // and a sibling navigation (same component, new slug) does. Only the real
  // (non-placeholder) listing names the node.
  useEffect(() => {
    if (!name || listing.isPlaceholderData) return;
    const key = `${level}:${slug}`;
    if (trackedCategoryViewRef.current === key) return;
    trackedCategoryViewRef.current = key;
    trackCategoryView(name);
  }, [level, listing.isPlaceholderData, name, slug]);

  useEffect(() => {
    if (serverSearchActive && taxonomySearch.data && !taxonomySearch.isPlaceholderData) {
      const intent = JSON.stringify([debouncedSearch, level, slug, general, selection, tags, provider, format, skillLevel, sort, kind]);
      if (lastTrackedSearchIntentRef.current === intent) return;
      lastTrackedSearchIntentRef.current = intent;
      trackSearch(debouncedSearch, taxonomySearch.data.total, `taxonomy_${level}`);
    }
  }, [debouncedSearch, format, general, kind, level, provider, selection, serverSearchActive, skillLevel, slug, sort, tags, taxonomySearch.data, taxonomySearch.isPlaceholderData]);

  useEffect(() => {
    if (!pendingResultsFocusRef.current || offline || pageError || loading || resultsLoading || !searchSettled || page > totalPages || !resultsHeadingRef.current) return;
    const mode = pendingResultsFocusRef.current;
    pendingResultsFocusRef.current = false;
    const active = document.activeElement;
    if (mode === "if-lost" && active && active !== document.body && active.getClientRects().length > 0) return;
    // The phone filter sheet owns focus while it is open.
    if (filterSheetOpenRef.current) return;
    // Below the category level an unfiltered heading is for screen readers
    // only; the results region shows a ring there.
    const heading = resultsHeadingRef.current;
    const target = heading.getBoundingClientRect().height > 1 ? heading : resultsRef.current ?? heading;
    // Never let focus() scroll: the region is taller than the screen and the
    // browser would jump to its middle. A page change scrolls by itself.
    target.focus({ preventScroll: true });
    // Only when the visitor is past the results. Below the screen (a removed
    // kind filter brings back tiles) the page stays where they clicked.
    if (mode === "if-lost" && target.getBoundingClientRect().top < 0) target.scrollIntoView({ block: "start" });
  }, [loading, offline, page, pageError, resultsLoading, resources, searchSettled, totalPages]);

  useEffect(() => {
    const node = `${level}:${slug}`;
    if (offline) {
      offlineRouteRef.current = node;
      // Once the offline panel takes over, recovery must respect any focus
      // the visitor moves into the surrounding navigation.
      pendingResultsFocusRef.current = false;
      return;
    }
    if (offlineRouteRef.current !== node || loading || resultsLoading || pageError || !resultsRef.current) return;
    offlineRouteRef.current = null;
    const active = document.activeElement;
    if (!active || active === document.body || !active.isConnected) {
      resultsRef.current.focus({ preventScroll: true });
    }
  }, [level, loading, offline, pageError, resultsLoading, resources, slug]);

  useEffect(() => {
    const pending = pendingAnalyticsRef.current;
    // paginationReady = search settled and the displayed total is not a placeholder,
    // for both the filtered (taxonomySearch) and unfiltered (listing) sources.
    if (!pending || !paginationReady) return;
    if (pending.signature !== currentFilterSignature) return;
    const surface = `taxonomy_${level}`;
    if (pending.kind === "sort") trackSortChange(pending.value, surface, total);
    else if (pending.kind === "tag") trackTagInteraction(pending.value, pending.tagAction ?? "apply", surface, total);
    else trackFilterUsage(pending.type, pending.value, total, surface);
    pendingAnalyticsRef.current = null;
  }, [currentFilterSignature, level, paginationReady, total]);

  // A ?page= spelling the server also rejects (0, -5, abc, 1e3, 007) shows
  // page 1; say so rather than rewriting the URL silently.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("page");
    if (raw !== null && strictUrlPage(raw) === null) {
      setPageNotice({ message: pageAdjustedMessage(raw, 1), resultSet: resultSetKey(1) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydratedRoute]);

  const urlSyncInitialized = useRef(false);
  const syncedRoute = useRef(hydratedRoute);
  const replaceNextUrlSync = useRef(false);
  const pushSnapshot = useRef("");
  useEffect(() => {
    if (page > totalPages && paginationReady) {
      // Correct the URL in place: Back to it would only clamp again.
      replaceNextUrlSync.current = true;
      setPageNotice({ message: pageAdjustedMessage(page, totalPages), resultSet: resultSetKey(totalPages) });
      setPage(totalPages);
    }
  }, [page, paginationReady, totalPages]);
  const stateHref = `${routeFor(level, slug)}${stateQuery.size ? `?${stateQuery}` : ""}`;
  // Search text is left out so typing replaces the entry instead of pushing.
  const snapshot = JSON.stringify([page, selection, tags, provider, format, skillLevel, sort, kind, general, view]);
  useEffect(() => {
    // State just hydrated from a navigation (link, Back/Forward) may still be
    // canonicalised, but that rewrite must not add a history entry.
    const fromUrl = syncedRoute.current !== hydratedRoute;
    const current = `${window.location.pathname}${window.location.search}`;
    // Browser Back/Forward to another route fires this effect (location dep)
    // while this listing is still mounted. Writing our href then would
    // overwrite the entry the user just navigated to and trap them here
    // (Back from a category never reached Home). Only sync while the
    // document is still on this listing's own path.
    if (!samePath(window.location.pathname, routeFor(level, slug))) return;
    // Let the clamp commit first: normalizing view/sort here would consume
    // its replacement flag while the URL still names the unavailable page.
    if (paginationReady && page > totalPages) return;
    if (page > 1 && !paginationReady && strictUrlPage(new URLSearchParams(window.location.search).get("page")) === page) return;
    const outgoingScroll = outgoingScrollRef.current;
    outgoingScrollRef.current = null;
    if (current !== stateHref) {
      const shouldPush = urlSyncInitialized.current && !fromUrl && !replaceNextUrlSync.current && pushSnapshot.current !== snapshot;
      window.history[shouldPush ? "pushState" : "replaceState"]({}, "", stateHref);
      if (shouldPush && outgoingScroll) {
        // pushState's automatic save may see a loading-clamped offset instead
        // of the outgoing entry's pre-click position.
        try {
          sessionStorage.setItem(outgoingScroll.scrollKey, String(outgoingScroll.offset));
        } catch {
          // Storage unavailable: restoration degrades as in nav-history.
        }
      }
      // Cleared only by the write it was set for: the page clamp sets it in
      // the same commit as a sync that has nothing to write yet.
      replaceNextUrlSync.current = false;
    }
    urlSyncInitialized.current = true;
    syncedRoute.current = hydratedRoute;
    pushSnapshot.current = snapshot;
    const scrollToPage = pendingPageScrollRef.current;
    pendingPageScrollRef.current = null;
    if (!fromUrl && scrollToPage === page) {
      // Push before destination scrolling, including instant reduced motion.
      resultsRef.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    }
  }, [hydratedRoute, level, location, page, paginationReady, slug, snapshot, stateHref, totalPages]);

  // An empty tile is a dead end: a subcategory with no approved resources, or
  // one the kind filter has ruled out. The crawler HTML hides them too.
  const childTiles = listingData?.children.filter((child) => child.count > 0) ?? [];
  // Tile counts follow the kind filter only; a search or any other filter
  // narrows the results below but not the tiles, so name what they ignore (CV01).
  const ignoredFilters = [
    serverSearchActive && "search",
    tags.length > 0 && "tag",
    provider && "provider",
    format && "format",
    skillLevel && "skill level",
  ].filter((name): name is string => Boolean(name));
  // While a new listing loads, the tiles still hold the previous counts, so the
  // caveat waits for the counts it describes.
  // Prose for the note (PV-01): "the search", "the tag filter",
  // "the search and tag filter", "the search, tag and provider filters".
  const filterCount = ignoredFilters.filter((name) => name !== "search").length;
  const ignoredList = ignoredFilters.length > 1
    ? `${ignoredFilters.slice(0, -1).join(", ")} and ${ignoredFilters[ignoredFilters.length - 1]}`
    : ignoredFilters[0] ?? "";
  const ignoredNoun = filterCount === 0 ? "" : filterCount > 1 ? " filters" : " filter";
  const tileCountsIgnore = listing.isPlaceholderData || !ignoredList ? "" : `the ${ignoredList}${ignoredNoun}`;
  const tileScopeNoun = level === "category" ? "category" : "collection";
  // The tiles' names carry the same caveat as the note above them.
  const tileScope = !tileCountsIgnore ? undefined : kind ? "kind filter only" : `${tileScopeNoun} total`;
  // The badge counts the subcategory tiles shown (those with resources), not the
  // Uncategorized tile, which is not a subcategory (RV02).
  const subcategoryCount = childTiles.length;

  // A topic with no neighbours of its own (FFmpeg is the only one in Encoding
  // Tools) continues with its parent's neighbours.
  const ownPlacement = findNavNode(nav, level, slug);
  const useParentLevel = level === "sub-subcategory" && !ownPlacement?.siblings.length;
  const siblingLevel = useParentLevel ? "subcategory" : level;
  const navPlacement = useParentLevel ? findNavNode(nav, "subcategory", ownPlacement?.parent?.slug) : ownPlacement;
  const siblingParent = navPlacement?.parent;
  const siblingAll = siblingParent
    ? { name: `All of ${siblingParent.name}`, href: routeFor(siblingLevel === "subcategory" ? "category" : "subcategory", siblingParent.slug) }
    : { name: "All categories", href: "/categories" };
  const siblingTiles = (navPlacement?.siblings ?? [])
    .filter((sibling) => sibling.slug && sibling.totalResourceCount > 0)
    .sort((a, b) => b.totalResourceCount - a.totalResourceCount)
    .slice(0, 8);

  if (loading) return <div className={`taxonomy-page taxonomy-page--${level}`} aria-busy="true"><SEOHead title={findNavNode(nav, level, slug)?.node.name ?? "Loading resources"} description="Loading catalog resources." loading /><TaxonomyHeaderSkeleton /><div className="taxonomy-grid">{Array.from({ length: 9 }).map((_, i) => <ResourceCardSkeleton key={i} />)}</div></div>;
  // An unknown top-level slug 404s from the listing endpoint. Treat that as a
  // real not-found page (with navigation), not a transient "please try again"
  // error — matching the resource-detail 404 UX. Genuine 5xx/network errors
  // still surface the retry-able error state.
  if (isNotFoundError(listing.error)) return <NotFound suggestion={findTaxonomySuggestion(nav, level, slug, search)} />;
  if (pageError) {
    return (
      <ErrorPage
        error={pageError}
        retrying={listing.isFetching || taxonomySearch.isFetching}
        onRetry={() => { void (listing.error || !listingData ? listing : taxonomySearch).refetch(); }}
      />
    );
  }
  // A filtered view's results come from the search query, so its pause is the
  // page's too. Held placeholder results render as a loading skeleton here, so
  // a paused fetch behind them (paging offline) is offline as well.
  if (offline) {
    return <OfflinePageState onRetry={() => { void listing.refetch(); if (resultsQuery !== listing) void resultsQuery.refetch(); }} testId="taxonomy-offline" />;
  }
  if (!listingData || !name) return <NotFound />;

  // C3-V1-01: the active selection keeps its option even when the kind filter
  // empties it ("Codecs (0)"); otherwise the select falls back to its first
  // option and claims "All subcategories" while the URL still filters by it.
  const selectedChild = selection.split(" › ")[0];
  const optionChildren = (listingData.children ?? [])
    .filter((child) => child.count > 0 || child.name === selectedChild)
    .flatMap((child: any) => [
      { value: child.name, count: child.count },
      ...((child.subSubcategories ?? [])
        .filter((subSub: any) => subSub.count > 0 || `${child.name} › ${subSub.name}` === selection)
        .map((subSub: any) => ({ value: `${child.name} › ${subSub.name}`, count: subSub.count }))),
    ]);
  const showScopeSelect = level !== "sub-subcategory" && optionChildren.length > 0;
  const backSlug = level === "subcategory" ? parentCategory?.slug : parentSubcategory?.slug;
  const back = level === "category" || !backSlug
    ? "/"
    : routeFor(level === "subcategory" ? "category" : "subcategory", backSlug);
  type FacetKey = "category" | "subcategory" | "subSubcategory" | "tags" | "provider" | "format" | "skillLevel" | "sort";
  const queueAnalytics = (
    next: typeof currentFilterState,
    type: string,
    value: string,
    kind: "filter" | "sort" | "tag" = "filter",
    tagAction?: "apply" | "remove",
  ) => {
    pendingAnalyticsRef.current = {
      signature: taxonomyFilterSignature(next),
      type,
      value,
      kind,
      tagAction,
    };
  };
  // One path for the subcategory select and the "Uncategorized" tile, so both
  // set the same URL state, analytics event and focus target.
  const applySelection = (nextSelection: string) => {
    const next = { ...currentFilterState, selection: nextSelection };
    setSelection(nextSelection);
    setGeneral(nextSelection === "__general__");
    setPage(1);
    queueAnalytics(next, "taxonomy_scope", nextSelection);
    requestResultsFocus();
  };
  const onFacetChange = (key: FacetKey, value: string | string[]) => {
    const next = { ...currentFilterState };
    if (key === "tags" && Array.isArray(value)) {
      // Cards and the tag menu add tags too: the server refuses an eleventh.
      if (value.length > Math.max(MAX_TAG_FILTERS, tags.length)) {
        toast({ description: TAG_LIMIT_MESSAGE });
        return;
      }
      const previous = new Set(tags.map(normalizeTag));
      const incoming = new Set(value.map(normalizeTag));
      const added = value.find(tag => !previous.has(normalizeTag(tag)));
      const removed = tags.find(tag => !incoming.has(normalizeTag(tag)));
      next.tags = value;
      setTags(value);
      queueAnalytics(next, "tag", added ?? removed ?? "multiple", "tag", added ? "apply" : "remove");
    } else if (typeof value === "string" && key === "provider") {
      next.provider = value;
      setProvider(value);
      queueAnalytics(next, key, value || "cleared");
    } else if (typeof value === "string" && key === "format") {
      next.format = value;
      setFormat(value);
      queueAnalytics(next, key, value || "cleared");
    } else if (typeof value === "string" && key === "skillLevel") {
      next.skillLevel = value;
      setSkillLevel(value);
      queueAnalytics(next, key, value || "cleared");
    } else if (typeof value === "string" && key === "sort") {
      next.sort = value;
      setSort(value);
      queueAnalytics(next, "sort", value, "sort");
    } else {
      return;
    }
    setPage(1);
    requestResultsFocus();
  };
  const removeKind = () => {
    setKind(null);
    setPage(1);
    queueAnalytics({ ...currentFilterState, kind: null }, "kind", "cleared");
    requestResultsFocus();
  };
  // One reset path. "facets" clears tags/provider/format/level/kind/sort and keeps the
  // search term and scope; "all" also clears the search term and the subcategory /
  // Uncategorized scope. Route and view stay in both cases.
  const resetFilters = (extent: "facets" | "all") => {
    const next = { ...currentFilterState, tags: [], provider: "", format: "", skillLevel: "", kind: null, sort: "default", ...(extent === "all" ? { search: "", selection: "all" } : {}) };
    if (extent === "all") {
      setSearchTerm("");
      setSelection("all");
      setGeneral(false);
    }
    setTags([]);
    setProvider("");
    setFormat("");
    setSkillLevel("");
    setKind(null);
    setSort("default");
    setPage(1);
    queueAnalytics(next, "all", "cleared");
    requestResultsFocus();
  };
  // No-arg wrapper so onClear never leaks a MouseEvent into the extent.
  const clearAllFilters = () => resetFilters("all");
  // Replaces the rejected URL rather than pushing, so Back doesn't return to it.
  const clearInvalidFilters = () => {
    replaceNextUrlSync.current = true;
    setSearchTerm("");
    setTags([]);
    setProvider("");
    setFormat("");
    setSkillLevel("");
    setKind(null);
    setSort("default");
    setPage(1);
    requestResultsFocus();
  };
  const broadenScope = () => {
    const next = { ...currentFilterState, selection: "all" };
    setSelection("all");
    setGeneral(false);
    setPage(1);
    queueAnalytics(next, "taxonomy_scope", "all");
    requestResultsFocus();
  };
  const onPage = (nextPage: number) => {
    pendingPageScrollRef.current = nextPage;
    setPage(nextPage);
    requestResultsFocus("always");
  };
  const makeHref = (nextPage: number) => {
    const next = new URLSearchParams(window.location.search);
    // Pager links never carry campaign tags.
    for (const key of Array.from(next.keys())) if (key.startsWith("utm_")) next.delete(key);
    if (nextPage > 1) next.set("page", String(nextPage)); else next.delete("page");
    return `${routeFor(level, slug)}${next.size ? `?${next}` : ""}`;
  };

  const guide = listingData.guide;
  const seoCore = guide ? guide.title : level === "category"
    ? categorySeoTitleCore(name, slug)
    : level === "subcategory"
      ? subcategorySeoTitleCore(name)
      : subSubcategorySeoTitleCore(name, parentSubcategory?.name);
  const seoDescription = guide ? guide.description : level === "category"
    ? categorySeoDescription(name, slug, total)
    : level === "subcategory"
      ? subcategorySeoDescription(name, parentCategory?.name ?? "", total)
      : subSubcategorySeoDescription(name, parentSubcategory?.name ?? "", total);
  const filterState = {
    category: "",
    subcategory: "",
    subSubcategory: "",
    tags,
    provider,
    format,
    skillLevel,
    kind,
    sort,
  };
  const broadenParams = new URLSearchParams();
  if (searchTerm.trim()) broadenParams.set(level === "category" ? "q" : "search", searchTerm);
  if (tags.length) broadenParams.set("tags", tags.join(","));
  if (provider) broadenParams.set("provider", provider);
  if (format) broadenParams.set("format", format);
  if (skillLevel) broadenParams.set("skillLevel", skillLevel);
  if (sort !== "default" && acceptedSort(sort)) broadenParams.set(level === "category" ? "sort" : "sortBy", sort);
  const broadenBase = level === "category" ? "/search" : back;
  const broadenHref = `${broadenBase}${broadenParams.size ? `?${broadenParams}` : ""}`;
  // C3-V1-03: an empty search/filter result is "Resources (0)"; "Coming soon"
  // is only for a category with nothing in it.
  const scopeNarrowed = selection !== "all" || general;
  const narrowed = serverFilterActive || scopeNarrowed;
  const scopeLabel = general ? "Uncategorized" : selection;
  // V19: an unfiltered collection with zero approved resources is empty, not a
  // filter miss — "No resources match this combination" told visitors to clear
  // filters they never set.
  const emptyCollection = listingData.totalAll === 0 && !narrowed && !normalizedSearch;
  // The tags that split this collection best, offered until something narrows
  // it. A collection that fits on one page needs no narrowing, and a tag that
  // repeats the page's own name or covers most of it would not narrow anything.
  const narrowTags = level === "category" || narrowed || listingData.totalAll <= PAGE_SIZE ? [] : listingData.tags
    .filter(({ tag, count }) => count >= 3 && count <= listingData.totalAll * 0.6 && normalizeTag(tag) !== normalizeTag(name))
    .slice(0, 5);
  // Keep the chosen filters when drilling down or moving between topics.
  const topicQuery = listingQuery({ searchTerm, selection: "all", general: false, tags, provider, format, skillLevel, sort, kind, page: 1, view });
  const withFilters = (href: string) => topicQuery.size ? `${href}?${topicQuery}` : href;

  return <div className={`taxonomy-page taxonomy-page--${level}`} onClickCapture={listingNavigation}>
    {/* LOCKSTEP: og-middleware marks a taxonomy page with nothing approved in it noindex, follow. */}
    <SEOHead title={pagedSeoTitleCore(seoCore, currentPage)} description={pagedSeoDescription(seoDescription, currentPage, totalPages)} category={name} resourceCount={listingData.totalAll} pageParam={currentPage} noindex={listingData.totalAll === 0} follow={listingData.totalAll === 0} />
    {level === "category" ? <Button asChild variant="ghost" size="sm" className="taxonomy-back"><Link href="/categories"><ArrowLeft size={12} aria-hidden="true" />Browse</Link></Button> :
      <nav className="taxonomy-breadcrumbs" data-nav-area="breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span>
        {parentCategory && <><Link href={withFilters(routeFor("category", parentCategory.slug))}>{parentCategory.name}</Link><span aria-hidden="true">/</span></>}
        {level === "sub-subcategory" && parentSubcategory && <><Link href={withFilters(routeFor("subcategory", parentSubcategory.slug))}>{parentSubcategory.name}</Link><span aria-hidden="true">/</span></>}
        <span aria-current="page">{name}</span>
      </nav>}
    <header className="taxonomy-header">
      {level === "category" && <div className="eyebrow taxonomy-eyebrow"><span aria-hidden="true">{categoryMarks[slug] ?? name.slice(0, 1)}</span>CATEGORY · {name.toUpperCase()}</div>}
      <h1 className="taxonomy-title page-title">{level === "category" ? name : <><span className="serif-italic taxonomy-title-accent">{displayName!.split(" ")[0]}</span>{displayName!.includes(" ") ? ` ${displayName!.split(" ").slice(1).join(" ")}` : ""}</>}</h1>
    <section aria-labelledby="taxonomy-scope-heading" data-seo-section="taxonomy-intro">
      <h2 id="taxonomy-scope-heading" className="sr-only">About this collection</h2>
      {/* Every level carries the same collection introduction as the crawler
          markup (text parity), but the frozen design paints it only on the
          category page; below that it stays screen-reader-only. */}
      <p className={level === "category" ? "taxonomy-description" : "sr-only"}>{tags.length > 0 ? (listingData.scopeIntroTagged ?? listingData.scopeIntro) : listingData.scopeIntro}</p>
    </section>
     <div className="taxonomy-summary"><span className="chip accent">{listingData.totalAll} {resourceNoun(listingData.totalAll)}{tags.length > 0 ? " in total" : ""}</span>{level === "category" && subcategoryCount > 0 && <span className="chip">{subcategoryCount} {subcategoryCount === 1 ? "subcategory" : "subcategories"}</span>}{level !== "category" && parentCategory && <span>in {parentCategory.name}</span>}<button ref={toolsToggleRef} type="button" className="btn ghost taxonomy-tools-toggle" aria-expanded={toolsOpen} aria-controls="taxonomy-tools-panel" onClick={() => setToolsOpen(value => !value)}><SlidersHorizontal className="taxonomy-tools-toggle__icon" aria-hidden="true" /><span className="taxonomy-tools-toggle__label">{toolsOpen ? "Close filters" : "Search & filter"}</span></button></div>
      {narrowTags.length > 0 && <p className="taxonomy-narrow text-sm text-muted-foreground" data-nav-area="narrow" data-testid="taxonomy-narrow">Narrow by tag:{" "}{narrowTags.map(({ tag, count }) => <a key={tag} href={`${routeFor(level, slug)}?tags=${encodeURIComponent(tag)}`} className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4 hover:opacity-80" aria-label={tileLabel(`#${tagDisplayName(tag)}`, count)} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return; event.preventDefault(); onFacetChange("tags", [tag]); }}>#{tagDisplayName(tag)} ({count})</a>)}</p>}
    </header>
    {notice && <div role="status" data-testid="notice-page-adjusted" className="mt-4 rounded border p-3 text-sm">{notice}<button type="button" className="btn ghost ml-2 min-h-8 max-lg:min-h-11" onClick={() => { setPageNotice(null); /* C6-SWEEP-07: notice unmounts; focus the toggle beside it */ toolsToggleRef.current?.focus({ preventScroll: true }); }}>Dismiss</button></div>}
    {/* Directly under the header's toggle: after the subcategory tiles the
        opened panel landed below the fold at 1440x900 and the click looked inert. */}
    <div id="taxonomy-tools-panel" className={`taxonomy-controls taxonomy-production-controls ${toolsOpen ? "taxonomy-production-controls--open" : ""} flex flex-col gap-4`}><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input ref={searchInputRef} className="pl-10" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1); }} placeholder={`Search in ${name}...`} id="taxonomy-search-resources" name="q" aria-label={`Search in ${name}`} data-testid="input-search-resources" /></div>
       {showScopeSelect && <select id="taxonomy-subcategory-filter" name="subcategory" className="select min-h-11" aria-label={`Limit ${name} by subcategory`} value={selection} onChange={(event) => applySelection(event.target.value)} data-testid="select-subcategory-filter"><option value="all">All subcategories</option>{listingData.generalCount > 0 && <option value="__general__">Uncategorized ({listingData.generalCount})</option>}{optionChildren.map((item) => <option key={item.value} value={item.value}>{item.value} ({item.count})</option>)}</select>}
       <select id="taxonomy-kind-filter" name="kind" className="select min-h-11" aria-label="Limit by resource kind" value={kind ?? ""} onChange={(event) => { const nextKind = parseKindParam(event.target.value); setKind(nextKind); setPage(1); requestResultsFocus(); }} data-testid="select-kind-filter"><option value="">All resource kinds</option>{RESOURCE_KIND_VALUES.map((value) => <option key={value} value={value}>{RESOURCE_KIND_LABELS[value]}</option>)}</select>
       <AdvancedFilter selectedTags={tags} sortBy={sort} availableTags={listingData.tags} onTagsChange={(value) => onFacetChange("tags", value)} onSortChange={(value) => onFacetChange("sort", value)} showCountSorts={false} showTagFilter={false} />
       <div className="taxonomy-view-toggle-row" aria-label="View mode">
         <span className="eyebrow">View</span>
         <ViewModeToggle
           value={view}
           onChange={(mode) => {
             rememberScroll();
             setView(mode);
             safeSetItem("awesome-list-view-mode", mode);
           }}
         />
       </div>
    </div>
    {/* LOCKSTEP: og-middleware prints the guide on the same page, the unfiltered first one. */}
    {guide && currentPage === 1 && !narrowed && <section className="taxonomy-guide" data-nav-area="guide" data-seo-section="topic-guide" aria-labelledby="taxonomy-guide-heading" data-testid="taxonomy-guide">
      <h2 id="taxonomy-guide-heading">{guide.heading}</h2>
      <p>{guide.body}</p>
      {guide.picks.length > 0 && <ul>{guide.picks.map((pick) => <li key={pick.id}><Link href={`/resource/${pick.id}`}><strong>{pick.title}</strong><span>{pick.why}</span></Link></li>)}</ul>}
    </section>}
    {level !== "sub-subcategory" && childTiles.length > 0 && <section className="taxonomy-children" data-nav-area="topics" aria-labelledby="taxonomy-children-heading"><h2 id="taxonomy-children-heading">{level === "category" ? "Subcategories" : "Topics"}</h2>{tileCountsIgnore && !countsPending && <p className="taxonomy-tile-note text-sm text-muted-foreground" data-testid="text-tile-totals-note">{kind ? `Tile counts follow the kind filter but ignore ${tileCountsIgnore}.` : `Tile counts are totals for the whole ${tileScopeNoun} and ignore ${tileCountsIgnore}.`}</p>}<div className="taxonomy-child-grid">{childTiles.map((child, index) => <Link key={child.slug} className="taxonomy-child card hoverable" style={{ animationDelay: `${index * 30}ms` }} href={withFilters(routeFor(level === "category" ? "subcategory" : "sub-subcategory", child.slug))} aria-label={tileLabel(child.name, child.count, tileScope)}><span>{child.name}</span>{" "}<span className="chip mono">{formatTileCount(child.count)}</span></Link>)}{/* Resources filed directly under this collection have no child page;
        without this tile the grid summed short of the category total. */}{listingData.generalCount > 0 && <a className="taxonomy-child card hoverable" style={{ animationDelay: `${childTiles.length * 30}ms` }} href={`${routeFor(level, slug)}?${general ? "" : "filter=general"}${kind ? `${general ? "" : "&"}kind=${kind}` : ""}`.replace(/\?$/, "")} aria-current={general ? "true" : undefined} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return; event.preventDefault(); applySelection(general ? "all" : "__general__"); }} data-testid="taxonomy-child-uncategorized" aria-label={tileLabel("Uncategorized", listingData.generalCount, tileScope)}><span>Uncategorized</span>{" "}<span className={`chip mono${general ? " accent" : ""}`}>{formatTileCount(listingData.generalCount)}</span></a>}</div></section>}
    {/* C9-V1-02: active filters stay visible while the tools panel is closed. */}
    <div className="taxonomy-active-filters">{!toolsOpen && scopeNarrowed && <button type="button" className="btn ghost search-filter-chip" aria-label={`Remove filter “${scopeLabel}”`} onClick={broadenScope} data-testid="chip-taxonomy-scope">{scopeLabel}<X className="h-3.5 w-3.5" aria-hidden="true" /></button>}{!toolsOpen && normalizedSearch && <button type="button" className="btn ghost search-filter-chip" aria-label={`Remove search “${normalizedSearch}”`} onClick={() => { setSearchTerm(""); setPage(1); requestResultsFocus(); }}>Search: “{normalizedSearch}”<X className="h-3.5 w-3.5" aria-hidden="true" /></button>}<ActiveFilters facets={taxonomySearch.data?.facets} state={filterState} onChange={onFacetChange} onClear={clearAllFilters} kind={kind} onRemoveKind={removeKind} defaultSort="default" /></div>
    <div className="taxonomy-results-layout">
      <div className={`taxonomy-production-controls ${toolsOpen ? "taxonomy-production-controls--open" : ""}`} aria-busy={toolsOpen && taxonomySearch.isLoading}><SearchFilters kind={kind} state={filterState} facets={taxonomySearch.data?.facets} onChange={onFacetChange} onClear={clearAllFilters} onSheetOpenChange={(open) => { filterSheetOpenRef.current = open; }} hideTaxonomyFacets otherControls={["search", ...(showScopeSelect ? ["subcategory"] : []), "resource kind", "sort"]} /></div>
      <div className="min-w-0 flex-1">
        <div ref={resultsRef} data-nav-area="results" tabIndex={-1} className="space-y-4" aria-busy={resultsLoading} aria-labelledby="taxonomy-results-heading" data-testid="taxonomy-results-region">
          {/* The listing's single count statement: visible range, matching total,
              and — only while a filter narrows the collection — what it was
              narrowed from. */}
           {/* Below the category level the count stays screen-reader-only until
               something narrows the list; a scope selection narrows it too. */}
           <div className={`taxonomy-results-heading-row${narrowed ? " taxonomy-results-heading-row--narrowed" : ""}`}><h2 ref={resultsHeadingRef} tabIndex={-1} aria-live="polite" id="taxonomy-results-heading" data-testid="text-results-count" data-total={countsPending ? undefined : total}>{countsPending ? "Updating results…" : level === "category" ? (total > 0 || narrowed ? `Resources (${total})` : "Coming soon") : narrowed ? `${total} of ${listingData.totalAll} ${resourceNoun(listingData.totalAll)} ${total === 1 ? "matches" : "match"}` : <span className="sr-only">{total} {resourceNoun(total)}</span>}</h2></div>
          {(listingData.scope.ignoredSubcategory || listingData.scope.ignoredSubSubcategory) && <div role="status" data-testid="notice-unknown-subcategory" className="rounded border p-3 text-sm">“{selection}” isn't a subcategory of {name}, so that filter was ignored.<button type="button" className="btn ghost ml-2 min-h-8 max-lg:min-h-11" onClick={broadenScope}>Remove it</button></div>}
          {serverSearchActive && !taxonomySearch.isPlaceholderData && taxonomySearch.data?.search?.mode === "fuzzy" && taxonomySearch.data.search.suggestion && <div className="flex flex-wrap items-center justify-center gap-2 rounded border p-3 text-sm" role="status" data-testid="notice-taxonomy-search-suggestion"><span>No exact matches. Did you mean</span><Button variant="link" className="h-auto p-0" onClick={() => { setSearchTerm(taxonomySearch.data!.search!.suggestion!); setPage(1); /* C6-SWEEP-08: the notice unmounts with this button; the input is display:none while the tools panel is closed, so fall back to the results region */ const input = searchInputRef.current; if (input && input.offsetParent !== null) input.focus(); else resultsRef.current?.focus({ preventScroll: true }); }}>{taxonomySearch.data.search.suggestion}</Button><span>?</span></div>}
          {invalidFilters ? <StatePanel tone="error" label="Invalid filters" title="These filters can’t be applied" inline testId="taxonomy-invalid-filters" actions={<Button variant="outline" onClick={clearInvalidFilters} data-testid="button-clear-invalid-filters">Clear invalid filters</Button>}>{invalidFilters.message}</StatePanel>
             : resultsLoading ? <div className="taxonomy-grid" data-testid="taxonomy-results-loading">{Array.from({ length: 6 }).map((_, index) => <ResourceCardSkeleton key={index} />)}</div>
             : resources.length === 0 ? <StatePanel tone="empty" label={emptyCollection ? "No resources" : "No matches"} title={emptyCollection ? "No resources here yet" : "No resources match this combination"} inline testId="empty-resources" actions={<>{(tags.length > 0 || provider || format || skillLevel || kind || sort !== "default") && <Button variant="outline" onClick={() => resetFilters("facets")} data-testid="button-clear-taxonomy-filters">Clear filters</Button>}{normalizedSearch && <Button variant="ghost" onClick={() => { setSearchTerm(""); setPage(1); requestResultsFocus(); }} data-testid="button-clear-taxonomy-search">Clear search</Button>}{(selection !== "all" || general) ? <Button variant="secondary" onClick={broadenScope} data-testid="button-broaden-taxonomy-scope">Show all in {name}</Button> : <Button asChild variant="secondary"><Link href={broadenHref} data-testid="link-broaden-taxonomy-scope">{level === "category" ? `Search all of ${siteName}` : "Search the broader category"}</Link></Button>}</>}>{emptyCollection ? `Nothing has been approved for this ${level === "category" ? "category" : "collection"} yet. Browse the wider catalog in the meantime.` : "Clear a filter, remove the search, or broaden where you're looking."}</StatePanel> :
            <div className={view === "grid" ? "taxonomy-grid" : view === "list" ? "flex flex-col gap-2" : "grid grid-cols-2 gap-3 sm:[grid-template-columns:repeat(auto-fill,minmax(170px,1fr))]"}>{resources.map((resource: any, index: number) => {
               const normalized = {
                 ...resource,
                 id: String(resource.id ?? ""),
                 title: resource.title,
                 url: resource.url,
                 description: resource.description ?? "",
                 name: resource.title,
                 category: level === "category" ? name : parentCategory?.name,
                 tags: resource.tags ?? resource.metadata?.tags ?? [],
               };
              if (view === "list") return <ResourceListRow key={`${normalized.id}-${index}`} resource={normalized} />;
              if (view === "compact") return <ResourceCompactCard key={`${normalized.id}-${index}`} resource={normalized} />;
                return <ResourceCard key={`${normalized.id}-${index}`} variant="taxonomy" resource={normalized} fullResource={resource} onTagClick={(tag) => onFacetChange("tags", tags.some(old => normalizeTag(old) === normalizeTag(tag)) ? tags : [...tags, tag])} />;
            })}</div>}
          {/* Page navigation stays visible whenever the collection spans more
              than one page: it is primary navigation, not a filter tool. */}
          {totalPages > 1 && !countsPending && <div className="taxonomy-pagination" data-nav-area="pagination"><Paginator currentPage={currentPage} totalPages={totalPages} makeHref={makeHref} onNavigate={onPage} onPageAdjusted={(requested, adjusted) => setPageNotice({ message: pageAdjustedMessage(requested, adjusted), resultSet: resultSetKey(adjusted) })} /></div>}
        </div>
      </div>
    </div>
    {/* Where next: most visitors who land on a subcollection leave from it,
        and below lg the sidebar listing its neighbours is hidden. */}
    {siblingTiles.length > 0 && <section className="taxonomy-children taxonomy-siblings" data-nav-area="siblings" aria-labelledby="taxonomy-siblings-heading" data-testid="taxonomy-siblings"><h2 id="taxonomy-siblings-heading">{siblingParent ? `More in ${siblingParent.name}` : "Other categories"}</h2><div className="taxonomy-child-grid">{siblingTiles.map((sibling) => <Link key={sibling.slug} className="taxonomy-child card hoverable" href={withFilters(routeFor(siblingLevel, sibling.slug))} aria-label={tileLabel(sibling.name, sibling.totalResourceCount)}><span>{sibling.name}</span>{" "}<span className="chip mono">{formatTileCount(sibling.totalResourceCount)}</span></Link>)}<Link className="taxonomy-child card hoverable" href={siblingParent ? withFilters(siblingAll.href) : siblingAll.href} data-testid="taxonomy-siblings-parent"><span>{siblingAll.name}</span><span aria-hidden="true">→</span></Link></div></section>}
  </div>;
}
