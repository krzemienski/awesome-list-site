import type { AwesomeListNav, AwesomeListNavNode, ListingLevel } from "@/lib/static-data";
import { discoveryRedirect, searchPageQuery } from "@shared/discovery-params";
import { isSearchStopWord } from "@shared/searchNormalize";
import { normalizeTagFilter, tagDisplayName, tagLandingPath } from "@shared/tagNormalize";
const MAX_DISTANCE = 2;

// Public pages a visitor might mistype. Auth-gated and admin pages are left
// out so a typo never suggests a page the visitor can't open.
const PUBLIC_PAGES: Array<{ path: string; name: string }> = [
  { path: "categories", name: "Categories" },
  { path: "search", name: "Search" },
  { path: "about", name: "About" },
  { path: "submit", name: "Submit a resource" },
  { path: "journeys", name: "Learning journeys" },
  { path: "recommendations", name: "Recommendations" },
  { path: "advanced", name: "Advanced explorer" },
  { path: "bookmarks", name: "Bookmarks" },
  { path: "settings", name: "Settings" },
  { path: "terms", name: "Terms" },
  { path: "privacy", name: "Privacy" },
  { path: "code-of-conduct", name: "Code of conduct" },
  { path: "design-system", name: "Design system" },
];

/** Classic Levenshtein edit distance (small inputs only — slugs/tokens). */
function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

/** Two neighbouring letters typed in the wrong order ("hsl" for "hls"). */
function isSwap(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i + 1 < a.length && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

/**
 * Distance from what was typed to a candidate. A swap counts as one typo, and
 * from three letters up it is close enough whatever the word's length allows.
 */
function typo(typed: string[], candidate: string, maxDistance: number): { dist: number; close: boolean } {
  if (typed.some((t) => t.length >= 3 && isSwap(t, candidate))) return { dist: 1, close: true };
  const dist = levenshtein(typed[0], candidate);
  return { dist, close: dist <= maxDistance };
}

function nodesAtLevel(nav: AwesomeListNav, level: ListingLevel): AwesomeListNavNode[] {
  if (level === "category") return nav.categories;
  const subs = nav.categories.flatMap((c) => c.subcategories ?? []);
  return level === "subcategory" ? subs : subs.flatMap((s) => s.subSubcategories ?? []);
}

/**
 * "Did you mean …?" for a mistyped taxonomy slug: the closest real slug at
 * the same level. A close match on the whole slug beats any one-word match
 * ("codec" is codecs, not video-codec-specifications); otherwise hyphen words
 * count too, so "comunity" still finds "community-events". When `search` is
 * given, the visitor's destination-supported discovery state
 * (discoveryRedirect's allowlist: search/q, filters, tags, sort, kind, page,
 * view) rides along.
 */
export function findTaxonomySuggestion(
  nav: AwesomeListNav | undefined,
  level: ListingLevel,
  slug: string | undefined,
  search = "",
): { label: string; href: string } | undefined {
  if (!nav || !slug) return undefined;
  const needle = slug.toLowerCase();
  // Two edits turn a short word into an unrelated one ("video", "audio").
  const closeDistance = needle.length >= 8 ? MAX_DISTANCE : 1;
  // A three-letter slug is within two edits of any "of" or "and".
  const maxDistance = needle.length >= 6 ? MAX_DISTANCE : needle.length >= 4 ? 1 : 0;
  let best: { node: AwesomeListNavNode; rank: number } | undefined;
  for (const node of nodesAtLevel(nav, level)) {
    if (!node.slug) continue;
    const matches = [node.slug, ...node.slug.split("-").filter((word) => !isSearchStopWord(word))].map((c) => typo([needle], c, maxDistance));
    const close = matches.filter((m) => m.close).map((m) => m.dist);
    if (!close.length) continue;
    const whole = matches[0].dist;
    const dist = Math.min(...close);
    // Close whole-slug matches rank first; then distance, whole before word.
    const rank = whole <= closeDistance
      ? whole
      : MAX_DISTANCE + 1 + dist * 2 + (whole === dist ? 0 : 1);
    if (!best || rank < best.rank) best = { node, rank };
  }
  return best
    ? { label: `Did you mean ${best.node.name}?`, href: discoveryRedirect(`/${level}/${best.node.slug}`, search) }
    : undefined;
}

/**
 * "Did you mean …?" for an unknown tag: the closest real tag, compared on the
 * whole tag and on each hyphen word, so /tag/deployment finds cloud-deployment.
 * The slug goes through the shared plural folding first. Short slugs need a
 * closer match, so a two-letter slug never lands on an unrelated two-letter
 * word. At equal distance a whole-tag match beats a one-word match
 * ("stremaing" is streaming, not video-streaming), then more resources win.
 */
export function findTagSuggestion(
  tags: { tag: string; count: number }[] | undefined,
  slug: string,
): { label: string; href: string } | undefined {
  if (!tags || !slug) return undefined;
  const needle = normalizeTagFilter(slug);
  const maxDistance = needle.length >= 8 ? MAX_DISTANCE : needle.length >= 4 ? 1 : 0;
  // Rank by distance, then whole-tag over one-word match, then resource count.
  let best: { tag: string; count: number; rank: number } | undefined;
  for (const { tag, count } of tags) {
    if (count < 1 || tag === needle) continue;
    // Also with its "s" back: "/tag/dahs" is redirected to "dah" before it gets here.
    const matches = [tag, ...tag.split("-")].map((c) => typo([needle, `${needle}s`], c, maxDistance));
    const close = matches.filter((m) => m.close).map((m) => m.dist);
    if (!close.length) continue;
    const whole = matches[0].dist;
    const dist = Math.min(...close);
    const rank = dist * 2 + (whole === dist ? 0 : 1);
    if (!best || rank < best.rank || (rank === best.rank && count > best.count)) best = { tag, count, rank };
  }
  return best
    ? { label: `Did you mean ${tagDisplayName(best.tag)}?`, href: tagLandingPath(best.tag) }
    : undefined;
}

/**
 * Match a single segment to a public page first, then to a category slug.
 * Search and category corrections keep discovery parameters; other pages start fresh.
 */
export function findRouteSuggestion(
  pathname: string,
  nav: AwesomeListNav | undefined,
  search = "",
): { label: string; href: string } | undefined {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length !== 1) return undefined;
  const needle = segments[0].toLowerCase();
  let best: { page: (typeof PUBLIC_PAGES)[number]; dist: number } | undefined;
  for (const page of PUBLIC_PAGES) {
    const dist = levenshtein(needle, page.path);
    if (dist <= MAX_DISTANCE && (!best || dist < best.dist)) best = { page, dist };
  }
  if (best) {
    const state = best.page.path === "search" ? searchPageQuery(search) : "";
    return { label: `Did you mean ${best.page.name}?`, href: `/${best.page.path}${state}` };
  }
  return findTaxonomySuggestion(nav, "category", needle, search);
}
