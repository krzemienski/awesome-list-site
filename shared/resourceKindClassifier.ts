/**
 * Deterministic resource-kind classifier.
 *
 * Decides which of the shared kinds (shared/resourceKinds-core.ts) a resource
 * is from what it IS, not only from how it was tagged: its taxonomy placement,
 * its URL host/path, its title, description and tags. The result is STORED in
 * `resources.kind` when a resource is created/imported/approved and by the
 * boot backfill for rows that still have no kind — it never overwrites a
 * stored value, so an admin's choice always wins.
 *
 * Browser-safe and dependency-free on purpose: the admin catalog shows the
 * same "Automatic" answer the server would store.
 *
 * Order of decisions (first match wins):
 *  1. Recordings, proceedings and podcasts → guides; forums and chat groups →
 *     other; event placement, hosts or wording → events.
 *  2. Code or package hosting (GitHub, npm, PyPI, app stores, …) → software:
 *     libraries vs tools by library/tool wording, then taxonomy hints.
 *  3. Specification hosts and spec identifiers (RFC, ISO/IEC, SMPTE ST, …) →
 *     protocols when the resource sits under a protocols branch, else
 *     standards.
 *  4. Articles, talks, papers and learning material → guides.
 *  5. Taxonomy branch defaults (standards, protocols, tool categories) with
 *     the same library/tool split for software-like branches.
 *  6. Nothing applies → "other".
 *
 * See docs/RESOURCE-KINDS.md for the operator-facing description.
 */
import type { ResourceKind } from "./resourceKinds-core";
import {
  APP_STORE_HOSTS,
  ARTICLE_HOSTS,
  ARTICLE_PATH_PATTERN,
  CODE_HOSTS,
  COMMUNITY_BRANCHES,
  COMMUNITY_HOST_PATTERN,
  COMMUNITY_WORDS,
  EVENT_BRANCHES,
  EVENT_HOSTS,
  EVENT_WORDS,
  GUIDE_TITLE_WORDS,
  LEARNING_BRANCHES,
  LEARNING_WORDS,
  LIBRARY_BRANCHES,
  LIBRARY_WORDS,
  PACKAGE_HOSTS,
  PROGRAMME_WORDS,
  PROTOCOL_BRANCHES,
  PROTOCOL_WORDS,
  RECORDED_BRANCHES,
  RECORDED_HOSTS,
  RECORDED_WORDS,
  SPEC_DOCUMENT_PATTERN,
  SPEC_HOSTS,
  SPEC_TITLE_PATTERN,
  STANDARDS_BRANCHES,
  TALK_PAGE_PATTERN,
  TEST_MEDIA_WORDS,
  TOOL_BRANCHES,
  TOOL_WORDS,
  WRITTEN_REPOSITORY_WORDS,
} from "./resourceKindRules";

export interface ResourceKindClassifierInput {
  title?: string | null;
  description?: string | null;
  url?: string | null;
  category?: string | null;
  subcategory?: string | null;
  subSubcategory?: string | null;
  /** `metadata.tags` (non-strings ignored). */
  tags?: readonly unknown[] | null;
}

