import { and, desc, eq, gte, ne, sql } from 'drizzle-orm';
import { resourceEdits, resources, users } from '@shared/schema';
import type { QueueItem } from '@shared/contribution-review';
import { db, runInTransaction } from '../db';
import { registrableDomain } from '../validation/linkChecker';

// A shared mail service isn't a company. Keep mailbox aliases together instead.
const mailProviders = new Set([
  'gmail.com', 'googlemail.com', 'hotmail.com', 'outlook.com', 'live.com',
  'icloud.com', 'me.com', 'yahoo.com', 'proton.me', 'protonmail.com', 'aol.com',
  'outlook.fr', 'outlook.de', 'hotmail.co.uk', 'hotmail.fr', 'live.co.uk',
  'yahoo.co.uk', 'yahoo.co.in', 'yahoo.co.jp', 'yahoo.fr', 'yahoo.de', 'ymail.com',
  'mac.com', 'msn.com', 'pm.me', 'hey.com', 'duck.com', 'zoho.com', 'naver.com',
  'web.de', 'mail.com', 'yandex.ru', '126.com', 'foxmail.com', 'agentmail.to',
  'fastmail.com', 'gmx.com', 'gmx.de', 'gmx.net', 'qq.com', '163.com', 'yandex.com', 'mail.ru',
]);
function senderKey(email: string) {
  const [local, host] = email.toLowerCase().split('@');
  if (!host) return null;
  const domain = registrableDomain(host);
  if (!mailProviders.has(domain)) return `company:${domain}`;
  const mailbox = local.split('+')[0];
  return domain === 'gmail.com' || domain === 'googlemail.com'
    ? `mail:${mailbox.replaceAll('.', '')}@gmail.com` : `mail:${mailbox}@${domain}`;
}

/** The rows counted under each of a contributor's addresses. */
function bySender<T extends { email: string | null }>(rows: T[], emails: string[]) {
  return emails.map(senderKey).map(sender => rows.filter(row => sender && row.email && sender === senderKey(row.email)));
}

function siteKey(address: string) {
  try {
    const url = new URL(address);
    const domain = registrableDomain(url.hostname);
    // Shared hosting is not a single publisher.
    if (['github.io', 'pages.dev', 'vercel.app', 'substack.com', 'blogspot.com'].includes(domain)) return url.hostname;
    if (['github.com', 'gitlab.com', 'bitbucket.org', 'medium.com'].includes(domain)) {
      return `${domain}/${url.pathname.split('/')[1].toLowerCase()}`;
    }
    if (['youtube.com', 'youtu.be', 'vimeo.com', 'arxiv.org', 'doi.org', 'google.com'].includes(domain)) return null;
    return domain;
  } catch {
    return null;
  }
}

function submissions() {
  return db.select({ id: resources.id, url: resources.url, createdAt: resources.createdAt, email: users.email, role: users.role })
    .from(resources).innerJoin(users, eq(resources.submittedBy, users.id));
}

/** Every contribution a member has sent since this time passed the check on their
 *  saved address. Production published that check on December 27; before it, an
 *  address nobody had confirmed could send. */
const EMAIL_CHECK_SINCE = new Date('2026-12-28T00:00:00Z');

/** Whether the saved address of this account was confirmed at least once. Any
 *  status counts: a declined or withdrawn row was checked when it was sent. */
export async function sentSinceEmailCheck(userId: string): Promise<boolean> {
  const [resource] = await db.select({ id: resources.id }).from(resources)
    .where(and(eq(resources.submittedBy, userId), gte(resources.createdAt, EMAIL_CHECK_SINCE))).limit(1);
  if (resource) return true;
  const [edit] = await db.select({ id: resourceEdits.id }).from(resourceEdits)
    .where(and(eq(resourceEdits.submittedBy, userId), gte(resourceEdits.createdAt, EMAIL_CHECK_SINCE))).limit(1);
  return Boolean(edit);
}

const WEEKLY_LIMIT = 3;
const WEEK_MS = 7 * 24 * 60 * 60_000;

/** The submission was saved, or the time the next one will be accepted. */
export type LimitedSubmission<T> = { created: T } | { retryAt: Date };

// Count real rows, not request attempts. Approved rows don't count, so a
// contributor whose work is accepted keeps going. A short transaction lock
// serializes check + creation across replicas, including two different accounts.
export function submitWithinLimit<T>(
  contributor: { emails: string[]; isAdmin: boolean }, url: string, create: () => Promise<T>,
): Promise<LimitedSubmission<T>> {
  return runInTransaction(async () => {
    if (contributor.isAdmin) return { created: await create() };
    await db.execute(sql`select pg_advisory_xact_lock(hashtext('catalog:weekly-submissions'))`);
    const site = siteKey(url);
    const recent = await submissions()
      .where(and(gte(resources.createdAt, sql`now() - interval '7 days'`), ne(resources.status, 'approved')))
      .orderBy(desc(resources.createdAt));
    const counted = recent.filter(row => row.role !== 'admin');
    const forSite = counted.filter(row => site && site === siteKey(row.url));
    // A place opens when the third-newest counted row leaves the window.
    const blocking = [...bySender(counted, contributor.emails), forSite].flatMap(rows => rows[WEEKLY_LIMIT - 1]?.createdAt ?? []);
    if (blocking.length) {
      return { retryAt: new Date(Math.max(...blocking.map(date => date.getTime())) + WEEK_MS) };
    }
    return { created: await create() };
  });
}

