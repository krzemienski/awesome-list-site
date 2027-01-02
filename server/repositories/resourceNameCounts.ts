import { resources } from "@shared/schema";
import { sql } from "drizzle-orm";
import { db } from "../db";

/**
 * Resources of every status per stored topic name: what the taxonomy delete
 * guards count, for all names at once.
 */
export async function countResourcesByName(
  level: "category" | "subcategory" | "subSubcategory",
): Promise<Map<string, number>> {
  const column = resources[level];
  const rows = await db
    .select({ name: column, count: sql<number>`count(*)::int` })
    .from(resources)
    .groupBy(column);
  return new Map(rows.flatMap((row) => (row.name ? [[row.name, row.count] as const] : [])));
}
