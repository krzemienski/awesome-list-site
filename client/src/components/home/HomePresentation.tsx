import { listingNavigation } from "@/lib/listing-navigation";
import { homeHeading } from "@shared/page-headings";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import type { Resource } from "@/types/awesome-list";
import { RESOURCE_KIND_LABELS, type ResourceKind } from "@shared/resourceKinds-core";
import { kindStatusText } from "@/components/home/home-kind-status";
import { STRIP_KINDS,type ResourceKindCounts } from "@/lib/static-data";
import { Badge } from "@/components/ui/badge";
import { getCategoryGlyph } from "@/components/layout/new/category-glyphs";
import { ChipButton } from "@/components/ui/chip-button";
import HomeTopTopics from "@/components/home/HomeTopTopics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { tagDisplayName, tagLandingPath, uniqueTags } from "@shared/tagNormalize";
import { handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import { afterPaint } from "@/lib/after-paint";
import { countedName } from "@/lib/a11y-labels";
import { trackResourceCardOpened, trackResourceClick, trackTagInteraction } from "@/lib/analytics";

export interface HomeSubcategoryView {
  name: string;
  slug: string;
  count: number;
  nestedCount: number;
}

export interface HomeCategoryView {
  name: string;
  slug: string;
  count: number;
  icon: ReactNode;
  subcategories: HomeSubcategoryView[];
  description?: string;
  teaserDescription?: string;
  teaserTitle?: string;
}

export interface HomeStats {
  total: number;
  categories: number;
  subcategories: number;
  nestedGroups: number;
  featured: number;
  approvedThisWeek: number;
  /** Resources matching the active kind/tag filter; undefined when unfiltered. */
  matching?: number;
  /** Resources matching the tag filter alone; undefined when no tag is active. */
  scopeTotal?: number;
}

export interface HomePresentationProps {
  layout: "index" | "curated";
  categories: HomeCategoryView[];
  recent: Resource[];
  featured: Resource[];
  stats: HomeStats;
  kindCounts?: ResourceKindCounts;
  kindCountsError?: boolean;
  selectedKind?: ResourceKind | null;
  onKindChange?: (kind: ResourceKind | null) => void;
  selectedTags: string[];
  onClearFilters: () => void;
  filters?: ReactNode;
  emptyTagParamNotice?: ReactNode;
  accountFeatures?: ReactNode;
}

/* The index lists a category's first six subcategories, then links to the rest. */
const INDEX_SUBCATEGORY_LIMIT = 6;

const COUNT_WORDS = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
  "Twenty",
] as const;

function resourceTags(resource: Resource): string[] {
  return uniqueTags(resource.tags?.length ? resource.tags : resource.metadata?.tags);
}

function resourceHref(resource: Resource): string {
  const id = String(resource.id);
  return /^\d+$/.test(id) && Number(id) > 0 ? `/resource/${id}` : resource.url;
}

function categoryShortName(resource: Resource): string {
  return resource.category?.trim() || "Index";
}

function formatCount(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "—";
}

function formatCountWord(value: number): string {
  if (Number.isInteger(value) && value >= 0 && value < COUNT_WORDS.length) {
    return COUNT_WORDS[value];
  }
  return formatCount(value);
}

function HomeArrow({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 8 H14 M10 4 L14 8 L10 12" />
    </svg>
  );
}

