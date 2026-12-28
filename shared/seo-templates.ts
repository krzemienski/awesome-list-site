/** Utility and missing-page metadata must be identical on both render passes. */
export const missingPageSeo = {
  title: "Page Not Found",
  description: "The page you're looking for doesn't exist on Awesome Video. Browse the curated index of video development resources instead.",
  heading: "Page Not Found",
  lead: "We couldn't find the page you're looking for. The page may have been moved or doesn't exist.",
};
/** The 410 page for an archived resource: head, h1, lead and kicker for both render passes. */
export const removedResourceSeo = (title: string) => ({
  title: `No longer listed: ${title}`,
  heading: `No longer listed: ${title}`,
  lead: "This resource was removed from the catalog. These pages are still here.",
  kicker: "~/awesome.video/410 → removed",
});
/**
 * The h1 and lead line each page hydrates to for a signed-out visitor with no
 * device saves, which is what a crawler is. The server prerender and the page
 * both read this table.
 */
export const staticPageHeads = {
  "/bookmarks": {
    heading: "Nothing saved on this device",
    lead: "Tap the bookmark icon on any resource to save it — no account needed. Sign in to keep your saves across devices.",
  },
  "/recommendations": {
    heading: "Recommended Resources",
    lead: "Popular picks from across the catalog. Sign in to tailor them to your interests and learning goals.",
  },
  "/continue-learning": {
    heading: "Your progress lives with your account",
    lead: "Sign in to resume your journeys, pick up at your next step, and revisit resources you've opened.",
  },
  "/settings": {
    heading: "Settings",
    lead: "Manage your preferences and account. Pick a section below.",
  },
  "/settings/theme": {
    heading: "Theme Settings",
    lead: "Pick a design system, accent, and (optionally) override the font. Changes apply immediately.",
  },
  "/design-system": {
    heading: "Design System",
    lead: "The living anatomy of the runtime design system: two visual languages × ten accents sharing one component contract. Every value below is read live from the active stylesheet — switch a system or accent and watch the whole catalog re-derive.",
  },
} as const satisfies Record<string, { heading: string; lead: string }>;
export type StaticPageHeadPath = keyof typeof staticPageHeads;
/** /search is noindex; both passes still render the same title, h1 and description. */
export const searchPageSeo = {
  heading: "Search",
  description: "Search curated video development tools, libraries, players, codecs, and learning resources.",
  titleCore: (normalizedQuery: string) => (normalizedQuery ? `Search: ${normalizedQuery}` : "Search"),
};
export const bookmarksPageSeo = {
  title: "Bookmarks",
  description: "Your saved video development resources on Awesome Video.",
};
/** The signed-out page is what the server prerenders, so both passes use this description. */
export const continueLearningPageSeo = {
  title: "Continue Learning",
  description: "Sign in to resume your learning activity on Awesome Video.",
};
export const publicCollectionSeo = {
  title: "Shared collection",
  description: (count: number) =>
    `A read-only collection of ${count} curated video development ${
      count === 1 ? "resource" : "resources"
    } shared on Awesome Video.`,
};
// Keyword-optimized, GEO-friendly SEO title/description templates shared VERBATIM
// between the server SEO authority (server/og-middleware.ts) and the client
// react-helmet mirror (client/src/pages/*). Because both sides import the SAME
// pure functions and pass the SAME arguments (category name/slug from the one
// dedup tree, counts from the unified count source), the crawl-pass HTML title
// and the render-pass DOM title are guaranteed identical — the two-pass parity
// invariant a hand-duplicated string would eventually break.
//
// Counts are always PARAMETERS, never baked into a template, so text stays
// truthful as the directory grows. Titles deliberately carry NO count, so title
// parity can never drift even if the two count sources momentarily disagree.

import { normalizeTagFilter, tagDisplayName } from "./tagNormalize";
import { BRAND_SUFFIX, clampAtWord, SEO_TITLE_MAX, SITE_NAME } from "./seo-head";
import { THEME_ACCENT_VALUES, THEME_SYSTEM_VALUES } from "./onboarding-values";

