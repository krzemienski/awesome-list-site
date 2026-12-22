import { eq, gte, sql } from 'drizzle-orm';
import { resources, users } from '@shared/schema';
import type { QueueItem } from '@shared/contribution-review';
import { db, runInTransaction } from '../db';
import { registrableDomain } from '../validation/linkChecker';

// A shared mail service isn't a company. Keep mailbox aliases together instead.
const mailProviders = new Set([
  'gmail.com', 'googlemail.com', 'hotmail.com', 'outlook.com', 'live.com',
  'icloud.com', 'me.com', 'yahoo.com', 'proton.me', 'protonmail.com', 'aol.com',
  'fastmail.com', 'gmx.com', 'qq.com', '163.com', 'yandex.com', 'mail.ru',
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
  return db.select({ id: resources.id, url: resources.url, email: users.email, role: users.role })
    .from(resources).innerJoin(users, eq(resources.submittedBy, users.id));
}

// Count real rows, not request attempts. A short transaction lock serializes
// check + creation across replicas, including two different accounts.
export function submitWithinLimit<T>(email: string, url: string, create: () => Promise<T>) {
  return runInTransaction(async () => {
    await db.execute(sql`select pg_advisory_xact_lock(hashtext('catalog:weekly-submissions'))`);
    const sender = senderKey(email);
    const site = siteKey(url);
    const recent = await submissions().where(gte(resources.createdAt, sql`now() - interval '7 days'`));
    let fromSender = 0;
    let forSite = 0;
    for (const row of recent) {
      if (row.role === 'admin') continue;
      if (sender && row.email && sender === senderKey(row.email)) fromSender++;
      if (site && site === siteKey(row.url)) forSite++;
    }
    if (fromSender >= 3 || forSite >= 3) return null;
    return create();
  });
}

// Group connected pending entries for display only. Never expose mailbox keys
// in the response, change a recommendation, or apply a decision to a group.
export async function groupPendingSubmissions(items: QueueItem[]) {
  const pending = await submissions().where(eq(resources.status, 'pending'));
  const rows = new Map(pending.map(row => [row.id, row]));
  const byKey = new Map<string, Set<QueueItem>>();
  const groups = new Map<QueueItem, Set<QueueItem>>();
  for (const item of items) {
    if (!item.resourceId || !item.key.startsWith('submission-')) continue;
    const row = rows.get(item.resourceId);
    if (!row) continue;
    const keys = [row.email && senderKey(row.email), siteKey(row.url)];
    const group = new Set([item]);
    for (const key of keys) {
      if (!key) continue;
      const previous = byKey.get(key);
      if (previous) {
        previous.forEach(member => group.add(member));
        for (const [other, bucket] of byKey) if (bucket === previous) byKey.set(other, group);
      }
      byKey.set(key, group);
    }
    group.forEach(member => groups.set(member, group));
  }
  const ordered = new Set<QueueItem>();
  for (const item of items) {
    const group = groups.get(item);
    if (!group || group.size < 2) ordered.add(item);
    else if (!ordered.has(item)) {
      group.forEach(member => {
        member.evidence.unshift(`Group #${item.resourceId}: ${group.size} linked by sender or website`);
        ordered.add(member);
      });
    }
  }
  items.splice(0, items.length, ...ordered);
}
