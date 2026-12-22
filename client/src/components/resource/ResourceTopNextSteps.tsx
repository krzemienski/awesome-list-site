import { useEffect, useRef, type MouseEvent } from "react";
import { ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getAnalyticsConsent, trackResourceNextStepShown, type NextStepPlacement } from "@/lib/analytics";

export const TOP_SURFACE = "resource_top";

export interface TopRelated {
  id: number;
  title: string;
  explanation: string;
  categoryOnly: boolean;
}

interface ResourceTopNextStepsProps {
  fromId: string | number;
  related: TopRelated[];
  loading: boolean;
  failed: boolean;
  onRelatedClick: (event: MouseEvent<HTMLAnchorElement>, related: TopRelated, position: number, placement: NextStepPlacement) => void;
}

export default function ResourceTopNextSteps({ fromId, related, loading, failed, onRelatedClick }: ResourceTopNextStepsProps) {
  const item = related[0];
  const targetId = item?.id;
  const link = useRef<HTMLAnchorElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    if (!targetId || !link.current || shown.current || typeof IntersectionObserver === "undefined") return;
    let visible = false;
    const record = () => {
      if (shown.current || !visible || document.hidden || getAnalyticsConsent() !== "granted") return;
      shown.current = true;
      trackResourceNextStepShown(fromId, targetId);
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
  }, [fromId, targetId]);

  return (
    <nav className="resource-detail-top-next" aria-labelledby="resource-top-next-heading" data-testid="resource-top-next">
      <h2 id="resource-top-next-heading" className="eyebrow">{item?.categoryOnly ? "In the same category" : "Explore next"}</h2>
      {item ? (
        <a ref={link} href={`/resource/${item.id}`} className="resource-detail-top-next-item"
          onClick={(event) => onRelatedClick(event, item, 1, "top")}
          data-testid={`top-next-related-${item.id}`}>
          <span className="grid gap-1 leading-5 [overflow-wrap:anywhere]">
            <span className="font-medium text-primary">{item.title}</span>
            <span className="text-sm text-muted-foreground">{item.explanation}</span>
          </span>
          <ChevronRight aria-hidden="true" />
        </a>
      ) : loading ? <Skeleton className="h-[84px]" /> : (
        <p className="resource-detail-top-next-empty">{failed ? "Related resources are temporarily unavailable." : "No close matches yet."}</p>
      )}
    </nav>
  );
}
