import { Link } from "wouter";
import type { SearchCategoryMatch } from "@shared/search-category-matches";

/**
 * Categories whose name matches the query, as links above the results. A broad
 * query ("streaming", "player") often means a shelf of the catalog rather than
 * one resource; this puts that shelf one click away.
 */
export default function SearchCategoryMatches({ matches }: { matches: SearchCategoryMatch[] }) {
  if (matches.length === 0) return null;
  return (
    <nav aria-label="Matching categories" className="mb-4" data-testid="search-category-matches">
      <p className="text-xs text-muted-foreground">Matching categories</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {matches.map((match) => (
          <li key={match.href}>
            <Link href={match.href} className="chip inline-flex min-h-11 items-center gap-2 hover:border-[var(--accent)]">
              {match.name}
              <span className="mono text-muted-foreground">{match.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
