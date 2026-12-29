import type { Resource } from "@shared/schema";
import { getPublicCacheValue } from "../cache/publicCache";
import { normalizeTagFilter, tagDisplayName, uniqueTags } from "@shared/tagNormalize";
import { stripInternalResourceFields } from "../lib/publicResource";

/**
 * Related Resources service
 *
 * Scoring used by GET /api/resources/:id/related and the resource page.
 * Given the current resource and a candidate pool (approved resources in the
 * same category), it produces three buckets. Pages show only `similar`; the
 * other two are returned by the API:
 *
 * - similar:       closest matches by sub-subcategory / subcategory / tag / keyword overlap
 * - prerequisites: introductory material in the same area (keyword heuristic)
 * - nextSteps:     advanced material in the same area (keyword heuristic)
 *
 * Ranked candidates need a real relevance signal (same sub-subcategory, same
 * subcategory, a shared tag, or enough rare shared terms). Shared tags and terms
 * are weighted by how rare they are across the pool, so "hevc" counts and
 * "guide" does not. When
 * fewer than `limit` candidates qualify, `similar` is padded with the
 * category's other resources; the other buckets may hold fewer than `limit`
 * items, or none.
 *
 * A page is suggested once: other spellings of the current resource's link, and
 * of a link already suggested, are left out before the limit is applied.
 *
 * All fields are derived from real resource data; there is no external call.
 */

/** A resource row without the generated search column, which ranking never reads. */
export type RelatedCandidate = Omit<Resource, "searchTsv">;

/** The fields ranking reads. */
export type RelatedPoolRow = Pick<
  Resource,
  "id" | "title" | "url" | "description" | "category" | "subcategory" | "subSubcategory"
> & { tags: unknown };

export interface RelatedItem<T = RelatedCandidate> {
  resource: T;
  /** 1-100 relevance score */
  score: number;
  /** 1-100 confidence (mirrors score) */
  confidence: number;
  /** Human-readable explanations shown in the UI */
  reasons: string[];
  relationshipType: "similar" | "prerequisite" | "next-step";
}

export interface RelatedResourcesResult<T = RelatedCandidate> {
  similar: RelatedItem<T>[];
  prerequisites: RelatedItem<T>[];
  nextSteps: RelatedItem<T>[];
  totalFound: number;
}

const PREREQ_RE =
  /\b(intro|introduction|introductory|beginner|beginners|basic|basics|fundamental|fundamentals|getting[\s-]?started|primer|101|overview|tutorial|guide|learn|crash[\s-]?course)\b/i;

const NEXT_RE =
  /\b(advanced|deep[\s-]?dive|internals|expert|master|mastering|optimization|optimize|optimizing|performance|scaling|architecture|reference|in[\s-]?depth|production|professional)\b/i;

