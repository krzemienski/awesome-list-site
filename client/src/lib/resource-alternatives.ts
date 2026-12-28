import type { Resource } from "@shared/schema";
import { RESOURCE_FORMAT_LABELS, RESOURCE_SKILL_LEVEL_LABELS } from "@shared/resourceFacets-core";

export interface RelatedResponse {
  similar: { resource: Resource; score: number; reasons: string[] }[];
}

export const TOP_RELATED_LIMIT = 3;
/** Rows the lower card holds open while the list loads. */
export const LOWER_RELATED_LIMIT = 2;

/**
 * Splits the server's list between the top block and the lower card and words
 * each item. The server alone filters and orders it (services/relatedResources.ts):
 * real matches first, then the category's other resources, which reach the top
 * block only when nothing matches.
 */
export function resourceAlternatives(data?: RelatedResponse) {
  const items = (data?.similar ?? []).map(({ resource, score, reasons }) => {
    const categoryOnly = reasons.every(reason => reason.startsWith("Same category"));
    const reason = (prefix: string) => reasons.find(text => text.startsWith(prefix))?.slice(prefix.length);
    // Tags name what the two share. The shelf is the next clearest reason;
    // loose words from the descriptions only speak when nothing else does.
    const common = reason("Shared tags: ");
    const shelf = reason("Same topic: ") ?? reason("Same subcategory: ");
    const words = reason("Shared topic terms: ");
    const why = common ? `Also about ${common.replace(", ", " and ")}`
      : shelf ? `Also in ${shelf}`
      : words ? `Shared keywords: ${words}`
      : `Same category: ${resource.category}`;
    const format = resource.resourceFormat;
    const level = resource.skillLevel;
    const detail = [
      why,
      format && format !== "unknown" && format !== "other" && RESOURCE_FORMAT_LABELS[format],
      level && level !== "unknown" && RESOURCE_SKILL_LEVEL_LABELS[level],
    ].filter(Boolean).join(" · ");
    // A short extract tells two tools in the same topic apart without making
    // comparative claims.
    const text = resource.description?.trim();
    const excerpt = !text || text === resource.title ? ""
      : text.length > 85 ? `${text.slice(0, 85).replace(/\s+\S*$/, "")}…` : text;
    return { ...resource, reasons, score, categoryOnly, explanation: detail, excerpt };
  });
  const head = items.slice(0, TOP_RELATED_LIMIT);
  const top = head[0]?.categoryOnly ? head : head.filter(item => !item.categoryOnly);
  return { top, lower: items.slice(top.length) };
}
