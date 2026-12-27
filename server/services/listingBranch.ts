import { and, eq } from "drizzle-orm";
import { resources } from "@shared/schema";
import type { CatalogNavNode } from "@shared/catalog-nav";
import { db } from "../db";
import { loadHomeNav } from "../home-ssr-data";
import { getPublicCacheValue } from "../cache/publicCache";
import { titleOrderAsc } from "../lib/titleOrder";
import { stripInternalResourceFields } from "../lib/publicResource";
import type { AwesomeListData } from "../repositories/LegacyRepository";
import {
  findCategory,
  findSubcategory,
  findSubSubcategory,
  flattenListingResources,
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

export interface CatalogFilter {
  category?: unknown;
  subcategory?: unknown;
  subSubcategory?: unknown;
}

/** The complete catalog narrowed by a taxonomy filter: the matching resources
 * and only the branch holding them. A parent of a matching lower level keeps
 * that branch alone, so its subtree total equals what the answer holds. Builds
 * copies: the cached tree is never mutated. */
export function filterCatalog(data: AwesomeListData, filter: CatalogFilter): AwesomeListData {
  const { category, subcategory, subSubcategory } = filter;
  const categories = data.categories.flatMap((cat) => {
    if (category && cat.name !== category) return [];
    if (!subcategory && !subSubcategory) return [cat];
    const subcategories = cat.subcategories.flatMap((sub) => {
      if (subcategory && sub.name !== subcategory) return [];
      if (!subSubcategory) return [sub];
      const subSubcategories = sub.subSubcategories.filter((leaf) => leaf.name === subSubcategory);
      return subSubcategories.length ? [{ ...sub, resources: [], subSubcategories }] : [];
    });
    return subcategories.length ? [{ ...cat, resources: [], subcategories }] : [];
  });
  const kept = new Set(
    categories.flatMap((cat) => flattenListingResources(cat, "category")).map((row) => row.id),
  );
  // The flat list keeps its own (title) order.
  return { ...data, resources: data.resources.filter((row) => kept.has(row.id)), categories };
}
