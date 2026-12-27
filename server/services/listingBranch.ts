import { and, eq } from "drizzle-orm";
import { resources, type Resource } from "@shared/schema";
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

interface TaxonomyBranch {
  name: string;
  slug: string;
  resources?: unknown[];
  subcategories?: TaxonomyBranch[];
  subSubcategories?: TaxonomyBranch[];
}

/** The branches a filter names, each value being a node's slug or title. A given
 * parent constrains its child; without one, every node of that name matches. A
 * parent of a matching lower level keeps that branch alone, with no resources of
 * its own. Builds copies: the cached tree is never mutated. */
export function selectBranches<C extends TaxonomyBranch>(categories: C[], filter: CatalogFilter): C[] {
  const { category, subcategory, subSubcategory } = filter;
  const named = (node: TaxonomyBranch, value: unknown) =>
    !value || node.slug === value || node.name === value;
  return categories.flatMap((cat) => {
    if (!named(cat, category)) return [];
    if (!subcategory && !subSubcategory) return [cat];
    const subcategories = (cat.subcategories ?? []).flatMap((sub) => {
      if (!named(sub, subcategory)) return [];
      if (!subSubcategory) return [sub];
      const leaves = (sub.subSubcategories ?? []).filter((leaf) => named(leaf, subSubcategory));
      return leaves.length ? [{ ...sub, resources: [], subSubcategories: leaves }] : [];
    });
    return subcategories.length ? [{ ...cat, resources: [], subcategories }] : [];
  });
}

/** The complete catalog narrowed to the selected branches, so each node's
 * subtree total equals what the answer holds. */
export function filterCatalog(data: AwesomeListData, filter: CatalogFilter): AwesomeListData {
  const categories = selectBranches(data.categories, filter);
  const kept = new Set(
    categories.flatMap((cat) => flattenListingResources(cat, "category") as Resource[]).map((row) => row.id),
  );
  // The flat list keeps its own (title) order.
  return { ...data, resources: data.resources.filter((row) => kept.has(row.id)), categories };
}
