import { TAG_BRAND_CASING, TAG_DISPLAY_ACRONYMS } from "./tagNames";

/** Most tags one listing or search request may filter by. */
export const MAX_TAG_FILTERS = 10;
export const TAG_LIMIT_MESSAGE = `${MAX_TAG_FILTERS} tags is the most you can filter by. Remove one to pick another.`;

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
  "aes", "aces", "ambisonics", "angularjs", "mps", "basics", "cablelabs", "chromeos", "cocoapods",
  "commons", "coredns", "ctypes", "dailies", "databricks", "devtools", "diagnostics",
  "edgeworkers", "electronics", "es", "exodus", "foms", "getstats", "gitops", "googletrans",
  "highcharts", "imscjs", "invidious", "ios/tvos", "ipfs", "itunes", "ivs", "janus", "js",
  "keras", "latm/loas", "level1techs", "lfs", "lhls", "lkfs", "mmsys", "mobius", "mos",
  "mp42hls", "mp4hls", "nats", "nixpkgs", "njs", "openfaas", "openframeworks",
  "opensubtitles", "opfs", "ops", "opsis", "peakutils", "peerjs", "pixijs", "ps", "qctools",
  "radiovis", "requirejs", "rtcstats", "s", "sdes", "seaweedfs", "sebs", "semantics",
  "sockops", "sps/pps", "sqs", "ssimplus", "statistics", "status", "synthesis",
  "turbometrics", "twelvelabs", "vcas", "vidtrans", "wasmjs", "westeros", "whaleos", "wmas",
  "videojs", "hlsjs", "dashjs", "nodejs", "reactjs", "nextjs", "expressjs",
]);

/**
 * Slugs that mean another tag. The first group is names the fold used to cut
 * short; they were public (/tag/window was indexed). The second is one name
 * written two ways, which split one tag over two pages.
 */
