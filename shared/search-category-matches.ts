import type { CatalogNavCategory, CatalogNavNode } from "./catalog-nav";
import { isRealCategory } from "./catalog-counts";
import { videoSearchTokens } from "./searchNormalize";

export interface SearchCategoryMatch {
  name: string;
  href: string;
  count: number;
}

/** At most this many category links sit above the search results. */
export const SEARCH_CATEGORY_MATCH_LIMIT = 4;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A query word matches a whole word of the name, plural "s"/"es" allowed:
// "player" finds "Players & Clients", "stream" does not find "Streaming".
const wordPattern = (token: string) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(token)}(e?s)?([^\\p{L}\\p{N}]|$)`, "iu");

/**
 * Taxonomy nodes whose name contains every word of the query, largest first.
 * The crawler's /search render and the hydrated Search page both call this
 * with the same nav tree, so both list the same links in the same order.
 */
export function searchCategoryMatches(
  categories: readonly CatalogNavCategory[],
  query: string,
): SearchCategoryMatch[] {
  const tokens = videoSearchTokens(query);
  const patterns = tokens.map(wordPattern);
  const terms = tokens.join(" ").toLowerCase();
  const nearby = terms === "ndi" ? ["Transport Protocols"]
    : /^(ndi|rtsp|hls|rtmp|webrtc|dash) player$/.test(terms) ? ["Players & Clients", "Web Players", "Desktop Players"] : [];
  if (patterns.length === 0) return [];
  const matches: SearchCategoryMatch[] = [];
  const visit = (node: CatalogNavNode, level: "category" | "subcategory" | "sub-subcategory") => {
    if (node.slug && node.totalResourceCount > 0 && (nearby.includes(node.name) || patterns.every((pattern) => pattern.test(node.name)))) {
      matches.push({ name: node.name, href: `/${level}/${node.slug}`, count: node.totalResourceCount });
    }
  };
  for (const category of categories) {
    if (!isRealCategory(category.name)) continue;
    visit(category, "category");
    for (const subcategory of category.subcategories ?? []) {
      visit(subcategory, "subcategory");
      for (const subSubcategory of subcategory.subSubcategories ?? []) visit(subSubcategory, "sub-subcategory");
    }
  }
  return matches
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, SEARCH_CATEGORY_MATCH_LIMIT);
}
