// Head rules every page needs (SEOHead ships in the entry bundle). The wording of
// single pages stays in seo-templates.ts, which only lazy page chunks import.

export const SITE_NAME = "Awesome Video";

// SERP display budgets (R4-025/026) ------------------------------------------
// Google truncates titles around 60 chars and descriptions around 160 chars.
// Both the server (buildMetaTags) and the client (SEOHead) clamp through these
// SAME functions at emission time, so the crawl-pass HTML and the hydrated DOM
// always show the identical, budget-fitting string (two-pass parity).
export const SEO_TITLE_MAX = 60;
// Branded titles may run longer than a bare title so the brand suffix is never
// the first thing dropped (BUG-024).
const SEO_BRANDED_TITLE_MAX = 80;
const SEO_DESCRIPTION_MAX = 160;

// Word-boundary truncation: cut at the budget, back up to the last full word,
// and append a single ellipsis. Strings already inside the budget pass through
// untouched, so existing compliant templates render byte-identically.
// R5-049: after a word-boundary cut, a trailing conjunction/preposition or an
// unclosed parenthetical fragment reads as a dangling stub ("… WebRTC &…",
// "… Tutorial (official…"). Strip such tail tokens (repeatedly, plus trailing
// punctuation) before the ellipsis is appended.
const DANGLING_TAIL_WORDS = new Set([
  "&", "and", "or", "the", "a", "an", "of", "for", "with", "in", "on", "to",
  "vs", "vs.",
]);

function stripDanglingTail(s: string): string {
  let out = s;
  for (;;) {
    const trimmed = out.replace(/[\s—–\-·,;:(&]+$/u, "");
    const m = trimmed.match(/\s(\S+)$/);
    if (
      m &&
      m.index !== undefined &&
      (DANGLING_TAIL_WORDS.has(m[1].toLowerCase()) || m[1].startsWith("("))
    ) {
      out = trimmed.slice(0, m.index);
      continue;
    }
    out = trimmed;
    break;
  }
  return out;
}

// BUG-026 (run27): a cut that lands inside a "(...)" group leaves an unclosed
// parenthetical fragment ("…Codecs (AV1, HEVC…"). Detect an unmatched "(" in
// the cut and drop the whole group — the pre-parenthetical phrase reads as a
// complete title instead of a mid-list stub.
function dropUnclosedParen(cut: string): string {
  let depth = 0;
  let openIdx = -1;
  for (let i = 0; i < cut.length; i++) {
    const ch = cut[i];
    if (ch === "(") {
      if (depth === 0) openIdx = i;
      depth++;
    } else if (ch === ")") {
      depth = Math.max(0, depth - 1);
      if (depth === 0) openIdx = -1;
    }
  }
  return depth > 0 && openIdx > 0 ? cut.slice(0, openIdx) : cut;
}

export function clampAtWord(s: string, max: number): string {
  const t = (s || "").trim();
  if (t.length <= max) return t;
  let cut = t.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  if (lastSpace > Math.floor(max * 0.5)) cut = cut.slice(0, lastSpace);
  cut = dropUnclosedParen(cut);
  const cleaned = stripDanglingTail(cut);
  return (cleaned || cut.replace(/[\s—–\-·,;:]+$/u, "")) + "…";
}

// R-09 (run23): never truncate THROUGH the brand. When an over-budget title
// carries the standard " — Awesome Video" suffix, clamp the CORE to the budget
// that remains after the suffix and re-append the suffix intact — the SERP
// then shows "Long Resource Name… — Awesome Video" instead of severing the
// brand mid-word ("… — Awesome…"). Titles without the suffix (or already
// inside the budget) behave exactly as before. Both the server
// (og-middleware) and the client (SEOHead) clamp through this ONE function,
// so two-pass title parity is preserved by construction.
export const BRAND_SUFFIX = ` — ${SITE_NAME}`;

// R5-049: journey titles carry the " — Learning Journey" boilerplate suffix.
// The clamp must never cut THROUGH that suffix ("— Learning… —") and must not
// ellipsize when only the boilerplate (not the visible title) was dropped:
// keep the whole suffix if it fits, otherwise drop it entirely (no ellipsis
// when the core title survives intact).
const JOURNEY_SUFFIX = " — Learning Journey";

export function clampSeoTitle(title: string): string {
  const t = (title || "").trim();
  if (t.endsWith(BRAND_SUFFIX)) {
    if (t.length <= SEO_BRANDED_TITLE_MAX) return t;
    const core = t.slice(0, -BRAND_SUFFIX.length);
    const budget = SEO_TITLE_MAX - BRAND_SUFFIX.length;
    if (core.endsWith(JOURNEY_SUFFIX)) {
      const bare = core.slice(0, -JOURNEY_SUFFIX.length).trim();
      if (bare.length <= budget) return bare + BRAND_SUFFIX;
      return clampAtWord(bare, budget) + BRAND_SUFFIX;
    }
    // BUG-024 (C18): every branded title keeps its brand. The old rule
    // (audit cycle-01 F004) dropped the suffix from long cores, so sibling
    // resources disagreed ("X" vs "X — Awesome Video"). Long cores now borrow
    // up to SEO_BRANDED_TITLE_MAX total, and the clamp still keeps the words
    // that distinguish siblings.
    const brandedBudget = SEO_BRANDED_TITLE_MAX - BRAND_SUFFIX.length;
    return clampAtWord(core, brandedBudget) + BRAND_SUFFIX;
  }
  return clampAtWord(t, SEO_TITLE_MAX);
}

export function clampSeoDescription(description: string): string {
  return clampAtWord(description, SEO_DESCRIPTION_MAX);
}

// Social-preview image URL (R4-024 / og-image parity) -------------------------
// ONE builder shared by server/og-middleware.ts and client SEOHead so both
// passes emit the byte-identical og:image URL. The endpoint resolves the page
// title/category server-side from the route path (never from caller-supplied
// text params).
export function ogImagePath(routePath: string): string {
  const p = routePath && routePath.startsWith("/") ? routePath : "/";
  return `/og-image.png?path=${encodeURIComponent(p)}`;
}

// Default description for pages that supply none. Count-free on purpose: the
// live total belongs to the pages that render it (homeSeoDescription), and a
// literal here goes stale as the catalog grows.
export const siteTagline =
  "The curated index of video development resources — players, encoders, codecs, streaming, AI, tools, and community.";
