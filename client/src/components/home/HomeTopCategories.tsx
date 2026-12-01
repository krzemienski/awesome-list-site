import { Link } from "wouter";
import { trackHomeCategoryLinkClicked } from "@/lib/analytics";

export interface TopCategoryLink {
  name: string;
  slug: string;
  count: number;
}

/** How many of the largest categories sit under the home search field. */
export const HOME_TOP_CATEGORY_LIMIT = 4;

/**
 * The largest categories as plain links on the first screen, under the
 * search field. Most home landers leave without a second page; these are the
 * catalog's biggest shelves, with their real counts from the same nav tree the
 * crawler HTML and the full category index below use. Real anchors, so they
 * work before hydration and with modified clicks.
 */
export default function HomeTopCategories({ categories }: { categories: TopCategoryLink[] }) {
  const top = [...categories]
    .filter((category) => category.slug && category.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, HOME_TOP_CATEGORY_LIMIT);
  if (top.length === 0) return null;
  return (
    <nav className="home-top-categories" aria-label="Largest categories" data-testid="home-top-categories">
      <ul>
        {top.map((category, index) => (
          <li key={category.slug}>
            <Link
              href={`/category/${category.slug}`}
              className="btn ghost home-top-category"
              onClick={() => trackHomeCategoryLinkClicked(category.slug, index + 1)}
              data-testid={`home-top-category-${category.slug}`}
            >
              <span>{category.name}</span>{" "}
              <span className="home-kind-count mono">{category.count.toLocaleString("en-US")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
