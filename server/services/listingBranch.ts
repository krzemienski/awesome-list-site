import { and, eq } from "drizzle-orm";
import { resources } from "@shared/schema";
import type { CatalogNavNode } from "@shared/catalog-nav";
import { db } from "../db";
import { loadHomeNav } from "../home-ssr-data";
import { getPublicCacheValue } from "../cache/publicCache";
import { titleOrderAsc } from "../lib/titleOrder";
import { stripInternalResourceFields } from "../lib/publicResource";
import {
  findCategory,
  findSubcategory,
  findSubSubcategory,
  type ListingLevel,
} from "../seo-content";

/** SSR and the listing endpoint share this branch. Don't mutate the cached
 * navigation object or cache unrecognised, user-supplied keys. */
export async function loadListingBranch(level: ListingLevel, slug: string) {
  const nav = await loadHomeNav();
  const match =
    level === "category"
      ? findCategory(nav, slug)
      : level === "subcategory"
        ? findSubcategory(nav, slug)
        : findSubSubcategory(nav, slug);
  if (!match) return null;
  const category = match.category as CatalogNavNode;
  const sub = match.subcategory as CatalogNavNode | undefined;
  const node = match.node as CatalogNavNode;
  const rows = await getPublicCacheValue({
    namespace: "catalog-tree",
    key: JSON.stringify([level, category.name, sub?.name, node.name]),
    ttlMs: 60_000,
    load: async () => {
      const result = await db
        .select()
        .from(resources)
        .where(
          and(
            eq(resources.status, "approved"),
            eq(resources.category, category.name),
            sub && eq(resources.subcategory, sub.name),
            level === "sub-subcategory" ? eq(resources.subSubcategory, node.name) : undefined,
          ),
        )
        .orderBy(...titleOrderAsc);
      return result.map((row) => stripInternalResourceFields(row));
    },
  });
  // Keep title order within each node; unmapped descendants belong to the
  // deepest mapped ancestor, exactly as in the complete export.
  function populate(parent: CatalogNavNode, items: typeof rows) {
    const children = parent.subSubcategories ?? [];
    return {
      ...parent,
      resources: items.filter(
        (row) => !children.some((child) => child.name === row.subSubcategory),
      ),
      subSubcategories: children.map((child) => ({
        ...child,
        resources: items.filter((row) => row.subSubcategory === child.name),
      })),
    };
  }
  const children = node.subcategories ?? [];
  return {
    ...match,
    node:
      level === "category"
        ? {
            ...node,
            resources: rows.filter(
              (row) => !children.some((child) => child.name === row.subcategory),
            ),
            subcategories: children.map((child) =>
              populate(
                child,
                rows.filter((row) => row.subcategory === child.name),
              ),
            ),
          }
        : populate(node, rows),
  };
}
