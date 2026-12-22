import { sql, type SQL } from "drizzle-orm";
import { TAG_ALIASES, TAG_PLURAL_KEEP } from "@shared/tagNormalize";

/**
 * shared/tagNormalize.ts#normalizeTagFilter as SQL, built from the same word
 * lists. A change to the order of its rules belongs in both places.
 */
export function canonicalTagSql(value: SQL): SQL {
  const folded = sql`lower(regexp_replace(trim(${value}), '[[:space:]_]+', '-', 'g'))`;
  const keep = sql.join(Array.from(TAG_PLURAL_KEEP, (word) => sql`${word}`), sql`, `);
  const aliases = sql.join(Object.entries(TAG_ALIASES).map(([from, to]) => sql`WHEN ${from} THEN ${to}`), sql` `);
  // regexp_replace('.*-') leaves the final word; a value without a hyphen is unchanged.
  const slug = sql`CASE
    WHEN ${folded} IN (${keep}) OR regexp_replace(${folded}, '.*-', '') IN (${keep}) THEN ${folded}
    WHEN ${folded} ~ '[.][^-]*$' THEN ${folded}
    WHEN length(${folded}) > 4 AND right(${folded}, 3) = 'ies' THEN left(${folded}, -3) || 'y'
    WHEN length(${folded}) > 3 AND right(${folded}, 1) = 's' AND right(${folded}, 2) <> 'ss' THEN left(${folded}, -1)
    ELSE ${folded}
  END`;
  return sql`(SELECT CASE slug.value ${aliases} ELSE slug.value END FROM (SELECT ${slug} AS value) AS slug)`;
}
