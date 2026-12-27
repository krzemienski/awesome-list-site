import type { Resource } from '@shared/schema';
import type { Contribution, Difference } from '@shared/contribution-review';
import { AwesomeListFormatter } from './formatter';
import { decodeHtmlEntities, normalizeTitleForDedup, normalizeUrlForDedup } from './importHygiene';
import { ReviewConflict } from './contributions';
import { isPlausiblePublicUrl, isReservedTestHost, urlHasUserinfo } from '@shared/validation';
import { compareTitles } from '../lib/titleOrder';

type Row = Pick<
  Resource,
  | 'id'
  | 'status'
  | 'title'
  | 'description'
  | 'url'
  | 'category'
  | 'subcategory'
  | 'subSubcategory'
  | 'githubSynced'
>;
type Listing = Difference['readme'][number] & { title: string; url: string; description: string };
interface Edit {
  id: number;
  resourceId: number;
  proposedData: Partial<Resource>;
}
const fields = ['title', 'description', 'url', 'category', 'subcategory', 'subSubcategory'] as const;
const clean = (s: string) => decodeHtmlEntities(s).trim().replace(/\s+/g, ' ');
const pathKey = (s: string) => clean(s).toLowerCase();
const key = (s: string) => normalizeUrlForDedup(s.replace(/%28/gi, '(').replace(/%29/gi, ')'));
const item = /^[-*] \[([^\]]+)\]\((https?:\/\/\S+?)\)(?:\s*[-–:]\s*(.*))?$/i;
const formatter = new AwesomeListFormatter([], { title: 'Awesome Video' });

function group<T>(rows: T[], get: (r: T) => string) {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const k = get(row);
    const bucket = map.get(k) ?? [];
    bucket.push(row);
    map.set(k, bucket);
  }
  return map;
}

