/**
 * The video vocabulary search matches with: acronyms and their long names,
 * compound spellings ("h264" / "H.264"), and the category closest to a term.
 * It only widens matching. The visitor's own wording stays in URLs, inputs and
 * analytics.
 */
import { isLiteralSearchToken, isSearchStopWord, tokenizeSearchQuery } from "./searchNormalize";

interface VideoTerm {
  /** Matched against whole words of the query. */
  pattern: string;
  /** Spellings of the same thing. */
  forms: string[];
  /** Weaker matches, listed after every match on a form. */
  related?: string[];
  /** Related words apply only next to another word: "player" alone is broad enough. */
  relatedInPhraseOnly?: boolean;
  /** Category names closest to the term, for terms no category is named after. */
  topics?: string[];
}

const VIDEO_TERMS: VideoTerm[] = [
  { pattern: "ndi|network device interface", forms: ["ndi", "network device interface"], topics: ["Transport Protocols"] },
  { pattern: "sdi|serial digital interface", forms: ["sdi", "serial digital interface"], topics: ["Transport Protocols", "Specs & Standards"] },
  { pattern: "(?:smpte[ -]?)?(?:st[ -]?)?2110", forms: ["2110", "st 2110", "st2110", "st-2110", "smpte 2110", "smpte st 2110"], topics: ["Transport Protocols", "Specs & Standards"] },
  { pattern: "rtsp|real[ -]?time streaming protocol", forms: ["rtsp", "real time streaming protocol"], topics: ["RTMP/RTSP/HTTP Protocol Servers", "Transport Protocols"] },
  { pattern: "rtmp|real[ -]?time messaging protocol", forms: ["rtmp", "real time messaging protocol"], topics: ["RTMP/RTSP/HTTP Protocol Servers", "Transport Protocols"] },
  { pattern: "webrtc|web rtc", forms: ["webrtc", "web rtc"], topics: ["Low-Latency Streaming Tools", "Transport Protocols"] },
  { pattern: "hls|http live streaming", forms: ["hls", "http live streaming"] },
  { pattern: "moq|media over quic", forms: ["moq", "media over quic"], topics: ["Transport Protocols", "Low-Latency Streaming Tools"] },
  { pattern: "mpeg[ -]?ts|(?:mpeg )?transport streams?", forms: ["mpegts", "mpeg-ts", "transport stream"], topics: ["Transport Protocols", "Containerization & Packaging Tools"] },
  { pattern: "(?:cea|eia|cta)[ -]?608", forms: ["cea-608", "cea608", "eia-608", "cta-608"], topics: ["Subtitle & Caption Tools"] },
  { pattern: "(?:cea|eia|cta)[ -]?708", forms: ["cea-708", "cea708", "eia-708", "cta-708"], topics: ["Subtitle & Caption Tools"] },
  { pattern: "iptv", forms: ["iptv"], topics: ["Set-top Box Players", "Live Streaming Servers"] },
  { pattern: "ott|over[ -]the[ -]top", forms: ["ott", "over-the-top"], topics: ["Set-top Box Players", "Cloud & CDN"] },
  { pattern: "apis?", forms: ["api"], topics: ["API Libraries & SDKs"] },
  { pattern: "llms?|large language models?", forms: ["llm", "large language model"], topics: ["AI & Machine Learning Tools"] },
  { pattern: "linear (?:tv|television|channels?)", forms: ["linear tv", "linear television", "linear channel"], related: ["playout", "fast channel"], topics: ["Live Streaming Servers"] },
  { pattern: "players?", forms: ["player"], related: ["playback", "viewer"], relatedInPhraseOnly: true, topics: ["Players & Clients", "Web Players", "Desktop Players"] },
  { pattern: "viewers?", forms: ["viewer"], related: ["player", "playback"], relatedInPhraseOnly: true, topics: ["Players & Clients", "Web Players", "Desktop Players"] },
  { pattern: "online", forms: ["online"], related: ["browser", "web based", "cloud"], relatedInPhraseOnly: true },
  { pattern: "compressors?", forms: ["compressor"], related: ["compress"], topics: ["Encoding Tools"] },
  { pattern: "converters?", forms: ["converter"], related: ["transcode"], topics: ["Conversion & Format Tools", "Software Transcoding Tools"] },
];

const COMPILED_TERMS = VIDEO_TERMS.map((term) => ({
  ...term,
  matcher: new RegExp(`^(?:${term.pattern})(?=\\s|$)`, "i"),
}));

// "h264", "h.264" and "h-264" name one codec, as "mp4" and "mp-4" name one format.
const LETTERS_THEN_DIGITS = /^(\p{L}{1,4})[-.]?(\d{1,5})$/u;
// Typed as two words these stay two words, except for prefixes that mean
// nothing without their number: "ibc 2025" must not become one name.
const SPACED_NUMBER_NAME = /^(h|x|scte) (\d{2,5})(?=\s|$)/i;

export interface SearchTermGroup {
  /** The visitor's words this group stands for. */
  text: string;
  /** Lower-case spellings, any of which satisfies the group. */
  forms: string[];
  related: string[];
  topics: string[];
}

function numberedForms(letters: string, digits: string): string[] {
  const [l, d] = [letters.toLowerCase(), digits];
  const joined = [`${l}${d}`, `${l}.${d}`];
  // Search ignores "s" and "i" on their own, so "s 3" would match any "3".
  return isSearchStopWord(l) ? joined : [...joined, `${l}-${d}`, `${l} ${d}`];
}

/**
 * Split a query into the groups a result must satisfy, one per word or known
 * name. Every matcher (results, category links) reads the same groups.
 */
export function searchTermGroups(query: string | null | undefined): SearchTermGroup[] {
  const tokens = tokenizeSearchQuery(
    (query ?? "").replace(/\b(ndi|rtsp|rtmp|hls|webrtc|dash)-?(players?|viewers?)\b/gi, "$1 $2"),
  );
  const found: (SearchTermGroup & { phraseOnly?: boolean })[] = [];
  for (let index = 0; index < tokens.length; ) {
    const rest = tokens.slice(index).join(" ");
    let text = tokens[index];
    let forms = [text.toLowerCase()];
    let term: VideoTerm | undefined;
    for (const candidate of COMPILED_TERMS) {
      const match = candidate.matcher.exec(rest);
      if (!match) continue;
      term = candidate;
      text = match[0];
      forms = Array.from(new Set([text.toLowerCase(), ...candidate.forms]));
      break;
    }
    if (!term) {
      const numbered = LETTERS_THEN_DIGITS.exec(text) ?? SPACED_NUMBER_NAME.exec(rest);
      if (numbered) {
        text = numbered[0];
        forms = Array.from(new Set([text.toLowerCase(), ...numberedForms(numbered[1], numbered[2])]));
      }
    }
    found.push({ text, forms, related: term?.related ?? [], topics: term?.topics ?? [], phraseOnly: term?.relatedInPhraseOnly });
    index += text.split(" ").length;
  }
  // "players for rtsp" asks for players and RTSP. Known names are read first, so
  // "over the top" keeps its small words.
  const meaningful = found.filter((group) => isLiteralSearchToken(group.text) || !isSearchStopWord(group.text));
  const groups = meaningful.length > 0 ? meaningful : found;
  return groups.map(({ phraseOnly, ...group }) =>
    phraseOnly && groups.length === 1 ? { ...group, related: [] } : group);
}