export interface ResourceKindClassification {
  kind: ResourceKind;
  /** Short machine-readable reason, e.g. "software:library-words". */
  rule: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function lower(value: string | null | undefined): string {
  return (value ?? "").normalize("NFKC").toLowerCase();
}

interface ParsedUrl {
  host: string;
  /** host + path, lowercased, without scheme/"www." — for prefix rules. */
  hostPath: string;
  path: string;
}

function parseUrl(raw: string | null | undefined): ParsedUrl {
  const value = (raw ?? "").trim();
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)([^?#]*)?(\?[^#]*)?/i.exec(value);
  if (!match) return { host: "", hostPath: "", path: "" };
  const host = match[1].toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "");
  const path = (match[2] ?? "").toLowerCase() + (match[3] ?? "").toLowerCase();
  return { host, hostPath: `${host}${path}`, path };
}

/** True when the host equals an entry or is a subdomain of it; entries with a
 *  "/" are matched as host+path prefixes. */
function hostMatches(url: ParsedUrl, entries: readonly string[]): boolean {
  if (!url.host) return false;
  return entries.some((entry) => {
    if (entry.includes("/")) return url.hostPath.startsWith(entry) || url.hostPath.includes(`.${entry}`);
    return url.host === entry || url.host.endsWith(`.${entry}`);
  });
}

function branchMatches(path: string, branches: readonly string[]): boolean {
  return branches.some((branch) => path.includes(branch));
}

function countMatches(pattern: RegExp, text: string): number {
  if (!text) return 0;
  pattern.lastIndex = 0;
  return (text.match(pattern) ?? []).length;
}

/** Title shapes that name a library: libfoo, foo.js, foo-js, react-foo, … */
const LIBRARY_TITLE_SHAPE =
  /(^lib[a-z0-9])|(\.js$)|(\.js\b)|(-js$)|(^(react|vue|ngx|angular|svelte|py|go|rust|node|php|ruby)-)|(-(sdk|lib|py|rs|go|kit|core|parser)$)|(^py[a-z]{3,}$)/;

/**
 * What the description says the resource IS: the earliest "head noun" in its
 * first sentence ("HVD is a C library…", "An open source Python tool…",
 * "Guide to FFmpeg's -loglevel…", "A curated list of…"). "player" is left out
 * on purpose — a web player is usually an embeddable library, a desktop
 * player an app; the taxonomy decides those.
 */
const HEAD_NOUN_PATTERN =
  /\b(librar(?:y|ies)|sdks?|frameworks?|modules?|packages?|plugins?|components?|toolkits?|bindings|wrappers?|parsers?|crates?|tools?|cli|command[- ]line (?:tool|utility|app|interface)|utilit(?:y|ies)|applications?|apps?|servers?|services?|platforms?|editors?|programs?|scripts?|software|suites?|solutions?|engines?|extensions?|daemons?|proxy|systems?|analy[sz]ers?|clients?|converters?|viewers?|inspectors?|downloaders?|validators?|articles?|guides?|tutorials?|books?|courses?|blogs?|blog posts?|posts?|talks?|papers?|whitepapers?|white papers?|documentation|docs|overview|introduction|presentations?|webinars?|podcasts?|explainers?|walkthroughs?|case stud(?:y|ies)|primers?|handbooks?|lists?|collections?|notes|cheat ?sheets?|wiki|series|study|research|report|infographic|interview|episode|newsletter|regulations?|rules?)\b/;

type HeadNoun = "library" | "tool" | "document" | null;

function firstSentenceOf(description: string): string {
  return description.split(/(?<=[a-z0-9)])\.\s/)[0]?.slice(0, 220) ?? "";
}

function headNoun(description: string): HeadNoun {
  const firstSentence = firstSentenceOf(description);
  const match = HEAD_NOUN_PATTERN.exec(firstSentence);
  if (!match) return null;
  let noun = match[1];
  // "Collection of command-line tools / utility functions" names its members.
  if (noun.startsWith("collection")) {
    const rest = firstSentence.slice((match.index ?? 0) + match[0].length);
    if (/^\s+of\s+[^,;]*?\b(functions|helpers|classes|hooks)\b/.test(rest)) return "library";
    const member = HEAD_NOUN_PATTERN.exec(rest);
    if (member) noun = member[1];
  }
  if (/^(librar|sdk|framework|module|package|plugin|component|toolkit|binding|wrapper|parser|crate)/.test(noun)) return "library";
  if (/^(tool|cli|command|utilit|application|app|server|service|platform|editor|program|script|software|suite|solution|engine|extension|daemon|proxy|system|analy|client|converter|viewer|inspector|downloader|validator)/.test(noun)) return "tool";
  return "document";
}

interface Signals {
  title: string;
  description: string;
  text: string;
  tags: Set<string>;
  taxonomyPath: string;
  category: string;
  url: ParsedUrl;
  head: HeadNoun;
}

function softwareKind(s: Signals): ResourceKindClassification {
  let library = 0;
  let tool = 0;

  if (LIBRARY_TITLE_SHAPE.test(s.title.trim())) library += 3;
  library += countMatches(LIBRARY_WORDS, s.title) * 2 + countMatches(LIBRARY_WORDS, s.description);
  tool += countMatches(TOOL_WORDS, s.title) * 2 + countMatches(TOOL_WORDS, s.description);

  if (s.head === "library") library += 4;
  if (s.head === "tool") tool += 4;

  for (const tag of s.tags) {
    if (/\b(librar(y|ies)|sdks?|frameworks?|bindings|npm|plugins?|components?|parsers?|modules?)\b/.test(tag)) library += 1;
    if (/\b(tools?|cli|command-line|utilit(y|ies)|apps?|applications?|desktop|gui|servers?|software)\b/.test(tag)) tool += 1;
  }

  if (branchMatches(s.taxonomyPath, LIBRARY_BRANCHES)) library += 2;

  if (library > tool) return { kind: "libraries", rule: "software:library-signals" };
  if (tool > library) return { kind: "tools", rule: "software:tool-signals" };
  // Tie (including 0:0): a repository with no library wording is most often a
  // runnable program in this catalogue.
  return { kind: "tools", rule: "software:default-tools" };
}

