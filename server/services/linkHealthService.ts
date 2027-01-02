import type { LinkHealthJob, LinkHealthCheck, LinkHealthJobRow, LinkHealthCheckRow } from "@shared/schema";
import { linkHealthJobs, linkHealthChecks, resources as resourcesTable } from "@shared/schema";
import { db } from "../db";
import { desc, eq, ne, and, inArray, notInArray, or, lt, sql } from "drizzle-orm";
import { checkResourceLinks, browserVerifyLink, type LinkCheckResult } from "../validation/linkChecker";
import { runHeavyWork } from "../ops/heavyWork";
import { retryOnDatabaseDrop } from '../db/retryOnDatabaseDrop';
import { holdInstance } from '../ops/requestHold';
import { createLogger } from "../lib/logger";
import { logDatabaseError } from "../db/errors";
import { RETAINED_SCANS, comparableUrl, endsElsewhere, sameUrl, linkHealthArchivedFilter } from "./linkRemediation";

const logger = createLogger("link-health");

const scanControllers = new Map<number, AbortController>();

const STALE_JOB_MINUTES = 90;
const RETRY_AFTER_FAILURE_MINUTES = 60;

type ScanTime = Pick<LinkHealthJobRow, 'status' | 'createdAt'>;

/**
 * When the scheduler may start the next scan; null when no scan holds it back.
 * A failed or cancelled scan is retried after a short pause, not a full
 * interval. A running scan counts as one that will complete.
 */
export function nextScanDueAt(
  latest: ScanTime | undefined,
  lastCompleted: Pick<ScanTime, 'createdAt'> | undefined,
  intervalHours: number,
): Date | null {
  if (!latest) return null;
  const interval = intervalHours * 3600_000;
  if (['pending', 'processing', 'completed'].includes(latest.status)) return new Date(latest.createdAt.getTime() + interval);
  const retryAt = latest.createdAt.getTime() + RETRY_AFTER_FAILURE_MINUTES * 60_000;
  return new Date(Math.max(retryAt, lastCompleted ? lastCompleted.createdAt.getTime() + interval : 0));
}

export type BrokenLinkCheck = LinkHealthCheck & {
  /** Ends at a different address, whatever its status. */
  redirected: boolean;
  resource?: { id: number; title: string; category: string };
};

function mapResultToStatus(result: LinkCheckResult): LinkHealthCheck['status'] {
  // 200-at-face-value but takeover/intent-flip/parked heuristics fired:
  // surface for review instead of counting as healthy (R4-001/023 class).
  if (result.valid && result.suspicion) return 'suspect';
  if (result.valid) return 'healthy';
  if (result.statusText === 'Timeout') return 'timeout';
  if (result.statusText === 'DNS Not Found') return 'dns_failure';
  if (result.redirectUrl) return 'redirect';
  return 'broken';
}

