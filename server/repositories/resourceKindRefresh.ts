import { and, eq, sql } from "drizzle-orm";
import { resources } from "@shared/schema";
import type { ResourceKind } from "@shared/resourceKinds-core";
import { db } from "../db";
import { classifyKindForStorage } from "../lib/resourceKinds";
import { invalidatePublicCache } from "../cache/publicCache";

/**
 * True when an administrator chose the row's current kind: its newest audit
 * entry that names a kind names this one, and was not a reset to automatic.
 */
const chosenByAdminSql = sql<boolean>`COALESCE((
  SELECT audit.changes->>'kind' = ${resources.kind} AND audit.changes->>'automatic' IS DISTINCT FROM 'true'
  FROM resource_audit_log audit
  WHERE audit.resource_id = ${resources.id} AND audit.changes ? 'kind'
  ORDER BY audit.id DESC
  LIMIT 1
), false)`;

/**
 * Bring every automatic kind in line with the current classifier: rows with no
 * kind get one, and rows stored under older rules move. Runs at each server
 * start and changes nothing when the rules and rows have not changed. Kinds an
 * administrator chose are skipped, and `updatedAt` is left alone because
 * classification is not a content edit.
 */
export async function refreshAutomaticResourceKinds(): Promise<{ moved: Record<string, number>; total: number }> {
  const rows = await db
    .select({
      id: resources.id,
      title: resources.title,
      description: resources.description,
      url: resources.url,
      category: resources.category,
      subcategory: resources.subcategory,
      subSubcategory: resources.subSubcategory,
      metadata: resources.metadata,
      kind: resources.kind,
    })
    .from(resources)
    .where(sql`NOT ${chosenByAdminSql}`);

  const groups = new Map<string, { from: ResourceKind | null; to: ResourceKind; ids: number[] }>();
  for (const row of rows) {
    const to = classifyKindForStorage(row);
    if (to === row.kind) continue;
    const key = `${row.kind ?? "none"} → ${to}`;
    const group = groups.get(key) ?? { from: row.kind, to, ids: [] };
    group.ids.push(row.id);
    groups.set(key, group);
  }

  const moved: Record<string, number> = {};
  let total = 0;
  for (const [key, { from, to, ids }] of groups) {
    const updated = await db
      .update(resources)
      .set({ kind: to })
      .where(and(
        // One PG array literal of trusted integer ids; the kind is re-checked
        // so a choice made meanwhile is never overwritten.
        sql`${resources.id} = ANY(${`{${ids.join(",")}}`}::int[])`,
        from === null ? sql`${resources.kind} IS NULL` : eq(resources.kind, from),
      ))
      .returning({ id: resources.id });
    moved[key] = updated.length;
    total += updated.length;
  }
  if (total > 0) invalidatePublicCache("resource-mutation");
  return { moved, total };
}
