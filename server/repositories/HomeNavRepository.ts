import type { CatalogNav } from "@shared/catalog-nav";
import { categories, resources, subcategories, subSubcategories } from "@shared/schema";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { titleOrderAsc, titleSortKeyFor } from "../lib/titleOrder";

/** Return one count and teaser per path, not every resource body. Order paths
 * by their first title so even orphan paths folded into one node keep the
 * same first resource as the listing. */
export class HomeNavRepository {
  async getHomeNav(): Promise<CatalogNav> {
    const path = [resources.category, resources.subcategory, resources.subSubcategory];
    const groups = db
      .selectDistinctOn(path, {
        id: resources.id,
        category: resources.category,
        sub: resources.subcategory,
        deep: resources.subSubcategory,
        title: resources.title,
        description: sql<string>`left(${resources.description}, 200)`.as("teaser"),
        size: sql<number>`(count(*) over (partition by ${sql.join(path, sql`, `)}))::int`.as(
          "size",
        ),
      })
      .from(resources)
      .where(eq(resources.status, "approved"))
      .orderBy(...path, ...titleOrderAsc)
      .as("groups");
    const [paths, cats, subs, leaves] = await Promise.all([
      db
        .select()
        .from(groups)
        .orderBy(titleSortKeyFor(groups.title), groups.id),
      db.select().from(categories).orderBy(asc(categories.name)),
      db.select().from(subcategories).orderBy(asc(subcategories.name)),
      db.select().from(subSubcategories).orderBy(asc(subSubcategories.name)),
    ]);
    const count = (rows: typeof paths) => rows.reduce((sum, row) => sum + row.size, 0);
    return {
      title: "Awesome Video",
      totalResources: count(paths),
      categories: cats.map((cat) => {
        const rows = paths.filter((row) => row.category === cat.name);
        const children = subs.filter((sub) => sub.categoryId === cat.id);
        const direct = rows.filter((row) => !children.some((sub) => sub.name === row.sub));
        let first = direct.at(0);
        const subcategories = children.map((sub) => {
          const branch = rows.filter((row) => row.sub === sub.name);
          const nodes = leaves.filter((leaf) => leaf.subcategoryId === sub.id);
          const own = branch.filter((row) => !nodes.some((leaf) => leaf.name === row.deep));
          first ??= own.at(0);
          return {
            name: sub.name,
            slug: sub.slug,
            resourceCount: count(own),
            totalResourceCount: count(branch),
            subSubcategories: nodes.map((leaf) => {
              const matches = branch.filter((row) => row.deep === leaf.name);
              first ??= matches.at(0);
              const resourceCount = count(matches);
              return {
                name: leaf.name,
                slug: leaf.slug,
                resourceCount,
                totalResourceCount: resourceCount,
              };
            }),
          };
        });
        return {
          name: cat.name,
          slug: cat.slug,
          subcategories,
          resourceCount: count(direct),
          totalResourceCount: count(rows),
          teaser: first ? { title: first.title, description: first.description ?? "" } : undefined,
        };
      }),
    };
  }
}
