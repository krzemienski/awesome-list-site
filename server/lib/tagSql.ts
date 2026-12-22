import { sql, type SQL } from "drizzle-orm";
import { TAG_ALIASES, TAG_PLURAL_KEEP } from "@shared/tagNormalize";

/**
 * shared/tagNormalize.ts#normalizeTagFilter as SQL, built from the same word
 * lists. A change to the order of its rules belongs in both places.
 */
export function canonicalTagSql(value: SQL): SQL {
  const keep = sql.join(Array.from(TAG_PLURAL_KEEP, (word) => sql`${word}`), sql`, `);
  // OFFSET 0 keeps Postgres from inlining each step and repeating its work.
  const folded = sql`SELECT lower(regexp_replace(trim(${value}), '[[:space:]_]+', '-', 'g')) AS tag OFFSET 0`;
  // regexp_replace('.*-') leaves the final word; a value without a hyphen is unchanged.
  const slug = sql`SELECT CASE
    WHEN tag IN (${keep}) OR regexp_replace(tag, '.*-', '') IN (${keep}) THEN tag
    WHEN tag ~ '[.][^-]*$' THEN tag
    WHEN length(tag) > 4 AND right(tag, 3) = 'ies' THEN left(tag, -3) || 'y'
    WHEN length(tag) > 3 AND right(tag, 1) = 's' AND right(tag, 2) <> 'ss' THEN left(tag, -1)
    ELSE tag
  END AS tag FROM (${folded}) AS folded OFFSET 0`;
  return sql`(SELECT coalesce(${JSON.stringify(TAG_ALIASES)}::jsonb ->> slug.tag, slug.tag) FROM (${slug}) AS slug)`;
}
