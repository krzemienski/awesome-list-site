import type { MouseEvent } from "react";
import { ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { NextStepPlacement } from "@/lib/analytics";

/** Analytics `surface` of the links in this block. */
export const TOP_SURFACE = "resource_top";
export const TOP_RELATED_LIMIT = 3;

export interface TopRelated {
  id: number;
  title: string;
}

interface ResourceTopNextStepsProps {
  related: TopRelated[];
  loading: boolean;
  failed: boolean;
  /** `top` sits under the title; `after_description` is the phone copy below the description. CSS shows exactly one per width. */
  placement: NextStepPlacement;
  onRelatedClick: (event: MouseEvent<HTMLAnchorElement>, related: TopRelated, position: number, placement: NextStepPlacement) => void;
}

/**
 * Compact "More like this". Most visitors arrive from search and leave after
 * one page, so the closest neighbours sit where they will see them: under the
 * title from 640 px up, after the description on phones (they land scrolled to
 * the matched text). The page renders two copies and CSS shows one. The rows
 * keep their loaded height so the description below never shifts: the list
 * reserves three rows, and a resource with no close matches says so in
 * place instead of removing the block.
 */
export default function ResourceTopNextSteps({ related, loading, failed, placement, onRelatedClick }: ResourceTopNextStepsProps) {
  const items = related.slice(0, TOP_RELATED_LIMIT);
  // A failed refetch keeps the cached matches on screen; only say unavailable
  // when there is nothing to show.
  const unavailable = failed && items.length === 0;
  const suffix = placement === "top" ? "" : "-after-description";
  const headingId = `resource-top-next-heading${suffix}`;

  return (
    <nav
      className={`resource-detail-top-next resource-detail-top-next--${placement === "top" ? "top" : "after-description"}`}
      aria-labelledby={headingId}
      data-testid={`resource-top-next${suffix}`}
    >
      <h2 id={headingId} className="eyebrow">More like this</h2>
      <ul>
        {loading &&
          Array.from({ length: TOP_RELATED_LIMIT }, (_, index) => (
            <li key={index} aria-hidden="true" className="resource-detail-top-next-item">
              <Skeleton className="h-4 w-3/4" />
            </li>
          ))}
        {!loading && unavailable && (
          <li className="resource-detail-top-next-empty" data-testid={`resource-top-next-unavailable${suffix}`}>
            Related resources are temporarily unavailable.
          </li>
        )}
        {!loading && !unavailable && items.length === 0 && (
          <li className="resource-detail-top-next-empty" data-testid={`resource-top-next-empty${suffix}`}>
            No close matches yet.
          </li>
        )}
        {!loading &&
          items.map((item, index) => (
            <li key={item.id}>
              <a
                href={`/resource/${item.id}`}
                className="resource-detail-top-next-item"
                // One line keeps the block's reserved height; the full name
                // stays available where a long title is cut short.
                title={item.title}
                onClick={(event) => onRelatedClick(event, item, index + 1, placement)}
                data-testid={`top-next-related-${item.id}${suffix}`}
              >
                <span className="truncate">{item.title}</span>
                <ChevronRight aria-hidden="true" />
              </a>
            </li>
          ))}
      </ul>
    </nav>
  );
}