export const TAG_ALIASES: Record<string, string> = {
  "node.j": "node.js", "next.j": "next.js", "express.j": "express.js", "react.j": "react.js",
  "hls.j": "hls.js", "dash.j": "dash.js",
  "video.j": "video.js", videoj: "video.js", videojs: "video.js",
  hlsj: "hls.js", hlsjs: "hls.js", dashj: "dash.js", dashjs: "dash.js", nodej: "node.js", nodejs: "node.js",
  reactjs: "react.js", nextjs: "next.js", expressjs: "express.js",
  window: "windows", aao: "aaos", "amazon-kinesi": "amazon-kinesis",
  bioinformatic: "bioinformatics", esport: "esports", haptic: "haptics",
  jingo: "jingos", libopu: "libopus", llhl: "ll-hls", luf: "lufs",
  mpegt: "mpeg-ts", "ogg-vorbi": "ogg-vorbis", ptzoptic: "ptzoptics",
  qualab: "qualabs", "tutor-lm": "tutor-lms", unityad: "unityads",
  webo: "webos",
  "los-angele": "los-angeles", lpip: "lpips", opu: "opus", nmo: "nmos", "jpeg-x": "jpeg-xs", prore: "prores",
  "vega-sery": "vega-series", prometheu: "prometheus",
  h264: "h.264", h265: "h.265", h266: "h.266", mpegts: "mpeg-ts",
  multiplatform: "multi-platform", multistreaming: "multi-streaming",
  livestreaming: "live-streaming", contentprotection: "content-protection", mediaplayer: "media-player",
  "multi-threading": "multithreading", speechrecognition: "speech-recognition",
  multiformat: "multi-format", "multiformat-support": "multi-format-support",
  "ffmpeg-wasm": "ffmpeg.wasm", "ffmpeg.filter": "ffmpeg-filter",
  videoconferencing: "video-conferencing", videodecoder: "video-decoder", tailwindcss: "tailwind-css",
  mediafile: "media-file", colorspace: "color-space", "scene-graph": "scenegraph", vscode: "vs-code",
  "mpeg2-ts": "mpeg-2-ts", texttrack: "text-track", "iso-bmff": "isobmff", mpdparser: "mpd-parser",
  "va-api": "vaapi", spritesheet: "sprite-sheet", ebur128: "ebu-r128",
  "key-frame-extraction": "keyframe-extraction", python3: "python-3",
  segmenttemplate: "segment-template", llhls: "ll-hls", "media-info": "mediainfo",
  "async-io": "asyncio", "gpl-v.3": "gplv3", "qt-5": "qt5", framerate: "frame-rate",
  "clear-key": "clearkey", mediaplaylist: "media-playlist", eventstream: "event-stream",
  "web-transport": "webtransport", multitrack: "multi-track", main10: "main-10",
  "intel-quicksync": "intel-quick-sync", mpeg1: "mpeg-1", ".wvd": "wvd", webaudio: "web-audio",
  filtergraph: "filter-graph", mediacapability: "media-capability", "smpte-st2110": "smpte-st-2110",
  "inband-event": "in-band-event", "aces-2065-1": "aces2065-1",
  "iso/iec-jtc1/sc29": "iso/iec-jtc-1/sc-29", "node-js": "node.js",
  "hls-js": "hls.js", "dash-js": "dash.js", "video-js": "video.js",
  // Slugs the fold cut short before their last word joined TAG_PLURAL_KEEP.
  // VCM, NAT, WMA, VCA, ACE and FOM are left out: they are terms of their own.
  ambisonic: "ambisonics", angularj: "angularjs", cablelab: "cablelabs",
  chromeo: "chromeos", cocoapod: "cocoapods", coredn: "coredns", ctype: "ctypes",
  "vfx-daily": "vfx-dailies", databrick: "databricks", "chrome-devtool": "chrome-devtools",
  edgeworker: "edgeworkers", exodu: "exodus", getstat: "getstats", gitop: "gitops",
  "py-googletran": "py-googletrans", highchart: "highcharts", imscj: "imscjs", invidiou: "invidious",
  "ios/tvo": "ios/tvos", ipf: "ipfs", itune: "itunes", janu: "janus", kera: "keras",
  "latm/loa": "latm/loas", level1tech: "level1techs", lhl: "lhls", lkf: "lkfs", mmsy: "mmsys",
  "acm-mmsy": "acm-mmsys", mobiu: "mobius", mp42hl: "mp42hls", mp4hl: "mp4hls",
  nixpkg: "nixpkgs", openfaa: "openfaas", openframework: "openframeworks",
  opensubtitle: "opensubtitles", opf: "opfs", "numato-opsi": "numato-opsis", peakutil: "peakutils",
  peerj: "peerjs", pixij: "pixijs", qctool: "qctools", radiovi: "radiovis", requirej: "requirejs",
  rtcstat: "rtcstats", seaweedf: "seaweedfs", seb: "sebs", sockop: "sockops", "sps/pp": "sps/pps",
  ssimplu: "ssimplus", turbometric: "turbometrics", twelvelab: "twelvelabs",
  vidtran: "vidtrans", wasmj: "wasmjs", westero: "westeros", whaleo: "whaleos",
  "sample-ae": "sample-aes", "hls-ae": "hls-aes", "raw-to-ace": "raw-to-aces", "opengl-e": "opengl-es",
  "git-lf": "git-lfs", "amazon-iv": "amazon-ivs", "amazon-sq": "amazon-sqs", "nginx-nj": "nginx-njs",
  "mpeg-p": "mpeg-ps", "apsaravideo-mp": "apsaravideo-mps", "subjective-mo": "subjective-mos",
  "xml-j": "xml-js", "vast-client-j": "vast-client-js", "e-flv-j": "e-flv-js", "rtcp-sde": "rtcp-sdes",
  "cern-ohl-": "cern-ohl-s", "traffic-op": "traffic-ops", "film-grain-synthesi": "film-grain-synthesis",
  "image-synthesi": "image-synthesis", "creative-common": "creative-commons",
  "wikimedia-common": "wikimedia-commons", "higher-order-ambisonic": "higher-order-ambisonics",
  "consumer-electronic": "consumer-electronics", "retry-semantic": "retry-semantics",
  diagnostic: "diagnostics", "key-statu": "key-status", "standards-statu": "standards-status",
  "ballot-statu": "ballot-status", "bitrate-statistic": "bitrate-statistics",
  "motion-statistic": "motion-statistics", "rebuffering-statistic": "rebuffering-statistics",
  "json-statistic": "json-statistics",
  "spatiotemporal-scene-statistic": "spatiotemporal-scene-statistics",
  "compression-basic": "compression-basics", "encoding-basic": "encoding-basics",
  "video-delivery-basic": "video-delivery-basics", "node-j": "node.js",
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

/** A resource's stored tags with one entry per canonical tag; the first spelling wins. */
export function uniqueTags(stored: unknown): string[] {
  const bySlug = new Map<string, string>();
  for (const tag of Array.isArray(stored) ? stored : []) {
    if (typeof tag !== "string") continue;
    const slug = normalizeTagFilter(tag);
    if (slug && !bySlug.has(slug)) bySlug.set(slug, tag);
  }
  return Array.from(bySlug.values());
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
  // ITU recommendation series: "BT.2100", "BS.1770".
  if (/^b[st]\.\d/.test(word)) return word.slice(0, 2).toUpperCase() + word.slice(2);
  // Brackets and "&" join words rather than belong to one: "(h.264)", "r&d".
  return word
    .split(/([()&])/)
    .map((part) => TAG_BRAND_CASING.get(part)
      ?? (TAG_DISPLAY_ACRONYMS.has(part) ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1)))
    .join("");
}

/** Human-readable label for a canonical tag slug. */
export function tagDisplayName(tag: string): string {
  // The raw key is tried first: some brand keys ("ipados") are not plural-safe.
  const raw = tag.trim().toLowerCase().replace(/[\s_]+/g, "-");
  const slug = normalizeTagFilter(tag);
  const branded = TAG_BRAND_CASING.get(raw) ?? TAG_BRAND_CASING.get(slug);
  if (branded) return branded;
  const words = slug.split("-").filter(Boolean);
  return words
    .map((word, i) => {
      const label = word.split("/").map(displayWord).join("/");
      if (i === 0) return label;
      // A standard's part number stays attached: "ISO/IEC 23009-1", "BT.2100-2".
      const isPart = /^\d{1,2}$/.test(word) && /^(?:[a-z]+\.)?\d{2,}$/.test(words[i - 1]);
      // The ITU sector is part of the body's name: "ITU-R", "ITU-T".
      const isSector = i === 1 && words[0] === "itu" && (word === "r" || word === "t");
      return (isPart || isSector ? "-" : " ") + label;
    })
    .join("");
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
