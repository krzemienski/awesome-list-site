import type { CatalogNavCategory, CatalogNavNode } from "./catalog-nav";
import { isRealCategory } from "./catalog-counts";
import { searchTermGroups } from "./video-search-terms";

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
 * Taxonomy nodes whose name contains every word of the query, largest first,
 * then the closest topics of any known video term in it.
 * The crawler's /search render and the hydrated Search page both call this
 * with the same nav tree, so both list the same links in the same order.
 */
export function searchCategoryMatches(
  categories: readonly CatalogNavCategory[],
  query: string,
): SearchCategoryMatch[] {
  const groups = searchTermGroups(query);
  if (groups.length === 0) return [];
  const patterns = groups.map((group) => group.forms.map(wordPattern));
  const topics = new Set(groups.flatMap((group) => group.topics));
  const matches: (SearchCategoryMatch & { named: boolean })[] = [];
  const visit = (node: CatalogNavNode, level: "category" | "subcategory" | "sub-subcategory") => {
    if (!node.slug || node.totalResourceCount === 0) return;
    const named = patterns.every((forms) => forms.some((pattern) => pattern.test(node.name)));
    if (named || topics.has(node.name)) {
      matches.push({ name: node.name, href: `/${level}/${node.slug}`, count: node.totalResourceCount, named });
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
    .sort((a, b) => Number(b.named) - Number(a.named) || b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, SEARCH_CATEGORY_MATCH_LIMIT)
    .map(({ name, href, count }) => ({ name, href, count }));
}
