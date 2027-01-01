/**
 * The one catalog title order: case-insensitive title, then id.
 *
 * The SQL key and the TypeScript comparator express the same rule so database
 * listings, in-memory sorts and exports agree. The id tie-breaker keeps page
 * boundaries deterministic when titles differ only by case or repeat exactly.
 *
 * The micro sign (and Greek mu) sorts as "u", as those projects spell
 * themselves ("µStreamer (ustreamer)"), rather than after "z".
 */
import { asc, desc, sql, type SQLWrapper } from "drizzle-orm";
import { resources } from "@shared/schema";

/** The SQL form of the rule, for any column that holds a resource title. */
export const titleSortKeyFor = (title: SQLWrapper) => sql`translate(lower(${title}), 'µμ', 'uu')`;

const titleSortKey = titleSortKeyFor(resources.title);

export const titleOrderAsc = [asc(titleSortKey), asc(resources.id)];
export const titleOrderDesc = [desc(titleSortKey), desc(resources.id)];

const sortKey = (title: string) => title.toLowerCase().replace(/[µμ]/g, "u");

export function compareTitles(
  left: { title: string; id: number },
  right: { title: string; id: number },
): number {
  const a = sortKey(left.title);
  const b = sortKey(right.title);
  if (a !== b) return a < b ? -1 : 1;
  return left.id - right.id;
}
