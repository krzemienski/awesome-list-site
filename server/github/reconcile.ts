import { createHash } from 'node:crypto';
import type { Octokit } from '@octokit/rest';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Review } from '@shared/contribution-review';
import { resources, resourceEdits, githubSyncHistory } from '@shared/schema';
import { db, runInTransaction } from '../db';
import { GithubSyncRepository } from '../repositories/GithubSyncRepository';
import { ResourceRepository } from '../repositories/ResourceRepository';
import { CategoryRepository } from '../repositories/CategoryRepository';
import {
  httpsUrlSchema,
  isReservedTestHost,
  resourceDescriptionSchema,
  resourceTitleSchema,
} from '@shared/validation';
import { normalizeTitleForDedup, normalizeUrlForDedup } from './importHygiene';
import { validateAwesomeList } from '../validation/awesomeLint';
import { runExportLinkGate } from '../validation/exportLinkGate';
import { reviewClient, ReviewPaused } from './reviewLimits';
import { catalogDiff } from './catalogDiff';
import { contributions, content, openPulls, pin, repository, ReviewConflict, target } from './contributions';

const history = new GithubSyncRepository();
const repositoryUrl = `https://github.com/${repository}`;
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const stale = () =>
  new ReviewConflict('Catalog, proposals or upstream changed. Refresh the preview before continuing.');

export async function catalog() {
  const rows = await db
    .select({
      id: resources.id,
      title: resources.title,
      description: resources.description,
      category: resources.category,
      subcategory: resources.subcategory,
      subSubcategory: resources.subSubcategory,
      url: resources.url,
      status: resources.status,
      githubSynced: resources.githubSynced,
      updatedAt: resources.updatedAt,
      metadata: sql`case when status = 'pending' then metadata end`,
      resourceFormat: resources.resourceFormat, provider: resources.provider, skillLevel: resources.skillLevel,
    })
    .from(resources)
    .where(inArray(resources.status, ['approved', 'pending']))
    .orderBy(resources.id);
  const edits = await db
    .select({
      id: resourceEdits.id,
      resourceId: resourceEdits.resourceId,
      proposedData: resourceEdits.proposedData,
      proposedChanges: resourceEdits.proposedChanges,
      originalResourceUpdatedAt: resourceEdits.originalResourceUpdatedAt,
      updatedAt: resourceEdits.updatedAt,
    })
    .from(resourceEdits)
    .where(eq(resourceEdits.status, 'pending'))
    .orderBy(resourceEdits.id);
  return { rows, edits };
}

async function snapshot(api: Octokit) {
  const readme = async () => {
    const base = await pin(api);
    return { base, markdown: await content(api, base.revision) };
  };
  const [{ base, markdown }, pulls] = await Promise.all([readme(), openPulls(api)]);
  const proposals = await contributions(api, base.revision, pulls);
  const data = await catalog();
  const { differences, warnings } = catalogDiff(markdown, data.rows, data.edits, proposals, base.branch);
  const token = digest([base, proposals, data, differences, warnings]);
  const review: Review = {
    repository,
    ...base,
    token,
    contributions: proposals.slice().reverse(),
    differences,
    warnings,
  };
  async function recheck() {
    const [now, current, tip] = await Promise.all([openPulls(api), catalog(), pin(api)]);
    if (
      digest(now) !== digest(pulls) ||
      digest(current) !== digest(data) ||
      digest(tip) !== digest(base)
    )
      throw stale();
  }
  return { review, markdown, recheck, data };
}

// Callers recheck() before showing a preview. A decision instead has to match one.
export async function reviewSnapshot() {
  return snapshot(await reviewClient());
}

export async function previewContributions() {
  const { review, recheck } = await reviewSnapshot();
  await recheck();
  return review;
}

type Approval = { token: string } & (
  | { action: 'verify' }
  | { action: 'propose'; id: number }
  | { action: 'stage'; url: string; pull?: number; path: string }
);

