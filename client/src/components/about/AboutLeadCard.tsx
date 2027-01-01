import { Card, CardContent } from "@/components/ui/card";
import { ABOUT_PROJECT, formatAboutResourceCount, getAboutCatalogSummaryParts } from "@shared/about-content";

/** Holds the number's final width until the nav query lands, so the lead paragraph never reflows. */
function CatalogCount({ value, placeholder }: { value?: string; placeholder: string }) {
  return value === undefined ? (
    <span className="about-count about-count-pending" aria-hidden="true">
      {placeholder}
    </span>
  ) : (
    <span className="about-count">{value}</span>
  );
}

interface AboutLeadCardProps {
  siteName: string;
  resourceCount?: number;
  domainCount?: number;
  countsUnavailable: boolean;
}

export function AboutLeadCard({ siteName, resourceCount, domainCount, countsUnavailable }: AboutLeadCardProps) {
  const summary = getAboutCatalogSummaryParts(siteName);
  return (
    <Card className="about-card about-lead-card">
      <CardContent className="about-lead-content">
        <p className="about-lead-copy">
          {countsUnavailable ? (
            <span>{summary.withoutCounts}</span>
          ) : (
            <span>
              {summary.beforeResources}
              <CatalogCount
                value={resourceCount ? formatAboutResourceCount(resourceCount) : undefined}
                placeholder="0,000"
              />
              {summary.betweenCounts}
              <CatalogCount value={domainCount ? String(domainCount) : undefined} placeholder="0" />
              {summary.afterDomains}
            </span>
          )}
          {ABOUT_PROJECT.introLead}{" "}
          <span className="about-strong">{ABOUT_PROJECT.sourceName}</span>{" "}
          {ABOUT_PROJECT.introDescription}
        </p>
      </CardContent>
    </Card>
  );
}
