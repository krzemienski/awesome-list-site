import type { Octokit } from '@octokit/rest';
import { repositoryDisplayName, resolveSiteIdentity } from '@shared/site-identity';
import type { Contribution } from '@shared/contribution-review';
import { inArray } from 'drizzle-orm';
import { contributionCheckpoints as checkpoints } from '@shared/schema';
import { db } from '../db';
import { checkpointCount, ReviewPaused } from './reviewLimits';

export const repository = repositoryDisplayName(resolveSiteIdentity().repoUrl);
const [owner, repo] = repository.split('/');
export const target = { owner, repo };
export class ReviewConflict extends Error {}

export async function pin(api: Octokit) {
  const { data } = await api.repos.get(target);
  if (data.full_name.toLowerCase() !== repository.toLowerCase())
    throw new ReviewConflict('Repository changed.');
  const branch = data.default_branch;
  const ref = await api.git.getRef({ ...target, ref: `heads/${branch}` });
  return { branch, revision: ref.data.object.sha };
}

export async function content(api: Octokit, ref: string, path = 'README.md') {
  const data: unknown = (
    await api.repos.getContent({
      ...target,
      ref,
      path,
      headers: { accept: 'application/vnd.github.raw+json' },
    })
  ).data;
  if (data instanceof ArrayBuffer) return new TextDecoder('utf-8', { fatal: true }).decode(data);
  if (path === 'contents.json' && data && typeof data === 'object' && 'projects' in data)
    return JSON.stringify(data);
  if (typeof data !== 'string') throw new ReviewConflict(`Cannot read ${path} at ${ref}.`);
  return data;
}

// GitHub takes about 2 s to build a page of 100 pull requests, so read smaller
// pages together. Development and production share the connector's limit of 10
// requests a second; going over it pauses every review for a minute.
const PULLS_PER_PAGE = 50;
const PULL_PAGES_AT_ONCE = 4;

export async function openPulls(api: Octokit) {
  const list = async (page: number) =>
    (
      await api.pulls.list({
        ...target,
        state: 'open',
        per_page: PULLS_PER_PAGE,
        page,
        sort: 'created',
        direction: 'asc',
      })
    ).data;
  const pulls: Awaited<ReturnType<typeof list>> = [];
  for (let first = 1; ; first += PULL_PAGES_AT_ONCE) {
    const batch = await Promise.all(Array.from({ length: PULL_PAGES_AT_ONCE }, (_, i) => list(first + i)));
    pulls.push(...batch.flat());
    if (batch[batch.length - 1].length < PULLS_PER_PAGE) break;
  }
  if (new Set(pulls.map((p) => p.number)).size !== pulls.length)
    throw new ReviewConflict('Pull requests changed during pagination. Refresh.');
  return pulls.map((p) => ({
    number: p.number,
    title: p.title,
    author: p.user?.login ?? 'unknown',
    head: p.head.sha,
    branch: p.head.ref,
    base: p.base.ref,
    baseSha: p.base.sha,
    local: p.head.repo?.full_name === repository,
  }));
}

// The connector may not forward Link headers.
async function pages<T>(read: (page: number) => Promise<T[]>) {
  const result: T[] = [];
  for (let page = 1; ; page++) {
    const batch = await read(page);
    result.push(...batch);
    if (batch.length < 100) return result;
  }
}

type Pull = Awaited<ReturnType<typeof openPulls>>[number];
type File = Contribution['files'][number];
// GitHub omits the patch for large diffs. Compare project data at the
// merge base, not today's default branch (which includes unrelated edits).
async function projectDiff(api: Octokit, pull: Pull) {
  const comparison = await api.repos.compareCommits({
    ...target,
    base: pull.baseSha,
    head: pull.head,
    per_page: 1,
  });
  const projects = async (sha: string) => {
    const data = JSON.parse(await content(api, sha, 'contents.json')) as { projects: unknown[] };
    return new Set(data.projects.map((p) => JSON.stringify(p)));
  };
  const before = await projects(comparison.data.merge_base_commit.sha);
  const after = await projects(pull.head);
  return [
    ...Array.from(before)
      .filter((s) => !after.has(s))
      .map((s) => '-' + s),
    ...Array.from(after)
      .filter((s) => !before.has(s))
      .map((s) => '+' + s),
  ].join('\n');
}

async function changedFiles(api: Octokit, p: Pull) {
  const raw = await pages(async (page) =>
    page > 30
      ? []
      : (await api.pulls.listFiles({ ...target, pull_number: p.number, per_page: 100, page })).data,
  );
  const files: File[] = [];
  for (const f of raw) {
    const name = f.filename;
    let changes = f.patch ?? '';
    let warning: string | undefined;
    if (!changes && name === 'contents.json') {
      try {
        changes = await projectDiff(api, p);
      } catch (error) {
        if (error instanceof ReviewPaused) throw error;
        warning = 'Could not compare project data. Inspect on GitHub.';
      }
    }
    if (!changes) warning ??= 'Patch unavailable. Inspect on GitHub.';
    if (raw.length >= 3000) warning = 'GitHub file limit reached. Inspect on GitHub.';
    files.push({ name, status: f.status, changes, warning });
  }
  if (!files.length)
    files.push({ name: 'No files returned', status: 'unknown', changes: '', warning: 'Inspect on GitHub.' });
  return files;
}

