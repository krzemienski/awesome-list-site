import { Link } from "wouter";
import type { HomeCategoryView } from "@/components/home/HomePresentation";

/** Four topics and the link to all categories fit on one laptop row. */
const HOME_TOP_TOPIC_LIMIT = 4;

/**
 * The largest subcategory of each of the largest categories, as plain links on
 * the first screen. Visitors who go on from home mostly open a specific topic,
 * and the laptop sidebar already lists every category. Counts come from the
 * same nav tree as the full category index below. Real anchors, so they work
 * before hydration and with modified clicks.
 */
export default function HomeTopTopics({ categories, selectedTags = [], selectedKind }: { categories: HomeCategoryView[]; selectedTags?: string[]; selectedKind?: string | null }) {
  const top = categories
    .flatMap((category) => [...category.subcategories]
      .filter((topic) => topic.slug && topic.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 1))
    .sort((a, b) => b.count - a.count)
    .slice(0, HOME_TOP_TOPIC_LIMIT);
  if (top.length === 0) return null;
  const params = new URLSearchParams();
  if (selectedTags.length) params.set("tags", selectedTags.join(","));
  if (selectedKind) params.set("kind", selectedKind);
  const suffix = params.size ? `?${params}` : "";
  return (
    <nav className="home-top-topics" aria-label={suffix ? "Largest matching topics" : "Largest topics"} data-nav-area="top_topics" data-testid="home-top-topics">
      <ul>
        {top.map((topic) => (
          <li key={topic.slug}>
            <Link
              href={`/subcategory/${topic.slug}${suffix}`}
              className="btn ghost home-top-topic"
              data-testid={`home-top-topic-${topic.slug}`}
            >
              <span>{topic.name}</span>{" "}
              <span className="home-kind-count mono">{topic.count.toLocaleString("en-US")}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href={`/categories${suffix}`} className="btn ghost home-top-topic" data-testid="home-top-topic-all">
            All categories <span aria-hidden="true">→</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
