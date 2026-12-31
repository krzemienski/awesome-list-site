import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { useCommandState } from "cmdk";
import { focusPaletteOpener } from "@/lib/search-dialog-loader";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Clock, Folder, Grid2X2, Info, Loader2, Plus, Search, WifiOff, X } from "lucide-react";
import { useLocation } from "wouter";
import { ApiError, apiRequest } from "@/lib/queryClient";
import { historyMoves } from "@/lib/nav-history";
import { queryUnavailableReason } from "@/lib/query-availability";
import { trackSearch, trackResourceCardOpened } from "@/lib/analytics";
import { useDebounce } from "@/hooks/useDebounce";
import { lazyOptional } from "@/lib/lazy-optional";
import { isSearchableQuery, normalizeSearchQuery, SEARCH_QUERY_MAX_LENGTH } from "@shared/searchNormalize";
import { searchCategoryMatches } from "@shared/search-category-matches";
import { fetchAwesomeListNav, visibleNavCategories } from "@/lib/static-data";
import "./../../styles/shell/palette.css";

const ContactPaletteItem =
  import.meta.env.VITE_CONTACT_VARIANT === "b" || import.meta.env.VITE_CONTACT_VARIANT === "e"
    ? lazyOptional(() => import("@/components/contact/contact-palette-item"), (module) => module.ContactPaletteItem)
    : null;

interface SearchDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  /** Text typed into the loading fallback before this chunk arrived. */
  initialQuery?: string;
  /** Element that opened the palette, captured before any fallback took focus. */
  opener?: HTMLElement | null;
}

interface DbSearchResource {
  id: number;
  title: string;
  url: string;
  description: string | null;
  category: string | null;
  subcategory: string | null;
}

interface HomeFeedResponse {
  featured: DbSearchResource[];
}


const PAGES = [
  { label: "Browse categories", detail: "Explore the full catalog", href: "/categories", icon: Grid2X2 },
  { label: "Advanced discovery", detail: "Filter resources in detail", href: "/advanced", icon: Search },
  { label: "Submit a resource", detail: "Suggest something useful", href: "/submit", icon: Plus },
  { label: "About", detail: "Learn about this collection", href: "/about", icon: Info },
] as const;

// A pasted paragraph must not blow the empty-state heading out of the palette:
// echo a bounded prefix and let the browser break whatever is left.
const SEARCH_PLACEHOLDER = "Search resources…";
const ECHO_QUERY_MAX = 80;
const WRAP_ANYWHERE: CSSProperties = { overflowWrap: "anywhere", minWidth: 0, maxWidth: "100%" };

function echoQuery(query: string): string {
  return query.length > ECHO_QUERY_MAX ? `${query.slice(0, ECHO_QUERY_MAX).trimEnd()}…` : query;
}

// R2-L10: recent searches persisted in localStorage (max 5, most recent first).
const RECENT_SEARCHES_KEY = "recent-searches";
const RECENT_SEARCHES_MAX = 5;

function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string").slice(0, RECENT_SEARCHES_MAX) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(query: string): string[] {
  const trimmed = query.trim();
  if (!isSearchableQuery(normalizeSearchQuery(trimmed))) return readRecentSearches();
  const next = [trimmed, ...readRecentSearches().filter((s) => s.toLowerCase() !== trimmed.toLowerCase())].slice(
    0,
    RECENT_SEARCHES_MAX,
  );
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // storage full/unavailable — non-fatal
  }
  return next;
}

/**
 * Rendered inside <Command> so the empty palette's suggestion count is cmdk's
 * own count of mounted rows. Rows that decide their own visibility (the lazy
 * contact row) are then counted exactly when they render.
 */
function PaletteFooter({ showResults, shownResults, totalMatches }: { showResults: boolean; shownResults: number; totalMatches: number }) {
  const rowCount = useCommandState((state) => state.filtered.count);
  const showCount = showResults ? shownResults > 0 : rowCount > 0;
  return (
    <footer className="search-palette-footer">
      <span><kbd className="kbd">↑↓</kbd> navigate</span>
      <span><kbd className="kbd">↵</kbd> open</span>
      <span><kbd className="kbd">esc</kbd> close</span>
      <span className="search-palette-footer-spacer" aria-hidden="true" />
      {showCount ? (
        <span className="search-palette-result-count" data-testid="search-result-count" aria-live="polite">
          {showResults ? (
            <>
              {totalMatches.toLocaleString()} match{totalMatches === 1 ? "" : "es"}
              {totalMatches > shownResults ? ` — showing top ${shownResults}` : ""}
            </>
          ) : (
            <>{rowCount} suggestion{rowCount === 1 ? "" : "s"}</>
          )}
        </span>
      ) : null}
    </footer>
  );
}

