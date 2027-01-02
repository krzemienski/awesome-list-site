/**
 * ============================================================================
 * RESOURCE REPOSITORY - Resource Data Access Layer
 * ============================================================================
 *
 * This module provides the data access layer for resource operations.
 * It encapsulates all database queries related to resources including
 * CRUD operations, status management, and approval workflows.
 *
 * KEY OPERATIONS:
 * - listResources: Paginated resource listing with filtering
 * - getResource: Retrieve resource by ID or URL
 * - createResource: Create new resource with audit logging
 * - updateResource: Update resource with audit logging
 * - deleteResource: Delete resource with audit logging
 * - getPendingResources: Get resources awaiting approval
 * - approveResource: Approve pending resource
 * - rejectResource: Reject pending resource with reason
 *
 * DESIGN NOTES:
 * - All modifications are logged to resource_audit_log table
 * - Status transitions: pending → approved/rejected
 * - Supports filtering by status, category, subcategory, user, and search
 * - Uses Drizzle ORM for type-safe database operations
 * ============================================================================
 */

import {
  resources,
  resourceAuditLog,
  resourceEdits,
  researchDiscoveries,
  users,
  type Resource,
  type InsertResource,
} from "@shared/schema";
import { db, runInTransaction } from "../db";
import { resolvedProviderSql } from "../lib/resourceProvider";
import { eq, ne, and, sql, asc, desc, like, inArray, isNull, getTableColumns } from "drizzle-orm";
import { isLiteralSearchToken, isSearchableQuery, isSearchStopWord, normalizeSearchQuery, tokenizeSearchQuery } from "@shared/searchNormalize";
import { searchTermGroups } from "@shared/video-search-terms";
import { decodeResourceTextFields } from "../github/importHygiene";
import { invalidatePublicCache } from "../cache/publicCache";
import { findTaggedResourceIds, findTagSpellings, loadPublicTagVocabulary } from "./TagRepository";
import { transitionResourceInTransaction, withResourcePublication, type ExpectedRow, type ExpectedValues } from "./resourcePublication";
import { resolveCategoryPath } from "./categoryPath";
import { LearningJourneyRepository } from "./LearningJourneyRepository";
import { ConflictError } from "../middleware/errors";
import { resourceFormatSchema, resourceProviderSchema, resourceSkillLevelSchema } from "@shared/resourceFacets";
import {
  type ResourceFacetKind,
  type ResourceFormat,
  type ResourceProvider,
  type ResourceSearchFacets,
  type ResourceSkillLevel,
} from "@shared/resourceFacets-core";
import { normalizeTagFilter } from "@shared/tagNormalize";
import { canonicalTagSql } from "../lib/tagSql";
import { addressSpellings } from "../lib/duplicateTarget";
import { RESOURCE_KIND_VALUES } from "@shared/resourceKinds-core";
import {
  classifyKindForStorage,
  emptyResourceKindCounts,
  resolvedResourceKindSql,
  type ResourceKind,
  type ResourceKindCounts,
} from "../lib/resourceKinds";
import { compareTitles, titleOrderAsc, titleOrderDesc } from "../lib/titleOrder";
import { createLogger } from "../lib/logger";
import type { RelatedCandidate, RelatedPoolRow } from "../services/relatedResources";
import { REJECTION_REASON_MESSAGE, REJECTION_REASON_MIN_LENGTH } from '../validation/rejection';

const logger = createLogger("resources");

/**
 * Options for listing resources with filtering and pagination
 */
export interface ListResourceOptions {
  page?: number;
  offset?: number;
  limit?: number;
  status?: string;
  category?: string;
  subcategory?: string;
  subSubcategory?: string;
  userId?: string;
  search?: string;
  tags?: string[];
  provider?: ResourceProvider;
  resourceFormat?: ResourceFormat;
  skillLevel?: ResourceSkillLevel;
  /** Limit results to resources attached directly to this taxonomy level. */
  generalScope?: "category" | "subcategory";
  /** Facet groups to count (disjunctive: each ignores its own filter). Omit for none; each kind costs one UNION branch. */
  facets?: readonly ResourceFacetKind[];
  /** C9-V5A-06: admin lists must show exact full-text matches only, never fuzzy near-misses. */
  exactSearchOnly?: boolean;
  /** Admin list: a search also matches any resource whose URL contains the raw text. */
  matchUrlSubstring?: boolean;
  /** R3-H08: whitelisted sort order; unknown/absent falls back to newest-first. */
  sort?: "relevance" | "name-asc" | "name-desc" | "newest" | "oldest";
  /**
   * Design parity: filter by RESOLVED kind (stored value, else the read-time
   * inference) so the list agrees with /api/resources/kinds/counts.
   */
  kind?: ResourceKind;
  /** Admin list: only resources hand-picked for the home page (metadata.featured). */
  featuredOnly?: boolean;
}

export type ResourceSearchMetadata = {
  mode: "fts" | "fuzzy";
  suggestion?: string;
};

const MAX_FUZZY_CANDIDATES = 10_000;

function damerauLevenshtein(left: string, right: string): number {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const matrix = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let row = 0; row < rows; row++) matrix[row][0] = row;
  for (let col = 0; col < cols; col++) matrix[0][col] = col;
  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < cols; col++) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1;
      matrix[row][col] = Math.min(
        matrix[row - 1][col] + 1,
        matrix[row][col - 1] + 1,
        matrix[row - 1][col - 1] + cost,
      );
      if (
        row > 1 &&
        col > 1 &&
        left[row - 1] === right[col - 2] &&
        left[row - 2] === right[col - 1]
      ) {
        matrix[row][col] = Math.min(matrix[row][col], matrix[row - 2][col - 2] + 1);
      }
    }
  }
  return matrix[left.length][right.length];
}

type FuzzyCandidate = Pick<Resource, "id" | "title" | "description" | "url" | "createdAt">;

type FuzzyMatch = {
  id: number;
  title: string;
  createdAt: Date | null;
  fieldPriority: number;
  distance: number;
  normalizedDistance: number;
  lengthDelta: number;
  titleLengthDelta: number;
  editDirectionPriority: number;
};

/**
 * Whole-word, case-insensitive pattern for a literal search token. Every regex
 * metacharacter is escaped and the pattern is bound as a parameter, so a query
 * only ever matches its own text. The token must start a word ("mpv.net" does
 * not match ".net"). A token ending in a letter or digit must also end a word;
 * one ending in "+" or "#" may be followed by digits ("C++11") but not letters,
 * so "c++" does not match "C++foo".
 */
function literalWordPattern(token: string): string {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const edge = "[^[:alnum:]_]";
  const end = /[\p{L}\p{N}]$/u.test(token) ? `(${edge}|$)` : "([^[:alpha:]]|$)";
  return `(^|${edge})${escaped}${end}`;
}

// A query word as a whole word of a title, plural "s"/"es" allowed. The
// full-text prefix query stems "streaming" to stream:*, which also matches
// "streamlit" in a description; this is what tells the two apart.
function titleWordPattern(token: string): string {
  const escaped = token.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const edge = "[^[:alnum:]_]";
  return `(^|${edge})${escaped}(e?s)?(${edge}|$)`;
}