// R5-049: same-named child/parent taxonomy nodes must not stutter
// ("CDN Integration – CDN Integration"). ONE shared builder used by both the
// server (og-middleware) and the client (SubSubcategory.tsx) keeps the
// two-pass titles identical while deduping the redundant-name case.
//
// The redundancy is broader than exact equality: "CDN Integration"
// (sub-subcategory) sits under "CDN Integration & Distribution" (subcategory),
// so "child – parent" reads as "CDN Integration – CDN Integration &…" once the
// SERP budget clamps it. We normalize both names (case-fold, drop separators
// and connective punctuation, collapse whitespace) and compare on WHOLE-WORD
// containment: when one name fully contains the other's words, the pair is
// redundant and we emit the single child name (what the visible <h1> shows).
// Genuinely distinct names (no whole-word overlap) keep the "child – parent"
// context suffix untouched.
function normalizeTaxonomyName(value: string): string {
  return (value || "")
    .toLowerCase()
    .replace(/[\u2013\u2014&/,.:;()\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// BUG-026 (run27): "child – parent" context is a nice-to-have; when it can't
// fit the SERP budget alongside the brand suffix it used to get ellipsized
// mid-phrase ("Origin Servers – Containerization &…"). Emit the child name
// alone instead — a complete, un-truncated title. Shared by server and client,
// so two-pass parity holds.
function withParentContext(name: string, parentName: string): string {
  const combined = `${name} – ${parentName}`;
  return combined.length <= SEO_TITLE_MAX - BRAND_SUFFIX.length
    ? combined
    : name;
}

export function subSubcategorySeoTitleCore(
  name: string,
  parentName?: string | null,
): string {
  if (!parentName) return name;
  const child = normalizeTaxonomyName(name);
  const parent = normalizeTaxonomyName(parentName);
  if (!child || !parent) return withParentContext(name, parentName);
  if (child === parent) return name;
  const wrappedChild = ` ${child} `;
  const wrappedParent = ` ${parent} `;
  if (wrappedParent.includes(wrappedChild) || wrappedChild.includes(wrappedParent)) {
    return name;
  }
  return withParentContext(name, parentName);
}

// Home ----------------------------------------------------------------------
// BUG-029 (C18): counts use the same thousands grouping as the UI ("4,102"),
// done by hand so the server and every browser locale print identical text.
function groupedCount(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// ?tags= filters put the active tag names in the title (BUG-029); `tags` are
// canonical slugs, so the server and client render the same branded casing.
export function homeSeoTitle(resourceCount: number, tags: readonly string[] = []): string {
  if (tags.length > 0) {
    const names = tags.map((t) => tagDisplayNameBranded(normalizeTagFilter(t))).join(" + ");
    return `${names} Video Resources — ${SITE_NAME}`;
  }
  return `${SITE_NAME} — ${groupedCount(resourceCount)}+ Curated Video & Streaming Resources`;
}

export function homeSeoDescription(
  resourceCount: number,
  categoryCount: number,
): string {
  return `Discover ${groupedCount(resourceCount)}+ curated video development resources — codecs, players, encoders, and streaming tools — across ${categoryCount} categories on ${SITE_NAME}.`;
}

// Categories ----------------------------------------------------------------
// Per-slug keyword title cores (the brand suffix " — Awesome Video" is added by
// the caller on the server and by SEOHead.withBrand on the client). Any slug not
// listed here falls back to the plain category name, preserving prior behaviour.
const CATEGORY_TITLE_CORES: Record<string, string> = {
  // BUG-026 (run27): every core must fit SEO_TITLE_MAX − " — Awesome Video"
  // (44 chars) so the emitted <title> is never ellipsized mid-list.
  "community-events": "Video Community & Streaming Conferences",
  "encoding-codecs": "Video Encoding & Codecs: AV1, HEVC, H.264",
  "general-tools": "Video Development Tools & Utilities",
  "infrastructure-delivery": "Video Infrastructure, CDN & Delivery Tools",
  "intro-learning": "Learn Video Development: Courses & Tutorials",
  "media-tools": "Media Processing & Video Editing Tools",
  "players-clients": "Open-Source Video Players & Client SDKs",
  "protocols-transport": "Streaming Protocols: HLS, DASH, WebRTC, RTMP",
  "standards-industry": "Video Standards & Industry Specifications",
};

const CATEGORY_DESCRIPTIONS: Record<string, (count: number) => string> = {
  "community-events": (c) =>
    `Explore ${c} curated video community and streaming resources — conferences, meetups, podcasts, and industry events for video developers on ${SITE_NAME}.`,
  "encoding-codecs": (c) =>
    `Browse ${c} curated video encoding tools and codec resources — FFmpeg, AV1, HEVC/H.265, H.264, and VP9 encoders for developers on ${SITE_NAME}.`,
  "general-tools": (c) =>
    `Discover ${c} curated general-purpose video development tools and utilities for building, testing, and shipping video applications on ${SITE_NAME}.`,
  "infrastructure-delivery": (c) =>
    `Browse ${c} curated video infrastructure and delivery resources — CDNs, origin servers, packaging, and cloud media tooling on ${SITE_NAME}.`,
  "intro-learning": (c) =>
    `Learn video development with ${c} curated courses, tutorials, articles, and beginner guides to streaming, encoding, and playback on ${SITE_NAME}.`,
  "media-tools": (c) =>
    `Explore ${c} curated media processing and video editing tools for transcoding, analysis, and manipulation on ${SITE_NAME}.`,
  "players-clients": (c) =>
    `Browse ${c} curated open-source video players and client SDKs — Video.js, hls.js, dash.js, Shaka Player, and mobile players on ${SITE_NAME}.`,
  "protocols-transport": (c) =>
    `Browse ${c} curated streaming protocol resources — HLS, MPEG-DASH, CMAF, WebRTC, and RTMP specs, servers, and tools on ${SITE_NAME}.`,
  "standards-industry": (c) =>
    `Explore ${c} curated video standards and industry specifications — codecs, container formats, and streaming specs on ${SITE_NAME}.`,
};

// Title CORE (no brand). The server appends " — {SITE_NAME}" and SEOHead's
// withBrand() does the same on the client, so both yield an identical <title>.
export function categorySeoTitleCore(name: string, slug: string): string {
  return CATEGORY_TITLE_CORES[slug] ?? name;
}

export function categorySeoDescription(
  name: string,
  slug: string,
  count: number,
): string {
  const fn = CATEGORY_DESCRIPTIONS[slug];
  return fn
    ? fn(count)
    : `Browse ${count} curated ${name.toLowerCase()} resources for video development on ${SITE_NAME}.`;
}

// Tag landing pages ----------------------------------------------------------
function tagSeoTitleCore(name: string): string {
  return `${name} Video Resources & Tools`;
}

// Branded tag names live with tagDisplayName() in tagNormalize.ts (the one
// display-name source for the client h1/title, SSR title and related-tag chips).
export const tagDisplayNameBranded = tagDisplayName;

// The fixed "X Video Resources & Tools" template duplicated the word "Video"
// for tags that already contain it ("Video Streaming Video Resources"). Drop
// the inserted "Video" whenever the tag name already carries it.
export function tagTitleCoreDeduped(name: string): string {
  if (/\bvideo\b/i.test(name)) return `${name} Resources & Tools`;
  return tagSeoTitleCore(name);
}

export function tagSeoDescription(name: string, count: number): string {
  return `Browse ${count} curated ${name} resources, tools, libraries, and guides for video developers on ${SITE_NAME}.`;
}

// Taxonomy listings ----------------------------------------------------------
// BUG-042 (C18): one template for every subcategory page — the bare name. The
// old parent-context variants ("X — Parent tools & guides", "X – Parent", "X")
// were chosen by length, so sibling pages used different shapes. Subcategory
// names are unique across the catalog, so the name alone stays distinguishing.
export function subcategorySeoTitleCore(name: string): string {
  return name;
}

export function subcategorySeoDescription(
  name: string,
  categoryName: string,
  count: number,
): string {
  return `Explore ${count} curated ${name} resources in ${categoryName} — tools, guides, and references for video developers on ${SITE_NAME}.`;
}

export function subSubcategorySeoDescription(
  name: string,
  parentName: string,
  count: number,
): string {
  return `Explore ${count} curated ${name} resources within ${parentName} — practical tools and guides for video developers on ${SITE_NAME}.`;
}

export const journeysHubDescription =
  `Guided multi-step learning paths for video development — from beginner streaming to advanced encoding pipelines.`;

export function resourceSeoDescription(title: string, description?: string | null): string {
  return (description || "").slice(0, 280) || `${title} on ${SITE_NAME} — curated video development resource.`;
}

export function journeySeoDescription(title: string, description?: string | null): string {
  return (description || "").slice(0, 280) || `Multi-step learning journey on ${SITE_NAME}: ${title}.`;
}

// Sitemap pagination URLs are individually canonical and indexable. Prefixing
// the page number makes otherwise identical listing descriptions distinct while
// retaining it if the description must be truncated at the SERP budget.
export function pagedSeoTitleCore(core: string, page: number): string {
  if (page < 2) return core;
  const pageSuffix = ` — Page ${page}`;
  const budget = SEO_TITLE_MAX - BRAND_SUFFIX.length - pageSuffix.length;
  return `${clampAtWord(core, Math.max(1, budget))}${pageSuffix}`;
}

export function pagedSeoDescription(
  description: string,
  page: number,
  totalPages: number,
): string {
  return page < 2 ? description : `Page ${page} of ${totalPages}: ${description}`;
}

// Static utility pages ---------------------------------------------------
// Shared verbatim between server/og-middleware.ts (crawl-time HTML) and the
// client pages' SEOHead usage (post-hydration DOM) so both passes agree.
export const advancedSeoTitle = `Video Resource Explorer and Export — ${SITE_NAME}`;
export const advancedSeoDescription =
  "Filter video resources by keyword and tag, compare category counts, get recommendations, and export as Markdown, JSON, CSV, YAML, HTML, or PDF.";

export const advancedTools = [
  { tab: "explorer", label: "Explorer", summary: "Search categories and resources by keyword, then filter the results by tag." },
  { tab: "metrics", label: "Metrics", summary: "See catalog totals and compare the number of resources in each category." },
  { tab: "export", label: "Export", summary: "Download a filtered resource list as Markdown, JSON, CSV, YAML, HTML, or PDF." },
  { tab: "recommendations", label: "AI Recommendations", summary: "Find resources that match your skill level, interests, and learning goals." },
];

export const signInSeoDescription =
  `Sign in to ${SITE_NAME} to save bookmarks, submit resources, and personalize your learning journey.`;
export const signUpSeoDescription =
  `Create an ${SITE_NAME} account to save bookmarks, submit resources, and track your learning journeys.`;
/** The h1 each auth page hydrates to (Clerk localization, the owner form). */
export const authPageHeadings = {
  signIn: "Welcome back",
  signUp: "Create your account",
  adminSignIn: "Admin sign-in",
} as const;

export const designSystemSeoDescription =
  `The ${SITE_NAME} design system — ${THEME_SYSTEM_VALUES.length} systems × ${THEME_ACCENT_VALUES.length} accents, live tokens, type scale, and core components.`;

export const submitSeoTitle = `Submit a Resource — ${SITE_NAME}`;
export const submitSeoDescription =
  `Suggest a new video development tool, library, article, or course for inclusion in ${SITE_NAME}.`;