function links(files: File[]): Contribution['links'] {
  const found = new Map<string, Set<string>>();
  const details = new Map<
    string,
    Pick<Contribution['links'][number], 'title' | 'description' | 'taxonomy'>
  >();
  for (const file of files) {
    if (!/^(README\.md|contents\.json)$/i.test(file.name)) continue;
    // Decode only complete added project objects, never evaluate a patch.
    // Partial edits remain visible as raw hunks for manual review.
    if (file.name === 'contents.json') {
      const added = file.changes
        .split('\n')
        .filter((s) => s.startsWith('+'))
        .map((s) => s.slice(1))
        .join('\n');
      for (const object of added.matchAll(/\{[^{}]*\}/g)) {
        try {
          const project = JSON.parse(object[0]) as Record<string, unknown>;
          if (typeof project.homepage === 'string')
            details.set(project.homepage, {
              title: typeof project.title === 'string' ? project.title : undefined,
              description: typeof project.description === 'string' ? project.description : undefined,
              taxonomy: Array.isArray(project.category)
                ? project.category.filter((c) => typeof c === 'string').join(', ')
                : undefined,
            });
        } catch {
          /* Not a complete project in this hunk. */
        }
      }
    }
    for (const line of file.changes.split('\n')) {
      if (!/^[+\- ]/.test(line)) continue;
      const entry = /^\+\s*[-*]\s+\[([^\]]+)\]\((https?:\/\/\S+?)\)\s*[-–:]\s*(.*)$/i.exec(line);
      if (entry) details.set(entry[2], { title: entry[1], description: entry[3] });
      for (const match of line.matchAll(
        /(?:\]\(|"homepage"\s*:\s*")(https?:\/\/[^\s"]+?)(?="\s*[,}]?|\)(?:\s|$))/gi,
      )) {
        const url = match[1];
        const signs = found.get(url) ?? new Set<string>();
        signs.add(line[0]);
        found.set(url, signs);
      }
    }
  }
  const changed = Array.from(found.values()).some((s) => s.has('+') || s.has('-'));
  return Array.from(found, ([url, signs]) => ({
    url,
    ...details.get(url),
    matches: [],
    related: [],
    kind: signs.has('+')
      ? signs.has('-')
        ? 'Edit'
        : 'Addition'
      : signs.has('-')
        ? 'Removal'
        : 'Context — possible edit',
  })).filter((item) => !changed || !item.kind.startsWith('Context'));
}

export async function contributions(api: Octokit, revision: string, pulls: Pull[]) {
  if (!pulls.length) return [];
  const key = (p: Pull) => JSON.stringify(['files-v1', repository, revision, p.number, p.head, p.base, p.baseSha]);
  if (!revision || pulls.some(p => !p.head || !p.baseSha))
    throw new ReviewConflict('Missing pull revision. Refresh before continuing.');
  const rows = await db.select().from(checkpoints).where(inArray(checkpoints.key, pulls.map(key)));
  const files = new Map(rows.map(row => [row.key, JSON.parse(row.payload) as File[]]));
  const missing = pulls.filter(p => !files.has(key(p)));
  let saved = files.size;
  checkpointCount(api, saved, pulls.length);
  // listFiles addresses a mutable PR number. Bracket each batch with live
  // inventories before persisting anything. One request at a time means
  // a throttle cannot leave sibling workers draining the queue.
  for (let start = 0; start < missing.length;) {
    // Start small so even short quota windows can advance a cold scan.
    const batch = missing.slice(start, start + (start === 0 ? 4 : 16));
    start += batch.length;
    for (const pull of batch) files.set(key(pull), await changedFiles(api, pull));
    const current = new Set((await openPulls(api)).map(key));
    if (batch.some(p => !current.has(key(p))))
      throw new ReviewConflict('Pull requests changed while reading files. Refresh to resume.');
    const complete = batch.filter(p => !files.get(key(p))!.some(f => f.warning));
    if (complete.length) {
      const expires = new Date(Date.now() + 7 * 86400_000);
      await db.insert(checkpoints).values(complete.map(p => ({
        key: key(p), payload: JSON.stringify(files.get(key(p))), expires,
      }))).onConflictDoNothing();
      saved += complete.length;
      checkpointCount(api, saved, pulls.length);
    }
  }
  return pulls.map(p => {
    const patch = files.get(key(p))!;
    return { ...p, files: patch, links: links(patch) };
  });
}