function compactSearchText(value: string): string {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

/** One spelling as a prefix tsquery; a spelling of several words is a phrase. */
function formTsQuery(form: string): string {
  const spoken = form.split(" ");
  // Postgres drops small words from a phrase, which would leave "over the top"
  // matching any "top"; its hyphenated spelling is indexed whole.
  if (spoken.length > 1 && spoken.filter((word) => !isSearchStopWord(word)).length < 2) {
    return wordTsQuery(spoken.join("-"));
  }
  // Only the last word may be half-typed: a prefix on "av" in "av 1" would
  // match "available 100".
  const words = spoken
    .map((word, index) => (index < spoken.length - 1 || /^\d+$/.test(word) ? wordTsQuery(word).replaceAll(":*", "") : wordTsQuery(word)))
    .filter(Boolean);
  return words.length > 1 ? `(${words.join(" <-> ")})` : words[0] ?? "";
}

function wordTsQuery(word: string): string {
  const lower = word.toLowerCase();
  const stripped = lower.replace(/[^\p{L}\p{N}_]+/gu, "");
  if (!stripped) return "";
  // C8-V5A-05: Postgres indexes "low-latency" as the compound "low-lat"
  // plus its parts, so the stripped "lowlatency:*" alone never matched
  // it. Like a dotted name, a hyphenated token matches either form:
  // the parser's compound-and-parts query, or the joined word that
  // names such as "videojs-contrib-ads" are indexed under.
  if (!lower.includes(".") && /[\p{L}\p{N}]-+[\p{L}\p{N}]/u.test(lower)) {
    const hyphenated = lower
      .replace(/[^\p{L}\p{N}_-]+/gu, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    // "av-1" is indexed as "av" then "-1"; prefixes there match unrelated words.
    return `(${stripped}:* | ${hyphenated}${/^\p{L}+-\d+$/u.test(hyphenated) ? "" : ":*"})`;
  }
  // C3-V2-03: Postgres indexes dotted names ("hls.js", "video.js") as one
  // host-style lexeme, so the punctuation-stripped prefix alone ("hlsjs:*")
  // missed most of them. A dotted token matches either form.
  const dotted = lower.match(/[\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)+/u)?.[0];
  return dotted ? `(${stripped}:* | ${dotted}:*)` : `${stripped}:*`;
}

type FuzzyScoreContext = {
  needle: string;
  maxDistance: number;
  titleSpanWords: number;
  needleBigrams: Set<string>;
};

function bigrams(value: string): Set<string> {
  const result = new Set<string>();
  for (let index = 0; index < value.length - 1; index++) {
    result.add(value.slice(index, index + 2));
  }
  return result;
}

function sharesBigram(leftBigrams: Set<string>, right: string): boolean {
  if (right.length < 2) return true;
  for (let index = 0; index < right.length - 1; index++) {
    if (leftBigrams.has(right.slice(index, index + 2))) return true;
  }
  return false;
}

function isSubsequence(needle: string, haystack: string): boolean {
  let needleIndex = 0;
  for (const character of haystack) {
    if (character === needle[needleIndex]) needleIndex++;
    if (needleIndex === needle.length) return true;
  }
  return needle.length === 0;
}

function boundedDamerauLevenshtein(left: string, right: string, maxDistance: number): number {
  if (Math.abs(left.length - right.length) > maxDistance) return maxDistance + 1;

  let previousPrevious = Array.from({ length: right.length + 1 }, (_, index) => index);
  let previous = [...previousPrevious];
  let current = Array<number>(right.length + 1).fill(0);

  for (let row = 1; row <= left.length; row++) {
    current[0] = row;
    for (let col = 1; col <= right.length; col++) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1;
      current[col] = Math.min(
        previous[col] + 1,
        current[col - 1] + 1,
        previous[col - 1] + cost,
      );
      if (
        row > 1 &&
        col > 1 &&
        left[row - 1] === right[col - 2] &&
        left[row - 2] === right[col - 1]
      ) {
        current[col] = Math.min(current[col], previousPrevious[col - 2] + 1);
      }
    }
    [previousPrevious, previous, current] = [previous, current, previousPrevious];
  }

  return previous[right.length] <= maxDistance
    ? previous[right.length]
    : maxDistance + 1;
}

function fuzzyMatchForCandidate(
  context: FuzzyScoreContext,
  candidate: FuzzyCandidate,
): FuzzyMatch | undefined {
  const { needle, maxDistance, needleBigrams, titleSpanWords } = context;
  const fields = [
    { text: candidate.title, priority: 0, spanWords: titleSpanWords },
    { text: candidate.description.slice(0, 320), priority: 1, spanWords: 1 },
    { text: candidate.url, priority: 2, spanWords: 2 },
  ];
  let best: FuzzyMatch | undefined;

  for (const field of fields) {
    const words = field.text.match(/[\p{L}\p{N}]+/gu) ?? [];
    for (let start = 0; start < words.length; start++) {
      let span = "";
      for (let size = 1; size <= field.spanWords && start + size <= words.length; size++) {
        span += words[start + size - 1].toLowerCase();
        const variants = [span];
        // Camel-cased product families often append a suffix to the searchable
        // brand (for example OvenMediaEngine). Compare bounded title prefixes
        // without granting the same broad prefix behavior to descriptions.
        if (field.priority === 0 && size === 1 && span.length > needle.length + maxDistance) {
          for (
            let prefixLength = Math.max(2, needle.length - maxDistance);
            prefixLength <= needle.length + maxDistance;
            prefixLength++
          ) {
            variants.push(span.slice(0, prefixLength));
          }
        }
        for (const variant of variants) {
          const lengthDelta = Math.abs(needle.length - variant.length);
          // A swapped pair of letters ("hsl" for "hls") can share no bigram
          // with the intended short word, so whole-word spans (never title
          // prefixes) one edit away bypass the prefilter.
          const isTransposition =
            variant === span &&
            needle.length <= 4 &&
            lengthDelta === 0 &&
            variant !== needle &&
            boundedDamerauLevenshtein(needle, variant, 1) === 1;
          // One edit turns a three-letter acronym into an unrelated word ("ndi"
          // into "indigo"), so those match only their own letters swapped.
          if (needle.length <= 3 && (variant !== span || [...variant].sort().join("") !== [...needle].sort().join(""))) continue;
          if (lengthDelta > maxDistance || !(isTransposition || sharesBigram(needleBigrams, variant))) continue;
          const distance = boundedDamerauLevenshtein(needle, variant, maxDistance);
          const normalizedDistance = distance / Math.max(needle.length, variant.length);
          if (distance > maxDistance || normalizedDistance > 0.4) continue;
          const match: FuzzyMatch = {
            id: candidate.id,
            title: candidate.title,
            createdAt: candidate.createdAt,
            fieldPriority: field.priority,
            distance,
            normalizedDistance,
            lengthDelta,
            titleLengthDelta: Math.abs(needle.length - compactSearchText(candidate.title).length),
            editDirectionPriority: isSubsequence(variant, needle)
              ? 0
              : isTransposition || isSubsequence(needle, variant)
                ? 1
                : 2,
          };
          if (
            !best ||
            match.distance < best.distance ||
            (match.distance === best.distance &&
              match.editDirectionPriority < best.editDirectionPriority) ||
            (match.distance === best.distance &&
              match.editDirectionPriority === best.editDirectionPriority &&
              match.normalizedDistance < best.normalizedDistance) ||
            (match.distance === best.distance &&
              match.editDirectionPriority === best.editDirectionPriority &&
              match.normalizedDistance === best.normalizedDistance &&
              match.lengthDelta < best.lengthDelta)
          ) {
            best = match;
          }
        }
      }
    }
    // A title match always outranks a description or URL match, so avoid
    // scanning lower-priority fields once one is found.
    if (best) break;
  }
  return best;
}

function scoreFuzzyCandidates(
  query: string,
  candidates: FuzzyCandidate[],
  sort: ListResourceOptions["sort"],
): FuzzyMatch[] {
  const needle = compactSearchText(query);
  if (!needle) return [];
  const context: FuzzyScoreContext = {
    needle,
    maxDistance: needle.length <= 4
      ? 1
      : needle.length <= 6
        ? 2
        : Math.max(2, Math.floor(needle.length * 0.34)),
    titleSpanWords: Math.min(4, Math.max(1, tokenizeSearchQuery(query).length + 2)),
    needleBigrams: bigrams(needle),
  };
  const matches = candidates
    .map((candidate) => fuzzyMatchForCandidate(context, candidate))
    .filter((match): match is FuzzyMatch => Boolean(match));

  return matches.sort((left, right) => {
    switch (sort) {
      case "name-asc":
        return compareTitles(left, right);
      case "name-desc":
        return compareTitles(right, left);
      case "oldest":
        return (left.createdAt?.getTime() ?? 0) - (right.createdAt?.getTime() ?? 0) || left.id - right.id;
      case "newest":
        return (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0) || right.id - left.id;
      case "relevance":
      default:
        return (
          left.fieldPriority - right.fieldPriority ||
          left.distance - right.distance ||
          left.editDirectionPriority - right.editDirectionPriority ||
          left.normalizedDistance - right.normalizedDistance ||
          left.lengthDelta - right.lengthDelta ||
          left.titleLengthDelta - right.titleLengthDelta ||
          compareTitles(left, right)
        );
    }
  });
}

/**
 * A query of several words with two swapped letters put right in each word that
 * no title has ("hls palyer" -> "hls player"); undefined when no word changes.
 * Other typos are left to the scorer: one edit also turns "oven" into "open".
 */
function unswapQueryWords(query: string, titles: string[]): string | undefined {
  const words = tokenizeSearchQuery(query.toLowerCase()).filter((word) => !isSearchStopWord(word));
  if (words.length < 2) return undefined;
  const uses = new Map<string, number>();
  for (const title of titles) {
    for (const word of title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) {
      uses.set(word, (uses.get(word) ?? 0) + 1);
    }
  }
  const corrected = words.map((word) => {
    if (uses.has(word)) return word;
    let best = word;
    for (let index = 0; index < word.length - 1; index++) {
      const swapped = word.slice(0, index) + word[index + 1] + word[index] + word.slice(index + 2);
      if ((uses.get(swapped) ?? 0) > (uses.get(best) ?? 0)) best = swapped;
    }
    return best;
  });
  return corrected.some((word, index) => word !== words[index]) ? corrected.join(" ") : undefined;
}

/** Words that ask for a good result instead of naming what it is about. */
const QUALIFIER_WORDS = new Set([
  "best", "better", "good", "great", "top", "popular", "recommended", "favorite", "favourite",
  "latest", "newest", "easy", "easiest", "simple", "beginner", "beginners", "use", "using",
]);

/**
 * The query without its qualifiers ("best hls tool" -> "hls tool"); undefined
 * when it has none, or when nothing searchable is left.
 */
function withoutQualifiers(query: string): string | undefined {
  const words = tokenizeSearchQuery(query);
  if (!words.some((word) => QUALIFIER_WORDS.has(word.toLowerCase()))) return undefined;
  const kept = words.filter((word) => !QUALIFIER_WORDS.has(word.toLowerCase()));
  const names = (word: string) => isLiteralSearchToken(word) || !isSearchStopWord(word);
  // "hls tutorial for" and "how do I the tool" lose their loose ends.
  const plain = kept.slice(kept.findIndex(names), kept.findLastIndex(names) + 1).join(" ");
  // "top 10" would leave a bare number.
  return isSearchableQuery(plain) && /\p{L}/u.test(plain) ? plain : undefined;
}

/** How many top-ranked fuzzy matches the did-you-mean suggestion considers. */
const SUGGESTION_POOL_SIZE = 50;

function bestSearchSuggestion(query: string, titles: string[]): string | undefined {
  const needle = query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  if (!needle) return undefined;
  // Ties on edit score prefer one real word over a stitched phrase, then
  // letters over digit fragments, then closer length: "hsl" ties "HLS" with
  // "2 SL", and "hevcc" ties "HEVC" with "HEVC H"; the single word is the
  // useful search in each case.
  let best: { display: string; score: number; lengthDelta: number; parts: number; digits: number } | undefined;
  for (const title of titles) {
    const words = title.match(/[\p{L}\p{N}]+/gu) ?? [];
    const candidates: string[][] = [];
    for (let start = 0; start < words.length; start++) {
      for (let size = 1; size <= 3 && start + size <= words.length; size++) {
        candidates.push(words.slice(start, start + size));
      }
    }
    for (const parts of candidates) {
      const normalized = parts.join("").toLowerCase();
      const distance = damerauLevenshtein(needle, normalized);
      const score = distance / Math.max(needle.length, normalized.length);
      const lengthDelta = Math.abs(needle.length - normalized.length);
      const digits = /\d/.test(normalized) ? 1 : 0;
      const better =
        !best ||
        score < best.score ||
        (score === best.score &&
          (parts.length < best.parts ||
            (parts.length === best.parts &&
              (digits < best.digits || (digits === best.digits && lengthDelta < best.lengthDelta)))));
      if (better) {
        best = { display: parts.join(" "), score, lengthDelta, parts: parts.length, digits };
      }
    }
  }
  return best?.display;
}

/** Thrown by deleteResource when the resource row does not exist. */
export class ResourceNotFoundError extends Error {
  constructor() {
    super('Resource not found');
    this.name = 'ResourceNotFoundError';
  }
}

/** Dependent rows removed or detached by a committed resource deletion. */
export interface ResourceDeletionSummary {
  removedEdits: number;
  removedPendingEdits: number;
  removedJourneySteps: number;
  detachedDiscoveries: number;
}

// Owns journey-step removal + progress-pointer reconciliation on our transaction.
const journeyRepo = new LearningJourneyRepository();

/**
 * Repository class for resource-related database operations
 */
export class ResourceRepository {
  /**
   * List resources with filtering and pagination
   * @param options - Filter and pagination options
   * @returns Object containing resources array and total count
   */
  async listResources(options: ListResourceOptions): Promise<{
    resources: Resource[];
    total: number;
    facets?: ResourceSearchFacets;
    search?: ResourceSearchMetadata;
  }> {
    const {
      page = 1,
      limit = 20,
      status,
      category,
      subcategory,
      subSubcategory,
      userId,
      search,
      tags = [],
      provider,
      resourceFormat,
      skillLevel,
      generalScope,
      sort,
      kind,
      featuredOnly = false,
      facets: facetKinds = [],
      exactSearchOnly = false,
      matchUrlSubstring = false,
    } = options;
    const offset = options.offset ?? ((page - 1) * limit);

    let query = db.select().from(resources).$dynamic();
    let countQuery = db.select({ count: sql<number>`count(*)::int` }).from(resources).$dynamic();

    // Build an ANDed prefix tsquery once. It maps directly to the search_tsv
    // GIN index and preserves the established order-independent token policy.
    const normalizedSearch = normalizeSearchQuery(search);
    const termGroups = searchTermGroups(search);
    const literalTokens = termGroups.map((group) => group.text).filter(isLiteralSearchToken);
    const textGroups = termGroups
      .filter((group) => !isLiteralSearchToken(group.text))
      .map((group) => {
        const own = group.forms.map(formTsQuery).filter(Boolean).join(" | ");
        const related = exactSearchOnly ? "" : group.related.map(formTsQuery).filter(Boolean).join(" | ");
        return { forms: group.forms, own, all: related ? `${own} | ${related}` : own };
      })
      .filter((group) => group.own);
    const joinGroups = (parts: string[]) => parts.map((part) => `(${part})`).join(" & ");
    const tsQuery = joinGroups(textGroups.map((group) => group.all));
    const ownTsQuery = joinGroups(textGroups.map((group) => group.own));
    // Tags are not in search_tsv, so a resource tagged "NDI" whose text never
    // says so was missed. One lookup serves every group; it stays out of the
    // admin's exact list.
    const taggedIds = tsQuery && !exactSearchOnly
      ? await findTaggedResourceIds(textGroups.map((group) => group.forms))
      : [];
    const searchDocument = sql`(coalesce(${resources.title}, '') || ' ' || coalesce(${resources.description}, '') || ' ' || coalesce(${resources.url}, ''))`;
    const matchesText = (query: string) => sql`${resources.searchTsv} @@ to_tsquery('english', ${query})`;
    const textSearchCondition = and(
      ...(taggedIds.some((ids) => ids.length > 0)
        ? textGroups.map((group, index) => taggedIds[index].length > 0
          ? sql`(${matchesText(group.all)} OR ${resources.id} = ANY(${`{${taggedIds[index].join(",")}}`}::int[]))`
          : matchesText(group.all))
        : [tsQuery ? matchesText(tsQuery) : undefined]),
      ...literalTokens.map((token) => sql`${searchDocument} ~* ${literalWordPattern(token)}`),
    );
    // Full-text tokens drop URL punctuation, so a pasted URL or path only ever
    // matched its host. The admin list also matches the literal URL text.
    const rawSearch = (search ?? "").trim();
    const urlSearchCondition = matchUrlSubstring && rawSearch
      ? sql`${resources.url} ILIKE ${`%${rawSearch.replace(/[\\%_]/g, (c) => `\\${c}`)}%`} ESCAPE '\\'`
      : undefined;
    // A pasted URL or host/path means "find this link": OR-ing the full-text
    // half back in would return every resource on the same host.
    const looksLikeUrl = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+\//i.test(rawSearch);
    const strictSearchCondition = urlSearchCondition && looksLikeUrl
      ? urlSearchCondition
      : textSearchCondition && urlSearchCondition
        ? sql`(${textSearchCondition} OR ${urlSearchCondition})`
        : textSearchCondition ?? urlSearchCondition;
    const safeMetadataTags = sql`CASE
      WHEN jsonb_typeof(${resources.metadata}->'tags') = 'array'
      THEN ${resources.metadata}->'tags'
      ELSE '[]'::jsonb
    END`;
    // metadata.tags is what pages show and /api/tags counts, so filters and
    // facets read it too; resource_tags is a copy for the developer API.
    const resourceTagSource = sql`jsonb_array_elements_text(${safeMetadataTags})`;
    const canonicalTag = canonicalTagSql(sql`resource_tag.value`);
    const tagSpellings = tags.length > 0
      ? await findTagSpellings(Array.from(new Set(tags.map(normalizeTagFilter))))
      : [];
    const tagCondition = tagSpellings.length > 0
      ? sql`${safeMetadataTags} ?| ARRAY[${sql.join(tagSpellings.map((v) => sql`${v}`), sql`, `)}]::text[]`
      : sql`false`;

    const buildConditions = (
      omit?: "category" | "subcategory" | "subSubcategory" | "tags" | "provider" | "resourceFormat" | "skillLevel",
      searchCondition: ReturnType<typeof sql> | undefined = strictSearchCondition,
    ) => {
      const conditions = [];
      if (status) conditions.push(eq(resources.status, status));
      if (category && omit !== "category") conditions.push(eq(resources.category, category));
      if (subcategory && omit !== "subcategory") conditions.push(eq(resources.subcategory, subcategory));
      if (subSubcategory && omit !== "subSubcategory") conditions.push(eq(resources.subSubcategory, subSubcategory));
      if (userId) conditions.push(eq(resources.submittedBy, userId));
      if (provider && omit !== "provider") conditions.push(sql`${resolvedProviderSql} = ${provider}`);
      if (resourceFormat && omit !== "resourceFormat") conditions.push(eq(resources.resourceFormat, resourceFormat));
      if (skillLevel && omit !== "skillLevel") conditions.push(eq(resources.skillLevel, skillLevel));
      if (generalScope === "category") conditions.push(isNull(resources.subcategory));
      if (generalScope === "subcategory") conditions.push(isNull(resources.subSubcategory));
      // Resolved-kind predicate: one correlated CASE per row over metadata.tags
      // (server/lib/resourceKinds.ts) — the same expression the counts
      // endpoint groups by, so totals and pages can never disagree.
      if (kind) conditions.push(sql`${resolvedResourceKindSql()} = ${kind}`);
      // Same predicate as the public home feed (server/routes/domains/home-feed.ts).
      if (featuredOnly) conditions.push(sql`${resources.metadata}->'featured' = 'true'::jsonb`);
      if (tags.length > 0 && omit !== "tags") {
        conditions.push(tagCondition);
      }
      if (searchCondition) conditions.push(searchCondition);
      return conditions;
    };

    const conditions = buildConditions(undefined, strictSearchCondition);

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
      countQuery = countQuery.where(and(...conditions));
    }

    // R3-H08: server-side sort. id is a deterministic tiebreaker (createdAt
    // is identical for bulk-seeded rows).
    const orderBy = (() => {
      switch (sort) {
        case "name-asc":
          return titleOrderAsc;
        case "name-desc":
          return titleOrderDesc;
        case "oldest":
          return [asc(resources.createdAt), asc(resources.id)];
        case "newest":
          return [desc(resources.createdAt), desc(resources.id)];
        case "relevance":
        default:
          // NB-013 (run18): when searching without an explicit sort, rank by
          // relevance — exact title match first, then built-in full-text rank.
          // This prevents a prefix match (for example,
          // "ffmpeg-wasm") from outranking a direct "FFmpeg" lookup.
          if (textSearchCondition) {
            const q = normalizedSearch.toLowerCase();
            // Every query word in the title ranks above a match found only in
            // the description or URL. A tag tier was measured and left out: the
            // canonical tag comparison added ~13 ms to every search.
            // In a longer search, a title with all but one of the words comes next:
            // "wo-video-converter" for "online video converter".
            const titleWords = termGroups.map((group) => sql`coalesce(${resources.title}, '') ~* ${group.forms.map(titleWordPattern).join("|")}`);
            const titleHasEveryWord = and(...titleWords);
            const titleMissesOneWord = titleWords.length > 2
              ? sql`WHEN (${sql.join(titleWords.map((word) => sql`(${word})::int`), sql` + `)}) = ${sql.raw(String(titleWords.length - 1))} THEN 1`
              : sql``;
            return [
              asc(sql`CASE WHEN lower(${resources.title}) = ${q} THEN 0 ELSE 1 END`),
              asc(sql`CASE WHEN ${titleHasEveryWord} THEN 0 ${titleMissesOneWord} ELSE 2 END`),
              ...(literalTokens.length > 0
                ? [desc(sql`${and(...literalTokens.map((token) => sql`coalesce(${resources.title}, '') ~* ${literalWordPattern(token)}`))}`)]
                : []),
              ...(tsQuery ? [desc(sql`ts_rank_cd(${resources.searchTsv}, to_tsquery('english', ${ownTsQuery}))`)] : []),
              ...(tsQuery !== ownTsQuery ? [desc(sql`ts_rank_cd(${resources.searchTsv}, to_tsquery('english', ${tsQuery}))`)] : []),
              asc(sql`length(${resources.title})`),
              ...titleOrderAsc,
            ];
          }
          return [desc(resources.createdAt), desc(resources.id)];
      }
    })();

    const getFacetPromise = (
      facetSearchCondition: ReturnType<typeof sql> | undefined,
    ): Promise<ResourceSearchFacets | undefined> => {
      if (facetKinds.length === 0) return Promise.resolve(undefined);
      const whereSql = (omit?: Parameters<typeof buildConditions>[0]) => {
        const facetConditions = buildConditions(omit, facetSearchCondition);
        return facetConditions.length > 0 ? and(...facetConditions)! : sql`true`;
      };
      const has = (kind: ResourceFacetKind) => facetKinds.includes(kind);
      // With only the approved filter left, the tag counts are the public
      // vocabulary: read it from the cache instead of recounting every tag.
      const wholeVocabulary = has("tags") && status === "approved"
        && buildConditions("tags", facetSearchCondition).length === 1;
      const plainBranch = (
        facet: string,
        valueSql: ReturnType<typeof sql>,
        omit: NonNullable<Parameters<typeof buildConditions>[0]>,
        notNull?: ReturnType<typeof sql>,
      ) => sql`
            SELECT ${sql.raw(`'${facet}'`)}::text AS facet, ${valueSql} AS value, count(*)::int AS count
            FROM ${resources}
            WHERE ${whereSql(omit)}${notNull ? sql` AND ${notNull}` : sql``}
            GROUP BY ${valueSql}`;
      const branches = [
        has("categories") && plainBranch("category", sql`${resources.category}`, "category"),
        has("subcategories") && plainBranch("subcategory", sql`coalesce(${resources.subcategory}, '')`, "subcategory", sql`${resources.subcategory} IS NOT NULL`),
        has("subSubcategories") && plainBranch("subSubcategory", sql`coalesce(${resources.subSubcategory}, '')`, "subSubcategory", sql`${resources.subSubcategory} IS NOT NULL`),
        has("providers") && plainBranch("provider", resolvedProviderSql, "provider"),
        has("formats") && plainBranch("resourceFormat", sql`${resources.resourceFormat}`, "resourceFormat"),
        has("skillLevels") && plainBranch("skillLevel", sql`${resources.skillLevel}`, "skillLevel"),
        has("tags") && !wholeVocabulary && sql`
            SELECT 'tag'::text AS facet, ${canonicalTag} AS value, count(DISTINCT ${resources.id})::int AS count
            FROM ${resources}
            CROSS JOIN LATERAL ${resourceTagSource} AS resource_tag(value)
            WHERE ${whereSql("tags")} AND trim(resource_tag.value) <> ''
            -- Group by the selected value instead of repeating canonicalTag.
            -- Drizzle assigns fresh parameter positions to repeated SQL
            -- fragments, so PostgreSQL does not consider the two rendered CASE
            -- expressions structurally identical (42803).
            GROUP BY 2`,
      ].filter((branch): branch is ReturnType<typeof sql> => branch !== false);
      const counted = branches.length === 0 ? { rows: [] } : db.execute(sql`
          SELECT facet, value, count
          FROM (${sql.join(branches, sql` UNION ALL `)}) facet_counts
          WHERE value <> ''
          ORDER BY facet, count DESC, lower(value), value
        `);
      return Promise.all([counted, wholeVocabulary ? loadPublicTagVocabulary() : undefined]).then(([result, vocabulary]) => {
          const facets: ResourceSearchFacets = {
            categories: [],
            subcategories: [],
            subSubcategories: [],
            tags: [],
            providers: [],
            formats: [],
            skillLevels: [],
          };
          for (const row of result.rows as Array<{ facet: string; value: string; count: number | string }>) {
            const item = { value: String(row.value), count: Number(row.count) };
            switch (row.facet) {
              case "category": facets.categories.push(item); break;
              case "subcategory": facets.subcategories.push(item); break;
              case "subSubcategory": facets.subSubcategories.push(item); break;
              case "provider": facets.providers.push(item); break;
              case "resourceFormat": facets.formats.push(item); break;
              case "skillLevel": facets.skillLevels.push(item); break;
              case "tag": facets.tags.push(item); break;
            }
          }
          if (vocabulary) {
            facets.tags = vocabulary.tags
              .map(({ tag, count }) => ({ value: tag, count }))
              .sort((a, b) => b.count - a.count || (a.value < b.value ? -1 : 1));
          }
          return facets;
        });
    };
    const facetPromise = getFacetPromise(strictSearchCondition);

    if (strictSearchCondition) {
      // Search pages get rows + total from one indexed FTS statement. The
      // window count avoids a second network round trip to the remote Postgres
      // service.
      const searchQuery = db
        .select({
          ...getTableColumns(resources),
          searchTotal: sql<number>`count(*) over()::int`,
          strictMatch: strictSearchCondition,
        })
        .from(resources)
        .where(and(...conditions))
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset);
      const [searchRows, facets] = await Promise.all([searchQuery, facetPromise]);
      let total = searchRows[0]?.searchTotal ?? 0;
      // Preserve honest pagination for a now-out-of-range offset. This rare
      // recovery query is intentionally not paid on normal page-one searches.
      if (searchRows.length === 0 && offset > 0) {
        const [totalResult] = await countQuery;
        total = totalResult.count;
      }
      if (total > 0) {
        const resourceList = searchRows.map(({ searchTotal: _total, strictMatch: _strict, ...resource }) => resource);
        return {
          resources: resourceList,
          total,
          ...(facets ? { facets } : {}),
          search: { mode: "fts" },
        };
      }

      // The fuzzy scorer compares letters and digits only, so it would read
      // "c++" as "c" and offer near-misses for the very word the query ruled out.
      const plainQuery = exactSearchOnly ? undefined : withoutQualifiers(normalizedSearch);
      if (exactSearchOnly || (literalTokens.length > 0 && !plainQuery)) {
        return {
          resources: [],
          total: 0,
          ...(facets ? { facets } : {}),
          search: { mode: "fts" },
        };
      }

      // The word itself has exact matches and only the filters rule them out:
      // near-misses would answer another question, and their facet counts would
      // not match what choosing one of those facets returns.
      const [exactElsewhere] = await db
        .select({ id: resources.id })
        .from(resources)
        .where(and(
          strictSearchCondition,
          status ? eq(resources.status, status) : undefined,
          userId ? eq(resources.submittedBy, userId) : undefined,
        ))
        .limit(1);
      if (exactElsewhere) {
        return {
          resources: [],
          total: 0,
          ...(facets ? { facets } : {}),
          search: { mode: "fts" },
        };
      }

      // Only a strict miss reaches application scoring. The scoring
      // pool intentionally omits selectable facet filters so disjunctive facet
      // counts can still broaden one facet at a time; the result-id query below
      // reapplies every requested filter before pagination.
      const invariantFuzzyConditions = [];
      if (status) invariantFuzzyConditions.push(eq(resources.status, status));
      if (userId) invariantFuzzyConditions.push(eq(resources.submittedBy, userId));
      if (generalScope === "category") invariantFuzzyConditions.push(isNull(resources.subcategory));
      if (generalScope === "subcategory") invariantFuzzyConditions.push(isNull(resources.subSubcategory));
      const hasSelectableFuzzyFilters = Boolean(
        category ||
        subcategory ||
        subSubcategory ||
        provider ||
        resourceFormat ||
        skillLevel ||
        tags.length > 0,
      );
      // Pass an explicit tautology instead of undefined: undefined would
      // activate buildConditions' default strict FTS predicate, but this path
      // is reached only after that strict predicate has produced zero rows.
      const activeFuzzyConditions = buildConditions(undefined, sql`TRUE`);
      const fuzzyCandidateOrder = hasSelectableFuzzyFilters
        ? [
            asc(sql`CASE WHEN ${and(...activeFuzzyConditions)} THEN 0 ELSE 1 END`),
            asc(resources.id),
          ]
        : [asc(resources.id)];
      const fuzzyCandidates = await db
        .select({
          id: resources.id,
          title: resources.title,
          description: resources.description,
          url: resources.url,
          createdAt: resources.createdAt,
        })
        .from(resources)
        .where(invariantFuzzyConditions.length > 0 ? and(...invariantFuzzyConditions) : undefined)
        // Preserve the disjunctive facet pool while ensuring a scoped search
        // cannot be displaced by unrelated low IDs at the bounded pool edge.
        .orderBy(...fuzzyCandidateOrder)
        .limit(MAX_FUZZY_CANDIDATES);
      // Scoring compares the query as one string, so swapped letters in one of
      // several words would find titles that resemble the whole ("hls palyer" ->
      // "HISPlayer"). Search the corrected words first.
      const correctedQuery = unswapQueryWords(normalizedSearch, fuzzyCandidates.map(({ title }) => title));
      if (correctedQuery) {
        const corrected = await this.listResources({ ...options, search: correctedQuery });
        if (corrected.total > 0 && corrected.search?.mode === "fts") {
          return { ...corrected, search: { mode: "fuzzy", suggestion: correctedQuery } };
        }
      }
      if (plainQuery) {
        const plain = await this.listResources({ ...options, search: plainQuery });
        return plain.total > 0 && plain.search?.mode === "fts"
          ? { ...plain, search: { mode: "fuzzy", suggestion: plainQuery } }
          : plain;
      }
      const fuzzyMatches = scoreFuzzyCandidates(normalizedSearch, fuzzyCandidates, sort);
      const fuzzyTextIds = fuzzyMatches.map((match) => match.id);
      // Drizzle expands a JavaScript array interpolation into a SQL record.
      // Serialize trusted numeric database IDs as one PostgreSQL array-literal
      // parameter so every reused facet predicate still costs one bind.
      const fuzzyTextIdArray = `{${fuzzyTextIds.join(",")}}`;
      const fuzzyTextCondition = fuzzyTextIds.length > 0
        // Bind the full match set once as a PostgreSQL array. The predicate is
        // reused in seven facet branches; expanding one placeholder per ID per
        // branch can otherwise exceed PostgreSQL's 65,535-parameter limit.
        ? sql`${resources.id} = ANY(${fuzzyTextIdArray}::int[])`
        : sql`FALSE`;
      const filteredIdRows = fuzzyTextIds.length > 0
        ? await db
            .select({ id: resources.id })
            .from(resources)
            .where(and(...buildConditions(undefined, fuzzyTextCondition)))
        : [];
      const filteredIdSet = new Set(filteredIdRows.map((row) => row.id));
      const filteredMatches = fuzzyMatches.filter((match) => filteredIdSet.has(match.id));
      total = filteredMatches.length;
      const pageIds = filteredMatches.slice(offset, offset + limit).map((match) => match.id);
      const [fuzzyRows, fuzzyFacets] = await Promise.all([
        pageIds.length > 0
          ? db.select().from(resources).where(inArray(resources.id, pageIds))
          : Promise.resolve([] as Resource[]),
        getFacetPromise(fuzzyTextCondition),
      ]);
      const rowsById = new Map(fuzzyRows.map((row) => [row.id, row]));
      const resourceList = pageIds
        .map((id) => rowsById.get(id))
        .filter((resource): resource is Resource => Boolean(resource));
      const searchMetadata: ResourceSearchMetadata = { mode: "fuzzy" };
      // Suggest from the best-ranked matches, not just this page: a small
      // `limit` or a later page would otherwise hide the intended term
      // (sweep NEW-004: hsl suggested "dev Slack" with limit=3).
      const suggestionTitles = filteredMatches
        .slice(0, SUGGESTION_POOL_SIZE)
        .map((match) => match.title)
        .filter(Boolean);
      if (suggestionTitles.length > 0) {
        searchMetadata.suggestion = bestSearchSuggestion(normalizedSearch, suggestionTitles);
      }
      return {
        resources: resourceList,
        total,
        ...(fuzzyFacets ? { facets: fuzzyFacets } : {}),
        search: searchMetadata,
      };
    }

    const [[totalResult], resourceList, facets] = await Promise.all([
      countQuery,
      query.orderBy(...orderBy).limit(limit).offset(offset),
      facetPromise,
    ]);
    return { resources: resourceList, total: totalResult.count, ...(facets ? { facets } : {}) };
  }

  /**
   * Get a resource by its ID
   * @param id - Resource ID
   * @returns Resource object or undefined if not found
   */
  async getResource(id: number): Promise<Resource | undefined> {
    const [resource] = await db.select().from(resources).where(eq(resources.id, id));
    return resource;
  }

  /** What related ranking reads of every approved resource in a category, most recently updated first. */
  async listRelatedPool(category: string): Promise<RelatedPoolRow[]> {
    return db
      .select({
        id: resources.id,
        title: resources.title,
        url: resources.url,
        description: resources.description,
        category: resources.category,
        subcategory: resources.subcategory,
        subSubcategory: resources.subSubcategory,
        tags: sql<unknown>`${resources.metadata}->'tags'`,
      })
      .from(resources)
      .where(and(eq(resources.status, 'approved'), eq(resources.category, category)))
      .orderBy(sql`${resources.updatedAt} desc nulls last`, desc(resources.id));
  }

  /** Approved resources by id, in no particular order. */
  async listApprovedByIds(ids: number[]): Promise<RelatedCandidate[]> {
    if (ids.length === 0) return [];
    const { searchTsv, ...columns } = getTableColumns(resources);
    void searchTsv;
    return db
      .select(columns)
      .from(resources)
      .where(and(eq(resources.status, 'approved'), inArray(resources.id, ids)));
  }

  /**
   * Get a resource by its URL
   * @param url - Resource URL
   * @returns Resource object or undefined if not found
   */
  async getResourceByUrl(url: string): Promise<Resource | undefined> {
    const [resource] = await db.select().from(resources).where(eq(resources.url, url));
    return resource;
  }

  /**
   * The resource that already owns an address. A published or pending resource
   * under any spelling of the address comes first. A resource with any other
   * status counts only on an exact match, because the column is unique.
   */
  async findAddressOwner(url: string, exceptId?: number): Promise<Resource | undefined> {
    const exact = await this.getResourceByUrl(url);
    const exactOwner = exact?.id === exceptId ? undefined : exact;
    if (exactOwner?.status === 'approved') return exactOwner;
    const spellings = addressSpellings(url);
    // GitHub ignores letter case in owner and repository names.
    const sameAddress = /^https?:\/\/(www\.)?github\.com\//i.test(url)
      ? inArray(sql`lower(${resources.url})`, spellings.map(value => value.toLowerCase()))
      : inArray(resources.url, spellings);
    const [owner] = await db.select().from(resources)
      .where(and(
        sameAddress,
        inArray(resources.status, ['approved', 'pending']),
        exceptId === undefined ? undefined : ne(resources.id, exceptId),
      ))
      .orderBy(asc(resources.status), asc(resources.id))
      .limit(1);
    return owner ?? exactOwner;
  }

  /**
   * Run19 BUG-013: exact-title duplicate check for the submit pipeline.
   * Case-insensitive, live statuses only (approved/pending) — a rejected
   * resource's title may be reused.
   */
  async getLiveResourceByTitle(title: string): Promise<Resource | undefined> {
    const [resource] = await db
      .select()
      .from(resources)
      .where(
        and(
          sql`lower(${resources.title}) = lower(${title.trim()})`,
          inArray(resources.status, ['approved', 'pending']),
        ),
      )
      .limit(1);
    return resource;
  }

  /**
   * Get total count of all resources
   * @returns Total number of resources in database
   */
  async getResourceCount(): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)::int` }).from(resources);
    return result.count;
  }

  /**
   * Create a new resource
   * Logs exactly one 'created' audit row attributed to resource.submittedBy.
   * Callers that know more about the creation pass the row's changes/notes
   * here rather than logging a second 'created' row themselves.
   * @param resource - Resource data to create
   * @param audit - Changes and notes recorded on the 'created' audit row
   * @returns The created resource
   */
  async createResource(
    resource: InsertResource,
    audit: { changes?: Record<string, unknown>; notes?: string } = {},
  ): Promise<Resource> {
    // Task #248: universal write boundary — decode HTML entities in
    // title/description/hierarchy fields (never the URL) so "&amp;" text can
    // never be persisted, whatever the caller (routes, GitHub sync, AI).
    resource = this.normalizeResourceFacets(decodeResourceTextFields({ ...resource }), true);
    resource = { ...resource, ...await resolveCategoryPath(db, resource) };
    // Task #661: every new row is stored with a kind. An explicit kind (admin
    // override) wins; otherwise the deterministic classifier decides.
    if (!resource.kind) resource = { ...resource, kind: classifyKindForStorage(resource) };
    if (resource.status === 'approved') {
      return withResourcePublication(async tx => {
        const [created] = await tx.insert(resources).values({ ...resource, status: 'pending' }).returning();
        await tx.insert(resourceAuditLog).values({
          resourceId: created.id, originalResourceId: created.id, action: 'created',
          performedBy: resource.submittedBy, changes: audit.changes, notes: audit.notes,
        });
        return transitionResourceInTransaction(tx, created.id, { status: 'approved' },
          resource.submittedBy ?? undefined, { expectedStatus: 'pending', notes: audit.notes });
      });
    }
    const newResource = await runInTransaction(async () => {
      const created = await this.insertResourceHealingSequence(resource);
      await this.logResourceAudit(
        created.id,
        'created',
        resource.submittedBy ?? undefined,
        audit.changes,
        audit.notes,
      );
      return created;
    });
    invalidatePublicCache('resource-mutation');
    return newResource;
  }

  private async insertResourceHealingSequence(resource: InsertResource): Promise<Resource> {
    try {
      // Savepoint: a failed insert must not abort the surrounding transaction.
      return await db.transaction(async (tx) => {
        const [created] = await tx.insert(resources).values(resource).returning();
        return created;
      });
    } catch (error: any) {
      // Task #215: if the resources id sequence has drifted behind max(id)
      // (rows were ever inserted with explicit ids by imports/seeds), the
      // insert fails with 23505 on the PRIMARY KEY and used to surface as an
      // intermittent opaque 500. Recovery: resync the sequence to max(id)
      // and retry once. (URL-unique 23505s are NOT retried — they rethrow so
      // routes can map them to a 409.)
      const cause = error?.cause ?? error;
      const code = error?.code ?? cause?.code;
      const constraint = String(error?.constraint ?? cause?.constraint ?? '');
      if (code !== '23505' || constraint !== 'resources_pkey') throw error;
      logger.warn(
        'resources_id_seq drift detected (23505 on resources_pkey); resyncing sequence and retrying insert',
      );
      await db.execute(
        sql`SELECT setval('resources_id_seq', (SELECT COALESCE(max(id), 1) FROM resources))`,
      );
      const [created] = await db.insert(resources).values(resource).returning();
      return created;
    }
  }

  /**
   * Full-set counts of APPROVED resources per resolved kind, in ONE grouped
   * statement (no per-resource work). Optional scoping to a category name.
   * Every kind key is always present (zero when absent) plus `total`.
   */
  async getResourceKindCounts(options: { category?: string } = {}): Promise<ResourceKindCounts> {
    const conditions = [eq(resources.status, "approved")];
    if (options.category) conditions.push(eq(resources.category, options.category));
    // GROUP BY position: Drizzle re-parameterises a repeated fragment, so the
    // expression must appear exactly once in the statement.
    const rows = await db
      .select({ kind: resolvedResourceKindSql(), count: sql<number>`count(*)::int` })
      .from(resources)
      .where(and(...conditions))
      .groupBy(sql`1`);
    const counts = emptyResourceKindCounts();
    for (const row of rows) {
      const kindKey = String(row.kind);
      if (!RESOURCE_KIND_VALUES.includes(kindKey as ResourceKind)) continue;
      counts[kindKey as ResourceKind] += Number(row.count);
      counts.total += Number(row.count);
    }
    return counts;
  }

  /**
   * Admin: set the stored kind. null means "Automatic": the classifier's
   * answer for the row's current fields is stored instead, so a resource is
   * never left without a kind. Returns undefined when the resource does not
   * exist. Audit logging is the caller's job (it knows the acting admin).
   */
  async setResourceKind(id: number, kind: ResourceKind | null): Promise<Resource | undefined> {
    let storedKind = kind;
    if (storedKind === null) {
      const existing = await this.getResource(id);
      if (!existing) return undefined;
      storedKind = classifyKindForStorage(existing);
    }
    const [updated] = await db
      .update(resources)
      .set({ kind: storedKind, updatedAt: new Date() })
      .where(eq(resources.id, id))
      .returning();
    if (updated) invalidatePublicCache("resource-mutation");
    return updated;
  }

  /**
   * Admin: set the featured flag. Featured has no column — it lives at
   * metadata.featured (the admin UI already reads it there) — so this is a
   * targeted jsonb merge that leaves every other metadata key untouched.
   * Returns undefined when the resource does not exist.
   */
  async setResourceFeatured(id: number, featured: boolean): Promise<Resource | undefined> {
    const [updated] = await db
      .update(resources)
      .set({
        metadata: sql`COALESCE(${resources.metadata}, '{}'::jsonb) || jsonb_build_object('featured', ${featured}::boolean)`,
        updatedAt: new Date(),
      })
      .where(eq(resources.id, id))
      .returning();
    if (updated) invalidatePublicCache("resource-mutation");
    return updated;
  }

  /**
   * Update an existing resource
   * Logs exactly one 'updated' audit row attributed to audit.performedBy
   * (no actor = system). Pass audit=false only when the caller records its
   * own audit row for this write.
   * @param id - Resource ID to update
   * @param resource - Partial resource data to update
   * @param audit - Acting user and notes for the audit row, or false
   * @returns The updated resource
   */
  async updateResource(
    id: number,
    resource: Partial<InsertResource>,
    audit: { performedBy?: string; notes?: string; rejectionReason?: string; automaticKind?: boolean } | false = {},
    options: { mergeMetadata?: Record<string, unknown>; expectedRow?: ExpectedRow; expectedValues?: ExpectedValues } = {},
  ): Promise<Resource> {
    // Task #248: same universal decode boundary as createResource.
    resource = this.normalizeResourceFacets(decodeResourceTextFields({ ...resource }), false);
    return withResourcePublication(tx => transitionResourceInTransaction(
      tx, id, resource, audit ? audit.performedBy : undefined,
      {
        audit: audit !== false,
        notes: audit ? audit.notes : undefined,
        rejectionReason: audit ? audit.rejectionReason : undefined,
        automaticKind: audit ? audit.automaticKind : undefined,
        ...options,
      },
    ));
  }

  /**
   * Universal write boundary for resource facets. Route validators provide
   * friendly errors, while this layer protects direct import/enrichment writes.
   * Missing create values intentionally become `unknown`; unsupported explicit
   * values throw rather than being silently guessed or downgraded.
   */
  private normalizeResourceFacets<T extends Partial<InsertResource>>(resource: T, fillDefaults: boolean): T {
    if (resource.resourceFormat !== undefined) {
      resource.resourceFormat = resourceFormatSchema.parse(resource.resourceFormat) as T["resourceFormat"];
    } else if (fillDefaults) {
      resource.resourceFormat = "unknown" as T["resourceFormat"];
    }
    if (resource.provider !== undefined) {
      resource.provider = resourceProviderSchema.parse(resource.provider) as T["provider"];
    } else if (fillDefaults) {
      resource.provider = "unknown" as T["provider"];
    }
    if (resource.skillLevel !== undefined) {
      resource.skillLevel = resourceSkillLevelSchema.parse(resource.skillLevel) as T["skillLevel"];
    } else if (fillDefaults) {
      resource.skillLevel = "unknown" as T["skillLevel"];
    }
    return resource;
  }

  /**
   * Bulk-mark resources as synced to GitHub in a single UPDATE.
   * Replaces the previous per-resource Promise.all pattern, which opened
   * thousands of parallel connections and exhausted the pg pool
   * ("timeout exceeded when trying to connect") on large exports.
   * @param ids - Resource IDs to flag as synced
   * @param syncedAt - Timestamp to record as lastSyncedAt
   */
  async markResourcesSynced(ids: number[], syncedAt: Date = new Date()): Promise<void> {
    if (ids.length === 0) return;
    const CHUNK = 5000;
    for (let i = 0; i < ids.length; i += CHUNK) {
      const chunk = ids.slice(i, i + CHUNK);
      await db
        .update(resources)
        // NB-029 (run18): do NOT bump updatedAt here — sync bookkeeping is not
        // a content change. The July 2026 export stamped all 2,302 resources
        // with one identical updatedAt, which the sitemap then emitted as
        // 2,506 identical <lastmod> values (meaningless to crawlers).
        .set({ githubSynced: true, lastSyncedAt: syncedAt })
        .where(inArray(resources.id, chunk));
    }
  }

  /**
   * Update resource status (pending/approved). Rejecting needs a reason: use rejectResource.
   * When approving, sets approvedBy and approvedAt fields
   * @param id - Resource ID to update
   * @param status - New status value
   * @param approvedBy - User ID who approved (optional)
   * @returns The updated resource
   */
  async updateResourceStatus(id: number, status: string, approvedBy?: string): Promise<Resource> {
    const expectedCurrentStatus =
      status === 'approved'
        ? 'pending'
        : status === 'pending'
          ? 'approved'
          : undefined;
    return withResourcePublication(tx => transitionResourceInTransaction(
      tx, id, { status }, approvedBy, { expectedStatus: expectedCurrentStatus },
    ));
  }

  /**
   * Delete a resource and every dependent row in ONE transaction.
   *
   * Order inside the transaction: lock the resource row, write the single
   * 'deleted' audit entry (its resource_id FK is ON DELETE SET NULL and
   * original_resource_id keeps the id), remove edit suggestions (no ON DELETE
   * action), null research-discovery back-references (history is kept), then
   * remove linked journey steps through the journeys helper — which reconciles
   * every progress row that pointed at them (current_step_id has no ON DELETE
   * action, so a bare cascade would fail) — and finally delete the resource.
   * Favorites, bookmarks, tags and interactions cascade with it.
   *
   * Any failure rolls back EVERYTHING: edits, steps, progress, favorites,
   * bookmarks and the audit entry are untouched and no deletion is recorded.
   * A foreign-key refusal surfaces as a ConflictError (HTTP 409) naming the
   * blocking table. Public caches are invalidated only after commit.
   * @throws ResourceNotFoundError when the resource does not exist
   */
  async deleteResource(id: number, performedBy?: string): Promise<ResourceDeletionSummary> {
    try {
      const summary = await db.transaction(async (tx) => {
        const [resource] = await tx.select().from(resources).where(eq(resources.id, id)).for('update');
        if (!resource) throw new ResourceNotFoundError();

        const [{ count: pendingEdits }] = await tx
          .select({ count: sql<number>`count(*) filter (where ${resourceEdits.status} = 'pending')::int` })
          .from(resourceEdits)
          .where(eq(resourceEdits.resourceId, id));
        const removedEdits = await tx.delete(resourceEdits)
          .where(eq(resourceEdits.resourceId, id))
          .returning({ id: resourceEdits.id });
        const detachedDiscoveries = await tx.update(researchDiscoveries)
          .set({ createdResourceId: null })
          .where(eq(researchDiscoveries.createdResourceId, id))
          .returning({ id: researchDiscoveries.id });
        const removedJourneySteps = await journeyRepo.clearProgressPointersToResource(tx, id);

        const result: ResourceDeletionSummary = {
          removedEdits: removedEdits.length,
          removedPendingEdits: pendingEdits,
          removedJourneySteps,
          detachedDiscoveries: detachedDiscoveries.length,
        };
        await tx.insert(resourceAuditLog).values({
          resourceId: id,
          originalResourceId: id,
          action: 'deleted',
          performedBy,
          changes: {
            resource: { title: resource.title, url: resource.url, category: resource.category, status: resource.status },
            cleanup: result,
          },
          notes: `Deleted resource: ${resource.title}`,
        });

        await tx.delete(resources).where(eq(resources.id, id));
        return result;
      });
      invalidatePublicCache('resource-mutation');
      return summary;
    } catch (error) {
      const code = (error as { code?: string; cause?: { code?: string } })?.code
        ?? (error as { cause?: { code?: string } })?.cause?.code;
      if (code === '23503') {
        const detail = (error as { table?: string; cause?: { table?: string } });
        const table = detail.table ?? detail.cause?.table ?? 'another table';
        throw new ConflictError(
          `Resource #${id} could not be deleted because records in ${table} still reference it. Nothing was changed; remove or reassign those records and try again.`,
        );
      }
      throw error;
    }
  }

  /**
   * Get all resources with pending status
   * @returns Object containing pending resources array and total count
   */
  async getPendingResources(): Promise<{ resources: (Resource & { submittedByEmail: string | null })[]; total: number }> {
    // Join the submitter so the admin approval queue can show a human-readable
    // identity (email) instead of the raw user UUID.
    const rows = await db
      .select({ resource: resources, submittedByEmail: users.email })
      .from(resources)
      .leftJoin(users, eq(resources.submittedBy, users.id))
      .where(eq(resources.status, 'pending'))
      .orderBy(desc(resources.createdAt));

    const pendingResources = rows.map((row) => ({
      ...row.resource,
      submittedByEmail: row.submittedByEmail ?? null,
    }));

    return {
      resources: pendingResources,
      total: pendingResources.length
    };
  }

  /**
   * Get every approved resource as a flat array.
   * Used by export, link-health, and awesome-lint validation, which operate on the
   * full published set rather than a paginated page.
   */
  async getAllApprovedResources(): Promise<Resource[]> {
    return await db
      .select()
      .from(resources)
      .where(eq(resources.status, 'approved'))
      .orderBy(desc(resources.createdAt));
  }

  /**
   * Approve a pending resource
   * Sets status to 'approved' and records approver and timestamp
   * @param id - Resource ID to approve
   * @param approvedBy - User ID who is approving
   * @returns The approved resource
   * @throws Error if resource not found or not pending
   */
  async approveResource(id: number, approvedBy: string): Promise<Resource> {
    return withResourcePublication(tx => transitionResourceInTransaction(
      tx, id, { status: 'approved' }, approvedBy,
      { expectedStatus: 'pending', notes: 'Resource approved by admin' },
    ));
  }

  /**
   * Reject a pending resource
   * Sets status to 'rejected' and logs the reason
   * @param id - Resource ID to reject
   * @param adminId - User ID who is rejecting
   * @param reason - Rejection reason (minimum 10 characters)
   * @throws Error if resource not found, not pending, or reason too short
   */
  async rejectResource(id: number, adminId: string, reason: string): Promise<void> {
    if (typeof reason !== 'string' || reason.trim().length < REJECTION_REASON_MIN_LENGTH) {
      throw new Error(REJECTION_REASON_MESSAGE);
    }

    await withResourcePublication(tx => transitionResourceInTransaction(
      tx, id, { status: 'rejected' }, adminId,
      { expectedStatus: 'pending', rejectionReason: reason.trim(), notes: `Resource rejected: ${reason.trim()}` },
    ));
  }

  /**
   * Soft-withdraw one pending submission owned by a contributor.
   *
   * The ownership and status predicates live in the UPDATE itself so an admin
   * decision racing this request wins cleanly: PostgreSQL re-checks the
   * predicate after acquiring the row lock and returns no row on conflict.
   * The audit record is in the same transaction as the state change.
   */
  async withdrawPendingSubmission(id: number, userId: string): Promise<Resource | undefined> {
    const withdrawn = await db.transaction(async (tx) => {
      const [withdrawn] = await tx
        .update(resources)
        .set({
          status: 'withdrawn',
          statusChangedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(resources.id, id),
            eq(resources.submittedBy, userId),
            eq(resources.status, 'pending'),
          ),
        )
        .returning();

      if (!withdrawn) return undefined;

      await tx.insert(resourceAuditLog).values({
        resourceId: id,
        originalResourceId: id,
        action: 'withdrawn',
        performedBy: userId,
        changes: { previousStatus: 'pending', newStatus: 'withdrawn' },
        notes: 'Contributor withdrew pending resource submission',
      });

      return withdrawn;
    });
    if (withdrawn) invalidatePublicCache('resource-mutation');
    return withdrawn;
  }

  /**
   * Log a resource audit event
   * Private helper method for tracking all resource changes
   * @param resourceId - Resource ID (can be null for system-level events)
   * @param action - Action performed (created/updated/deleted/approved/rejected)
   * @param performedBy - User ID who performed the action
   * @param changes - Object containing the changes made
   * @param notes - Additional notes about the action
   */
  private async logResourceAudit(
    resourceId: number | null,
    action: string,
    performedBy?: string,
    changes?: Record<string, unknown>,
    notes?: string
  ): Promise<void> {
    await db.insert(resourceAuditLog).values({
      resourceId,
      originalResourceId: resourceId, // Preserve original ID even if resource is deleted later
      action,
      performedBy,
      changes,
      notes
    });
  }
}
