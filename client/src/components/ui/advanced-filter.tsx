import { useState, useMemo, useId } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { SlidersHorizontal, X, ChevronDown, Search, Check } from "lucide-react";
import { normalizeTag } from "@/lib/tags";
import { tagDisplayName } from "@shared/tagNormalize";
import { handoffFocusOnUnmount } from "@/hooks/focus-handoff";

interface AdvancedFilterProps {
  selectedTags: string[];
  sortBy: string;
  availableTags: { tag: string; count: number }[];
  onTagsChange: (tags: string[]) => void;
  onSortChange: (sortBy: string) => void;
  /**
   * BUG-003 (run14): "Most/Fewest Resources" only makes sense where the list
   * being sorted is a list of CATEGORIES (Home). On flat resource lists
   * (Category/Subcategory/Sub-subcategory pages) those options were silent
   * no-ops — hide them there.
   */
  showCountSorts?: boolean;
  showTagFilter?: boolean;
}

export default function AdvancedFilter({
  selectedTags,
  sortBy,
  availableTags,
  onTagsChange,
  onSortChange,
  showCountSorts = true,
  showTagFilter = true,
}: AdvancedFilterProps) {
  const sortId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [isTagsOpen, setIsTagsOpen] = useState(true);
  // BUG-012 (run19): the popover hard-capped the list at the first 20 tags
  // alphabetically with no way to reach the rest (1,700+ unreachable). A
  // type-to-filter box narrows the full list; rendering is capped for DOM
  // sanity with an explicit "refine to see more" hint instead of a silent cut.
  const [tagQuery, setTagQuery] = useState("");
  const TAG_RENDER_CAP = 100;
  const matchingTags = useMemo(() => {
    const q = tagQuery.trim().toLowerCase();
    if (!q) return availableTags;
    return availableTags.filter(({ tag }) => tag.includes(q) || tagDisplayName(tag).toLowerCase().includes(q));
  }, [availableTags, tagQuery]);
  const visibleTags = matchingTags.slice(0, TAG_RENDER_CAP);
  const hiddenCount = matchingTags.length - visibleTags.length;

  // Compare via normalizeTag so deep-linked variants (e.g. ?tags=codecs)
  // still check/uncheck the canonical chip (codec).
  const isSelected = (tag: string) =>
    selectedTags.some((t) => normalizeTag(t) === normalizeTag(tag));

  // Unknown tags from a link keep the visitor's words.
  const selectedLabel = (tag: string) =>
    availableTags.some((known) => known.tag === normalizeTag(tag)) ? tagDisplayName(tag) : tag;

  const toggleTag = (tag: string) => {
    if (isSelected(tag)) {
      onTagsChange(selectedTags.filter((t) => normalizeTag(t) !== normalizeTag(tag)));
    } else {
      onTagsChange([...selectedTags, tag]);
    }
  };

  const clearAll = () => {
    onTagsChange([]);
  };

  const hasSelectedFilters = selectedTags.length > 0;

  return (
    <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
      {/* Run16 BUG-052: pages whose resources carry no tags used to silently
          omit the control, which read as an inconsistency across taxonomy
          pages — show it disabled with an explanation instead. */}
      {showTagFilter && availableTags.length === 0 && (
        <>
          {/* BUG-028 (run26): the explanation moved OUT of the button into an
              aria-describedby target — the sr-only span inside the button made
              the accessible NAME a run-on ("Filter by Tag(no tags available…)").
              Name stays clean; the reason reads as a description. */}
          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px] flex-1 sm:flex-none"
            disabled
            title="No tags available for the resources on this page"
            aria-describedby="filter-by-tag-disabled-note"
            data-testid="button-filter-by-tag-disabled"
          >
            <SlidersHorizontal className="h-4 w-4 mr-2" />
            Filter by Tag
          </Button>
          <span id="filter-by-tag-disabled-note" className="sr-only">
            No tags available for the resources on this page
          </span>
        </>
      )}
      {showTagFilter && availableTags.length > 0 && (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="min-h-[44px] flex-1 sm:flex-none"
              data-testid="button-filter-by-tag"
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filter by Tag
              {hasSelectedFilters && (
                <Badge
                  variant="secondary"
                  className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
                  title={`${selectedTags.length} ${selectedTags.length === 1 ? "tag" : "tags"} selected`}
                  aria-label={`${selectedTags.length} ${selectedTags.length === 1 ? "tag" : "tags"} selected`}
                >
                  {selectedTags.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="flex max-h-[var(--radix-popover-content-available-height)] w-[calc(100vw-2rem)] flex-col p-0 sm:w-80" align="start">
            <div className="p-4 border-b">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Filter by Tags</h4>
                {hasSelectedFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      // Clear all disappears once no tag is selected; keep focus in the popover.
                      handoffFocusOnUnmount(e.currentTarget, () => {
                        // Unfiltered pages can grow above the filter bar (Home's full
                        // index). The popover is anchored to the trigger, so bring the
                        // trigger back into view or the focused field sits off-screen.
                        const trigger = document.querySelector<HTMLElement>('[data-testid="button-filter-by-tag"]');
                        if (trigger) {
                          const { top, bottom } = trigger.getBoundingClientRect();
                          if (top < 0 || bottom > window.innerHeight) {
                            trigger.scrollIntoView({ block: "start", behavior: "instant" });
                          }
                        }
                        return (
                          document.querySelector<HTMLElement>('[data-testid="input-tag-search"]') ?? trigger
                        );
                      });
                      clearAll();
                    }}
                    className="min-h-[44px] px-2 text-xs"
                  >
                    Clear all
                  </Button>
                )}
              </div>
            </div>

            <div className="max-h-96 min-h-0 flex-1 overflow-y-auto">
              <Collapsible
                open={isTagsOpen}
                onOpenChange={setIsTagsOpen}
              >
                <CollapsibleTrigger className="w-full p-4 flex items-center justify-between hover:bg-accent min-h-[44px]">
                  <h5 className="text-sm font-medium">Tags</h5>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      isTagsOpen ? "transform rotate-180" : ""
                    }`}
                  />
                </CollapsibleTrigger>
                <CollapsibleContent className="px-4 pb-4">
                  <div className="relative pt-1 pb-2">
                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 mt-[-1px] text-muted-foreground pointer-events-none" />
                    <Input
                      value={tagQuery}
                      onChange={(e) => setTagQuery(e.target.value)}
                      placeholder={`Search ${availableTags.length.toLocaleString()} tags…`}
                      className="h-9 pl-8 text-sm"
                      aria-label="Search tags"
                      data-testid="input-tag-search"
                    />
                  </div>
                  {matchingTags.length === 0 && (
                    <p className="p-2 text-sm text-muted-foreground" data-testid="text-no-matching-tags">
                      No tags match “{tagQuery.trim()}”
                    </p>
                  )}
                  <div className="space-y-1">
                    {visibleTags.map(({ tag, count }) => (
                      <button
                        type="button"
                        key={tag}
                        className="flex w-full items-center space-x-2 rounded-sm p-2 text-left hover:bg-accent min-h-[44px]"
                        onClick={(e) => {
                          // A first tag on Home loads the corpus behind the page skeleton, which
                          // remounts this filter with the popover closed; focus its trigger.
                          handoffFocusOnUnmount(e.currentTarget, () =>
                            document.querySelector<HTMLElement>('[data-testid="button-filter-by-tag"]'),
                          );
                          toggleTag(tag);
                        }}
                        aria-pressed={isSelected(tag)}
                        aria-label={`${isSelected(tag) ? "Remove" : "Apply"} ${tagDisplayName(tag)} tag filter`}
                      >
                        <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${isSelected(tag) ? "border-primary bg-primary text-primary-foreground" : "border-primary"}`}>
                          {isSelected(tag) && <Check className="h-3 w-3" />}
                        </span>
                        <div className="flex-1 flex items-center justify-between">
                          <span className="text-sm">{tagDisplayName(tag)}</span>
                          <Badge variant="secondary" className="ml-2 text-xs">
                            {count}
                          </Badge>
                        </div>
                      </button>
                    ))}
                  </div>
                  {hiddenCount > 0 && (
                    <p className="p-2 text-xs text-muted-foreground" data-testid="text-more-tags-hint">
                      +{hiddenCount.toLocaleString()} more tag{hiddenCount === 1 ? "" : "s"} — refine your search to see them
                    </p>
                  )}
                </CollapsibleContent>
              </Collapsible>
            </div>
          </PopoverContent>
        </Popover>
      )}

      {/* BUG-027 (run9): opening the sort dropdown closes the filter popover so
          the two never overlap. */}
      <Select
        value={sortBy}
        onValueChange={onSortChange}
        onOpenChange={(open) => {
          if (open) setIsOpen(false);
        }}
      >
        <span className="sr-only" id={`${sortId}-label`}>{showCountSorts ? "Sort categories" : "Sort resources"}</span>
        <SelectTrigger aria-labelledby={`${sortId}-value ${sortId}-label`} className="w-full sm:w-[180px] min-h-[44px] flex-1 sm:flex-none">
          <SelectValue id={`${sortId}-value`} placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="default">Default</SelectItem>
          <SelectItem value="name-asc">Name A-Z</SelectItem>
          <SelectItem value="name-desc">Name Z-A</SelectItem>
          {showCountSorts && (
            <>
              <SelectItem value="count-desc">Most Resources</SelectItem>
              <SelectItem value="count-asc">Fewest Resources</SelectItem>
            </>
          )}
        </SelectContent>
      </Select>

      {showTagFilter && hasSelectedFilters && (
        <div className="flex gap-1.5 flex-wrap items-center w-full sm:w-auto" data-active-tag-chips>
          <span className="text-xs text-muted-foreground">Active:</span>
          {selectedTags.map((tag, index) => (
            <button
              type="button"
              key={tag}
              className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground touch-manipulation hover:bg-destructive hover:text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={(e) => {
                // C6-V1-01: this chip unmounts; focus the next remaining chip's Remove (else the previous), else the index heading.
                handoffFocusOnUnmount(e.currentTarget, () => {
                  const left = Array.from(document.querySelectorAll<HTMLElement>("[data-active-tag-chips] [data-tag-chip]"));
                  return left[Math.min(index, left.length - 1)] ?? document.querySelector<HTMLElement>(".home-index-title");
                });
                toggleTag(tag);
              }}
              data-tag-chip
              aria-label={`Remove ${selectedLabel(tag)} filter`}
            >
              {selectedLabel(tag)}
              <X className="h-3 w-3" />
            </button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              // C6-V1-01: Clear unmounts with the chip bar; focus the index heading.
              handoffFocusOnUnmount(e.currentTarget, () => document.querySelector<HTMLElement>(".home-index-title"));
              clearAll();
            }}
            className="min-h-11 px-2 text-xs"
          >
            Clear
          </Button>
        </div>
      )}
    </div>
  );
}