// Preserve exact source lines and offsets. Never reserialize the whole document.
function indexReadme(markdown: string) {
  const entries: Listing[] = [];
  const warnings: string[] = [];
  const headings: string[] = [];
  let parts: string[] = [];
  let fence = '';
  let comment = false;
  const lines = markdown.split(/\r?\n/);
  lines.forEach((text, index) => {
    if (text.includes('<!--')) comment = true;
    if (comment) {
      comment = !text.includes('-->');
      return;
    }
    const marker = /^\s*(```|~~~)/.exec(text)?.[1];
    if (marker) {
      if (!fence || marker === fence) fence = fence ? '' : marker;
      return;
    }
    if (fence) return;
    const heading = /^(#+)\s+(.+)/.exec(text);
    if (heading) {
      const depth = heading[1].length - 1;
      if (
        depth < 1 ||
        depth > 3 ||
        parts.length < depth - 1 ||
        /^(?:Contents|Table of Contents|License|Contributing|Contributors|Code of Conduct|Acknowledgments)$/i.test(
          heading[2].trim(),
        )
      ) {
        parts = [];
      } else {
        parts = [...parts.slice(0, depth - 1), clean(heading[2])];
        headings.push(parts.join(' > '));
      }
      return;
    }
    if (!parts.length) return;
    const parsed = item.exec(text.trimEnd());
    if (parsed)
      entries.push({
        title: parsed[1],
        url: parsed[2],
        description: parsed[3] ?? '',
        text,
        line: index + 1,
        path: parts.join(' > '),
      });
    else if (/^\s*[-*].*https?:/i.test(text)) warnings.push(`Unparsed README line ${index + 1}: ${text}`);
  });
  if (!entries.length) throw new ReviewConflict('No readable upstream resource sections.');
  return { entries, lines, warnings, headings: group(headings, pathKey) };
}

export function catalogDiff(
  markdown: string,
  rows: Row[],
  edits: Edit[],
  contributions: Contribution[],
  branch: string,
) {
  const { entries, lines, warnings, headings } = indexReadme(markdown);
  const source = group(entries, (e) => key(e.url));
  const catalog = group(rows, (r) => key(r.url));
  const sections = group(entries, (e) => pathKey(e.path));
  const titles = group([...entries, ...rows], (r) => normalizeTitleForDedup(r.title));
  const pending = group(edits, (e) => String(e.resourceId));
  const editUrls = group(
    edits.filter((e) => typeof e.proposedData?.url === "string"),
    (e) => key(e.proposedData.url!),
  );
  const changes = contributions.flatMap((p) => p.links.map((link) => ({ p, link })));
  const proposals = group(changes, (x) => key(x.link.url));
  const proposedTitles = group(
    changes.filter((x) => x.link.title),
    (x) => normalizeTitleForDedup(x.link.title!),
  );
  const related = (k: string) => Array.from(new Set(proposals.get(k)?.map((x) => x.p.number)));
  for (const p of contributions)
    for (const link of p.links) {
      const k = key(link.url);
      link.related = related(k).filter((n) => n !== p.number);
      link.matches = [
        ...(catalog.get(k) ?? []).map((r) => {
          const path = [r.category, r.subcategory, r.subSubcategory].filter(Boolean).join(' > ');
          const drift = [
            link.title && clean(link.title) !== clean(r.title) && 'title',
            link.description && clean(link.description) !== clean(r.description) && 'description',
            link.taxonomy && !pathKey(path).includes(pathKey(link.taxonomy.replace(/-/g, ' '))) && 'taxonomy',
          ].filter(Boolean);
          return `${r.status} #${r.id}${drift.length ? ` · check ${drift.join(', ')}` : ''} · ${r.title} · ${path} · ${r.description}`;
        }),
        ...(link.title ? (titles.get(normalizeTitleForDedup(link.title)) ?? []) : [])
          .filter((t) => key(t.url) !== k)
          .map((t) => `Possible URL change: ${'id' in t ? `#${t.id}` : `README L${t.line}`} · ${t.url}`),
        ...(source.get(k) ?? []).map((e) => `README L${e.line} · ${e.path} · ${e.text}`),
        ...(editUrls.get(k) ?? []).map((e) => `Pending edit #${e.id} on #${e.resourceId}`),
      ];
    }
  const differences: Difference[] = [];
  for (const r of rows) {
    const k = key(r.url);
    const readme = source.get(k) ?? [];
    const current = readme[0];
    const path = [r.category, r.subcategory, r.subSubcategory].filter(Boolean).join(' > ');
    const notes: string[] = [];
    const d: Difference = {
      id: r.id,
      url: r.url,
      title: r.title,
      path,
      site: r.description,
      flagged: !!r.githubSynced,
      readme,
      pulls: related(k),
      notes,
      kind: 'Site only',
    };
    for (const { p } of proposedTitles.get(normalizeTitleForDedup(r.title)) ?? []) {
      if (!d.pulls.includes(p.number)) d.pulls.push(p.number);
    }
    differences.push(d);
    const formatted = formatter.formatResource(r);
    const output = item.exec(formatted);
    if (
      !output?.[3] ||
      /[\r\n<>]/.test(formatted) ||
      !isPlausiblePublicUrl(r.url) ||
      isReservedTestHost(r.url) ||
      urlHasUserinfo(r.url) ||
      !r.title.trim() ||
      !r.category.trim()
    )
      notes.push('Missing or unsafe link, title, description or taxonomy');
    const others = titles.get(normalizeTitleForDedup(r.title))?.filter((t) => key(t.url) !== k) ?? [];
    const sameTitle = others.length
      ? `Possible URL change or duplicate title: ${Array.from(new Set(others.map((t) => t.url))).join(', ')}`
      : undefined;
    if (sameTitle) notes.push(sameTitle);
    const duplicate = readme.length > 1 || catalog.get(k)!.length > 1;
    if (duplicate)
      notes.push(
        `Duplicate · catalog IDs ${catalog
          .get(k)!
          .map((x) => x.id)
          .join(', ')} · ${readme.length} README entries`,
      );
    const pendingChanges = new Set([...(pending.get(String(r.id)) ?? []), ...(editUrls.get(k) ?? [])]);
    for (const edit of Array.from(pendingChanges))
      notes.push(
        `Pending edit #${edit.id} on #${edit.resourceId}: ${JSON.stringify(Object.fromEntries(fields.map((f) => [f, edit.proposedData?.[f]])))}`,
      );
    if (r.status === 'pending') {
      d.kind = 'Pending submission';
      continue;
    }
    if (duplicate) {
      d.kind = 'Duplicate';
      continue;
    }
    if (current) {
      if (pathKey(current.path) !== pathKey(path)) notes.push('Taxonomy conflict');
      // The broad duplicate key deliberately ignores fragments and case. It
      // cannot prove that two case-sensitive destinations are equivalent.
      if (current.url !== r.url && current.url !== output?.[2])
        notes.push('URL variant — verify destination');
      const equal =
        current.text.trimEnd() === formatted ||
        (clean(current.title) === clean(r.title) && clean(current.description) === clean(r.description));
      d.kind = equal ? 'Represented' : 'Edit';
      // Distinct resources can share a title. An entry that matches at its own path and
      // address is not a changed address; any other note still blocks.
      if (equal && notes.every((note) => note === sameTitle)) {
        d.verify = !r.githubSynced;
        continue;
      }
      if (
        /(?:\]\(|@\w|\bby\s+@|\bhttps?:|<|\bcredit:)/i.test(current.description) ||
        /^\s+\S/.test(lines[current.line] ?? '')
      )
        notes.push('Handwritten content — review manually');
    }
    const section = sections.get(pathKey(path));
    if (!section || headings.get(pathKey(path))?.length !== 1)
      notes.push('Missing or ambiguous README section');
    const own = contributions.filter((p) => p.local && p.branch === `catalog/resource-${r.id}`);
    const proposal = own[0];
    if (proposal && !d.pulls.includes(proposal.number)) d.pulls.push(proposal.number);
    if (
      d.pulls.length &&
      !(
        d.pulls.length === 1 &&
        own.length === 1 &&
        proposal.base === branch &&
        proposal.files.length === 1 &&
        proposal.files[0].name === 'README.md'
      )
    ) {
      notes.push('Open proposal — review on GitHub');
    }
    if (proposal?.files.some((f) => f.changes.split('\n').includes(`+${formatted}`)))
      notes.push('Already proposed — awaiting merge');
    if (notes.length || !section) {
      d.kind = 'Conflict';
      continue;
    }
    const before = section.find((e) => compareTitles({ title: e.title, id: 0 }, { title: output![1], id: r.id }) > 0);
    const line = current?.line ?? before?.line ?? section[section.length - 1].line + 1;
    d.patch = { line, replace: !!current, text: formatted, update: proposal?.number };
  }
  for (const e of entries) {
    const k = key(e.url);
    if (catalog.has(k)) continue;
    const notes = (titles.get(normalizeTitleForDedup(e.title)) ?? [])
      .filter((t) => key(t.url) !== k)
      .map((t) => `Possible URL change: ${t.url}`);
    if (!e.description) notes.push('Missing description');
    for (const edit of editUrls.get(k) ?? []) notes.push(`Pending edit #${edit.id} on #${edit.resourceId}`);
    differences.push({
      kind: source.get(k)!.length > 1 ? 'Duplicate' : 'README only',
      title: e.title,
      url: e.url,
      path: e.path,
      readme: [e],
      notes,
      pulls: related(k),
    });
  }
  for (const p of contributions)
    if (p.files.some((f) => f.warning))
      warnings.push(`Incomplete diff for #${p.number} — review files on GitHub.`);
  return { differences, warnings };
}