// Only the source identifier and the moderator's taxonomy selection come
// from the browser. A proposal never confers approval or a GitHub sync flag.
async function stage(
  state: Awaited<ReturnType<typeof snapshot>>,
  approval: Extract<Approval, { action: 'stage' }>,
  actor: string,
) {
  const { review, data } = state;
  const pull = review.contributions.find((p) => p.number === approval.pull);
  const addition = pull?.links.find(
    (l) => l.url === approval.url && l.kind === 'Addition' && !l.matches.length && !l.related.length,
  );
  const listing = review.differences.find(
    (d) => d.kind === 'README only' && d.url === approval.url && !d.notes.length && !d.pulls.length,
  );
  const source = approval.pull ? addition : listing?.readme[0];
  if (!source || review.warnings.length || pull?.links.some((l) => l.kind !== 'Addition')) throw stale();
  const title = resourceTitleSchema.safeParse(source.title);
  const description = resourceDescriptionSchema.safeParse(source.description);
  const url = httpsUrlSchema.safeParse(source.url);
  if (!title.success || !description.success || !url.success || isReservedTestHost(url.data)) {
    throw new ReviewConflict('This entry needs manual review: check title, description and HTTPS URL.');
  }
  const path = data.rows.find(
    (r) =>
      r.status === 'approved' &&
      [r.category, r.subcategory, r.subSubcategory].filter(Boolean).join(' > ') === approval.path,
  );
  if (!path) throw stale();
  const taxonomy = new CategoryRepository();
  const category = await taxonomy.getCategoryByName(path.category);
  const sub =
    category && path.subcategory
      ? await taxonomy.getSubcategoryByName(path.subcategory, category.id)
      : undefined;
  const child =
    sub && path.subSubcategory
      ? await taxonomy.getSubSubcategoryByName(path.subSubcategory, sub.id)
      : undefined;
  if (!category || (path.subcategory && !sub) || (path.subSubcategory && !child)) throw stale();
  const provenance = {
    repository,
    revision: review.revision,
    pull: pull?.number,
    head: pull?.head,
    author: pull?.author,
    line: listing?.readme[0].line,
  };
  const urlKey = normalizeUrlForDedup(url.data);
  const titleKey = normalizeTitleForDedup(title.data);
  await state.recheck();
  return runInTransaction(async () => {
    await db.execute(sql`LOCK TABLE resources, resource_edits IN SHARE ROW EXCLUSIVE MODE`);
    if (digest(await catalog()) !== digest(data)) throw stale();
    const all = await db.select({ title: resources.title, url: resources.url }).from(resources);
    if (
      all.some(
        (r) =>
          normalizeUrlForDedup(r.url) === urlKey ||
          normalizeTitleForDedup(r.title) === titleKey,
      )
    ) {
      throw new ReviewConflict('A matching resource already exists. Check all moderation statuses.');
    }
    const created = await new ResourceRepository().createResource(
      {
        title: title.data,
        description: description.data,
        url: url.data,
        status: 'pending',
        category: category.name,
        subcategory: sub?.name,
        subSubcategory: child?.name,
        metadata: { githubContribution: provenance },
      },
      { changes: provenance, notes: 'Staged from GitHub for moderation' },
    );
    await history.saveSyncHistory({
      repositoryUrl,
      direction: 'import',
      performedBy: actor,
      commitMessage: `Staged pending resource #${created.id}${pull ? ` from PR #${pull.number}` : ' from README'}`,
      metadata: { action: 'stage', id: created.id, ...provenance },
      totalResources: 1,
    });
    return { message: `Created pending submission #${created.id}. No publication or GitHub change.` };
  });
}

async function verify(review: Review, expected: Awaited<ReturnType<typeof catalog>>, actor: string) {
  if (review.warnings.length) throw new ReviewConflict('Incomplete comparison. Review manually.');
  const ids = review.differences.flatMap((d) => (d.verify && d.id ? [d.id] : []));
  if (!ids.length) return { message: 'No new verified matches.' };
  await runInTransaction(async () => {
    // Hold only during local bookkeeping; no network waits under table locks.
    await db.execute(sql`LOCK TABLE resources, resource_edits IN SHARE ROW EXCLUSIVE MODE`);
    if (digest(await catalog()) !== digest(expected)) throw stale();
    await db
      .update(resources)
      .set({ githubSynced: true, lastSyncedAt: new Date() })
      .where(and(inArray(resources.id, ids), eq(resources.status, 'approved')));
    await history.saveSyncHistory({
      repositoryUrl,
      direction: 'import',
      performedBy: actor,
      commitSha: review.revision,
      commitUrl: `${repositoryUrl}/commit/${review.revision}`,
      commitMessage: `Verified ${ids.length} matches on ${review.branch}`,
      totalResources: ids.length,
      metadata: { action: 'verified', revision: review.revision, ids },
    });
  });
  return { message: `Verified ${ids.length} matches on ${review.branch}. No GitHub changes.` };
}