// ---------------------------------------------------------------------------
// Classifier
// ---------------------------------------------------------------------------

export function classifyResourceKind(input: ResourceKindClassifierInput): ResourceKindClassification {
  const title = lower(input.title);
  const description = lower(input.description);
  const category = lower(input.category);
  const taxonomyPath = [input.category, input.subcategory, input.subSubcategory]
    .map((part) => lower(part).trim())
    .filter(Boolean)
    .join(" / ");
  const tags = new Set(
    (input.tags ?? [])
      .filter((tag): tag is string => typeof tag === "string")
      .map((tag) => lower(tag).trim())
      .filter(Boolean),
  );
  const url = parseUrl(input.url);
  const head = headNoun(description);
  const s: Signals = { title, description, text: `${title} ${description}`, tags, taxonomyPath, category, url, head };

  const inEventBranch = branchMatches(taxonomyPath, EVENT_BRANCHES);
  const inCommunityBranch = branchMatches(taxonomyPath, COMMUNITY_BRANCHES);
  const inStandardsBranch = branchMatches(taxonomyPath, STANDARDS_BRANCHES);
  // "Adaptive Streaming Standards" under a standards category is a standard.
  const inProtocolBranch = !inStandardsBranch && branchMatches(taxonomyPath, PROTOCOL_BRANCHES);
  const inLearningBranch = branchMatches(taxonomyPath, LEARNING_BRANCHES);

  const isPackage = hostMatches(url, PACKAGE_HOSTS);
  const isAppStore = hostMatches(url, APP_STORE_HOSTS);
  const isGist = url.host === "gist.github.com";
  const isCode = !isGist && hostMatches(url, CODE_HOSTS);
  const isSpecHost = hostMatches(url, SPEC_HOSTS);
  const isEventHost = hostMatches(url, EVENT_HOSTS);
  const isArticle =
    isGist || hostMatches(url, ARTICLE_HOSTS) || ARTICLE_PATH_PATTERN.test(url.path) || /^blog\./.test(url.host);

  // 1. Events, what they leave behind, and the communities around them.
  // Software filed next to them is still software (rule 2).
  if (isCode && inCommunityBranch && COMMUNITY_WORDS.test(title)) return { kind: "other", rule: "community" };
  if (!isCode && !isPackage && !isAppStore) {
    const inEventContext = isEventHost || inEventBranch || inCommunityBranch || EVENT_WORDS.test(title);
    if (
      TALK_PAGE_PATTERN.test(url.path) ||
      (inEventContext &&
        !PROGRAMME_WORDS.test(title) &&
        (hostMatches(url, RECORDED_HOSTS) || RECORDED_WORDS.test(title) || branchMatches(taxonomyPath, RECORDED_BRANCHES)))
    ) {
      return { kind: "guides", rule: "guides:recorded" };
    }
    const titleNamesEvent = EVENT_WORDS.test(title);
    if (inCommunityBranch && GUIDE_TITLE_WORDS.test(title)) return { kind: "guides", rule: "guides:title" };
    if (!isEventHost && !titleNamesEvent && !inEventBranch) {
      const namesCommunity = taxonomyPath.includes("communit") && COMMUNITY_WORDS.test(title) && !/\bblogs?\b/.test(title);
      if (COMMUNITY_HOST_PATTERN.test(url.host) || namesCommunity) return { kind: "other", rule: "community" };
      if (inCommunityBranch && !EVENT_WORDS.test(firstSentenceOf(description))) return { kind: "other", rule: "community" };
    }
    if (isEventHost) return { kind: "events", rule: "events:host" };
    if (inEventBranch || inCommunityBranch) return { kind: "events", rule: "events:branch" };
    if (titleNamesEvent) return { kind: "events", rule: "events:title" };
  }

  // 2. Software, identified by where it is hosted.
  if (isPackage) return { kind: "libraries", rule: "software:package-registry" };
  if (isAppStore) return { kind: "tools", rule: "software:app-store" };
  const isWrittenRepository =
    isCode &&
    head === "document" &&
    (inLearningBranch ||
      /\/wiki(\/|$)|\.(md|pdf|ipynb)$/.test(url.path) ||
      WRITTEN_REPOSITORY_WORDS.test(title) ||
      WRITTEN_REPOSITORY_WORDS.test(firstSentenceOf(description).slice(0, 70)));
  if (isCode && !isWrittenRepository) {
    // A spec repository on GitHub (e.g. a W3C/AOM spec source) is still a spec.
    if (SPEC_TITLE_PATTERN.test(title) && !countMatches(LIBRARY_WORDS, title) && !countMatches(TOOL_WORDS, title)) {
      return { kind: inProtocolBranch ? "protocols" : "standards", rule: "spec:repository" };
    }
    return softwareKind(s);
  }

  // 3. Specifications. A standards body also hosts reference software
  // ("libaom is the reference implementation…") — that is software.
  if (isSpecHost && !SPEC_DOCUMENT_PATTERN.test(url.path) && (head === "library" || head === "tool" || LIBRARY_TITLE_SHAPE.test(title.trim()))) {
    return softwareKind(s);
  }
  if (isSpecHost || SPEC_TITLE_PATTERN.test(title)) {
    if (inProtocolBranch || (!inStandardsBranch && PROTOCOL_WORDS.test(title) && !isSpecHost)) {
      return { kind: "protocols", rule: "spec:protocol" };
    }
    return { kind: "standards", rule: isSpecHost ? "spec:host" : "spec:title" };
  }

  // 4. Written / recorded material. A product page that says what it is
  // ("X is a monetization service") stays a product even in a learning branch.
  if (TEST_MEDIA_WORDS.test(title)) return { kind: "other", rule: "test-media" };
  const productStatement = head === "library" || head === "tool";
  const titleNamesArtifact = countMatches(TOOL_WORDS, title) + countMatches(LIBRARY_WORDS, title) > 0;
  if (
    head === "document" ||
    (isArticle && !(productStatement && !hostMatches(url, ARTICLE_HOSTS) && !ARTICLE_PATH_PATTERN.test(url.path))) ||
    (inLearningBranch && !productStatement) ||
    (LEARNING_WORDS.test(title) && !titleNamesArtifact && !productStatement)
  ) {
    // An encyclopedia page filed under a standard or protocol stands for it.
    if (hostMatches(url, ["wikipedia.org"])) {
      if (inStandardsBranch) return { kind: "standards", rule: "reference:standards" };
      if (inProtocolBranch) return { kind: "protocols", rule: "reference:protocol" };
    }
    return { kind: "guides", rule: "article" };
  }

  // 5. Taxonomy branch defaults.
  // "Inkscape is an open-source vector graphics editor" is a program, wherever it is filed.
  if (inStandardsBranch && head === "tool" && /\bis an? open[- ]source\b/.test(description)) return softwareKind(s);
  if (inStandardsBranch) return { kind: "standards", rule: "branch:standards" };
  if (inProtocolBranch) {
    const toolish =
      productStatement ||
      /\bplayers?\b/.test(firstSentenceOf(description)) ||
      branchMatches(taxonomyPath, TOOL_BRANCHES) ||
      countMatches(TOOL_WORDS, title) > 0 ||
      countMatches(LIBRARY_WORDS, title) > 0;
    if (!toolish) return { kind: "protocols", rule: "branch:protocols" };
    return softwareKind(s);
  }
  if (branchMatches(taxonomyPath, TOOL_BRANCHES) || branchMatches(taxonomyPath, LIBRARY_BRANCHES)) {
    return softwareKind(s);
  }

  // A product page that describes itself as software, wherever it is filed.
  if (productStatement) return softwareKind(s);

  // 6. Outside the known branches: fall back to wording alone.
  if (PROTOCOL_WORDS.test(title)) return { kind: "protocols", rule: "words:protocol" };
  if (countMatches(LIBRARY_WORDS, title) + countMatches(TOOL_WORDS, title) > 0) return softwareKind(s);
  return { kind: "other", rule: "unclassified" };
}
