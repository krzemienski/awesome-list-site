import type { Resource } from "@shared/schema";
import { normalizeGithubRepoInput } from "@shared/validation";
import { domainOf, humanizeTitle, normalizeTitleForDedup, normalizeUrlForDedup } from "./importHygiene";

/**
 * How a GitHub import matches list entries to stored rows.
 */

/**
 * Columns a GitHub import owns. The rest of a row (status, facets,
 * enrichment metadata such as tags) is curation an import never overwrites.
 */
export type ImportedFields = Pick<Resource, 'url' | 'title' | 'description' | 'category' | 'subcategory' | 'subSubcategory'>;

/** What the catalog holds per row: enough to match an item and plan its update. */
export type CatalogRow = Pick<Resource, 'id' | 'metadata' | 'status'> & ImportedFields;

interface CatalogEntry {
  resource: CatalogRow;
  urlKey: string;
  /** Empty when the title or domain normalizes to nothing (never matches). */
  titleDomainKey: string;
}

function toCatalogEntry(resource: CatalogRow): CatalogEntry {
  const titleKey = normalizeTitleForDedup(resource.title);
  const domainKey = domainOf(resource.url);
  return {
    resource,
    urlKey: normalizeUrlForDedup(resource.url),
    titleDomainKey: titleKey && domainKey ? `${titleKey}|${domainKey}` : '',
  };
}

/**
 * The whole catalog loaded once per import (any status, so a pending copy
 * also blocks re-import), keyed the way
 * checkConflict matches. Entries keep listResources' newest-first order and
 * each key maps to its first entry, the row a linear `.find` would return.
 */
export class ImportCatalog {
  private entries: CatalogEntry[];
  private byExactUrl = new Map<string, CatalogRow>();
  private byUrl = new Map<string, CatalogRow>();
  private byTitleDomain = new Map<string, CatalogRow>();

  constructor(resources: CatalogRow[]) {
    this.entries = resources.map(toCatalogEntry);
    for (const entry of this.entries) {
      if (!this.byExactUrl.has(entry.resource.url)) this.byExactUrl.set(entry.resource.url, entry.resource);
      if (!this.byUrl.has(entry.urlKey)) this.byUrl.set(entry.urlKey, entry.resource);
      if (entry.titleDomainKey && !this.byTitleDomain.has(entry.titleDomainKey)) {
        this.byTitleDomain.set(entry.titleDomainKey, entry.resource);
      }
    }
  }

  /**
   * The row stored under exactly this URL wins over a row that only
   * normalizes to it. The catalog can hold both forms (`https://ffmpeg.org`
   * and `https://ffmpeg.org/`); matching the other form made the update
   * write this URL onto it, which `resources_url_unique` rejects (AI-18).
   * With no exact row and several that normalize to it, the one carrying the
   * entry's title wins over the first.
   */
  findByUrl(url: string, title = ''): CatalogRow | undefined {
    const exact = this.byExactUrl.get(url);
    if (exact) return exact;
    const key = normalizeUrlForDedup(url);
    const first = this.byUrl.get(key);
    const wanted = normalizeTitleForDedup(title);
    if (!first || !wanted) return first;
    const named = (row: CatalogRow) =>
      [row.title, humanizeTitle(row.title)].some((name) => normalizeTitleForDedup(name) === wanted);
    if (named(first)) return first;
    return this.entries.find((e) => e.urlKey === key && named(e.resource))?.resource ?? first;
  }

  findByTitleDomain(title: string, url: string): CatalogRow | undefined {
    const titleKey = normalizeTitleForDedup(title);
    const domainKey = domainOf(url);
    return titleKey && domainKey ? this.byTitleDomain.get(`${titleKey}|${domainKey}`) : undefined;
  }

  /**
   * A row this run wrote, so later items see it as they did when each one
   * re-read the table. A new row sorts first (newest); an updated row keeps
   * its place, and every key it left or joined resolves again.
   */
  record(row: CatalogRow): void {
    const next = toCatalogEntry(row);
    const index = this.entries.findIndex(e => e.resource.id === row.id);
    const previous = index >= 0 ? this.entries[index] : undefined;
    if (previous) this.entries[index] = next;
    else this.entries.unshift(next);
    for (const key of new Set([previous?.resource.url, next.resource.url])) {
      if (key !== undefined) this.resolve(this.byExactUrl, key, e => e.resource.url);
    }
    for (const key of new Set([previous?.urlKey, next.urlKey])) {
      if (key !== undefined) this.resolve(this.byUrl, key, e => e.urlKey);
    }
    for (const key of new Set([previous?.titleDomainKey, next.titleDomainKey])) {
      if (key) this.resolve(this.byTitleDomain, key, e => e.titleDomainKey);
    }
  }

  private resolve(index: Map<string, CatalogRow>, key: string, keyOf: (e: CatalogEntry) => string): void {
    const first = this.entries.find(e => keyOf(e) === key);
    if (first) index.set(key, first.resource);
    else index.delete(key);
  }
}

