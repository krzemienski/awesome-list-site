import { sql, type SQL } from "drizzle-orm";
import { resources } from "@shared/schema";
import type { ResourceProvider } from "@shared/resourceFacets-core";

/**
 * A resource's provider is its stored value; while that is "unknown" it is read
 * from the address, so new rows and changed addresses need no write and a value
 * a person chose is never replaced. The filter, its count and the payloads all
 * use the host rules below.
 */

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

const AMAZON_HOST = /(^|\.)amazon\.com$/;
const AWS_HOST = /(^|\.)aws\.amazon\.com$/;

/** Who serves the resource, read from its address. Null when the address has no host. */
export function providerFromUrl(url: string): ResourceProvider | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  // aws.amazon.com and docs.aws.amazon.com are AWS; amazon.com itself is a shop.
  if (AMAZON_HOST.test(host) && !AWS_HOST.test(host)) return "other";
  return PROVIDER_HOSTS.find(([pattern]) => pattern.test(host))?.[1] ?? "other";
}

export function resolveProvider(stored: string, url: string): string {
  if (stored !== "unknown") return stored;
  const fromUrl = providerFromUrl(url);
  return fromUrl && fromUrl !== "other" ? fromUrl : stored;
}

// Written as literals: the same text has to appear in SELECT and GROUP BY.
const literal = (text: string) => sql.raw(`'${text.replace(/'/g, "''")}'`);
const host = sql`lower(substring(${resources.url} from ${literal("^[A-Za-z][A-Za-z0-9+.-]*://(?:[^/?#@]*@)?([^/?#:]+)")}))`;

/** `resolveProvider` as SQL over the resources table. */
export const resolvedProviderSql: SQL = sql`CASE
  WHEN ${resources.provider} <> 'unknown' THEN ${resources.provider}
  WHEN ${host} ~ ${literal(AMAZON_HOST.source)} AND ${host} !~ ${literal(AWS_HOST.source)} THEN 'unknown'
  ${sql.join(PROVIDER_HOSTS.map(([pattern, provider]) => sql`WHEN ${host} ~ ${literal(pattern.source)} THEN ${literal(provider)}`), sql` `)}
  ELSE 'unknown' END`;
