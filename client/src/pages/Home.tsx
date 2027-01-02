import StatePanel, { RetryButton } from "@/components/layout/StatePanel";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { focusPageHeading } from "@/hooks/focus-handoff";
import { Link, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Category, Resource, Subcategory } from "@/types/awesome-list";
import {
  fetchKindCounts,
  STRIP_KINDS,
  visibleNavCategories,
  type AwesomeListNav,
  type AwesomeListNavNode,
  type ResourceKindCounts,
} from "@/lib/static-data";
import {
  countNestedGroups,
  countVisibleSubcategories,
  isRealCategory,
} from "@shared/catalog-counts";
import {
  resolveResourceKindFrom,
  type ResourceKind,
} from "@shared/resourceKinds-core";
import SEOHead from "@/components/layout/SEOHead";
import { useToast } from "@/hooks/use-toast";
import { MAX_TAG_FILTERS, TAG_LIMIT_MESSAGE } from "@shared/tagNormalize";
import { homeSeoTitle, homeSeoDescription } from "@shared/seo-templates";
import { taxonomyScopeIntro } from "@shared/seo-content-templates";
import { useAuth } from "@/hooks/useAuth";
import { normalizeTag, parseTagsParam } from "@/lib/tags";
import { trackFilterUsage, trackSortChange, trackTagInteraction } from "@/lib/analytics";
import { writeFilterParams } from "@/lib/url-filter-state";
import { processAwesomeListData } from "@/lib/parser";
import { fetchStaticAwesomeList } from "@/lib/static-data";
import { queryUnavailableReason } from "@/lib/query-availability";
import { useLearningPreferences } from "@/hooks/use-learning-preferences";
import { DEFAULT_LEARNING_PREFERENCES } from "@shared/onboarding-values";
import { useHomeLayout } from "@/components/home/use-home-layout";
import { useLegacyReadmeAnchor } from "@/lib/legacy-readme-anchor";
import HomePresentation, {
  type HomeCategoryView,
  type HomeStats,
} from "@/components/home/HomePresentation";
import { kindStatusText } from "@/components/home/home-kind-status";
import "@/styles/pages/home.css";

// Account-only home features remain available in an explicit account context
// (?context=account or ?account=1). Keeping these chunks and their UI out of the
// default index preserves the canonical reference-book geometry for anonymous
// and signed-in visitors alike.
const AIRecommendationsPanel = lazy(
  () => import("@/components/ui/ai-recommendations-panel"),
);
const ContinueLearningPreview = lazy(
  () => import("@/components/learning/ContinueLearningPreview"),
);
const AdvancedFilter = lazy(() => import("@/components/ui/advanced-filter"));

function AccountFeatureFallback({ label }: { label: string }) {
  return (
    <div
      className="skeleton h-28"
      aria-busy="true"
      aria-label={label}
      data-testid="home-account-feature-skeleton"
    />
  );
}

function FilterControlsFallback() {
  return (
    <div
      className="flex w-full flex-wrap gap-2"
      aria-busy="true"
      aria-label="Loading filter controls"
      data-testid="filter-controls-skeleton"
    >
      <div className="skeleton h-11 w-36" />
      <div className="skeleton h-11 w-full sm:w-[180px]" />
    </div>
  );
}

/** Longest the page stays a skeleton for the type counts alone. */
const KIND_COUNTS_MAX_WAIT_MS = 2000;

interface HomeProps {
  nav?: AwesomeListNav;
  navLoading: boolean;
}

interface HomeApiResource extends Resource {
  // Public /api/home currently exposes this additive convenience flag. The
  // featured list itself remains authoritative, so this is optional here.
  featured?: boolean;
}

interface HomeApiResponse {
  total: number;
  approvedThisWeek: number;
  featuredCount: number;
  recent: HomeApiResource[];
  featured: HomeApiResource[];
}

interface DisplayCategory {
  name: string;
  slug: string;
  count: number;
  teaser?: { title: string; description: string };
  subcategories: AwesomeListNavNode[];
}

import { categoryGlyph } from "@/lib/category-glyph";

function categoryIcon(name: string, slug: string): string {
  return categoryGlyph(slug || name);
}

