import type { Resource } from "@shared/schema";
import { RESOURCE_FORMAT_LABELS, RESOURCE_SKILL_LEVEL_LABELS } from "@shared/resourceFacets-core";

export interface RelatedResponse {
  similar: { resource: Resource; score: number; reasons: string[] }[];
}

export const TOP_RELATED_LIMIT = 1;
export const LOWER_RELATED_LIMIT = 4;

function destinationKey(url: string) {
  return url.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

export function resourceAlternatives(current?: Resource, data?: RelatedResponse) {
  const ids = new Set([current?.id]);
  const urls = new Set(current ? [destinationKey(current.url)] : []);
  const unique = (data?.similar ?? []).flatMap(({ resource, score, reasons }) => {
    const key = destinationKey(resource.url);
    if (!key || ids.has(resource.id) || urls.has(key)) return [];
    ids.add(resource.id);
    urls.add(key);
    const categoryOnly = reasons.every(reason => reason.startsWith("Same category"));
    const topic = reasons.find(reason => reason.startsWith("Shared topic terms")) ?? reasons[0];
    const format = resource.resourceFormat;
    const level = resource.skillLevel;
    const context = categoryOnly ? `Same category: ${resource.category}`
      : topic.replace(/^Shared topic terms: /, "Shared keywords: ").replace(/^Same subcategory: /, "Also in: ");
    const detail = [
      format && format !== "unknown" && format !== "other" && RESOURCE_FORMAT_LABELS[format],
      level && level !== "unknown" && RESOURCE_SKILL_LEVEL_LABELS[level],
      context,
    ].filter(Boolean).join(" · ");
    // Most older entries lack curated facets. A short extract distinguishes
    // two tools in the same topic without making comparative claims.
    const text = resource.description?.trim();
    const excerpt = text && text !== resource.title && !categoryOnly && !topic.startsWith("Shared topic terms")
      ? text.length > 85 ? `${text.slice(0, 85).replace(/\s+\S*$/, "")}…` : text
      : "";
    const explanation = excerpt ? `${detail} · ${excerpt}` : detail;
    return [{ ...resource, reasons, score, categoryOnly, explanation }];
  });
  const matches = unique.filter(item => !item.categoryOnly);
  // Prefer corroborated matches over a broad collection alone, keeping
  // the server’s shared-tag order for ties.
  const strength = (item: typeof matches[number]) => item.score +
    (item.reasons.some(reason => reason.startsWith("Shared topic terms")) ? 35 : 0);
  matches.sort((a, b) => strength(b) - strength(a));
  const broader = unique.filter(item => item.categoryOnly);
  const ordered = [...matches, ...broader];
  const top = (matches.length ? matches : broader).slice(0, TOP_RELATED_LIMIT);
  return { top, lower: ordered.slice(top.length, top.length + LOWER_RELATED_LIMIT) };
}