// NOTE: jsonb round-trips reorder object keys ({old,new} comes back as
// {new,old}), so the fingerprint sorts keys recursively.
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map(key => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(',')}}`;
}

/** The pending edit of this resource that proposes exactly the same change set. */
async function pendingTwin(resourceId: number, changes: unknown): Promise<number | undefined> {
  const pending = await db.select({ id: resourceEdits.id, proposedChanges: resourceEdits.proposedChanges })
    .from(resourceEdits)
    .where(and(eq(resourceEdits.resourceId, resourceId), eq(resourceEdits.status, 'pending')));
  const wanted = stableStringify(changes);
  return pending.find(edit => stableStringify(edit.proposedChanges || {}) === wanted)?.id;
}

// Suggested edits have their own count, by sender only: several people may
// correct one website. Shares the lock and sender key with submissions.
// Everyone takes the lock, admins too, so that two identical requests cannot
// both pass the duplicate check before either row exists.
export function editWithinLimit<T>(
  contributor: { emails: string[]; isAdmin: boolean },
  suggestion: { resourceId: number; proposedChanges: unknown },
  create: () => Promise<T>,
): Promise<LimitedSubmission<T> | { duplicateId: number }> {
  return runInTransaction(async () => {
    await db.execute(sql`select pg_advisory_xact_lock(hashtext('catalog:weekly-submissions'))`);
    const duplicateId = await pendingTwin(suggestion.resourceId, suggestion.proposedChanges);
    if (duplicateId !== undefined) return { duplicateId };
    if (!contributor.isAdmin) {
      const recent = await db.select({ createdAt: resourceEdits.createdAt, email: users.email, role: users.role })
        .from(resourceEdits).innerJoin(users, eq(resourceEdits.submittedBy, users.id))
        .where(and(gte(resourceEdits.createdAt, sql`now() - interval '7 days'`), ne(resourceEdits.status, 'approved')))
        .orderBy(desc(resourceEdits.createdAt));
      const counted = recent.filter(row => row.role !== 'admin');
      const blocking = bySender(counted, contributor.emails).flatMap(rows => rows[WEEKLY_LIMIT - 1]?.createdAt ?? []);
      if (blocking.length) {
        return { retryAt: new Date(Math.max(...blocking.map(date => date.getTime())) + WEEK_MS) };
      }
    }
    return { created: await create() };
  });
}

/** Sets of two or more rows connected by sender or website, keyed by each member. */
function relatedSets<T extends { email: string | null; url: string }>(rows: T[]) {
  const byKey = new Map<string, Set<T>>();
  for (const row of rows) {
    const group = new Set([row]);
    for (const key of [row.email && senderKey(row.email), siteKey(row.url)]) {
      if (!key) continue;
      byKey.get(key)?.forEach(member => group.add(member));
      byKey.set(key, group);
    }
    for (const [key, bucket] of byKey) {
      if (bucket !== group && [...bucket].some(member => group.has(member))) byKey.set(key, group);
    }
  }
  const sets = new Map<T, Set<T>>();
  for (const group of byKey.values()) {
    if (group.size > 1) group.forEach(member => sets.set(member, group));
  }
  return sets;
}

/** Put related rows next to each other, at the place of the first one. */
function relatedTogether<T>(rows: T[], sets: Map<T, Set<T>>) {
  return [...new Set(rows.flatMap(row => [...(sets.get(row) ?? [row])]))];
}

/** The approvals table: related rows are adjacent and share a `relatedGroup`. */
export function withRelatedGroups<T extends { id: number; url: string; submittedByEmail: string | null }>(pending: T[]) {
  const rows = pending.map(resource => ({ resource, url: resource.url, email: resource.submittedByEmail }));
  const sets = relatedSets(rows);
  return relatedTogether(rows, sets).map(row => {
    const group = sets.get(row);
    return { ...row.resource, relatedGroup: group ? Math.min(...[...group].map(member => member.resource.id)) : null };
  });
}

// Group connected pending entries for display only. Never expose mailbox keys
// in the response, change a recommendation, or apply a decision to a group.
export async function groupPendingSubmissions(items: QueueItem[]) {
  const pending = new Map((await submissions().where(eq(resources.status, 'pending'))).map(row => [row.id, row]));
  const rows = items.flatMap(item => {
    const row = item.key.startsWith('submission-') && pending.get(item.resourceId ?? 0);
    return row ? [{ ...row, item }] : [];
  });
  const sets = new Map<QueueItem, Set<QueueItem>>();
  for (const [row, group] of relatedSets(rows)) {
    sets.set(row.item, new Set([...group].map(member => member.item)));
    const first = Math.min(...[...group].map(member => member.id));
    row.item.evidence.unshift(`Group #${first}: ${group.size} linked by sender or website`);
  }
  items.splice(0, items.length, ...relatedTogether(items, sets));
}