function isoWeekNumber(date: Date): number {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  return Math.ceil(((utcDate.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

function StatStrip({ stats, layout }: { stats: HomeStats; layout: "index" | "curated" }) {
  const resourcesSub =
    stats.matching === undefined
      ? `+${formatCount(stats.approvedThisWeek)} this week`
      : `${formatCount(stats.matching)} match this filter`;
  const featuredCell = stats.featured > 0 ? [["FEATURED", formatCount(stats.featured), "hand-picked"]] : [];
  const items =
    layout === "index"
      ? [
          ["RESOURCES", formatCount(stats.total), resourcesSub],
          ["CATEGORIES", formatCount(stats.categories), `${formatCount(stats.subcategories)} subcategories`],
          ["NESTED GROUPS", formatCount(stats.nestedGroups), "L3 depth"],
          ...featuredCell,
        ]
      : [
          ["RESOURCES", formatCount(stats.total), resourcesSub],
          ["CATEGORIES", formatCount(stats.categories), `${formatCount(stats.subcategories)} subcategories`],
          ...featuredCell,
          ["APPROVED THIS WEEK", formatCount(stats.approvedThisWeek), "newly indexed"],
        ];

  return (
    <div
      className="home-stat-strip"
      data-cells={items.length}
      data-testid="home-stat-strip"
      aria-label="Catalog statistics"
    >
      {items.map(([name, value, sub]) => (
        <div className="home-stat-cell" key={name} data-testid={`home-stat-${name.toLowerCase().replaceAll(" ", "-")}`}>
          <div className="home-stat-label mono">{name}</div>
          <div className="home-stat-value display-h">{value}</div>
          <div className="home-stat-sub">{sub}</div>
        </div>
      ))}
    </div>
  );
}

function KindStrip({
  counts,
  isError,
  selectedKind,
  onKindChange,
}: {
  counts?: ResourceKindCounts;
  isError?: boolean;
  selectedKind?: ResourceKind | null;
  onKindChange?: (kind: ResourceKind | null) => void;
}) {
  // One state drives both the visible count and the accessible name, so they
  // cannot disagree: real counts win over any stale loading/error flag.
  const pendingState = isError ? "unavailable" : "loading";
  // The tapped chip changes at once; filtering the page follows after a paint.
  const [tapped, setTapped] = useState<ResourceKind | null>();
  const cancelTapRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    cancelTapRef.current?.();
    cancelTapRef.current = null;
    setTapped(undefined);
  }, [selectedKind]);
  useEffect(() => () => cancelTapRef.current?.(), []);
  const pressedKind = tapped === undefined ? selectedKind : tapped;
  return (
    <div
      className="home-kind-strip"
      data-testid="home-kind-strip"
      aria-label="Content types in this index"
    >
      {STRIP_KINDS.map((kind) => (
        <ChipButton
          key={kind}
          type="button"
          className="home-kind-chip"
          data-testid={`home-kind-chip-${kind}`}
          aria-label={
            counts
              ? countedName(RESOURCE_KIND_LABELS[kind], counts[kind])
              : `${RESOURCE_KIND_LABELS[kind]} count ${pendingState}`
          }
          title={`Browse ${RESOURCE_KIND_LABELS[kind]}`}
          aria-pressed={pressedKind === kind}
          onClick={(event) => {
            // The first filter fetches the corpus behind the home skeleton,
            // which unmounts this chip; return focus to its remounted twin.
            handoffFocusOnUnmount(event.currentTarget, () =>
              document.querySelector<HTMLElement>(`[data-testid="home-kind-chip-${kind}"]`),
              // The page scrolls to the results itself; refocusing must not undo that.
              { preventScroll: true },
            );
            const next = pressedKind === kind ? null : kind;
            cancelTapRef.current?.();
            setTapped(next);
            cancelTapRef.current = afterPaint(() => {
              cancelTapRef.current = null;
              setTapped(undefined);
              onKindChange?.(next);
            });
          }}
        >
          <span>{RESOURCE_KIND_LABELS[kind]}</span>{" "}
          <span className="home-kind-count mono">
            {counts ? formatCount(counts[kind]) : isError ? "—" : "…"}
          </span>
        </ChipButton>
      ))}
    </div>
  );
}

function PageMeta({
  layout,
  stats,
  kindCounts,
  kindCountsError,
  selectedKind,
  onKindChange,
  selectedTags,
}: {
  layout: "index" | "curated";
  stats: HomeStats;
  kindCounts?: ResourceKindCounts;
  kindCountsLoading?: boolean;
  kindCountsError?: boolean;
  selectedKind?: ResourceKind | null;
  onKindChange?: (kind: ResourceKind | null) => void;
  selectedTags: string[];
}) {
  // The category groups only preview a tag match. A single tag has a landing
  // page listing every match; several tags (a union) list on /search.
  const viewAllHref =
    selectedTags.length === 1
      ? tagLandingPath(selectedTags[0])
      : selectedTags.length > 1
        ? `/search?${selectedTags.map((tag) => `tags=${encodeURIComponent(tag)}`).join("&")}`
        : null;
  const eyebrow =
    layout === "index"
      ? stats.matching === undefined
        ? `INDEX · ${formatCount(stats.total)} ENTRIES`
        : stats.matching === (stats.scopeTotal ?? stats.total)
          ? `INDEX · ${formatCount(stats.matching)} ENTRIES`
          : `INDEX · ${formatCount(stats.matching)} OF ${formatCount(stats.scopeTotal ?? stats.total)} ENTRIES`
      : `CURATED · WEEK ${isoWeekNumber(new Date())} · ${formatCount(stats.total)} INDEXED`;
  const kindStatus = kindStatusText(stats, selectedKind);
  return (
    <div className="home-meta-row">
      <div className="home-eyebrow eyebrow">
        {eyebrow}
        {viewAllHref && !selectedKind && stats.matching !== undefined ? (
          <>
            {" · "}
            <Link
              href={viewAllHref}
              className="underline underline-offset-4 max-lg:inline-flex max-lg:min-h-11 max-lg:items-center"
              data-testid="link-home-view-all-matches"
            >
              View all {formatCount(stats.matching)} →
            </Link>
          </>
        ) : null}
      </div>
      <KindStrip
        counts={kindCounts}
        isError={kindCountsError}
        selectedKind={selectedKind}
        onKindChange={onKindChange}
      />
      {/* Visible twin of the live region Home keeps mounted; role-less so it is announced once. */}
      {kindStatus ? (
        <p className="home-kind-status" aria-hidden="true" data-testid="home-kind-status">
          {kindStatus}
        </p>
      ) : null}
    </div>
  );
}

function ResourceLink({
  resource,
  children,
  className,
  dataTestId,
  analyticsSurface,
}: {
  resource: Resource;
  children: ReactNode;
  className?: string;
  dataTestId?: string;
  /** Home surface reported with the card-open / outbound-link event. */
  analyticsSurface: string;
}) {
  const href = resourceHref(resource);
  if (href.startsWith("/")) {
    return (
      <Link
        href={href}
        className={className}
        onClick={() => trackResourceCardOpened(resource.id, analyticsSurface, "title")}
        data-testid={dataTestId}
      >
        {children}
      </Link>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() =>
        trackResourceClick(resource.title, resource.url, resource.category || "uncategorized", analyticsSurface)
      }
      data-testid={dataTestId}
    >
      {children}
      <span className="sr-only"> (opens in new tab)</span>
    </a>
  );
}

function ResourceCard({
  resource,
  featured = false,
  selectedKind,
}: {
  resource: Resource;
  featured?: boolean;
  selectedKind?: ResourceKind | null;
}) {
  const tags = resourceTags(resource);
  const tagHref = (tag: string) => {
    const query = new URLSearchParams({ tags: tag });
    if (selectedKind) query.set("kind", selectedKind);
    return `/?${query.toString()}`;
  };
  return (
    <article className="home-resource-card card hoverable glow" data-testid={`card-home-resource-${resource.id}`}>
      <div className="home-resource-card-top">
        <div className="home-resource-mark" aria-hidden="true">
          {getCategoryGlyph(resource.category)}
        </div>
        {featured ? <Badge className="home-featured-chip">★ FEATURED</Badge> : null}
      </div>
      <h3 className="home-resource-title">
        <ResourceLink
          resource={resource}
          className="hover:text-[var(--accent-ink)] transition-colors"
          dataTestId={`link-home-resource-${resource.id}`}
          analyticsSurface="home_card"
        >
          {resource.title}
        </ResourceLink>
      </h3>
      <p className="home-resource-description">{resource.description}</p>
      <div className="home-resource-tags" role="group" aria-label={`Tags for ${resource.title}`}>
        {tags.slice(0, 3).map((tag) => (
          <Link
            key={tag}
            href={tagHref(tag)}
            className="home-resource-tag chip mono"
            onClick={() => trackTagInteraction(tag, "card_click", "home_card")}
          >
            #{tagDisplayName(tag)}
          </Link>
        ))}
      </div>
    </article>
  );
}

function SectionHeader({
  eyebrow,
  title,
  sub,
  aside,
}: {
  eyebrow?: string;
  title: ReactNode;
  sub?: string;
  aside?: ReactNode;
}) {
  return (
    <div className="home-section-header">
      <div>
        {eyebrow ? <div className="eyebrow home-section-eyebrow">{eyebrow}</div> : null}
        <h2 className="home-section-title">{title}</h2>
        {sub ? <p className="home-section-sub">{sub}</p> : null}
      </div>
      {aside}
    </div>
  );
}

function CategoryHeading({
  category,
  selectedTags,
  selectedKind,
}: {
  category: HomeCategoryView;
  selectedTags: string[];
  selectedKind?: ResourceKind | null;
}) {
  const query = new URLSearchParams();
  if (selectedTags.length > 0) query.set("tags", selectedTags.join(","));
  if (selectedKind) query.set("kind", selectedKind);
  const tagsQuery = query.toString() ? `?${query.toString()}` : "";
  return (
    <Link
      href={`/category/${category.slug}${tagsQuery}`}
      className="home-category-heading"
      data-testid={`link-category-${category.slug}`}
      aria-label={countedName(category.name, category.count)}
    >
      <span className="home-category-icon" aria-hidden="true">
        {category.icon}
      </span>
      <h3>{category.name}</h3>{" "}
      <span className="home-category-count mono" data-testid={`badge-count-${category.slug}`}>
        {formatCount(category.count)}
      </span>
    </Link>
  );
}

function NoFilterMatches({ onClearFilters, headingSelector }: {
  onClearFilters: () => void;
  headingSelector: string;
}) {
  return (
    <div className="home-empty-categories" data-testid="empty-categories" data-kind-scroll-target>
      <p>No categories match the selected filters.</p>
      <Button variant="outline" size="sm" onClick={(e) => { /* C6-SWEEP-02: the card unmounts once categories return; focus the page heading */ handoffFocusOnUnmount(e.currentTarget, () => document.querySelector<HTMLElement>(headingSelector)); onClearFilters(); }} data-testid="button-clear-filters">
        Clear filters
      </Button>
    </div>
  );
}

function CategoryIndex({ categories, selectedTags, selectedKind, onClearFilters }: {
  categories: HomeCategoryView[];
  selectedTags: string[];
  selectedKind?: ResourceKind | null;
  onClearFilters: () => void;
}) {
  if (categories.length === 0) {
    return <NoFilterMatches onClearFilters={onClearFilters} headingSelector=".home-index-title" />;
  }

  const filterQuery = (() => {
    const query = new URLSearchParams();
    if (selectedTags.length > 0) query.set("tags", selectedTags.join(","));
    if (selectedKind) query.set("kind", selectedKind);
    return query.toString() ? `?${query.toString()}` : "";
  })();

  return (
    <div className="home-category-grid" data-nav-area="category_index" data-testid="list-categories" data-kind-scroll-target>
      {/* Outline level for the per-category h3s (h1 → h2 → h3); the frozen
          index paints no visible section title here. */}
      <h2 className="sr-only">Categories</h2>
      {categories.map((category) => {
        const hidden = category.subcategories.length - INDEX_SUBCATEGORY_LIMIT;
        return (
          <section className="home-category-section" key={category.slug}>
            <CategoryHeading
              category={category}
              selectedTags={selectedTags}
              selectedKind={selectedKind}
            />
            {category.teaserDescription ? (
              <span className="sr-only" data-testid={`text-category-teaser-${category.slug}`}>
                <span className="font-medium">
                  {category.teaserTitle ? `Example: ${category.teaserTitle} — ` : ""}
                </span>
                {category.teaserDescription}
              </span>
            ) : null}
            <div className="home-subcategory-list">
              {category.subcategories.slice(0, INDEX_SUBCATEGORY_LIMIT).map((subcategory) => (
                <Link
                  key={subcategory.slug}
                  href={`/subcategory/${subcategory.slug}${filterQuery}`}
                  className="home-subcategory-row"
                  data-testid={`link-subcategory-${subcategory.slug}`}
                >
                  <span className="home-subcategory-name">{subcategory.name}</span>
                  {subcategory.nestedCount > 0 ? (
                    <span className="home-nested-count mono" title={`${subcategory.nestedCount} nested groups`}>
                      +{subcategory.nestedCount}
                    </span>
                  ) : (
                    <span aria-hidden="true" />
                  )}
                  <span className="home-subcategory-count mono">{formatCount(subcategory.count)}</span>
                </Link>
              ))}
              {hidden > 0 ? (
                <Link
                  href={`/category/${category.slug}${filterQuery}`}
                  className="home-subcategory-more"
                  data-testid={`link-category-more-${category.slug}`}
                >
                  + {hidden} more →
                </Link>
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function RecentRail({ recent, featured }: { recent: Resource[]; featured: Resource[] }) {
  const railRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const publish = () => rail.style.setProperty("--home-rail-h", `${rail.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);
  return (
    <aside ref={railRef} className="home-index-rail" data-nav-area="recent" aria-label="Highlights and activity">
      {featured.length > 0 ? (
        <div data-nav-area="featured" data-testid="home-featured-rail">
          <h2 className="eyebrow home-rail-eyebrow"><span aria-hidden="true">── </span>FEATURED</h2>
          <div className="home-recent-list">
            {featured.map((resource) => (
              <ResourceLink
                key={String(resource.id)}
                resource={resource}
                className="home-recent-row"
                dataTestId={`link-home-featured-rail-${resource.id}`}
                analyticsSurface="home_featured_rail"
              >
                <span className="home-recent-number home-featured-star" aria-hidden="true">★</span>
                <span className="home-recent-copy">
                  <span className="home-recent-title">{resource.title}</span>
                  <span className="home-recent-meta">{categoryShortName(resource)}</span>
                </span>
              </ResourceLink>
            ))}
          </div>
        </div>
      ) : null}
      {recent.length > 0 ? (
      <div>
        <h2 className="eyebrow home-rail-eyebrow"><span aria-hidden="true">── </span>RECENTLY INDEXED</h2>
        <div className="home-recent-list">
          {recent.slice(0, 5).map((resource, index) => (
            <ResourceLink
              key={String(resource.id)}
              resource={resource}
              className="home-recent-row"
              dataTestId={`link-home-recent-${resource.id}`}
              analyticsSurface="home_recent_rail"
            >
              <span className="home-recent-number mono">{String(index + 1).padStart(2, "0")}</span>
              <span className="home-recent-copy">
                <span className="home-recent-title">{resource.title}</span>
                <span className="home-recent-meta">
                  {categoryShortName(resource)}
                  {resourceTags(resource)[0] ? ` · ${tagDisplayName(resourceTags(resource)[0])}` : null}
                </span>
              </span>
            </ResourceLink>
          ))}
        </div>
      </div>
      ) : null}
      <div className="home-contribute-card card">
        <h2 className="eyebrow home-rail-eyebrow"><span aria-hidden="true">── </span>CONTRIBUTE</h2>
        <p>Know a tool, spec, or event that belongs here? Submissions are reviewed weekly.</p>
        <Button asChild className="w-full">
          <Link href="/submit" data-testid="link-submit-resource">
            Submit a resource
          </Link>
        </Button>
      </div>
    </aside>
  );
}

// On a phone the only search affordance was the header icon; half of home
// landers left without a second page. A visible field opens /search directly.
function HomeSearch() {
  const [, navigate] = useLocation();
  const cancelSubmitRef = useRef<() => void>(undefined);
  useEffect(() => () => cancelSubmitRef.current?.(), []);
  // Uncontrolled on purpose: the field is server-rendered and usable before
  // hydration; a controlled value="" would overwrite text typed in that window.
  // action/method let a pre-hydration Enter submit a native GET to /search?q=.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    // The search page renders inside navigate, so show the press first.
    cancelSubmitRef.current?.();
    cancelSubmitRef.current = afterPaint(() => navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search"));
  };
  return (
    <form role="search" className="home-index-search" action="/search" method="get" onSubmit={submit} data-testid="home-search-form">
      <Input
        type="search"
        name="q"
        defaultValue=""
        placeholder="Search codecs, players…"
        aria-label="Search the catalog"
        enterKeyHint="search"
        data-testid="input-home-search"
      />
      <Button type="submit" className="min-h-11" data-testid="button-home-search">Search</Button>
    </form>
  );
}

function IndexLayout({
  categories,
  recent,
  featured,
  stats,
  selectedTags,
  selectedKind,
  onClearFilters,
}: Pick<HomePresentationProps, "categories" | "recent" | "featured" | "stats" | "selectedTags" | "selectedKind" | "onClearFilters">) {
  // docs/11 home template: HERO → FEATURED cards → ALL CATEGORIES. The dense
  // Index shows one row of cards; the rail lists the whole shortlist.
  const shownFeatured = featured.slice(0, 4);
  return (
    <>
      <h1 className="home-index-title mono">
        <span className="caret" aria-hidden="true">~/awesome.video</span>
        <span className="sr-only">{homeHeading}</span>
      </h1>
      <HomeSearch />
      <HomeTopTopics categories={categories} selectedTags={selectedTags} selectedKind={selectedKind} />
      <StatStrip stats={stats} layout="index" />
      {shownFeatured.length > 0 ? (
        <section className="home-index-featured" data-nav-area="featured" aria-labelledby="home-index-featured-title" data-testid="home-featured-index">
          <div className="home-section-header home-index-featured-header">
            <div>
              <div className="eyebrow home-section-eyebrow">── FEATURED</div>
              <h2 id="home-index-featured-title" className="home-section-title">
                Hand-picked <span className="serif-italic home-accent-italic">highlights</span>
              </h2>
            </div>
          </div>
          <div className="home-resource-grid home-index-featured-grid">
            {shownFeatured.map((resource) => (
              <ResourceCard
                key={String(resource.id)}
                resource={resource}
                featured
                selectedKind={selectedKind}
              />
            ))}
          </div>
        </section>
      ) : null}
      <div className="home-index-grid">
        <CategoryIndex
          categories={categories}
          selectedTags={selectedTags}
          selectedKind={selectedKind}
          onClearFilters={onClearFilters}
        />
        <RecentRail recent={recent} featured={featured} />
      </div>
    </>
  );
}

function CuratedLayout({
  categories,
  recent,
  featured,
  stats,
  selectedTags,
  selectedKind,
  onClearFilters,
}: Pick<HomePresentationProps, "categories" | "recent" | "featured" | "stats" | "selectedTags" | "selectedKind" | "onClearFilters">) {
  const query = new URLSearchParams();
  if (selectedTags.length > 0) query.set("tags", selectedTags.join(","));
  if (selectedKind) query.set("kind", selectedKind);
  const tagSearch = query.toString() ? `?${query.toString()}` : "";
  const shownFeatured = featured.slice(0, 6);
  return (
    <>
      <div className="home-hero">
        <h1 className="page-title home-hero-title">
          {homeHeading.split(" ").map((word, index) => (
            <span key={word}>{index > 0 ? " " : ""}{index === 1 ? <span className="serif-italic">{word}</span> : word}</span>
          ))}
        </h1>
        <p className="home-hero-lede">
          A curated index of <span className="mono home-hero-figure">{formatCount(stats.total)}</span>{" "}
          resources across <span className="mono home-hero-figure">{formatCount(stats.categories)}</span>{" "}
          categories — codecs, players, protocols, infrastructure, and the people building it all.
        </p>
        <div className="home-hero-actions">
          <Button asChild>
            <Link href="/submit" data-testid="link-hero-submit">
              + Submit a resource
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/categories${tagSearch}`} data-testid="link-hero-browse">
              Browse categories
            </Link>
          </Button>
        </div>
      </div>
      <StatStrip stats={stats} layout="curated" />
      {shownFeatured.length > 0 ? (
        <div className="home-curated-section home-curated-featured" data-nav-area="featured">
          <SectionHeader
            eyebrow="── FEATURED RESOURCES"
            title={
              <>
                Hand-picked <span className="serif-italic home-accent-italic">highlights</span>
              </>
            }
            sub={
              shownFeatured.length < stats.featured
                ? `${formatCount(shownFeatured.length)} of ${formatCount(stats.featured)} hand-picked resources.`
                : `${formatCount(stats.featured)} hand-picked resources.`
            }
          />
          <div className="home-resource-grid">
            {shownFeatured.map((resource) => (
              <ResourceCard
                key={String(resource.id)}
                resource={resource}
                featured
                selectedKind={selectedKind}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="home-curated-section home-curated-categories" data-nav-area="category_index">
        <SectionHeader
          eyebrow="── ALL CATEGORIES"
          title={
            <>
              {formatCountWord(stats.categories)} domains,{" "}
              <span className="serif-italic home-muted-italic">one taxonomy</span>
            </>
          }
        />
        {categories.length === 0 ? (
          <NoFilterMatches onClearFilters={onClearFilters} headingSelector=".home-hero-title" />
        ) : (
          <div className="home-curated-category-grid" data-testid="list-categories" data-kind-scroll-target>
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/category/${category.slug}${tagSearch}`}
                className="home-curated-category card hoverable glow"
                data-testid={`link-category-${category.slug}`}
              >
                <div className="home-curated-category-top">
                  <span className="home-category-icon" aria-hidden="true">
                    {category.icon}
                  </span>
                  <span className="home-category-count mono">{formatCount(category.count)}</span>
                </div>
                <h3>{category.name}</h3>
                <p>{category.description ?? `Explore ${formatCount(category.count)} resources in ${category.name}.`}</p>
                <span className="home-curated-explore">
                  Explore <HomeArrow className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {recent.length > 0 ? (
        <div className="home-curated-section home-curated-recent" data-nav-area="recent">
          <SectionHeader
            eyebrow="── RECENTLY UPDATED"
            title={
              <>
                Fresh from <span className="serif-italic home-muted-italic">the index</span>
              </>
            }
          />
          <div className="home-recent-table card">
            {recent.slice(0, 5).map((resource, index) => {
              const category = categoryShortName(resource);
              return (
                <ResourceLink
                  key={String(resource.id)}
                  resource={resource}
                  className="home-curated-recent-row"
                  dataTestId={`link-home-curated-recent-${resource.id}`}
                  analyticsSurface="home_recent_list"
                >
                  <span className="home-recent-number mono">{String(index + 1).padStart(2, "0")}</span>
                  <span className="home-curated-recent-copy">
                    <span className="home-curated-recent-title">
                      <span className="home-curated-recent-title-text">{resource.title}</span>
                      <span className="home-curated-category chip muted">{category}</span>
                    </span>
                    <span className="home-curated-recent-description">{resource.description}</span>
                  </span>
                  <HomeArrow className="home-recent-arrow" />
                </ResourceLink>
              );
            })}
          </div>
        </div>
      ) : null}
    </>
  );
}

export default function HomePresentation({
  layout,
  categories,
  recent,
  featured,
  stats,
  kindCounts,
  kindCountsError,
  selectedKind,
  onKindChange,
  selectedTags,
  onClearFilters,
  filters,
  emptyTagParamNotice,
  accountFeatures,
}: HomePresentationProps) {
  return (
    <div onClickCapture={listingNavigation} className="home-page" data-testid={`home-layout-${layout}`}>
      <PageMeta
        layout={layout}
        stats={stats}
        kindCounts={kindCounts}
        kindCountsError={kindCountsError}
        selectedKind={selectedKind}
        onKindChange={onKindChange}
        selectedTags={selectedTags}
      />
      {emptyTagParamNotice}
      {layout === "index" ? (
        <IndexLayout
          categories={categories}
          recent={recent}
          featured={featured}
          stats={stats}
          selectedTags={selectedTags}
          selectedKind={selectedKind}
          onClearFilters={onClearFilters}
        />
      ) : (
        <CuratedLayout
          categories={categories}
          recent={recent}
          featured={featured}
          stats={stats}
          selectedTags={selectedTags}
          selectedKind={selectedKind}
          onClearFilters={onClearFilters}
        />
      )}
      {filters}
      {accountFeatures}
    </div>
  );
}
