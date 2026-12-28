import { useEffect, useRef, type MouseEvent } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { getAnalyticsConsent, trackResourceNextStepClicked, trackResourceNextStepShown, type NextStepPlacement } from "@/lib/analytics";

export const TOP_SURFACE = "resource_top";

export interface TopRelated {
  id: number;
  title: string;
  /** Why this one is suggested, then format and level when known. */
  explanation: string;
  /** Opening words of its description. */
  excerpt: string;
  categoryOnly: boolean;
}

interface ResourceTopNextStepsProps {
  fromId: string | number;
  related: TopRelated[];
  loading: boolean;
  failed: boolean;
  /** The closest shelf. Without `href` (the nav tree is still loading) its row is plain text at its final height. */
  collection: { name: string; href?: string } | null;
  onRelatedClick: (event: MouseEvent<HTMLAnchorElement>, related: TopRelated, position: number, placement: NextStepPlacement) => void;
}

export default function ResourceTopNextSteps({ fromId, related, loading, failed, collection, onRelatedClick }: ResourceTopNextStepsProps) {
  const first = related[0];
  const targetId = first?.id;
  const choiceCount = related.length;
  const link = useRef<HTMLAnchorElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    if (!targetId || !link.current || shown.current || typeof IntersectionObserver === "undefined") return;
    let visible = false;
    const record = () => {
      if (shown.current || !visible || document.hidden || getAnalyticsConsent() !== "granted") return;
      shown.current = true;
      trackResourceNextStepShown(fromId, targetId, choiceCount);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      record();
    }, { threshold: 0.5 });
    observer.observe(link.current);
    window.addEventListener("analytics-consent-changed", record);
    document.addEventListener("visibilitychange", record);
    return () => {
      observer.disconnect();
      window.removeEventListener("analytics-consent-changed", record);
      document.removeEventListener("visibilitychange", record);
    };
  }, [fromId, targetId, choiceCount]);

  return (
    <nav className="resource-detail-top-next" aria-labelledby="resource-top-next-heading" data-testid="resource-top-next">
      <h2 id="resource-top-next-heading" className="eyebrow">{first?.categoryOnly ? "In the same category" : "Explore next"}</h2>
      {first ? (
        <ul>
          {related.map((item, index) => (
            <li key={item.id}>
              <a ref={index === 0 ? link : undefined} href={`/resource/${item.id}`} className="resource-detail-top-next-item"
                onClick={(event) => onRelatedClick(event, item, index + 1, "top")}
                data-testid={`top-next-related-${item.id}`}>
                <span className="grid leading-5 [overflow-wrap:anywhere]">
                  <span className="font-medium text-primary">{item.title}</span>
                  <span className="text-sm text-muted-foreground">{item.explanation}</span>
                  {index === 0 && item.excerpt && <span className="mt-1 text-sm line-clamp-1 sm:line-clamp-2">{item.excerpt}</span>}
                </span>
                <ChevronRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      ) : loading ? <Skeleton className="h-[218px]" /> : (
        <p className="resource-detail-top-next-empty">{failed ? "Related resources are temporarily unavailable." : "No close matches yet."}</p>
      )}
      {collection && (collection.href ? (
        <Link href={collection.href} className="resource-detail-top-next-item resource-detail-top-next-collection"
          onClick={() => trackResourceNextStepClicked(TOP_SURFACE, fromId, { kind: "collection", path: collection.href! }, "top_collection")}
          data-testid="top-next-collection">
          <span className="[overflow-wrap:anywhere]">More in {collection.name}</span>
          <ChevronRight aria-hidden="true" />
        </Link>
      ) : (
        <div className="resource-detail-top-next-item resource-detail-top-next-collection">
          <span className="[overflow-wrap:anywhere]">More in {collection.name}</span>
          <ChevronRight aria-hidden="true" />
        </div>
      ))}
    </nav>
  );
}
