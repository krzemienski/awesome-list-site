import type { Octokit } from '@octokit/rest';
import type { Response } from 'express';
import { eq, lt, sql } from 'drizzle-orm';
import { contributionCheckpoints as checkpoints } from '@shared/schema';
import { db } from '../db';
import { getGitHubClient } from './replitConnection';

const key = 'github:review:pause';
const progress = new WeakMap<Octokit, string>();
export function checkpointCount(api: Octokit, saved: number, total: number) {
  progress.set(api, `${saved}/${total} PRs saved. `);
}

export class ReviewPaused extends Error {
  constructor(readonly until: Date, saved: string) {
    super(`GitHub rate limit. ${saved}Retry after ${until.toISOString()} to resume. Refresh before making decisions.`);
  }
  get seconds() {
    return Math.max(1, Math.ceil((this.until.getTime() - Date.now()) / 1000));
  }
}

export function sendPause(res: Response, pause: ReviewPaused) {
  return res.status(429).set('Cache-Control', 'private, no-store')
    .set('Retry-After', String(pause.seconds))
    .json({ message: pause.message, retryAt: pause.until });
}

export function limitUntil(error: unknown) {
  const e = error as { status?: number; message?: string; response?: { headers?: Record<string, string> } };
  const headers = e?.response?.headers ?? {};
  const retry = headers['retry-after'];
  const exhausted = headers['x-ratelimit-remaining'] === '0';
  if (e?.status !== 429 && !(e?.status === 403 &&
      (retry || exhausted || /rate limit|abuse detection/i.test(e.message ?? '')))) return;
  const now = Date.now();
  const after = retry && !/^\d+$/.test(retry) ? Date.parse(retry) : now + Number(retry) * 1000;
  const reset = Number(headers['x-ratelimit-reset']) * 1000;
  const deadline = Math.max(after || 0, exhausted || !retry ? reset || 0 : 0);
  return new Date(deadline > now && deadline < 8.64e15 ? deadline + 1000 : now + 60_000);
}

async function handleLimit(error: unknown, saved: string): Promise<never> {
  const expires = limitUntil(error);
  if (!expires) throw error;
  const [row] = await db.insert(checkpoints).values({ key, expires, payload: saved })
    .onConflictDoUpdate({
      target: checkpoints.key,
      set: { expires, payload: saved },
      setWhere: lt(checkpoints.expires, expires),
    }).returning();
  if (!row) await checkPause();
  throw new ReviewPaused(expires, saved);
}

export async function checkPause() {
  const [row] = await db.select().from(checkpoints).where(eq(checkpoints.key, key));
  if (row && row.expires.getTime() > Date.now()) throw new ReviewPaused(row.expires, row.payload);
}

export async function reviewClient() {
  await checkPause();
  await db.delete(checkpoints).where(lt(checkpoints.expires, sql`now()`));
  const api = await getGitHubClient(limitUntil).catch(error => handleLimit(error, ''));
  api.hook.wrap('request', async (request, options) => {
    // Another instance may have encountered a limit during this scan.
    await checkPause();
    try {
      const response = await request(options);
      if (response.headers['x-ratelimit-remaining'] === '0' && options.method === 'GET')
        return handleLimit({ status: 429, response }, progress.get(api) ?? '');
      return response;
    } catch (error) {
      return handleLimit(error, progress.get(api) ?? '');
    }
  });
  return api;
}