function getAllResources(category: Category): Resource[] {
  let all = [...(category.resources ?? [])];
  for (const subcategory of category.subcategories ?? []) {
    all = all.concat(subcategory.resources ?? []);
    for (const nested of subcategory.subSubcategories ?? []) {
      all = all.concat(nested.resources ?? []);
    }
  }
  return all;
}

function getAllSubcategoryResources(subcategory: Subcategory): Resource[] {
  let all = [...(subcategory.resources ?? [])];
  for (const nested of subcategory.subSubcategories ?? []) {
    all = all.concat(nested.resources ?? []);
  }
  return all;
}

function resourceMatchesTags(resource: Resource, selectedTags: Set<string>): boolean {
  const tags = (Array.isArray(resource.tags)
    ? resource.tags
    : Array.isArray(resource.metadata?.tags)
      ? resource.metadata.tags
      : []
  );
  return tags.some((tag) => typeof tag === "string" && selectedTags.has(normalizeTag(tag)));
}

function resolvedKindOf(resource: Resource): ResourceKind {
  return (
    resource.resolvedKind ??
    resolveResourceKindFrom({
      storedKind: resource.kind,
      tags: resource.tags ?? resource.metadata?.tags,
      taxonomy: [
        resource.category,
        resource.subcategory,
        resource.subSubcategory,
        ...(resource.metadata?.sourceCategories ?? []),
      ],
    }).kind
  );
}


function isFeaturedResource(resource: Resource): boolean {
  const metadataFeatured = resource.metadata?.featured;
  return metadataFeatured === true || metadataFeatured === "true";
}

