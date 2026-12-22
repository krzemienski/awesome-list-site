import type { Resource } from "@shared/schema";
import type { ResourceFormat, ResourceProvider, ResourceSkillLevel } from "@shared/resourceFacets-core";
import { decodeHtmlEntities, humanizeTitle, sanitizeDescription, MAX_TITLE_LENGTH, MIN_DESCRIPTION_LENGTH } from "../github/importHygiene";
import type { UrlMetadata } from "./urlScraper";

/** The rules for which fields enrichment may fill, and what counts as a good value. */

/** Words joined the way repositories join them: "mp4-wasm-encoder", "owner/repo". A single word such as "libvpx" is a name already. */
const REPOSITORY_TITLE = /^[a-z0-9.]+([-_/]+[a-z0-9.]+)+[-_.]*$/i;
const CUT_SHORT = /(…|\.\.\.)$/;
const BOILERPLATE = /^contribute to .+ development|a github repository for|- resource from |video development resource( from |\.$)/i;
const MAX_DESCRIPTION_LENGTH = 500;

export function titleNeedsWork(title: string): boolean {
  const text = title.trim();
  return !text || CUT_SHORT.test(text) || REPOSITORY_TITLE.test(text);
}

export function descriptionNeedsWork(description: string | null): boolean {
  const text = (description ?? "").trim();
  return !text || BOILERPLATE.test(text);
}

export const normalize = (text: string) => decodeHtmlEntities(text).toLowerCase().replace(/[\s\u2018\u2019'"\u201c\u201d]+/g, " ").trim();

/** Everything known about the page, in the form quotes are checked against. */
export function evidenceText(resource: Resource, page: UrlMetadata | null): string {
  const scraped = page && !page.error
    ? [page.title, page.description, page.ogTitle, page.ogDescription, page.keywords?.join(" "), page.excerpt] : [];
  return normalize([resource.title, resource.description, ...scraped].filter(Boolean).join(" \n "));
}

export function pageWasRead(page: UrlMetadata | null): boolean {
  return !!page && !page.error && [page.description, page.excerpt, page.ogDescription].some(Boolean);
}

export function quoteProblem(evidence: string, field: string, quote: string | undefined): string | null {
  const wanted = normalize(quote ?? "");
  if (wanted.length < 4) return `${field} needs a quote from the page that shows it`;
  return evidence.includes(wanted) ? null : `the ${field} quote is not in the page text; copy it exactly or leave ${field} out`;
}

/** The agent may confirm a current title ("yt-dlp", "iOS/tvOS"), so that one is not rewritten. */
export function cleanTitle(proposed: string, current: string): string {
  return proposed.trim() === current ? current : humanizeTitle(proposed);
}

export function titleProblem(proposed: string | null, resource: Resource, page: UrlMetadata | null): string | null {
  if (proposed === null) {
    return "the current title is a repository name; send the title as readable words, or send it unchanged when the project itself always writes its name that way (yt-dlp)";
  }
  if (/_|\/.*\//.test(proposed)) return "write the title as readable words, without underscores or folder paths";
  if (!proposed || proposed.length > MAX_TITLE_LENGTH || CUT_SHORT.test(proposed)) return `title must be 1-${MAX_TITLE_LENGTH} characters and complete`;
  const words = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 1);
  const known = [resource.title, resource.url, page?.title ?? "", page?.ogTitle ?? ""].join(" ").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return words(proposed).some(word => known.includes(word)) ? null : "title must name this resource";
}

export function cleanDescription(proposed: string): string {
  return sanitizeDescription(proposed);
}

export function descriptionProblem(proposed: string): string | null {
  if (proposed.length < MIN_DESCRIPTION_LENGTH || proposed.length > MAX_DESCRIPTION_LENGTH) return `description must be ${MIN_DESCRIPTION_LENGTH}-${MAX_DESCRIPTION_LENGTH} characters`;
  return descriptionNeedsWork(proposed) ? "description must say what this resource does, not a stock phrase" : null;
}

/** Trim, decode and de-duplicate tags without changing their case. */
export function cleanTags(raw: unknown[]): string[] {
  const seen = new Map<string, string>();
  for (const value of raw) {
    if (typeof value !== "string") continue;
    const tag = decodeHtmlEntities(value).trim().replace(/\s+/g, " ").slice(0, 50).trim();
    if (tag && !seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  }
  return [...seen.values()];
}

const PROVIDER_HOSTS: [RegExp, ResourceProvider][] = [
  [/(^|\.)(github\.com|github\.io|githubusercontent\.com)$/, "github"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)vimeo\.com$/, "vimeo"],
  [/(^|\.)(amazon|amazonaws)\.com$/, "aws"],
  [/^(cloud|developers?\.cloud)\.google\.com$/, "google-cloud"],
  [/(^|\.)azure\.(com|microsoft\.com)$/, "azure"],
  [/(^|\.)cloudflare(stream)?\.com$/, "cloudflare"],
  [/(^|\.)mux\.com$/, "mux"],
  [/(^|\.)akamai\.com$/, "akamai"],
  [/(^|\.)wowza\.com$/, "wowza"],
  [/(^|\.)brightcove\.com$/, "brightcove"],
  [/(^|\.)bitmovin\.com$/, "bitmovin"],
];

/** Who serves the resource, read from its address. Null when the address has no host. */
export function providerFromUrl(url: string): ResourceProvider | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  // aws.amazon.com and docs.aws.amazon.com are AWS; amazon.com itself is a shop.
  if (/(^|\.)amazon\.com$/.test(host) && !/(^|\.)aws\.amazon\.com$/.test(host)) return "other";
  return PROVIDER_HOSTS.find(([pattern]) => pattern.test(host))?.[1] ?? "other";
}

/** One submission from an agent, after the tool schema accepted its shape. */
export interface AgentAnswer {
  tags: string[];
  category: string;
  subcategory?: string;
  subSubcategory?: string;
  confidence: number;
  title?: string;
  description?: string;
  resourceFormat?: ResourceFormat;
  formatQuote?: string;
  skillLevel?: ResourceSkillLevel;
  skillQuote?: string;
}