export default function SearchDialog({ isOpen, setIsOpen, initialQuery, opener }: SearchDialogProps) {
  const [query, setQuery] = useState(initialQuery ?? "");
  const [recentSearches, setRecentSearches] = useState<string[]>(readRecentSearches);
  const debouncedQuery = useDebounce(query, 300);
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  // The palette is mounted by MainLayout only after its trigger opens it, so
  // activeElement here is the real opener (header button or shortcut target).
  const openedAt = useRef(historyMoves());
  const openerRef = useRef<HTMLElement | null>(
    opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null),
  );

  // Normalize exactly like the /search page + server matcher so the palette
  // and /search share one cache entry per canonical query.
  const trimmed = normalizeSearchQuery(debouncedQuery);
  const queryTrimmed = normalizeSearchQuery(query);
  const showResults = isSearchableQuery(queryTrimmed);
  const queryTooLong = queryTrimmed.length > SEARCH_QUERY_MAX_LENGTH;

  // Keep this query and cache key in lockstep with /search. Selecting a
  // palette result still warms the first page that the destination will read.
  const resourceQuery = useQuery<{ resources: DbSearchResource[]; total: number; search?: { mode: "fts" | "fuzzy" } }>({
    queryKey: ["/api/resources", "search", trimmed, 1],
    queryFn: async () =>
      apiRequest(`/api/resources?search=${encodeURIComponent(trimmed)}&page=1&limit=24`, {
        method: "GET",
      }),
    enabled: isOpen && isSearchableQuery(trimmed) && trimmed.length <= SEARCH_QUERY_MAX_LENGTH,
    staleTime: 60 * 1000,
  });

  const categoriesQuery = useQuery({
    queryKey: ["awesome-list-nav"],
    queryFn: fetchAwesomeListNav,
    enabled: isOpen,
    staleTime: 60 * 1000,
  });

  // Keep the palette's featured jump targets in step with the curated home
  // feed. The feed, rather than a copied metadata flag, is authoritative.
  const featuredQuery = useQuery<HomeFeedResponse>({
    queryKey: ["/api/home"],
    queryFn: () => apiRequest("/api/home", { method: "GET" }),
    enabled: isOpen,
    staleTime: 60 * 1000,
  });

  const allMatches = isSearchableQuery(trimmed) ? resourceQuery.data?.resources ?? [] : [];
  const totalMatches = isSearchableQuery(trimmed) ? resourceQuery.data?.total ?? allMatches.length : 0;
  const categoryMatches = showResults ? searchCategoryMatches(categoriesQuery.data?.categories ?? [], queryTrimmed) : [];
  const results = allMatches.slice(0, categoryMatches.length ? 3 : 15);
  const defaultCategories = visibleNavCategories(categoriesQuery.data?.categories).slice(0, 5);
  const featuredResources = (featuredQuery.data?.featured ?? []).slice(0, 4);
  // Until the first categories land, rows that would sit below them stay
  // unselectable, so cmdk's automatic highlight waits for the real first row
  // instead of parking on a page row that the categories then push down.
  const catalogPending = !showResults && categoriesQuery.isLoading && defaultCategories.length === 0;
  const isPending =
    showResults && results.length === 0 && (resourceQuery.isFetching || queryTrimmed !== trimmed);
  // Offline, the resource search is paused rather than failed; it is not a
  // "no results" answer, and it resumes by itself when the connection returns.
  const resourcesOffline =
    showResults && results.length === 0 && queryUnavailableReason(resourceQuery) === "offline";
  const pageMatches = showResults
    ? PAGES.filter((page) =>
        `${page.label} ${page.detail}`.toLocaleLowerCase().includes(queryTrimmed.toLocaleLowerCase()),
      )
    : PAGES;
  const hasNonResourceMatches = pageMatches.length > 0 || categoryMatches.length > 0;

  // Loading, offline and failed searches have not shown that nothing matches.
  const nothingFound = results.length === 0 && !isPending && !resourcesOffline && !resourceQuery.isError;

  // Track the search once the debounced query settles and results arrive —
  // one `search` event per settled query, not one per keystroke.
  useEffect(() => {
    if (!isSearchableQuery(trimmed) || !resourceQuery.data) return;
    trackSearch(trimmed, resourceQuery.data.total, "search_palette");
  }, [trimmed, resourceQuery.data]);

  // The offline Retry disappears when the connection returns. If it had focus,
  // the search field takes over; focus anywhere else is left alone.
  useEffect(() => {
    if (!resourcesOffline) return;
    return () => {
      const active = document.activeElement;
      if (!active || active === document.body || active.getAttribute("role") === "dialog") inputRef.current?.focus();
    };
  }, [resourcesOffline]);

  // R2-L10: load persisted recent searches whenever the dialog opens.
  useEffect(() => {
    if (isOpen) setRecentSearches(readRecentSearches());
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) setQuery("");
  }, [isOpen]);

  const openResource = (resource: DbSearchResource, resultRank?: number) => {
    trackResourceCardOpened(
      resource.id,
      "search_palette",
      resultRank === undefined ? "palette_featured" : "palette_result",
      resultRank,
    );
    if (isSearchableQuery(queryTrimmed)) setRecentSearches(saveRecentSearch(queryTrimmed));
    setIsOpen(false);
    navigate(`/resource/${resource.id}`);
  };

  const commitToSearchPage = (q: string) => {
    if (isSearchableQuery(normalizeSearchQuery(q))) setRecentSearches(saveRecentSearch(q));
    setIsOpen(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const openPage = (href: string) => {
    setIsOpen(false);
    navigate(href);
  };


  // C4-V2-01: cmdk's root keydown handler owns Enter for its whole subtree
  // (preventDefault + select the highlighted row), which swallowed the native
  // activation of plain buttons rendered inside <Command>. Keep Enter on
  // those buttons away from cmdk so the focused button itself activates.
  const keepNativeEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") event.stopPropagation();
  };

  const restoreOpenerFocus = (event: Event) => {
    // Back or a followed link closed the palette: focus that already has its
    // place on the new page stays there.
    const moved = !openerRef.current?.isConnected || historyMoves() !== openedAt.current;
    if (moved && document.getElementById("main")?.contains(document.activeElement)) {
      event.preventDefault();
      return;
    }
    if (focusPaletteOpener(openerRef.current)) event.preventDefault();
  };

  const renderPages = () => (
    <CommandGroup heading="Pages" className="search-palette-group">
      {pageMatches.map((page) => {
        const Icon = page.icon;
        return (
          <CommandItem
            key={page.href}
            value={`page-${page.label}`}
            onSelect={() => openPage(page.href)}
            disabled={catalogPending}
            className="search-palette-row"
          >
            <span className="search-palette-kind"><Icon aria-hidden="true" />page</span>
            <span className="search-palette-copy">
              <span>{page.label}</span>
              <small>{page.detail}</small>
            </span>
            <span className="search-palette-arrow" aria-hidden="true">→</span>
          </CommandItem>
        );
      })}
      {ContactPaletteItem && !catalogPending ? (
        <ContactPaletteItem closePalette={() => setIsOpen(false)} />
      ) : null}
    </CommandGroup>
  );

  const renderRecentSearches = (filterByQuery = false) => {
    const visibleRecentSearches = filterByQuery
      ? recentSearches.filter((recent) =>
          recent.toLocaleLowerCase().includes(queryTrimmed.toLocaleLowerCase()),
        )
      : recentSearches;

    if (visibleRecentSearches.length === 0) return null;

    return (
      <CommandGroup heading="Recent searches" className="search-palette-group">
        <button
          type="button"
          className="search-palette-clear"
          onKeyDown={keepNativeEnter}
          onClick={() => {
            try {
              localStorage.removeItem(RECENT_SEARCHES_KEY);
            } catch {
              // storage may be unavailable — clearing the UI is still useful
            }
            setRecentSearches([]);
            // C4-V2-01: this button unmounts with the list; keep focus in the
            // palette rather than dropping it to <body>.
            inputRef.current?.focus();
          }}
          data-testid="button-clear-recent-searches"
        >
          <X aria-hidden="true" />
          Clear
        </button>
        {visibleRecentSearches.map((recent, index) => (
          <CommandItem
            key={`recent-${recent}`}
            value={`recent-${recent}`}
            onSelect={() =>
              // A recent entry identical to what is already typed would be a
              // no-op; treat it as submitting that search instead.
              recent.toLocaleLowerCase() === queryTrimmed.toLocaleLowerCase()
                ? commitToSearchPage(recent)
                : setQuery(recent)}
            disabled={catalogPending}
            className="search-palette-row"
            data-testid={`recent-search-${index}`}
          >
            <span className="search-palette-kind"><Clock aria-hidden="true" />recent</span>
            <span className="search-palette-copy"><span>{recent}</span></span>
            <span className="search-palette-arrow" aria-hidden="true">→</span>
          </CommandItem>
        ))}
      </CommandGroup>
    );
  };

  const renderDefaultJumps = () => (
    <CommandGroup heading="Jump to" className="search-palette-group search-palette-default-jump-group">
      {defaultCategories.map((category) => (
        <CommandItem
          key={`jump-category-${category.slug}`}
          value={`category-${category.name}`}
          onSelect={() => openPage(`/category/${category.slug}`)}
          className="search-palette-row search-palette-default-jump"
        >
          <span className="search-palette-kind search-palette-kind-category">cat</span>
          <span className="search-palette-copy">
            <span>{category.name}</span>
            <small>category · {category.totalResourceCount}</small>
          </span>
          <span className="search-palette-arrow" aria-hidden="true">→</span>
        </CommandItem>
      ))}
      {featuredResources.map((resource) => (
        <CommandItem
          key={`jump-featured-${resource.id}`}
          value={`featured-${resource.id}`}
          onSelect={() => openResource(resource)}
          disabled={catalogPending}
          className="search-palette-row search-palette-default-jump"
        >
          <span className="search-palette-kind">item</span>
          <span className="search-palette-copy">
            <span data-testid={`palette-featured-${resource.id}`}>
              <span className="search-palette-featured-mark" aria-hidden="true">★</span>
              <span className="sr-only">Featured: </span>
              {resource.title}
            </span>
            {resource.description ? <small>{resource.description}</small> : null}
          </span>
          <span className="search-palette-arrow" aria-hidden="true">→</span>
        </CommandItem>
      ))}
    </CommandGroup>
  );

  const listHasRows = !(showResults && (queryTooLong || isPending || resourceQuery.isError));
  // Status and loading messages live outside <CommandList>: cmdk gives the list
  // role=listbox, whose only allowed children are options and groups.
  let paletteStatus: ReactNode = null;
  if (showResults) {
    if (queryTooLong) {
      paletteStatus = (
        <div className="search-palette-status search-palette-status-error" data-testid="search-too-long" role="alert">
          <span>
            Search is limited to {SEARCH_QUERY_MAX_LENGTH} characters. This query has{" "}
            {queryTrimmed.length.toLocaleString()} — shorten it to search.
          </span>
        </div>
      );
    } else if (isPending) {
      paletteStatus = (
        <div className="search-palette-status" data-testid="search-loading" role="status">
          <Loader2 className="animate-spin" />
          Searching…
        </div>
      );
    } else if (resourceQuery.isError) {
      paletteStatus = (
        <div className="search-palette-status search-palette-status-error" data-testid="search-error" role="alert">
          {/* A 400 is the query itself being rejected: resending it
              can't succeed, so show the reason and no retry. */}
          {resourceQuery.error instanceof ApiError && resourceQuery.error.status === 400 ? (
            <span>{resourceQuery.error.message}</span>
          ) : (
            <>
              <span>Search failed. Please try again.</span>
              <button
                type="button"
                onKeyDown={keepNativeEnter}
                onClick={() => {
                  // This button unmounts while the refetch runs; keep
                  // the keyboard in the search input, where results land.
                  inputRef.current?.focus();
                  void resourceQuery.refetch();
                }}
              >
                Try again
              </button>
            </>
          )}
        </div>
      );
    } else if (resourcesOffline || categoriesQuery.isError) {
      paletteStatus = (
        <>
          {resourcesOffline && (
            <div className="search-palette-status" data-testid="search-offline" role="status">
              <WifiOff aria-hidden="true" />
              <strong>You’re offline</strong>
              <span>Resource results will load when your connection is back.</span>
              <button
                type="button"
                onKeyDown={keepNativeEnter}
                onClick={() => {
                  // Unmounts once the search runs, like "Try again" above.
                  inputRef.current?.focus();
                  void resourceQuery.refetch();
                }}
              >
                Retry
              </button>
            </div>
          )}
          {categoriesQuery.isError && (
            <div className="search-palette-inline-error" role="status">
              Categories are unavailable right now.
            </div>
          )}
        </>
      );
    }
  } else if (
    (categoriesQuery.isLoading && defaultCategories.length === 0) ||
    (categoriesQuery.isError && defaultCategories.length === 0) ||
    featuredQuery.isError
  ) {
    paletteStatus = (
      <>
        {categoriesQuery.isLoading && defaultCategories.length === 0 && (
          <div className="search-palette-inline-error" role="status">Loading categories…</div>
        )}
        {categoriesQuery.isError && defaultCategories.length === 0 && (
          <div className="search-palette-inline-error" role="status">Categories are unavailable right now.</div>
        )}
        {featuredQuery.isError && (
          <div className="search-palette-inline-error" role="status">Featured resources are unavailable right now.</div>
        )}
      </>
    );
  }

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="search-palette-overlay" />
        <DialogPrimitive.Content
          className="search-palette"
          aria-label="Search resources, categories, and pages"
          onKeyDownCapture={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
              event.preventDefault();
              event.stopPropagation();
              setIsOpen(false);
            }
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const input = inputRef.current;
            if (!input) return;
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
          }}
          onCloseAutoFocus={restoreOpenerFocus}
        >
          <DialogPrimitive.Title className="sr-only">Search Resources</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Search resources, categories, and pages in the awesome video collection.
          </DialogPrimitive.Description>

          <Command
            className="search-palette-command"
            shouldFilter={false}
          >
            <CommandInput
              ref={inputRef}
              aria-label="Search resources, categories, and pages"
              placeholder={SEARCH_PLACEHOLDER}
              trailing={
                <>
                  {!query && (
                    <span className="search-palette-placeholder" aria-hidden="true">
                      {SEARCH_PLACEHOLDER}
                    </span>
                  )}
                  <DialogPrimitive.Close className="search-palette-close" onKeyDown={keepNativeEnter}>
                    <kbd className="kbd">esc</kbd>
                    <span className="sr-only">Close search</span>
                  </DialogPrimitive.Close>
                </>
              }
              value={query}
              onValueChange={setQuery}
              onKeyDown={(event) => {
                // Before a debounced result has an active cmdk row, commit to
                // /search rather than making Enter a no-op.
                if (event.key !== "Enter" || !isSearchableQuery(queryTrimmed) || queryTooLong) return;
                const active = document.querySelector(
                  '[cmdk-item][data-selected="true"], [cmdk-item][aria-selected="true"]',
                );
                if (!active) {
                  event.preventDefault();
                  commitToSearchPage(queryTrimmed);
                }
              }}
            />

            <CommandList className={listHasRows ? "search-palette-list" : "search-palette-list search-palette-list-bare"}>
              {showResults ? (
                !listHasRows ? null : (
                  <>
                    {results.length > 0 && (
                      <CommandGroup heading={resourceQuery.data?.search?.mode === "fuzzy" ? "No exact matches. Closest results" : "Resources"} className="search-palette-group">
                        {results.map((resource, index) => (
                          <CommandItem
                            key={`resource-${resource.id}`}
                            value={`resource-${resource.id}`}
                            onSelect={() => openResource(resource, index + 1)}
                            className="search-palette-row"
                            data-testid={`search-result-${index}`}
                          >
                            <span className="search-palette-kind"><Grid2X2 aria-hidden="true" />item</span>
                            <span className="search-palette-copy">
                              <span>{resource.title}</span>
                              <small>
                                {resource.category}{resource.subcategory ? ` → ${resource.subcategory}` : ""}
                              </small>
                            </span>
                            <span className="search-palette-arrow" aria-hidden="true">→</span>
                          </CommandItem>
                        ))}
                        <CommandItem
                          value={`view-all-${queryTrimmed}`}
                          onSelect={() => commitToSearchPage(queryTrimmed)}
                          className="search-palette-row search-palette-view-all"
                          data-testid="search-view-all"
                        >
                          <span className="search-palette-kind"><Search aria-hidden="true" />all</span>
                          <span className="search-palette-copy"><span style={WRAP_ANYWHERE}>View all results for “{echoQuery(queryTrimmed)}”</span></span>
                          <span className="search-palette-arrow" aria-hidden="true">→</span>
                        </CommandItem>
                      </CommandGroup>
                    )}
                    {pageMatches.length > 0 && renderPages()}
                    {categoryMatches.length > 0 && (
                      <CommandGroup heading={nothingFound ? "No matching resources. Try these categories" : "Related categories"} className="search-palette-group">
                        {categoryMatches.map((category) => (
                          <CommandItem
                            key={`category-${category.href}`}
                            value={`category-${category.href}`}
                            onSelect={() => openPage(category.href)}
                            className="search-palette-row"
                          >
                            <span className="search-palette-kind search-palette-kind-category"><Folder aria-hidden="true" />cat</span>
                            <span className="search-palette-copy">
                              <span>{category.name}</span>
                              <small>{category.count} resource{category.count === 1 ? "" : "s"}</small>
                            </span>
                            <span className="search-palette-arrow" aria-hidden="true">→</span>
                          </CommandItem>
                        ))}
                        {nothingFound && (
                          <CommandItem
                            value={`view-all-${queryTrimmed}`}
                            onSelect={() => commitToSearchPage(queryTrimmed)}
                            className="search-palette-row search-palette-view-all"
                            data-testid="search-view-all"
                          >
                            <span className="search-palette-kind"><Search aria-hidden="true" />all</span>
                            <span className="search-palette-copy"><span style={WRAP_ANYWHERE}>Open full search for “{echoQuery(queryTrimmed)}”</span></span>
                            <span className="search-palette-arrow" aria-hidden="true">→</span>
                          </CommandItem>
                        )}
                      </CommandGroup>
                    )}
                    {!resourcesOffline && !hasNonResourceMatches && results.length === 0 && (
                      <>
                        <div className="search-palette-status" data-testid="search-no-results">
                          <Search aria-hidden="true" />
                          <strong style={WRAP_ANYWHERE} title={queryTrimmed}>No results for “{echoQuery(queryTrimmed)}”</strong>
                          <span>Try different keywords, or start from one of these.</span>
                        </div>
                        {/* First row, so cmdk's automatic highlight (and Enter)
                            lands on the full search rather than on whichever
                            Jump-to row happens to be first. */}
                        <CommandGroup className="search-palette-group">
                          <CommandItem
                            value={`view-all-${queryTrimmed}`}
                            onSelect={() => commitToSearchPage(queryTrimmed)}
                            className="search-palette-row search-palette-view-all"
                            data-testid="search-view-all"
                          >
                            <span className="search-palette-kind"><Search aria-hidden="true" />all</span>
                            <span className="search-palette-copy"><span style={WRAP_ANYWHERE}>Open full search for “{echoQuery(queryTrimmed)}”</span></span>
                            <span className="search-palette-arrow" aria-hidden="true">→</span>
                          </CommandItem>
                        </CommandGroup>
                        {/* A dead end closed the palette with nowhere to go;
                            offer the same jump targets as the empty palette. */}
                        {renderDefaultJumps()}
                      </>
                    )}
                    {/* Last: the first row is highlighted and opened by Enter,
                        and that must be a result, not an earlier search. */}
                    {renderRecentSearches(true)}
                  </>
                )
              ) : (
                <>
                  {renderDefaultJumps()}
                  {renderPages()}
                  {renderRecentSearches()}
                </>
              )}
            </CommandList>
            {paletteStatus ? <div className="search-palette-status-region">{paletteStatus}</div> : null}
            <PaletteFooter showResults={showResults} shownResults={results.length} totalMatches={totalMatches} />
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