function resourceRecencyValue(resource: Resource): number {
  const timestamp = Date.parse(String(resource.createdAt ?? ""));
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function truncateAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.substring(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.5 ? cut.substring(0, lastSpace) : cut).replace(/[\s.,;:!?]+$/, "")}…`;
}

function HomeSkeleton({
  layout,
  nav,
}: {
  layout: "index" | "curated";
  nav?: AwesomeListNav;
}) {
  const knownCategories = (nav?.categories ?? []).filter((category) =>
    isRealCategory(category.name),
  );
  const categorySkeletons =
    knownCategories.length > 0
      ? knownCategories
      : Array.from({ length: 9 }, () => undefined);

  return (
    <div className="home-page" aria-busy="true" aria-live="polite" data-testid="home-skeleton">
      <div className="home-meta-row">
        <div className="home-skeleton-line home-skeleton-eyebrow" />
        <div className="home-skeleton-kinds">
          {Array.from({ length: 5 }).map((_, index) => (
            <div className="home-skeleton-chip" key={index} />
          ))}
        </div>
      </div>
      {layout === "index" ? (
        <>
          <div className="home-skeleton-line home-skeleton-index-title" />
          <div className="home-skeleton-line home-skeleton-index-search" />
        </>
      ) : (
        <div className="home-hero">
          <div className="home-skeleton-line home-skeleton-hero-title" />
          <div className="home-skeleton-line home-skeleton-hero-lede" />
          <div className="home-skeleton-line home-skeleton-hero-actions" />
        </div>
      )}
      <div className="home-stat-strip home-stat-strip-skeleton">
        {Array.from({ length: 4 }).map((_, index) => (
          <div className="home-stat-cell" key={index}>
            <div className="home-skeleton-line home-skeleton-stat-label" />
            <div className="home-skeleton-line home-skeleton-stat-value" />
            <div className="home-skeleton-line home-skeleton-stat-sub" />
          </div>
        ))}
      </div>
      {layout === "index" ? (
        <div className="home-index-grid home-index-grid-skeleton">
          <div className="home-category-grid">
            {categorySkeletons.map((category, index) => (
              <div className="home-category-section" key={category?.slug ?? index}>
                <div className="home-skeleton-line home-skeleton-category" />
                {(category?.subcategories ?? Array.from({ length: 3 }, () => undefined)).slice(0, 6).map(
                  (_, row) => (
                    <div className="home-skeleton-line home-skeleton-row" key={row} />
                  ),
                )}
              </div>
            ))}
          </div>
          <div className="home-skeleton-rail">
            <div className="home-skeleton-line home-skeleton-rail-heading" />
            {Array.from({ length: 5 }).map((_, index) => (
              <div className="home-skeleton-line home-skeleton-recent" key={index} />
            ))}
            <div className="home-skeleton-contribute" />
          </div>
        </div>
      ) : (
        <div className="home-curated-skeleton">
          <div className="home-skeleton-line home-skeleton-section-heading" />
          <div className="home-resource-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="home-skeleton-resource-card" key={index}>
                <div className="home-skeleton-line home-skeleton-card-title" />
                <div className="home-skeleton-line home-skeleton-card-copy" />
                <div className="home-skeleton-line home-skeleton-card-copy short" />
              </div>
            ))}
          </div>
          <div className="home-skeleton-line home-skeleton-section-heading" />
          <div className="home-curated-category-grid">
            {categorySkeletons.map((category, index) => (
              <div className="home-skeleton-resource-card" key={category?.slug ?? index}>
                <div className="home-skeleton-line home-skeleton-card-title" />
                <div className="home-skeleton-line home-skeleton-card-copy short" />
              </div>
            ))}
          </div>
          <div className="home-skeleton-line home-skeleton-section-heading" />
          <div className="home-skeleton-recent-table">
            {Array.from({ length: 5 }).map((_, index) => (
              <div className="home-skeleton-line home-skeleton-recent" key={index} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CatalogError({ onRetry, message }: { onRetry: () => void; message: string }) {
  return (
    <StatePanel tone="error" label="Error · unavailable" title="We couldn't load the catalog" headingLevel={1}
      actions={<RetryButton onRetry={onRetry} testId="button-retry-catalog" />}>
      {message}
    </StatePanel>
  );
}

function AccountFeatures({
  isAuthenticated,
  showOnboardingInvitation,
  preferences,
  saveLearningPreferences,
  dismissingPreferences,
}: {
  isAuthenticated: boolean;
  showOnboardingInvitation: boolean;
  preferences: ReturnType<typeof useLearningPreferences>["preferences"];
  saveLearningPreferences: ReturnType<typeof useLearningPreferences>["savePreferences"];
  dismissingPreferences: boolean;
}) {
  return (
    <div className="home-account-context" data-testid="home-account-context">
      {isAuthenticated ? (
        <Suspense
          fallback={<AccountFeatureFallback label="Loading your learning progress" />}
        >
          <ContinueLearningPreview />
        </Suspense>
      ) : null}

      {showOnboardingInvitation ? (
        <Card
          className="border-[var(--accent)] bg-[var(--surface-2)]"
          data-testid="card-onboarding-invitation"
        >
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <p className="eyebrow">Optional · about two minutes</p>
              <h2 className="mt-1 font-sans text-lg font-semibold">
                Make personalized recommendations more relevant
              </h2>
              <p className="mt-1 text-sm text-[color:var(--text-2)]">
                Tell us what you want to learn. Browsing and public search stay
                available—and unchanged—whether you finish this or not.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Button asChild size="sm">
                <Link
                  href={`/onboarding?step=${preferences?.onboardingStep ?? 1}`}
                  data-testid="link-continue-onboarding"
                >
                  {preferences?.onboardingStatus === "in_progress"
                    ? "Continue setup"
                    : "Choose preferences"}
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={dismissingPreferences}
                onClick={() =>
                  saveLearningPreferences({
                    preferredCategories:
                      preferences?.preferredCategories ??
                      DEFAULT_LEARNING_PREFERENCES.preferredCategories,
                    skillLevel:
                      preferences?.skillLevel ?? DEFAULT_LEARNING_PREFERENCES.skillLevel,
                    learningGoals:
                      preferences?.learningGoals ?? DEFAULT_LEARNING_PREFERENCES.learningGoals,
                    preferredResourceTypes:
                      preferences?.preferredResourceTypes ??
                      DEFAULT_LEARNING_PREFERENCES.preferredResourceTypes,
                    timeCommitment:
                      preferences?.timeCommitment ??
                      DEFAULT_LEARNING_PREFERENCES.timeCommitment,
                    onboardingStatus: "dismissed",
                    onboardingStep: preferences?.onboardingStep ?? 1,
                  })
                }
                data-testid="button-dismiss-onboarding-invitation"
              >
                Not now
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="home-account-recommendations">
        <div className="mb-4 space-y-2">
          <Link
            href="/recommendations"
            className="flex w-fit items-center gap-2 text-inherit no-underline transition-colors hover:text-[var(--accent-ink)] sm:gap-3"
            data-testid="link-recommendations-heading"
          >
            <h2 className="font-sans text-2xl font-bold tracking-tight sm:text-3xl">
              Personalized Recommendations
            </h2>
          </Link>
          <p className="text-sm text-[color:var(--text-2)] sm:text-base">
            Get personalized resource recommendations based on your interests and learning goals.
          </p>
        </div>
        {isAuthenticated ? (
          <Suspense
            fallback={<AccountFeatureFallback label="Loading personalized recommendations" />}
          >
            <AIRecommendationsPanel showHeader={false} />
          </Suspense>
        ) : (
          <Card>
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center">
              <Button asChild className="w-full sm:w-auto">
                <Link href="/sign-in">Sign in to get started</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="w-full sm:w-auto"
                data-testid="button-browse-recommendations"
              >
                <Link href="/recommendations">Browse recommendations</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function Home({ nav, navLoading }: HomeProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { layout, isLoading: layoutLoading } = useHomeLayout();
  useLegacyReadmeAnchor(nav);
  const {
    preferences,
    isLoading: preferencesLoading,
    savePreferences: saveLearningPreferences,
    isSaving: dismissingPreferences,
  } = useLearningPreferences();

  const search = useSearch();
  const currentParams = useMemo(() => new URLSearchParams(search), [search]);
  const accountContext =
    currentParams.get("context") === "account" || currentParams.get("account") === "1";
  const showOnboardingInvitation =
    accountContext &&
    isAuthenticated &&
    !preferencesLoading &&
    (!preferences ||
      preferences.onboardingStatus === "not_started" ||
      preferences.onboardingStatus === "in_progress");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("welcome") === "1") {
      toast({
        title: "Welcome to Awesome Video!",
        description:
          "Your account is ready. Bookmark resources, track journeys, and submit your own finds.",
      });
      params.delete("welcome");
      const qs = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    }
    // The welcome marker is intentionally consumed once, not on every state
    // update. This mirrors the established register-flow behavior.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The query string is the only filter state. In-page links (a featured
  // card's tag pill), writeFilterParams and Back/Forward all change it, and
  // wouter's useSearch re-renders on each of them.
  const selectedTags = useMemo(() => parseTagsParam(currentParams), [currentParams]);
  const [emptyTagParamNotice, setEmptyTagParamNotice] = useState(
    () =>
      (currentParams.has("tags") || currentParams.has("tag")) &&
      parseTagsParam(currentParams).length === 0,
  );
  const rawKind = currentParams.get("kind");
  const selectedKind: ResourceKind | null =
    rawKind && (STRIP_KINDS as readonly string[]).includes(rawKind)
      ? (rawKind as ResourceKind)
      : null;

  // Filter analytics wait for the filtered result count (the corpus loads on
  // the first tag/kind filter), like the search and taxonomy pages.
  const pendingAnalyticsRef = useRef<
    | { kind: "sort"; value: string }
    | { kind: "tag"; value: string; action: "apply" | "remove" }
    | { kind: "filter"; type: string; value: string }
    | null
  >(null);
  const [analyticsTick, setAnalyticsTick] = useState(0);
  const queueAnalytics = (pending: NonNullable<typeof pendingAnalyticsRef.current>) => {
    pendingAnalyticsRef.current = pending;
    setAnalyticsTick((tick) => tick + 1);
  };

  const setSelectedTags = (next: string[]) => {
    // "View all" opens these tags on /search, which refuses an eleventh.
    if (next.length > Math.max(MAX_TAG_FILTERS, selectedTags.length)) {
      toast({ description: TAG_LIMIT_MESSAGE });
      return;
    }
    const previous = new Set(selectedTags.map(normalizeTag));
    const incoming = new Set(next.map(normalizeTag));
    const added = next.find((tag) => !previous.has(normalizeTag(tag)));
    const removed = selectedTags.find((tag) => !incoming.has(normalizeTag(tag)));
    const changed = added ?? removed;
    if (changed) queueAnalytics({ kind: "tag", value: changed, action: added ? "apply" : "remove" });
    writeFilterParams({ tags: next.length === 0 ? null : next.join(",") });
  };

  const VALID_SORTS = ["default", "name-asc", "name-desc", "count-desc", "count-asc"] as const;
  type HomeSort = (typeof VALID_SORTS)[number];
  const rawSort = currentParams.get("sort");
  const sortBy: HomeSort =
    rawSort && (VALID_SORTS as readonly string[]).includes(rawSort)
      ? (rawSort as HomeSort)
      : "default";

  const handleSortChange = (next: string) => {
    const safeNext = (VALID_SORTS as readonly string[]).includes(next)
      ? (next as HomeSort)
      : "default";
    if (safeNext !== sortBy) queueAnalytics({ kind: "sort", value: safeNext });
    writeFilterParams({ sort: safeNext === "default" ? null : safeNext });
  };

  // Set by a chip tap that selects a kind; consumed once the filtered groups
  // are on screen (below). Clearing the chip moves no results, so it never sets it.
  const scrollToResultsRef = useRef(false);
  const handleKindChange = (next: ResourceKind | null) => {
    if (next !== selectedKind) queueAnalytics({ kind: "filter", type: "kind", value: next ?? "all" });
    scrollToResultsRef.current = next !== null && next !== selectedKind;
    writeFilterParams({ kind: next });
  };

  const corpusFilterActive = selectedTags.length > 0 || selectedKind !== null;
  const showFilters =
    selectedTags.length > 0 || sortBy !== "default" || currentParams.get("filters") === "1";
  const corpusQuery = useQuery<unknown>({
    queryKey: ["awesome-list-data"],
    queryFn: fetchStaticAwesomeList,
    staleTime: 1000 * 60 * 60,
    enabled: corpusFilterActive,
  });
  const { data: rawCorpus, isLoading: corpusLoading, refetch: refetchCorpus } = corpusQuery;
  const awesomeList = rawCorpus ? processAwesomeListData(rawCorpus) : undefined;

  const { data: tagsData } = useQuery<{
    total: number;
    tags: { tag: string; count: number }[];
  }>({
    queryKey: ["/api/tags"],
    staleTime: 1000 * 60 * 5,
    // The default Home never renders AdvancedFilter, so fetching the full tag
    // list there only competes with the visible Home data. Filter-bearing URLs
    // still enable this query before the lazy control can render.
    enabled: showFilters,
  });

  const homeQuery = useQuery<HomeApiResponse>({
    queryKey: ["/api/home"],
    staleTime: 1000 * 60,
  });
  const { data: homeData, isLoading: homeLoading, refetch: refetchHome } = homeQuery;

  const kindCountsQuery = useQuery<ResourceKindCounts>({
    queryKey: ["/api/resources/kinds/counts"],
    queryFn: () => fetchKindCounts(),
    staleTime: 1000 * 60,
  });
  const { data: kindCounts } = kindCountsQuery;
  // Chips drawn before their counts wrap to an extra line when the counts land
  // and push the page down. Wait for the first attempt, but only briefly: a
  // retry or refetch must never hide a page that is already on screen.
  const [kindCountsWaitOver, setKindCountsWaitOver] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setKindCountsWaitOver(true), KIND_COUNTS_MAX_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);
  // A tag filter counts its chips from the corpus, and an error card has none:
  // neither waits, and neither may fall back to waiting afterwards.
  const kindCountsUnneeded = selectedTags.length > 0 || queryUnavailableReason(homeQuery) !== null;
  useEffect(() => {
    if (kindCountsUnneeded) setKindCountsWaitOver(true);
  }, [kindCountsUnneeded]);
  const kindCountsLoading = !kindCountsWaitOver && !kindCountsUnneeded && kindCountsQuery.isLoading
    && !kindCountsQuery.isFetched && kindCountsQuery.failureCount === 0;

  // C4-V1-03: a fetch started offline is paused, not failed (no loading, no
  // error, no data), so Home rendered zero kind counts, an empty Recently
  // indexed list and "No categories match" as fact. Treat paused-without-data
  // like a failure; the paused fetches resume on their own when back online.
  const homeUnavailable = queryUnavailableReason(homeQuery);
  const kindCountsUnavailable = queryUnavailableReason(kindCountsQuery) !== null;
  const corpusUnavailable = corpusFilterActive ? queryUnavailableReason(corpusQuery) : null;

  // The pruned public taxonomy (no empty subcategories), the same tree the
  // stats, sidebar and crawler HTML list.
  const navCategories = useMemo<DisplayCategory[]>(() => {
    if (!nav?.categories) return [];
    return visibleNavCategories(nav.categories)
      .map((category) => ({
        name: category.name,
        slug: category.slug ?? "",
        count: category.totalResourceCount,
        teaser: category.teaser,
        subcategories: category.subcategories ?? [],
      }));
  }, [nav?.categories]);

  const corpusBaseCategories = useMemo(() => {
    if (!corpusFilterActive || !awesomeList?.categories) return [] as Category[];
    return awesomeList.categories.filter(category => isRealCategory(category.name));
  }, [awesomeList?.categories, corpusFilterActive]);

  // Match each resource once per filter, not once per ancestor and again
  // for both rails. The tree retains the same objects at every depth.
  const tagScopedResources = useMemo(() => {
    const tags = new Set(selectedTags.map(normalizeTag));
    const rows = corpusBaseCategories.flatMap(getAllResources);
    return tags.size ? rows.filter(row => resourceMatchesTags(row, tags)) : rows;
  }, [corpusBaseCategories, selectedTags]);
  const filteredCorpusResources = useMemo(() => selectedKind
    ? tagScopedResources.filter(row => resolvedKindOf(row) === selectedKind)
    : tagScopedResources, [selectedKind, tagScopedResources]);
  const matches = useMemo(() => new Set(filteredCorpusResources), [filteredCorpusResources]);

  const filteredCategories = useMemo<DisplayCategory[]>(() => {
    let categories: DisplayCategory[];
    if (!corpusFilterActive) {
      categories = [...navCategories];
    } else {
      categories = navCategories
        .map((navCategory) => {
          const corpusCategory = corpusBaseCategories.find(
            (category) =>
              category.slug === navCategory.slug || category.name === navCategory.name,
          );
          const count = corpusCategory
            ? getAllResources(corpusCategory).filter((resource) =>
                matches.has(resource),
              ).length
            : 0;
          return { ...navCategory, count };
        })
        .filter((category) => category.count > 0);
    }

    switch (sortBy) {
      case "name-asc":
        categories.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        categories.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case "count-desc":
        categories.sort((a, b) => b.count - a.count);
        break;
      case "count-asc":
        categories.sort((a, b) => a.count - b.count);
        break;
    }
    return categories;
  }, [corpusFilterActive, navCategories, corpusBaseCategories, matches, sortBy]);

  const tagScopedKindCounts = useMemo<ResourceKindCounts | undefined>(() => {
    if (selectedTags.length === 0) return undefined;
    const counts = { total: tagScopedResources.length } as ResourceKindCounts;
    for (const kind of STRIP_KINDS) counts[kind] = 0;
    for (const resource of tagScopedResources) {
      const kind = resolvedKindOf(resource);
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
    return counts;
  }, [selectedTags.length, tagScopedResources]);


  // The home feed is intentionally a bounded API response by default. Once a
  // kind/tag filter is active, derive both visible feeds from the authoritative
  // live corpus so a matching resource outside the default five/six records
  // is not silently omitted.
  const filteredRecent = useMemo(() => {
    if (!corpusFilterActive) return homeData?.recent ?? [];
    return filteredCorpusResources
      .map(row => ({ row, time: resourceRecencyValue(row) }))
      .sort((a, b) => b.time - a.time || Number(b.row.id) - Number(a.row.id))
      .slice(0, 5).map(item => item.row);
  }, [corpusFilterActive, filteredCorpusResources, homeData?.recent]);

  const filteredFeatured = useMemo(() => {
    if (!corpusFilterActive) return homeData?.featured ?? [];
    return filteredCorpusResources.filter(isFeaturedResource).slice(0, 8);
  }, [corpusFilterActive, filteredCorpusResources, homeData?.featured]);

  const categoriesForPresentation = useMemo<HomeCategoryView[]>(
    () =>
      filteredCategories.map((category) => {
        const corpusCategory = corpusBaseCategories.find(
          (candidate) =>
            candidate.slug === category.slug || candidate.name === category.name,
        );

        return {
          name: category.name,
          slug: category.slug,
          count: category.count,
          icon: categoryIcon(category.name, category.slug),
          description: taxonomyScopeIntro({
            name: category.name,
            level: "category",
            totalResources: category.count,
            childNames: category.subcategories.map((subcategory) => subcategory.name),
          }),
          teaserTitle: category.teaser?.title,
          teaserDescription: category.teaser
            ? truncateAtWord(category.teaser.description, 110)
            : undefined,
          subcategories: category.subcategories.map((subcategory) => {
            const corpusSubcategory = corpusCategory?.subcategories.find(
              (candidate) =>
                candidate.slug === subcategory.slug || candidate.name === subcategory.name,
            );
            const matchingResources = corpusSubcategory
              ? getAllSubcategoryResources(corpusSubcategory).filter((resource) =>
                  matches.has(resource),
                )
              : [];
            const filteredNestedCount = corpusSubcategory
              ? (corpusSubcategory.subSubcategories ?? []).filter((nested) =>
                  (nested.resources ?? []).some((resource) =>
                    matches.has(resource),
                  ),
                ).length
              : 0;

            return {
              name: subcategory.name,
              slug: subcategory.slug ?? "",
              count: corpusFilterActive ? matchingResources.length : subcategory.totalResourceCount,
              nestedCount: corpusFilterActive
                ? filteredNestedCount
                : (subcategory.subSubcategories?.length ?? 0) +
                  (subcategory.subcategories?.length ?? 0),
            };
          }).filter((subcategory) => !corpusFilterActive || subcategory.count > 0),
        };
      }),
    [
      corpusBaseCategories,
      corpusFilterActive,
      filteredCategories,
      matches,
    ],
  );

  const stats = useMemo<HomeStats>(() => {
    const realCategories = navCategories.length;
    // C8-V1-01: count only the taxonomy the public site shows.
    const rawCategories = visibleNavCategories(nav?.categories);
    return {
      total: homeData?.total ?? nav?.totalResources ?? 0,
      categories: realCategories,
      subcategories: countVisibleSubcategories(rawCategories),
      nestedGroups: countNestedGroups(rawCategories),
      featured: homeData?.featuredCount ?? homeData?.featured?.length ?? 0,
      approvedThisWeek: homeData?.approvedThisWeek ?? 0,
      matching: corpusFilterActive ? filteredCorpusResources.length : undefined,
      scopeTotal: selectedTags.length > 0 ? tagScopedResources.length : undefined,
    };
  }, [homeData, nav?.categories, nav?.totalResources, navCategories.length, corpusFilterActive, filteredCorpusResources.length, selectedTags.length, tagScopedResources.length]);

  useEffect(() => {
    const pending = pendingAnalyticsRef.current;
    if (!pending) return;
    // A tag/kind filter counts the live corpus; wait until it has loaded.
    if (corpusFilterActive && (!rawCorpus || corpusLoading)) return;
    const resultCount = corpusFilterActive ? filteredCorpusResources.length : stats.total;
    pendingAnalyticsRef.current = null;
    if (pending.kind === "sort") trackSortChange(pending.value, "home", resultCount);
    else if (pending.kind === "tag") trackTagInteraction(pending.value, pending.action, "home", resultCount);
    else trackFilterUsage(pending.type, pending.value, resultCount, "home");
  }, [analyticsTick, corpusFilterActive, rawCorpus, corpusLoading, filteredCorpusResources.length, stats.total]);

  const filters = showFilters ? (
    <Suspense fallback={<FilterControlsFallback />}>
      <AdvancedFilter
        selectedTags={selectedTags}
        sortBy={sortBy}
        availableTags={tagsData?.tags ?? []}
        onTagsChange={setSelectedTags}
        onSortChange={handleSortChange}
      />
    </Suspense>
  ) : null;

  const accountFeatures =
    accountContext ? (
      <AccountFeatures
        isAuthenticated={isAuthenticated}
        showOnboardingInvitation={showOnboardingInvitation}
        preferences={preferences}
        saveLearningPreferences={saveLearningPreferences}
        dismissingPreferences={dismissingPreferences}
      />
    ) : null;

  const isLoading =
    navLoading ||
    layoutLoading ||
    homeLoading ||
    kindCountsLoading ||
    (corpusFilterActive && !awesomeList && corpusLoading);

  // On phones the filtered groups sit far below the chip strip, so a chip tap
  // looked like it did nothing. Bring the first group into view once the
  // filtered corpus has rendered; focus stays on the chip (nothing is focused here).
  useEffect(() => {
    if (!scrollToResultsRef.current) return;
    if (!selectedKind) {
      scrollToResultsRef.current = false;
      return;
    }
    if (isLoading || !corpusFilterActive || !rawCorpus) return;
    scrollToResultsRef.current = false;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .querySelector("[data-kind-scroll-target]")
      ?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
  }, [isLoading, corpusFilterActive, rawCorpus, selectedKind]);

  // One live region for the filtered count, first in every branch below so it
  // stays mounted across the skeleton swap and exists before the first tap.
  const kindStatusLive = (
    <p className="sr-only" role="status" data-testid="home-kind-status-live">
      {isLoading || !nav ? "" : kindStatusText(stats, selectedKind)}
    </p>
  );

  if (isLoading) {
    return (
      <>
        {kindStatusLive}
        <SEOHead />
        <HomeSkeleton layout={layout === "curated" ? "curated" : "index"} nav={nav} />
      </>
    );
  }

  const corpusMissing = !awesomeList && corpusUnavailable !== null;
  if (!nav || homeUnavailable || corpusMissing) {
    const offline = (homeUnavailable ?? corpusUnavailable) === "offline";
    const message = offline
      ? "You're offline. The catalog will load when your connection is back."
      : homeUnavailable
        ? "The home index is temporarily unavailable. Please try again."
        : "We couldn't load the catalog. Please try again.";
    return (
      <>
        {kindStatusLive}
        <SEOHead />
        <CatalogError
          onRetry={() => {
            if (!nav) {
              window.location.reload();
              return;
            }
            if (homeUnavailable) void refetchHome();
            if (corpusMissing) void refetchCorpus();
          }}
          message={message}
        />
      </>
    );
  }

  return (
    <>
      {kindStatusLive}
      <SEOHead
        title={homeSeoTitle(nav.totalResources, selectedTags)}
        description={homeSeoDescription(nav.totalResources, nav.categories.length)}
      />
      <HomePresentation
        layout={layout === "curated" ? "curated" : "index"}
        categories={categoriesForPresentation}
        recent={filteredRecent}
        featured={filteredFeatured}
        stats={stats}
        kindCounts={tagScopedKindCounts ?? kindCounts}
        kindCountsError={tagScopedKindCounts ? false : kindCountsUnavailable}
        selectedKind={selectedKind}
        onKindChange={handleKindChange}
        selectedTags={selectedTags}
        onClearFilters={() => {
          queueAnalytics({ kind: "filter", type: "all", value: "cleared" });
          writeFilterParams({ tags: null, kind: null, sort: null });
        }}
        filters={filters}
        emptyTagParamNotice={
          emptyTagParamNotice && selectedTags.length === 0 ? (
            <div className="home-empty-tag-notice" role="status" data-testid="notice-empty-tag-param">
              <span>The tag filter in the link you followed was empty, so it was ignored.</span>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setEmptyTagParamNotice(false);
                  // C6-SWEEP-03: the notice unmounts with this button; focus the page h1.
                  focusPageHeading();
                  // Replace, not push: Back must not resurrect the notice.
                  writeFilterParams({ tags: null, tag: null }, "replace");
                }}
                data-testid="button-dismiss-empty-tag-param"
              >
                Dismiss
              </button>
            </div>
          ) : null
        }
        accountFeatures={accountFeatures}
      />
    </>
  );
}
