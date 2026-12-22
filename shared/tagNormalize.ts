import { TAG_BRAND_CASING, TAG_DISPLAY_ACRONYMS } from "./tagNames";

/**
 * Conservative URL/filter normalization for tags.
 *
 * This is intentionally shared by the browser and server so plural deep links
 * (for example `codecs`) keep matching the canonical singular tag (`codec`).
 */
export const TAG_PLURAL_KEEP = new Set([
  "hls", "obs", "oss", "os", "css", "mss", "cbcs", "cbs", "dts", "ts",
  "graphics", "analytics", "analysis", "ios", "ipados", "tvos", "macos", "watchos",
  "visionos", "nas",
  "kubernetes", "less", "sass", "aws", "cors", "https", "dns", "tls",
  "sas", "saas", "paas", "iaas", "ffmpeg-libs", "canvas", "atmos",
  "axios", "redis", "postgres", "jenkins", "devops", "chaos",
  // Names and singular nouns that end in "s" and occur as catalog tags.
  "windows", "aaos", "kinesis", "bioinformatics", "esports", "haptics",
  "jingos", "libopus", "llhls", "lufs", "mpegts", "vorbis", "ptzoptics",
  "qualabs", "lms", "unityads", "vcms", "series", "prometheus", "webos",
  "angeles", "lpips", "opus", "nmos", "xs", "prores",
  "videojs", "hlsjs", "dashjs", "nodejs", "reactjs", "nextjs", "expressjs",
]);

/**
 * Slugs that mean another tag. The first group is names the fold used to cut
 * short; they were public (/tag/window was indexed). The second is one name
 * written two ways, which split one tag over two pages.
 */
export const TAG_ALIASES: Record<string, string> = {
  "video.j": "video.js", videoj: "video.js", videojs: "video.js",
  hlsj: "hls.js", hlsjs: "hls.js", dashj: "dash.js", dashjs: "dash.js", nodej: "node.js", nodejs: "node.js",
  reactjs: "react.js", nextjs: "next.js", expressjs: "express.js",
  window: "windows", aao: "aaos", "amazon-kinesi": "amazon-kinesis",
  bioinformatic: "bioinformatics", esport: "esports", haptic: "haptics",
  jingo: "jingos", libopu: "libopus", llhl: "llhls", luf: "lufs",
  mpegt: "mpeg-ts", "ogg-vorbi": "ogg-vorbis", ptzoptic: "ptzoptics",
  qualab: "qualabs", "tutor-lm": "tutor-lms", unityad: "unityads",
  vcm: "vcms", webo: "webos",
  "los-angele": "los-angeles", lpip: "lpips", opu: "opus", nmo: "nmos", "jpeg-x": "jpeg-xs", prore: "prores",
  "vega-sery": "vega-series", prometheu: "prometheus",
  h264: "h.264", h265: "h.265", h266: "h.266", mpegts: "mpeg-ts",
  multiplatform: "multi-platform", multistreaming: "multi-streaming",
};

/** Minimum approved-resource count for an indexable tag landing page. */
export const TAG_LANDING_MIN_RESOURCES = 5;

/** The one identity of a tag. server/lib/tagSql.ts expresses this same rule in SQL. */
export function normalizeTagFilter(tag: string): string {
  const slug = singularSlug(tag);
  return Object.hasOwn(TAG_ALIASES, slug) ? TAG_ALIASES[slug] : slug;
}

function singularSlug(tag: string): string {
  const folded = tag.trim().toLowerCase().replace(/[\s_]+/g, "-");
  if (TAG_PLURAL_KEEP.has(folded)) return folded;
  // Audit cycle-01 F008: compound tags must respect the keep-list on their
  // FINAL word too — "video analysis" folds to "video-analysis", whose last
  // word "analysis" is kept, so it must not singularize to "video-analysi"
  // (broken slug + mis-titled h1 on the public tag page).
  const lastToken = folded.slice(folded.lastIndexOf("-") + 1);
  if (TAG_PLURAL_KEEP.has(lastToken)) return folded;
  // A final word after a dot is a name suffix ("video.js", "node.js"), never
  // a plural; trimming it produced /tag/video.j.
  if (folded.lastIndexOf(".") > folded.lastIndexOf("-")) return folded;
  if (folded.length > 4 && folded.endsWith("ies")) {
    return folded.slice(0, -3) + "y";
  }
  if (folded.length > 3 && folded.endsWith("s") && !folded.endsWith("ss")) {
    return folded.slice(0, -1);
  }
  return folded;
}

/** Decode a route segment and return its canonical tag identity. */
export function normalizeTagPathSegment(segment: string): string {
  try {
    return normalizeTagFilter(decodeURIComponent(segment));
  } catch {
    return "";
  }
}

/** Build the one canonical, URL-segment-safe landing-page path for a tag. */
export function tagLandingPath(tag: string): string {
  return `/tag/${encodeURIComponent(normalizeTagFilter(tag))}`;
}

function displayWord(word: string): string {
  return TAG_BRAND_CASING.get(word)
    ?? (TAG_DISPLAY_ACRONYMS.has(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1));
}

/** Human-readable label for a canonical tag slug. */
export function tagDisplayName(tag: string): string {
  // The raw key is tried first: some brand keys ("ipados") are not plural-safe.
  const raw = tag.trim().toLowerCase().replace(/[\s_]+/g, "-");
  const slug = normalizeTagFilter(tag);
  const branded = TAG_BRAND_CASING.get(raw) ?? TAG_BRAND_CASING.get(slug);
  if (branded) return branded;
  return slug
    .split("-")
    .filter(Boolean)
    .map((words) => words.split("/").map(displayWord).join("/"))
    .join(" ");
}

/**
 * Parse every value from repeated `tags` / legacy `tag` query parameters.
 * Each occurrence may itself be a comma list. Values are returned in their
 * canonical filter form and deduplicated in first-seen order.
 */
export function parseTagFilterValues(values: Iterable<unknown>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    for (const piece of value.split(",")) {
      const tag = normalizeTagFilter(piece);
      if (!tag || seen.has(tag)) continue;
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}