function jobRowToApi(row: LinkHealthJobRow): LinkHealthJob {
  return {
    id: row.id,
    status: row.status as LinkHealthJob['status'],
    totalLinks: row.totalLinks,
    checkedLinks: row.checkedLinks,
    healthyLinks: row.healthyLinks,
    brokenLinks: row.brokenLinks,
    redirectLinks: row.redirectLinks || null,
    timeoutLinks: row.timeoutLinks,
    suspectLinks: row.suspectLinks,
    errorMessage: row.errorMessage ?? undefined,
    startedAt: row.startedAt?.toISOString(),
    completedAt: row.completedAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

function checkRowToApi(row: LinkHealthCheckRow): LinkHealthCheck {
  return {
    id: row.id,
    resourceId: row.resourceId,
    url: row.url,
    status: row.status as LinkHealthCheck['status'],
    httpStatus: row.httpStatus ?? undefined,
    responseTime: row.responseTime ?? undefined,
    redirectUrl: row.redirectUrl ?? undefined,
    finalUrl: row.finalUrl ?? undefined,
    errorMessage: row.errorMessage ?? undefined,
    consecutiveFailures: row.consecutiveFailures,
    flaggedForReview: row.flaggedForReview,
    lastCheckedAt: row.lastCheckedAt.toISOString(),
  };
}

export const linkHealthService = {
  /**
   * Boot-time recovery: any job left in 'pending'/'processing' by a server
   * restart can never finish (the background loop died with the process),
   * so mark it failed instead of letting it linger as an eternal
   * "processing" that also blocks new scans.
   */
  async recoverInterruptedJobs(): Promise<void> {
    // Only a job far past the longest real sweep (~40 min) is dead. Under
    // autoscale another instance may be running a fresh sweep right now.
    const staleBefore = new Date(Date.now() - STALE_JOB_MINUTES * 60_000);
    const interrupted = await db
      .update(linkHealthJobs)
      .set({
        status: 'failed',
        errorMessage: 'Interrupted (no instance finished it)',
        completedAt: new Date(),
      })
      .where(and(
        inArray(linkHealthJobs.status, ['pending', 'processing']),
        lt(linkHealthJobs.createdAt, staleBefore),
      ))
      .returning({ id: linkHealthJobs.id });
    if (interrupted.length > 0) {
      logger.info(`Marked ${interrupted.length} interrupted job(s) as failed after restart: ${interrupted.map(j => j.id).join(', ')}`);
    }
  },

  async getLatestJob(): Promise<LinkHealthJob | null> {
    const [row] = await db
      .select()
      .from(linkHealthJobs)
      .orderBy(desc(linkHealthJobs.id))
      .limit(1);
    return row ? jobRowToApi(row) : null;
  },

  async getJob(jobId: number): Promise<LinkHealthJob | null> {
    const [row] = await db.select().from(linkHealthJobs).where(eq(linkHealthJobs.id, jobId)).limit(1);
    return row ? jobRowToApi(row) : null;
  },

  async getJobHistory(): Promise<LinkHealthJob[]> {
    const rows = await db
      .select()
      .from(linkHealthJobs)
      .orderBy(desc(linkHealthJobs.id))
      .limit(50);
    return rows.map(jobRowToApi);
  },

  async getBrokenLinks(filter?: string): Promise<BrokenLinkCheck[]> {
    // Problem links belong to the latest completed scan (checks of older
    // jobs are pruned on completion, but scope by jobId anyway for safety).
    const [latestCompleted] = await db
      .select({ id: linkHealthJobs.id })
      .from(linkHealthJobs)
      .where(eq(linkHealthJobs.status, 'completed'))
      .orderBy(desc(linkHealthJobs.id))
      .limit(1);
    if (!latestCompleted) return [];

    // Live links only: a link remediation already hid stays in scans (to be
    // restored when it recovers) but is no longer a problem to act on here.
    const conditions = [
      eq(linkHealthChecks.jobId, latestCompleted.id),
      // A redirecting link can be healthy, so those rows are listed too.
      or(ne(linkHealthChecks.status, 'healthy'), ne(linkHealthChecks.finalUrl, linkHealthChecks.url)),
      eq(resourcesTable.status, 'approved'),
    ];
    if (filter && filter !== 'all' && filter !== 'redirect') {
      conditions.push(eq(linkHealthChecks.status, filter));
    }
    // Carry the resource title/category so the admin list names the failing
    // resource instead of a bare id. Inner join: a check outlives a deleted
    // resource until the next scan prunes it, and a resource that no longer
    // exists is not a problem link to act on or count.
    const rows = await db
      .select({
        check: linkHealthChecks,
        resource: { id: resourcesTable.id, title: resourcesTable.title, category: resourcesTable.category },
        currentUrl: resourcesTable.url,
      })
      .from(linkHealthChecks)
      .innerJoin(resourcesTable, eq(resourcesTable.id, linkHealthChecks.resourceId))
      .where(and(...conditions));
    return rows
      // The scan tested an address that has been replaced since: not a problem any more.
      .filter(({ check, currentUrl }) => sameUrl(check.url, currentUrl))
      .map(({ check, resource }) => ({
        ...checkRowToApi(check),
        redirected: endsElsewhere(check.url, check.finalUrl),
        resource,
      }))
      .filter((c) => (filter === 'redirect' ? c.redirected : c.redirected || c.status !== 'healthy'));
  },

  /** Start a scan when the newest one is older than the interval. Concurrent callers are serialized by startCheck's lock. */
  async startCheckIfDue(intervalHours: number): Promise<LinkHealthJob | null> {
    await this.recoverInterruptedJobs();
    const [latest] = await db
      .select({ status: linkHealthJobs.status, createdAt: linkHealthJobs.createdAt })
      .from(linkHealthJobs)
      .orderBy(desc(linkHealthJobs.id))
      .limit(1);
    if (latest && ['pending', 'processing'].includes(latest.status)) return null;
    const [lastCompleted] = await db
      .select({ createdAt: linkHealthJobs.createdAt })
      .from(linkHealthJobs)
      .where(eq(linkHealthJobs.status, 'completed'))
      .orderBy(desc(linkHealthJobs.id))
      .limit(1);
    const dueAt = nextScanDueAt(latest, lastCompleted, intervalHours);
    if (dueAt && Date.now() < dueAt.getTime()) return null;
    try {
      return await this.startCheck();
    } catch (err) {
      if (err instanceof Error && err.message.includes('already running')) return null;
      throw err;
    }
  },

  async startCheck(): Promise<LinkHealthJob> {
    const row = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(5116, 7)`);
      const [activeJob] = await tx
        .select({ id: linkHealthJobs.id })
        .from(linkHealthJobs)
        .where(inArray(linkHealthJobs.status, ['pending', 'processing']))
        .limit(1);
      if (activeJob) {
        throw new Error('A link health check is already running');
      }

      const [created] = await tx
        .insert(linkHealthJobs)
        .values({ status: 'processing', startedAt: new Date() })
        .returning();
      return created;
    });

    scanControllers.set(row.id, new AbortController());
    logger.info('Link scan started', { jobId: row.id });
    const releaseInstance = holdInstance();
    this.runCheckInBackground(row.id).catch(err => {
      logDatabaseError(logger, 'Link scan failed', err, { jobId: row.id });
    }).finally(releaseInstance);

    return jobRowToApi(row);
  },

  async runCheckInBackground(jobId: number): Promise<void> {
    const controller = scanControllers.get(jobId) ?? new AbortController();
    scanControllers.set(jobId, controller);
    const signal = controller.signal;
    const readStatus = () => retryOnDatabaseDrop(logger, 'Link scan status read', () => db
      .select({ status: linkHealthJobs.status })
      .from(linkHealthJobs)
      .where(eq(linkHealthJobs.id, jobId)));
    try {
      signal.throwIfAborted();
      // Only the catalog read takes the shared heavy-work slot. The sweep
      // itself is network-bound and runs for 20-40 minutes; holding the slot
      // through it made every GitHub sync, export and backup 503 meanwhile.
      // Approved links plus links this system archived, so a recovered link gets restored.
      const resources = await runHeavyWork('link-health', () => retryOnDatabaseDrop(logger, 'Link scan catalog read', () => db
        .select({ id: resourcesTable.id, title: resourcesTable.title, url: resourcesTable.url })
        .from(resourcesTable)
        .where(or(eq(resourcesTable.status, 'approved'), linkHealthArchivedFilter))));
      await (async () => {
      const resourcesToCheck = resources.map(r => ({
        id: r.id,
        title: r.title,
        url: r.url
      }));

      await retryOnDatabaseDrop(logger, 'Link scan total', () => db
        .update(linkHealthJobs)
        .set({ totalLinks: resourcesToCheck.length })
        .where(eq(linkHealthJobs.id, jobId)));

      // R5-008 (run24): persist incremental progress after every batch so
      // /status reflects a moving checkedLinks count during the ~20-minute
      // sweep instead of 0 until the final commit. Throttled to ~1 write/2s.
      let lastProgressWrite = 0;
      const report = await checkResourceLinks(resourcesToCheck, {
        signal,
        timeout: 15000,
        concurrent: 10,
        retryCount: 1,
        onProgress: (checked) => {
          const now = Date.now();
          if (now - lastProgressWrite >= 2000) {
            lastProgressWrite = now;
            db.update(linkHealthJobs)
              .set({ checkedLinks: checked })
              .where(and(eq(linkHealthJobs.id, jobId), eq(linkHealthJobs.status, 'processing')))
              .catch((err: { cause?: { message?: string; code?: string } }) =>
                // A dropped tick is non-fatal: the next one (2 s later) overwrites it.
                // Drizzle's own message is only the "Failed query" wrapper, so report the driver's cause.
                logger.warn('Progress write failed; the next tick overwrites it', {
                  jobId,
                  checked,
                  cause: err.cause?.message ?? 'unknown',
                  code: err.cause?.code,
                }));
          }
        }
      });

      // If the job was cancelled while the sweep ran, don't overwrite that.
      const [current] = await readStatus();
      if (!current || current.status !== 'processing') {
        logger.info(`Job ${jobId} is no longer processing (${current?.status ?? 'gone'}); discarding results`);
        return;
      }

      // Second verification pass (strict dead-link policy, see
      // docs/notes/link-scan-false-positives.md): the pass-1 sweep from
      // this datacenter IP over-flags bot-blocked sites (403/429/timeouts)
      // by ~100x. Re-check every pass-1 failure with a real browser UA and
      // only keep it as a problem link if the strict policy confirms it dead
      // (DNS/refused/404-410/SSL). Everything else is reclassified healthy
      // with the verification verdict recorded in errorMessage.
      const statuses = new Map<LinkCheckResult, LinkHealthCheck['status']>();
      for (const r of report.results) statuses.set(r, mapResultToStatus(r));
      const toVerify = report.results.filter(r => {
        const s = statuses.get(r)!;
        return s === 'broken' || s === 'timeout' || s === 'dns_failure';
      });
      logger.info(`Job ${jobId}: pass 1 flagged ${toVerify.length} link(s); starting browser-UA verification pass`);
      const verdicts = new Map<LinkCheckResult, string>();
      const VERIFY_CONC = 10;
      let verified = 0;
      for (let i = 0; i < toVerify.length; i += VERIFY_CONC) {
        signal.throwIfAborted();
        const batch = toVerify.slice(i, i + VERIFY_CONC);
        await Promise.all(batch.map(async (r) => {
          const v = await browserVerifyLink(r.url, 15000, signal);
          if (v.confirmedDead) {
            // Keep the pass-1 status unless the browser check refined it
            // (e.g. timeout in pass 1, 404 under browser UA -> broken).
            if (typeof v.status === 'number') statuses.set(r, 'broken');
            else if (String(v.status).includes('ENOTFOUND')) statuses.set(r, 'dns_failure');
            else statuses.set(r, 'broken');
          } else {
            // Bot-block / auth wall / transient — alive per policy.
            statuses.set(r, 'healthy');
          }
          verdicts.set(r, v.verdict);
          // A redirect only the browser saw. Not from a refusal: a login wall reached that way must not become a rewrite target.
          if (v.confirmedAlive && v.finalUrl) r.finalUrl = v.finalUrl;
        }));
        verified += batch.length;
        // Reuse checkedLinks-style progress logging (throttled by batch).
        if (verified % 50 < VERIFY_CONC) {
          logger.info(`Job ${jobId}: verification pass ${verified}/${toVerify.length}`);
        }
      }

      // Re-check cancellation after the (potentially minutes-long) pass 2.
      const [afterVerify] = await readStatus();
      if (!afterVerify || afterVerify.status !== 'processing') {
        logger.info(`Job ${jobId} is no longer processing after verification pass; discarding results`);
        return;
      }

      // How many completed scans in a row each address has now failed.
      const previous = await retryOnDatabaseDrop(logger, 'Link scan streak read', async () => {
        const [lastCompleted] = await db
          .select({ id: linkHealthJobs.id })
          .from(linkHealthJobs)
          .where(eq(linkHealthJobs.status, 'completed'))
          .orderBy(desc(linkHealthJobs.id))
          .limit(1);
        return lastCompleted
          ? db
            .select({ resourceId: linkHealthChecks.resourceId, url: linkHealthChecks.url, failures: linkHealthChecks.consecutiveFailures })
            .from(linkHealthChecks)
            .where(and(eq(linkHealthChecks.jobId, lastCompleted.id), ne(linkHealthChecks.status, 'healthy')))
          : [];
      });
      const failedBefore = new Map(previous.map((c) => [`${c.resourceId} ${comparableUrl(c.url)}`, c.failures]));

      const checkRows = report.results.map(result => {
        const status = statuses.get(result)!;
        const verdict = verdicts.get(result);
        return {
          jobId,
          resourceId: result.resourceId || 0,
          url: result.url,
          status,
          httpStatus: result.status,
          responseTime: result.responseTime,
          redirectUrl: result.redirectUrl,
          finalUrl: result.finalUrl,
          errorMessage: verdict
            ? [verdict, result.error].filter(Boolean).join(' | ')
            : (result.suspicionDetail || result.error),
          consecutiveFailures: status === 'healthy' ? 0 : (failedBefore.get(`${result.resourceId ?? 0} ${comparableUrl(result.url)}`) ?? 0) + 1,
          flaggedForReview: status === 'broken' || status === 'dns_failure' || status === 'suspect',
          lastCheckedAt: new Date(),
        };
      });

      // Publish checks and counters atomically. Cancellation and admission use
      // the same lock: cancelled scans can never prune a completed scan. A repeat
      // after a drop is safe: if the first COMMIT landed, the job is no longer processing.
      await retryOnDatabaseDrop(logger, 'Link scan results', () => db.transaction(async tx => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(5116, 7)`);
      const [finalizing] = await tx.select().from(linkHealthJobs).where(eq(linkHealthJobs.id, jobId));
      if (finalizing?.status !== 'processing' || signal.aborted) return;
      // Insert in chunks to stay well under Postgres parameter limits.
      const CHUNK = 500;
      for (let i = 0; i < checkRows.length; i += CHUNK) {
        await tx.insert(linkHealthChecks).values(checkRows.slice(i, i + CHUNK));
      }

      // Counters derive from the post-verification statuses so they always
      // match the persisted rows (R4-044: one dataset).
      const countBy = (s: LinkHealthCheck['status']) => checkRows.filter(r => r.status === s).length;
      const healthyCount = countBy('healthy');
      const suspectCount = countBy('suspect');
      const brokenCount = countBy('broken') + countBy('dns_failure');
      // Overlaps the status counts: a redirecting link is also healthy, suspect or broken.
      const redirectCount = checkRows.filter(r => endsElsewhere(r.url, r.finalUrl)).length;
      const timeoutCount = countBy('timeout');
      await tx
        .update(linkHealthJobs)
        .set({
          checkedLinks: report.totalLinks,
          healthyLinks: healthyCount,
          suspectLinks: suspectCount,
          brokenLinks: brokenCount,
          redirectLinks: redirectCount,
          timeoutLinks: timeoutCount,
          status: 'completed',
          completedAt: new Date(),
        })
        .where(and(eq(linkHealthJobs.id, jobId), eq(linkHealthJobs.status, 'processing')));

      // Keep the last RETAINED_SCANS completed scans: remediation reads
      // consecutive-scan streaks from them. Older per-link rows are pruned.
      const kept = await tx
        .select({ id: linkHealthJobs.id })
        .from(linkHealthJobs)
        .where(eq(linkHealthJobs.status, 'completed'))
        .orderBy(desc(linkHealthJobs.id))
        .limit(RETAINED_SCANS);
      await tx.delete(linkHealthChecks).where(notInArray(linkHealthChecks.jobId, kept.map(k => k.id)));

      logger.info({ jobId }, `Link scan finished: ${healthyCount} healthy, ${suspectCount} suspect, ${brokenCount} broken, ${redirectCount} redirects, ${timeoutCount} timeouts out of ${report.totalLinks} total (verification pass cleared ${toVerify.length - (brokenCount + timeoutCount)} bot-block false positives)`);
      }));
      })();
    } catch (err: any) {
      if (signal.aborted) return;
      await retryOnDatabaseDrop(logger, 'Link scan failure record', () => db
        .update(linkHealthJobs)
        .set({
          status: 'failed',
          errorMessage: err.message,
          completedAt: new Date(),
        })
        .where(and(eq(linkHealthJobs.id, jobId), eq(linkHealthJobs.status, 'processing'))))
        .catch(e => logDatabaseError(logger, 'Failed to mark job failed:', e));
      throw err;
    } finally {
      scanControllers.delete(jobId);
    }
  },

  async cancelJob(jobId: number): Promise<'cancelled' | 'not-found' | 'terminal'> {
    const outcome = await db.transaction(async tx => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(5116, 7)`);
      const [job] = await tx.select().from(linkHealthJobs).where(eq(linkHealthJobs.id, jobId));
      if (!job) return 'not-found' as const;
      if (!['pending', 'processing'].includes(job.status)) return 'terminal' as const;
      await tx.update(linkHealthJobs)
        .set({ status: 'cancelled', errorMessage: 'Cancelled by administrator', completedAt: new Date() })
        .where(eq(linkHealthJobs.id, jobId));
      return 'cancelled' as const;
    });
    if (outcome === 'cancelled') scanControllers.get(jobId)?.abort();
    return outcome;
  }
};