/** One key for a stored link and the way our export writes it ("(" as %28, no closing slash). */
const linkKey = (url: string) => normalizeUrlForDedup(url.replace(/%28/gi, '(').replace(/%29/gi, ')'));

const sameListedLink = (a: string, b: string) => linkKey(a) === linkKey(b);

/**
 * Folds the ways one address can be written in Markdown, for both the README
 * and a stored link: entities, percent and backslash escapes, letter case,
 * "www." and tracking parameters. Every step is one pass over the text.
 */
function foldLinks(text: string): string {
  return text
    .replace(/&(?:(?:amp|#0{0,6}38|#x0{0,6}26);)+/gi, '&')
    .replace(/&#(x[0-9a-f]{1,6}|[0-9]{1,7});/gi, (entity, code: string) => {
      const point = Number(/^x/i.test(code) ? `0${code}` : code);
      return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
    })
    .replace(/(?:%[0-9a-f]{2})+/gi, (run) => {
      try {
        return decodeURIComponent(run);
      } catch {
        return run;
      }
    })
    .replace(/\\(?=[!-/:-@[-`{-~])/g, '')
    .toLowerCase()
    .replace(/www\./g, '')
    .replace(/link\.medium\.com/g, 'medium.com')
    .replace(/:(?:443|80)(?=[/?#])/g, '')
    .replace(/(?<!\/)\/+(?=[?#])/g, '')
    .replace(/(?<=[?&])(?:utm_(?:source|medium|campaign|term|content)|gclid|fbclid|mc_cid|mc_eid|ref|source)=[^&#\s()<>"'\]]*&?/g, '');
}

/**
 * The address goes on past this point, so it is another, longer one. Doubled
 * `**`, `__` and `~~` are Markdown emphasis and end it.
 */
const GOES_ON = /(?!\*\*|__|~~)[/_\-.=&%+?:@~]*[a-z0-9]/y;

/**
 * Whether the folded README still shows this stored link, however it is
 * written. Scheme is ignored. In doubt the answer is yes: the row then stays.
 */
function mentions(folded: string, url: string): boolean {
  // As stored and as normalized: they differ in trailing slash, fragment and encoding.
  const forms = [url.replace(/^[a-z]+:\/\//i, ''), normalizeUrlForDedup(url)];
  return forms.some((form) => {
    const needle = foldLinks(form);
    for (let at = folded.indexOf(needle); needle && at >= 0; at = folded.indexOf(needle, at + 1)) {
      GOES_ON.lastIndex = at + needle.length;
      // A letter, digit, dot or hyphen in front makes it another host.
      if (!/[a-z0-9.-]/.test(folded.charAt(at - 1)) && !GOES_ON.test(folded)) return true;
    }
    return false;
  });
}

const repoName = (value: unknown) =>
  typeof value === 'string' ? normalizeGithubRepoInput(value)?.toLowerCase() : undefined;

/**
 * Whether the list being imported may move this row's link: our own list, or
 * the list that created or last updated the row. Any other list may well hold
 * a different project under the same title.
 */
function listOwns(row: CatalogRow, repo: string, ownRepo: string): boolean {
  const name = repoName(repo);
  if (!name) return false;
  const metadata = (row.metadata ?? {}) as Record<string, unknown>;
  return [ownRepo, metadata.importedFrom, metadata.lastUpdatedFrom].some((v) => repoName(v) === name);
}

/** What to do with a listed link no row holds, when rows share its title and domain. */
export type Relink =
  | { row: CatalogRow; kept?: undefined }
  | { row?: undefined; kept: string };

/**
 * Finds the entries whose link was edited in path or query. Such an entry has
 * no row by URL, only by title and domain. It takes over that row when the
 * row's link is nowhere in the list any more, the pairing is one to one and the
 * list owns the row (`listOwns`).
 * Only approved rows move; any other status keeps the title and domain skip.
 * Read the result with `takeRelink`.
 */
export function planRelinks(
  entries: Partial<Resource>[],
  rows: CatalogRow[],
  readme: string,
  { repo, ownRepo }: { repo: string; ownRepo: string },
): Map<string, Relink> {
  const listed = new Set(entries.map((e) => linkKey(e.url ?? '')));
  // Also anywhere else in the README, including lines the parser cannot read.
  const folded = foldLinks(readme);
  const held = new Set<string>();
  const rowsByTitle = new Map<string, typeof rows>();
  for (const row of rows) {
    held.add(linkKey(row.url));
    const { titleDomainKey } = toCatalogEntry(row);
    if (titleDomainKey) rowsByTitle.set(titleDomainKey, [...(rowsByTitle.get(titleDomainKey) ?? []), row]);
  }

  // Title and domain key -> the listed links under it that no row holds.
  const newLinks = new Map<string, Set<string>>();
  for (const { title = '', url = '' } of entries) {
    const key = `${normalizeTitleForDedup(title)}|${domainOf(url)}`;
    const link = linkKey(url);
    if (!rowsByTitle.has(key) || held.has(link)) continue;
    newLinks.set(key, (newLinks.get(key) ?? new Set()).add(link));
  }

  // Link -> what each title it is listed under would do with it.
  const claims = new Map<string, Relink[]>();
  for (const [key, links] of Array.from(newLinks)) {
    // A rejected or archived twin is not in the list either way: it neither
    // moves nor makes an approved row's edit ambiguous.
    const sharing = rowsByTitle.get(key)!;
    const approved = sharing.filter((row) => row.status === 'approved');
    const gone = approved.filter((row) => !listed.has(linkKey(row.url)) && !mentions(folded, row.url));
    let decision: Relink;
    if (!approved.length) decision = { kept: `that resource is ${sharing[0].status}` };
    else if (!gone.length) decision = { kept: 'the stored link is still in the list' };
    else if (gone.length > 1 || links.size > 1) {
      decision = { kept: `it is unclear which link replaces which (${links.size} new in the list, ${gone.length} gone from it)` };
    } else if (!listOwns(gone[0], repo, ownRepo)) decision = { kept: 'that resource did not come from this list' };
    else decision = { row: gone[0] };
    for (const link of Array.from(links)) {
      claims.set(link, [...(claims.get(link) ?? []), decision]);
    }
  }

  const plan = new Map<string, Relink>();
  for (const [link, all] of Array.from(claims)) {
    // Only one of the titles has a row to give: the move is planned, and
    // `ownedElsewhereNote` keeps the other titles off that row. With two such
    // rows, which one the link replaces cannot be told.
    const moves = all.filter((claim) => claim.row);
    if (moves.length === 1) plan.set(link, moves[0]);
    else if (all.length === 1) plan.set(link, all[0]);
    else plan.set(link, { kept: 'that link is listed under two titles' });
  }
  return plan;
}

/** Why a listed link with the title and domain of a stored row was left out. */
export function leftOutNote({ title, url = '' }: Partial<Resource>, storedUrl: string, original: string, kept?: string) {
  // Our own export writes "(" as %28: that is the stored link, not a new one.
  if (sameListedLink(storedUrl, url)) return undefined;
  return `"${title}" at ${url} was not imported: same title and domain as ${original} (${storedUrl})${kept ? `, and ${kept}` : ''}`;
}

const entryKey = (title: string, url: string) => `${normalizeTitleForDedup(title)}|${domainOf(url)}`;

/** The title keys a row carries: as stored, and as an import would write it (cut to length, slug made a name). */
const rowKeys = ({ title, url }: CatalogRow) =>
  [title, humanizeTitle(title)]
    // A title with nothing to compare (no Latin letter or digit) claims no row.
    .filter((name) => normalizeTitleForDedup(name))
    .map((name) => entryKey(name, url));

/**
 * A row whose current title another entry of the list carries may belong to
 * that entry. One that reaches the row by link, stored or planned, then may not
 * retitle it and is left out, wherever in the list either stands. It goes ahead
 * when every other entry with that title has a row of its own, or is a new
 * entry while no row with the incoming title is missing an entry of its own.
 * Call this before the first write: where each entry stands is read from the
 * catalog as it was, so the order of the list does not matter.
 * The returned function gives the note for an entry that is held back.
 */
export function titleHolds(
  entries: Partial<Resource>[],
  rows: CatalogRow[],
  catalog: ImportCatalog,
  plan: Map<string, Relink>,
): (entry: Partial<Resource>) => string | undefined {
  const rowFor = (url: string, title: string) => catalog.findByUrl(url, title) ?? plan.get(linkKey(url))?.row;
  const claimed = new Set<number>();
  const listed = new Map<string, { link: string; row: CatalogRow | undefined }[]>();
  for (const { title = '', url = '' } of entries) {
    const key = entryKey(title, url);
    const row = rowFor(url, title);
    listed.set(key, [...(listed.get(key) ?? []), { link: linkKey(url), row }]);
    if (row && rowKeys(row).includes(key)) claimed.add(row.id);
  }
  // Titles of rows no entry names: an entry carrying one may be that row, moved.
  const unclaimedTitles = new Set(rows.filter((row) => !claimed.has(row.id)).flatMap(rowKeys));

  return ({ title = '', url = '' }) => {
    const row = rowFor(url, title);
    if (!row) return undefined;
    const incoming = entryKey(title, url);
    const own = rowKeys(row);
    if (own.includes(incoming)) return undefined;
    const needsRow = own.some((key) => (listed.get(key) ?? []).some((other) => {
      if (other.row) return other.row.id === row.id || !rowKeys(other.row).includes(key);
      return other.link === linkKey(url) || unclaimedTitles.has(incoming);
    }));
    if (!needsRow) return undefined;
    const ref = row.id > 0 ? `#${row.id}` : 'a new resource';
    return `Rename held back: the list calls ${url} "${title}", but that link is on ${ref} "${row.title}" and another entry still uses that name. This entry changed nothing; if the rename is right, edit the resource by hand.`;
  };
}

/** A row is handed out once: a second spelling of the new link must not claim it again. */
export function takeRelink(plan: Map<string, Relink>, url: string): Relink | undefined {
  const relink = plan.get(linkKey(url));
  if (relink?.row) plan.delete(linkKey(url));
  return relink;
}