const stem = (w: string): string => (w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

/** Held as stems, the form `tokenize` compares. */
const STOP_WORDS = new Set([
  "this", "that", "with", "from", "your", "into", "using", "use", "used", "uses",
  "the", "and", "for", "are", "you", "how", "all", "can", "will", "features",
  "feature", "support", "supports", "based", "video", "resource", "resources",
  "about", "also", "been", "between", "different", "have", "include", "includes",
  "including", "more", "other", "provide", "provides", "results", "such", "their",
  "these", "through", "various", "when", "where", "which", "while",
].map(stem));

/** A term present in more than this share of the pool carries no signal. */
const COMMON_TERM_SHARE = 0.1;
/** A term in both titles is a topic, not filler: its weight is multiplied. */
const SHARED_TITLE_BOOST = 2;
/**
 * Summed rarity weight of shared terms needed to count as related, and at
 * least one of them must come from the current title: two rare words that
 * only meet in descriptions ("other", "provide") are coincidence, not topic.
 */
const KEYWORD_FLOOR = 1.2;
/** Rarity weight a shared term adds to the score, capped. */
const KEYWORD_SCORE_PER_WEIGHT = 0.2;
const KEYWORD_SCORE_CAP = 0.35;
const MAX_TERM_REASONS = 3;
/** Rarity weight a shared tag adds to the score, capped. Tags are curated, so they count for more than words. */
const TAG_SCORE_PER_WEIGHT = 0.3;
const TAG_SCORE_CAP = 0.5;
const MAX_TAG_REASONS = 2;
/** Tags too broad to say two resources belong together, however few resources carry them. */
const GENERIC_TAGS = new Set(["audio", "video", "open-source", "standard"]);
/** Score of a same-category filler: below every ranked match (which all score at least 0.15 + a signal). */
const CATEGORY_FILL_SCORE = 0.1;

/** Canonical tag -> the spelling stored on the resource. */
const tagMap = (tags: unknown): Map<string, string> =>
  new Map(uniqueTags(tags).map((tag) => [normalizeTagFilter(tag), tag]));

/** Stem -> the first word in `text` that produced it, so labels show "libraries", not the stem "librarie". */
function tokenize(text: string): Map<string, string> {
  const terms = new Map<string, string>();
  for (const word of (text || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)) {
    const term = stem(word);
    if (term.length >= 3 && !STOP_WORDS.has(term) && !terms.has(term)) terms.set(term, word);
  }
  return terms;
}

/** One page behind different spellings of its link: scheme, "www." and a final slash do not count. */
const destinationKey = (url: string): string =>
  url.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

type PoolDoc = Omit<RelatedPoolRow, "tags" | "url"> & { destination: string; terms: string[]; titleTerms: string[]; tags: string[] };

/** A category prepared for ranking: the word and tag work that is the same for each of its resources. */
export interface RelatedPool {
  docs: PoolDoc[];
  termFrequency: Map<string, number>;
  tagFrequency: Map<string, number>;
}

/** @param rows - Approved resources of one category, most recently updated first. */
export function prepareRelatedPool(rows: RelatedPoolRow[]): RelatedPool {
  // One string object per distinct term: a category repeats the same few
  // thousand words tens of thousands of times.
  const shared = new Map<string, string>();
  const keysOf = (terms: Map<string, string>) =>
    Array.from(terms.keys(), (term) => {
      const known = shared.get(term);
      if (known !== undefined) return known;
      shared.set(term, term);
      return term;
    });
  const docs = rows.map(({ tags, url, ...row }) => ({
    ...row,
    destination: destinationKey(url),
    terms: keysOf(tokenize(`${row.title} ${row.description}`)),
    titleTerms: keysOf(tokenize(row.title)),
    tags: keysOf(tagMap(tags)),
  }));
  const frequency = (field: "terms" | "tags") => {
    const counts = new Map<string, number>();
    for (const doc of docs) for (const term of doc[field]) counts.set(term, (counts.get(term) ?? 0) + 1);
    return counts;
  };
  return { docs, termFrequency: frequency("terms"), tagFrequency: frequency("tags") };
}

/** 0 for terms common across the pool, up to 1 for a term only a few resources use. */
function rarityWeights(frequency: Map<string, number>, total: number, extra?: Map<string, string>): (term: string) => number {
  return (term) => {
    const df = (frequency.get(term) ?? 0) + (extra?.has(term) ? 1 : 0);
    if (df === 0 || df / total > COMMON_TERM_SHARE) return 0;
    return Math.log((total + 1) / (df + 1)) / Math.log(total + 1);
  };
}

interface Scored {
  resource: PoolDoc;
  rawScore: number;
  reasons: string[];
}

function toItem(
  scored: Scored,
  relationshipType: RelatedItem["relationshipType"],
  extraReason?: string,
): RelatedItem<PoolDoc> {
  const score = Math.max(1, Math.min(100, Math.round(scored.rawScore * 100)));
  const reasons = extraReason
    ? [extraReason, ...scored.reasons].slice(0, 3)
    : scored.reasons.slice(0, 3);
  return {
    resource: scored.resource,
    score,
    confidence: score,
    reasons,
    relationshipType,
  };
}

/**
 * Build the three related-resource buckets for a resource.
 * @param current - The resource being viewed.
 * @param pool - The prepared category of the resource.
 * @param limit - Max items per bucket (default 5).
 */
export function buildRelatedResources(
  current: RelatedCandidate,
  pool: RelatedPool,
  limit = 5,
): RelatedResourcesResult<PoolDoc> {
  const candidates = pool.docs.filter((r) => r.id !== current.id);
  const currentTokens = tokenize(`${current.title} ${current.description}`);
  const currentTitleTokens = tokenize(current.title);
  const currentTags = tagMap((current.metadata as { tags?: unknown } | null)?.tags);
  // The current resource counts towards rarity. An unapproved one, which an
  // admin can open, is not in the pool and is added here.
  const missing = candidates.length === pool.docs.length;
  const total = candidates.length + 1;
  const weightOf = rarityWeights(pool.termFrequency, total, missing ? currentTokens : undefined);
  const tagWeightOf = rarityWeights(pool.tagFrequency, total, missing ? currentTags : undefined);

  const scored: Scored[] = [];
  candidates.forEach((r) => {
    const reasons: string[] = [];
    let rawScore = 0;
    let related = false;

    if (current.subSubcategory && r.subSubcategory === current.subSubcategory) {
      rawScore += 0.5;
      related = true;
      reasons.push(`Same topic: ${r.subSubcategory}`);
    }
    if (current.subcategory && r.subcategory === current.subcategory) {
      rawScore += 0.3;
      related = true;
      reasons.push(`Same subcategory: ${r.subcategory}`);
    }

    const sharedTags = r.tags
      .filter((tag) => currentTags.has(tag) && !GENERIC_TAGS.has(tag))
      .map((tag) => ({ tag, weight: tagWeightOf(tag) }))
      .filter((t) => t.weight > 0)
      .sort((a, b) => b.weight - a.weight);
    if (sharedTags.length > 0) {
      related = true;
      rawScore += Math.min(TAG_SCORE_CAP, sharedTags.reduce((sum, t) => sum + t.weight, 0) * TAG_SCORE_PER_WEIGHT);
      reasons.push(`Shared tags: ${sharedTags.slice(0, MAX_TAG_REASONS).map((t) => tagDisplayName(currentTags.get(t.tag)!)).join(", ")}`);
    }

    const shared = r.terms
      .filter((t) => currentTokens.has(t))
      .map((t) => ({
        term: t,
        weight: weightOf(t) * (currentTitleTokens.has(t) && r.titleTerms.includes(t) ? SHARED_TITLE_BOOST : 1),
      }))
      .filter((t) => t.weight > 0)
      .sort((a, b) => b.weight - a.weight);
    const sharedWeight = shared.reduce((sum, t) => sum + t.weight, 0);
    if (sharedWeight >= KEYWORD_FLOOR && shared.some((t) => currentTitleTokens.has(t.term))) {
      related = true;
      rawScore += Math.min(KEYWORD_SCORE_CAP, sharedWeight * KEYWORD_SCORE_PER_WEIGHT);
      const terms = shared.slice(0, MAX_TERM_REASONS).map((t) => currentTokens.get(t.term) ?? t.term);
      reasons.push(`Shared topic terms: ${terms.join(", ")}`);
    }

    if (!related) return;
    if (r.category === current.category) rawScore += 0.15;
    scored.push({ resource: r, rawScore, reasons });
  });

  // Each destination once, best match first. A page never suggests its own
  // link, but a removed one does: a live copy is the best place to go next.
  const destinations = new Set(["", current.status === "archived" ? "" : destinationKey(current.url)]);
  const isNewDestination = ({ destination }: PoolDoc) =>
    !destinations.has(destination) && Boolean(destinations.add(destination));
  const bySimilarity = [...scored]
    .sort((a, b) => b.rawScore - a.rawScore)
    .filter((s) => isNewDestination(s.resource));

  const similar = bySimilarity.slice(0, limit).map((s) => toItem(s, "similar"));
  if (similar.length < limit) {
    // Never leave a resource without neighbours while its category has others:
    // pad with the category's most recently updated resources.
    for (const r of candidates) {
      if (similar.length >= limit) break;
      if (!isNewDestination(r)) continue;
      similar.push(toItem({ resource: r, rawScore: CATEGORY_FILL_SCORE, reasons: [`Same category: ${r.category}`] }, "similar"));
    }
  }
  // The page and the crawler pass both list these as they are, so this is the
  // only place that orders or filters them.
  const similarIds = new Set(similar.map((s) => s.resource.id));

  const rest = bySimilarity.filter((s) => !similarIds.has(s.resource.id));

  const prerequisites = rest
    .filter((s) => PREREQ_RE.test(`${s.resource.title} ${s.resource.description}`))
    .slice(0, limit)
    .map((s) =>
      toItem(
        s,
        "prerequisite",
        `Introductory material in ${s.resource.subcategory || s.resource.category}`,
      ),
    );
  const prereqIds = new Set(prerequisites.map((s) => s.resource.id));

  const nextSteps = rest
    .filter(
      (s) =>
        !prereqIds.has(s.resource.id) &&
        NEXT_RE.test(`${s.resource.title} ${s.resource.description}`),
    )
    .slice(0, limit)
    .map((s) =>
      toItem(
        s,
        "next-step",
        `Advanced material in ${s.resource.subcategory || s.resource.category}`,
      ),
    );

  return {
    similar,
    prerequisites,
    nextSteps,
    totalFound: similar.length + prerequisites.length + nextSteps.length,
  };
}

/** The repository reads the related payload needs. */
export interface RelatedPoolSource {
  listRelatedPool(category: string): Promise<RelatedPoolRow[]>;
  listApprovedByIds(ids: number[]): Promise<RelatedCandidate[]>;
}

/** Any catalog write clears the cache, so this only bounds how long an unused category stays in memory. */
const RELATED_POOL_TTL_MS = 6 * 60 * 60 * 1000;

/**
 * The public related payload for a resource: ranked against its whole
 * category and stripped of internal fields. The only producer, shared by
 * GET /api/resources/:id/related and the server-rendered resource page's
 * boot payload, so both show the same items in the same order.
 */
export async function loadRelatedResources(
  source: RelatedPoolSource,
  resource: RelatedCandidate,
  limit = 5,
): Promise<RelatedResourcesResult> {
  const pool = await getPublicCacheValue({
    namespace: "catalog-taxonomy",
    key: `related-pool:${resource.category}`,
    ttlMs: RELATED_POOL_TTL_MS,
    load: async () => prepareRelatedPool(await source.listRelatedPool(resource.category)),
  });
  const related = buildRelatedResources(resource, pool, limit);
  const buckets = [related.similar, related.prerequisites, related.nextSteps];
  const rows = await source.listApprovedByIds(buckets.flat().map((item) => item.resource.id));
  const publicRows = new Map(rows.map((row) => [row.id, stripInternalResourceFields(row)]));
  // An item unpublished since the pool was read has no row and is left out.
  const [similar, prerequisites, nextSteps] = buckets.map((items) =>
    items.flatMap((item) => {
      const row = publicRows.get(item.resource.id);
      return row ? [{ ...item, resource: row }] : [];
    }),
  );
  return {
    similar,
    prerequisites,
    nextSteps,
    totalFound: similar.length + prerequisites.length + nextSteps.length,
  };
}