async function propose(api: Octokit, state: Awaited<ReturnType<typeof snapshot>>, id: number, actor: string) {
  const { review, markdown, recheck } = state;
  const { revision, branch } = review;
  const row = review.differences.find((d) => d.id === id);
  if (!row?.patch || review.warnings.length)
    throw new ReviewConflict('Incomplete or conflicting comparison. Review manually.');
  const { line, text, replace, update } = row.patch;
  const head = `catalog/resource-${id}`;
  if (head === branch) throw new ReviewConflict('Cannot write to the default branch.');
  const lines = markdown.split('\n');
  const cr = lines[line - 1]?.endsWith('\r') ? '\r' : '';
  lines.splice(line - 1, replace ? 1 : 0, text + cr);
  const next = lines.join('\n');
  const validation = validateAwesomeList(next);
  if (!validation.valid)
    throw new ReviewConflict(`README validation failed: ${validation.errors[0].message}`);
  // Check every changed destination; never request arbitrary links from an unmerged patch.
  const gate = await runExportLinkGate(text);
  if (!gate.passed) throw new ReviewConflict(`Broken link: ${gate.confirmedBroken[0].url}`);
  const existing = review.contributions.find((p) => p.number === update);
  const { data: commit } = await api.git.getCommit({ ...target, commit_sha: revision });
  const ref = `heads/${head}`;
  const prior = await api.git.getRef({ ...target, ref }).then(
    (r) => r.data.object.sha,
    (e: unknown) => {
      if ((e as { status?: number }).status === 404) return undefined;
      throw e;
    },
  );
  if (existing && prior !== existing.head) throw stale();
  if (!existing) {
    // A reviewer may have closed the PR (and even deleted its branch).
    // Do not reopen a declined change on an unchanged base.
    const [previous] = await db
      .select({ id: githubSyncHistory.id })
      .from(githubSyncHistory)
      .where(and(
        eq(githubSyncHistory.repositoryUrl, repositoryUrl),
        sql`${githubSyncHistory.metadata} @> ${JSON.stringify({ action: 'proposal', revision, id, head })}::jsonb`,
      ))
      .limit(1);
    if (previous) throw new ReviewConflict('A prior review on this revision closed. Inspect it on GitHub.');
  }
  // Never adopt a contributor branch, or replace manual commits. Recovery
  // after a lost create-PR response also requires our recorded branch SHA.
  if (prior) {
    const [owned] = await db
      .select({ metadata: githubSyncHistory.metadata })
      .from(githubSyncHistory)
      .where(
        and(
          eq(githubSyncHistory.repositoryUrl, repositoryUrl),
          eq(githubSyncHistory.commitSha, prior),
          sql`${githubSyncHistory.metadata}->>'action' = 'review-branch'`,
        ),
      )
      .limit(1);
    if (owned?.metadata?.id !== id || owned.metadata.revision !== revision)
      throw new ReviewConflict('Branch changed or based on another revision. Review on GitHub.');
  }
  const title = `Review catalog resource ${id}`;
  let sha = prior;
  if (!prior || (await content(api, prior)) !== next) {
    await recheck();
    const tree = await api.git.createTree({
      ...target,
      base_tree: commit.tree.sha,
      tree: [{ path: 'README.md', mode: '100644', type: 'blob', content: next }],
    });
    const created = await api.git.createCommit({
      ...target,
      message: title,
      tree: tree.data.sha,
      parents: [prior ?? revision],
    });
    sha = created.data.sha;
    await recheck();
    if (prior) await api.git.updateRef({ ...target, ref, sha, force: false });
    else await api.git.createRef({ ...target, ref: `refs/${ref}`, sha });
    await history.saveSyncHistory({
      repositoryUrl,
      direction: 'export',
      performedBy: actor,
      commitSha: sha,
      commitUrl: created.data.html_url,
      commitMessage: `${title} · review branch only`,
      totalResources: 1,
      metadata: { action: 'review-branch', revision, id, head },
    });
  }
  if (!sha) throw stale();
  if (!existing) await recheck();
  if ((await api.git.getRef({ ...target, ref })).data.object.sha !== sha) throw stale();
  const url = existing
    ? `${repositoryUrl}/pull/${existing.number}`
    : (
        await api.pulls.create({
          ...target,
          head,
          base: branch,
          title,
          body: `Proposed README change for approved catalog resource ${id}. Review before merging.`,
        })
      ).data.html_url;
  await history.saveSyncHistory({
    repositoryUrl,
    direction: 'export',
    performedBy: actor,
    commitSha: sha,
    commitUrl: url,
    commitMessage: `${title} · awaiting merge`,
    totalResources: 1,
    metadata: { action: 'proposal', revision, id, head, url },
  });
  return { message: existing ? 'Updated review PR. Not merged.' : 'Opened review PR. Not merged.', url };
}

export async function reconcile(approval: Approval, actor: string) {
  try {
    const api = await reviewClient();
    const state = await snapshot(api);
    await state.recheck();
    if (state.review.token !== approval.token) throw stale();
    if (approval.action === 'verify') return await verify(state.review, state.data, actor);
    if (approval.action === 'stage') return await stage(state, approval, actor);
    return await propose(api, state, approval.id, actor);
  } catch (error) {
    const message =
      error instanceof ReviewConflict || error instanceof ReviewPaused
        ? error.message
        : 'Reconciliation interrupted. Check GitHub and refresh before retrying.';
    await history.saveSyncHistory({
      repositoryUrl,
      direction: approval.action === 'propose' ? 'export' : 'import',
      performedBy: actor,
      commitMessage: 'Reconciliation stopped',
      snapshot: { error: message },
      metadata: { ...approval, outcome: 'failed' },
    });
    throw error;
  }
}
