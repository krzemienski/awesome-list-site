/**
 * ============================================================================
 * ENRICHMENT REPOSITORY - Enrichment Data Access Layer
 * ============================================================================
 *
 * This module provides the data access layer for enrichment operations.
 * It encapsulates all database queries related to AI-powered resource enrichment.
 *
 * KEY OPERATIONS:
 * - Job Management: Create, retrieve, update, and cancel enrichment jobs
 * - Queue Management: Create and retrieve enrichment queue items
 * - Status Tracking: Update job and queue item status (pending/processing/completed/failed)
 *
 * DESIGN NOTES:
 * - Jobs represent bulk enrichment operations (e.g., "enrich all resources")
 * - Queue items are individual resources within a job awaiting enrichment
 * - Supports batch processing with configurable limits
 * - Uses AI to extract metadata, tags, and improve descriptions
 * ============================================================================
 */

import {
  enrichmentJobs,
  enrichmentQueue,
  type EnrichmentJob,
  type InsertEnrichmentJob,
  type EnrichmentQueueItem,
  type InsertEnrichmentQueue,
} from "@shared/schema";
import { db } from "../db";
import { eq, and, desc, asc, inArray, sql } from "drizzle-orm";
import { livenessUnchangedSince, ORPHANED_BY_RESTART_MESSAGE, WORKER_ID, type LivenessRow } from "../ai/jobLiveness";
import { sharedLimit, totalEnrichmentSpend } from "../ai/enrichmentProgress";
import { recoveryConflict, recoveryPlan } from "../ai/enrichmentRecovery";

/** Times one resource is attempted in a run before it is reported as failed. */
export const MAX_ITEM_TRIES = 3;

type DbOrTx = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Queue-item status for resources a job never got to (job ended first). */
export const QUEUE_ITEM_CANCELLED_STATUS = 'cancelled';

/**
 * Close out a job's unfinished queue items once the job reaches a terminal
 * state (cancelled, failed, budget stop, orphaned). Without this the rows of
 * an ended job stay 'pending' forever and read as work still queued. Job
 * counters are deliberately untouched: these resources were never processed,
 * so they must not inflate processed/skipped totals.
 */
export async function closeOutEnrichmentQueue(executor: DbOrTx, jobId: number, reason: string): Promise<number> {
  const rows = await executor
    .update(enrichmentQueue)
    .set({
      status: QUEUE_ITEM_CANCELLED_STATUS,
      errorMessage: reason,
      processedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(enrichmentQueue.jobId, jobId), inArray(enrichmentQueue.status, ['pending', 'processing'])))
    .returning({ id: enrichmentQueue.id });
  return rows.length;
}

/**
 * Repository class for enrichment-related database operations
 */
/** The 409 admission refusal the start route maps by its `code`. */
function enrichmentJobActiveError(id: number, status: string): Error & { code: string } {
  return Object.assign(
    new Error(`Enrichment run #${id} is already ${status}. Wait for it to finish or cancel it before starting a new one.`),
    { code: "ENRICHMENT_JOB_ACTIVE" },
  );
}

/** Refuse a run whose own limit does not fit in what is left of the limit all runs share. */
async function assertWithinSharedLimit(tx: DbOrTx, budgetUsd: number): Promise<void> {
  const shared = sharedLimit(await totalEnrichmentSpend(tx));
  if (!shared || budgetUsd <= shared.leftUsd) return;
  const message = shared.limitUsd === null
    ? "ENRICHMENT_TOTAL_LIMIT_USD is not a valid amount, so no enrichment run can start. Correct the setting first."
    : `This run could pass the $${shared.limitUsd.toFixed(2)} limit that all enrichment runs share. The most a run can use now is $${shared.leftUsd.toFixed(2)}.`;
  throw Object.assign(new Error(message), { code: "ENRICHMENT_SHARED_LIMIT", leftUsd: shared.leftUsd });
}

export class EnrichmentRepository {
  /**
   * Create a new enrichment job
   * @param data - Job data (job type, configuration, filters)
   * @returns The created job with ID
   */
  async createEnrichmentJob(data: InsertEnrichmentJob): Promise<EnrichmentJob> {
    const [job] = await db
      .insert(enrichmentJobs)
      .values(data)
      .returning();
    return job;
  }

  /**
   * Admit at most ONE active run and create it whole: job row, credentials and
   * queue commit together, so a failure can never leave a half-filled run.
   * Concurrent starts serialize on a transaction-scoped advisory lock. An
   * active run always blocks a new one, even when its worker died in a restart:
   * a live server takes that run over and continues it.
   */
  async createEnrichmentJobExclusive(
    data: Partial<typeof enrichmentJobs.$inferInsert>,
    budgetUsd: number,
    work: { resourceIds: number[] } | { resume: { id: number; fingerprint: string } },
  ): Promise<EnrichmentJob> {
    return await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('enrichment_job_admission'))`);
      const [active] = await tx.select({ id: enrichmentJobs.id, status: enrichmentJobs.status }).from(enrichmentJobs)
        .where(inArray(enrichmentJobs.status, ["pending", "processing"])).limit(1);
      if (active) throw enrichmentJobActiveError(active.id, active.status);
      await assertWithinSharedLimit(tx, budgetUsd);

      let source: EnrichmentJob | undefined;
      let resourceIds: number[];
      if ("resume" in work) {
        [source] = await tx.select().from(enrichmentJobs).where(eq(enrichmentJobs.id, work.resume.id)).for('update');
        const plan = source && await recoveryPlan(source, tx);
        if (!plan?.resourceIds.length || plan.preview.fingerprint !== work.resume.fingerprint) throw recoveryConflict();
        resourceIds = plan.resourceIds;
        data = { ...data, filter: source.filter, batchSize: source.batchSize, model: plan.preview.model, baseUrl: source.baseUrl,
          authTokenEncrypted: source.authTokenEncrypted, authTokenLast4: source.authTokenLast4 };
      } else {
        resourceIds = work.resourceIds;
      }
      const [job] = await tx
        .insert(enrichmentJobs)
        .values({ ...data, workerId: WORKER_ID, heartbeatAt: new Date(),
          metadata: { continuedFrom: source?.id, budgetUsd },
          totalResources: resourceIds.length })
        .returning();
      for (let i = 0; i < resourceIds.length; i += 500) {
        await tx.insert(enrichmentQueue).values(resourceIds.slice(i, i + 500).map(resourceId => ({ jobId: job.id, resourceId })));
      }
      return job;
    });
  }

  /** Runs that should have a live worker, for the takeover check. */
  async listActiveJobs(): Promise<EnrichmentJob[]> {
    return db.select().from(enrichmentJobs).where(inArray(enrichmentJobs.status, ['pending', 'processing']));
  }

  /**
   * Take over a run whose worker is gone. Only one server can win: the update
   * matches the exact owner and heartbeat the orphan verdict was based on.
   * Requests that were in flight are counted as spent at their full reserved
   * amount, and their resources go back in the queue without losing a try.
   * Returns the run to continue, or null when it was not (or cannot be) taken.
   */
  async takeOverJob(orphan: EnrichmentJob & LivenessRow): Promise<EnrichmentJob | null> {
    return db.transaction(async tx => {
      const owned = and(eq(enrichmentJobs.id, orphan.id), inArray(enrichmentJobs.status, ['pending', 'processing']),
        livenessUnchangedSince(enrichmentJobs, orphan));
      // Runs from before spending limits were recorded have nothing safe to continue with.
      if (typeof orphan.metadata?.budgetUsd !== 'number') {
        const [closed] = await tx.update(enrichmentJobs)
          .set({ status: 'failed', errorMessage: ORPHANED_BY_RESTART_MESSAGE, completedAt: new Date(), updatedAt: new Date() })
          .where(owned).returning({ id: enrichmentJobs.id });
        if (closed) await closeOutEnrichmentQueue(tx, orphan.id, 'Not processed: the server restarted');
        return null;
      }
      const [job] = await tx.update(enrichmentJobs)
        .set({ workerId: WORKER_ID, heartbeatAt: new Date(), updatedAt: new Date() })
        .where(owned).returning();
      if (!job) return null;
      await tx.update(enrichmentQueue).set({
        status: 'pending', updatedAt: new Date(),
        retryCount: sql`greatest(coalesce(${enrichmentQueue.retryCount}, 0) - 1, 0)`,
      }).where(and(eq(enrichmentQueue.jobId, job.id), eq(enrichmentQueue.status, 'processing')));
      return job;
    });
  }

  /**
   * Refresh the owning worker's heartbeat while the job is active. Returns the
   * row's current status (null when the row is gone) so the worker notices a
   * cancel issued on another instance or a reclaim.
   */
  async heartbeatEnrichmentJob(id: number): Promise<string | null> {
    const [beat] = await db
      .update(enrichmentJobs)
      .set({ heartbeatAt: new Date() })
      .where(and(eq(enrichmentJobs.id, id), eq(enrichmentJobs.workerId, WORKER_ID), inArray(enrichmentJobs.status, ['pending', 'processing'])))
      .returning({ status: enrichmentJobs.status });
    if (beat) return beat.status;
    return null;
  }

  /** Mark a terminal job's remaining (never-processed) queue items cancelled. */
  async closeOutQueue(jobId: number, reason: string): Promise<number> {
    return closeOutEnrichmentQueue(db, jobId, reason);
  }

  /**
   * Get an enrichment job by ID
   * @param id - Job ID
   * @returns Enrichment job or undefined if not found
   */
  async getEnrichmentJob(id: number): Promise<EnrichmentJob | undefined> {
    const [job] = await db
      .select()
      .from(enrichmentJobs)
      .where(eq(enrichmentJobs.id, id));
    return job;
  }

  /**
   * List enrichment jobs
   * @param limit - Maximum number of jobs to return (default: 50)
   * @returns Array of enrichment jobs ordered by creation time (newest first)
   */
  async listEnrichmentJobs(limit: number = 50): Promise<EnrichmentJob[]> {
    const jobs = await db
      .select()
      .from(enrichmentJobs)
      .orderBy(desc(enrichmentJobs.createdAt))
      .limit(limit);
    return jobs;
  }

  /**
   * Update an enrichment job
   * @param id - Job ID
   * @param data - Partial job data to update (status, progress, etc.)
   * @returns Updated job object
   */
  async updateEnrichmentJob(id: number, data: Partial<EnrichmentJob>): Promise<EnrichmentJob> {
    const [job] = await db
      .update(enrichmentJobs)
      .set({
        ...data,
        ...(data.status ? { status: sql`case when ${enrichmentJobs.status} = 'cancelled' then 'cancelled' else ${data.status} end` } : {}),
        ...(data.completedAt ? { completedAt: sql`case when ${enrichmentJobs.status} = 'cancelled' then ${enrichmentJobs.completedAt} else ${data.completedAt.toISOString()}::timestamp end` } : {}),
        updatedAt: new Date()
      })
      .where(eq(enrichmentJobs.id, id))
      .returning();
    return job;
  }

  /**
   * Worker status write that lands only while the row is still pending or
   * processing. A run reclaimed as orphaned (or cancelled from another
   * instance) has a terminal verdict already; a late worker write must not
   * resurrect it as 'processing' or overwrite it with 'completed'. Returns
   * the updated row, or undefined when the write did not land.
   */
  async updateEnrichmentJobIfActive(id: number, data: Partial<EnrichmentJob>): Promise<EnrichmentJob | undefined> {
    return db.transaction(async tx => {
      const [job] = await tx
        .update(enrichmentJobs)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(enrichmentJobs.id, id), eq(enrichmentJobs.workerId, WORKER_ID), inArray(enrichmentJobs.status, ['pending', 'processing'])))
        .returning();
      if (job && data.completedAt) await closeOutEnrichmentQueue(tx, id, "Not processed: the run ended first");
      return job;
    });
  }

  /**
   * Merge progress and spend into the run's metadata. Written by the owning
   * worker even after a cancel, so money already spent is never lost. Returns
   * the run's status, or null when another server owns it now.
   */
  async mergeJobMetadata(id: number, patch: Record<string, unknown>): Promise<string | null> {
    const [row] = await db.update(enrichmentJobs).set({
      metadata: sql`coalesce(${enrichmentJobs.metadata}, '{}'::jsonb) || ${JSON.stringify(patch)}::jsonb`,
      updatedAt: new Date(),
    }).where(and(eq(enrichmentJobs.id, id), eq(enrichmentJobs.workerId, WORKER_ID))).returning({ status: enrichmentJobs.status });
    return row?.status ?? null;
  }

  /**
   * Cancel an enrichment job
   * @param id - Job ID to cancel
   */
  async cancelEnrichmentJob(id: number): Promise<void> {
    // Job + its unprocessed queue items flip together, so a cancelled job can
    // never be left with rows that still read as queued work.
    const changed = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(enrichmentJobs)
        .set({
          status: 'cancelled',
          completedAt: new Date(),
          updatedAt: new Date()
        })
        .where(and(eq(enrichmentJobs.id, id), inArray(enrichmentJobs.status, ['pending', 'processing'])))
        .returning({ id: enrichmentJobs.id });
      if (row) await closeOutEnrichmentQueue(tx, id, 'Not processed: the job was cancelled');
      return row;
    });
    if (!changed) {
      const job = await this.getEnrichmentJob(id);
      if (!job) throw Object.assign(new Error('Job not found'), { name: 'JobNotFoundError' });
      if (job.status !== 'cancelled') throw Object.assign(new Error('Only active jobs can be cancelled'), { name: 'JobConflictError' });
    }
  }

  /**
   * Create an enrichment queue item
   * @param data - Queue item data (job ID, resource ID, status)
   * @returns The created queue item with ID
   */
  async createEnrichmentQueueItem(data: InsertEnrichmentQueue): Promise<EnrichmentQueueItem> {
    const [item] = await db
      .insert(enrichmentQueue)
      .values(data)
      .returning();
    return item;
  }

  /**
   * Get all enrichment queue items for a specific job
   * @param jobId - Job ID
   * @returns Array of queue items ordered by ID
   */
  async getEnrichmentQueueItemsByJob(jobId: number): Promise<EnrichmentQueueItem[]> {
    const items = await db
      .select()
      .from(enrichmentQueue)
      .where(eq(enrichmentQueue.jobId, jobId))
      .orderBy(asc(enrichmentQueue.id));
    return items;
  }

  /**
   * Get pending enrichment queue items for a job
   * @param jobId - Job ID
   * @param limit - Maximum number of items to return (default: 10)
   * @returns Array of pending queue items ordered by ID
   */
  async getPendingEnrichmentQueueItems(jobId: number, limit: number = 10): Promise<EnrichmentQueueItem[]> {
    const items = await db
      .select()
      .from(enrichmentQueue)
      .where(
        and(
          eq(enrichmentQueue.jobId, jobId),
          eq(enrichmentQueue.status, 'pending')
        )
      )
      .orderBy(asc(enrichmentQueue.id))
      .limit(limit);
    return items;
  }

  /**
   * Hand the next resources to one agent. Untried resources come first, so one
   * that keeps failing cannot hold up the rest. The job lock refuses the claim
   * once the run was cancelled or taken over.
   */
  async claimNext(jobId: number, limit: number, agent: string): Promise<EnrichmentQueueItem[]> {
    return db.transaction(async tx => {
      await lockOwnedJob(tx, jobId);
      // A connection can drop after COMMIT but before receiving the IDs.
      // Recover that exact claim before consuming another attempt.
      const owned = await tx.select().from(enrichmentQueue).where(and(
        eq(enrichmentQueue.jobId, jobId), eq(enrichmentQueue.status, "processing"),
        eq(sql<string>`${enrichmentQueue.aiMetadata}->>'agent'`, agent),
      ));
      if (owned.length) return owned;
      const next = await tx.select({ id: enrichmentQueue.id }).from(enrichmentQueue)
        .where(and(eq(enrichmentQueue.jobId, jobId), eq(enrichmentQueue.status, 'pending')))
        .orderBy(asc(enrichmentQueue.retryCount), asc(enrichmentQueue.id)).limit(limit).for('update', { skipLocked: true });
      if (!next.length) return [];
      return tx.update(enrichmentQueue)
        .set({ status: 'processing', aiMetadata: { agent }, retryCount: sql`coalesce(${enrichmentQueue.retryCount}, 0) + 1`, updatedAt: new Date() })
        .where(inArray(enrichmentQueue.id, next.map(row => row.id))).returning();
    });
  }

  /** Put unsaved resources back in the queue, or report them as failed after the last try. */
  async returnToQueue(jobId: number, ids: number[], reason: string, agent: string): Promise<void> {
    if (!ids.length) return;
    await db.transaction(async tx => {
      await lockOwnedJob(tx, jobId);
      const rows = await tx.update(enrichmentQueue).set({
        status: sql`CASE WHEN ${enrichmentQueue.retryCount} >= ${MAX_ITEM_TRIES} THEN 'failed' ELSE 'pending' END`,
        processedAt: sql`CASE WHEN ${enrichmentQueue.retryCount} >= ${MAX_ITEM_TRIES} THEN now() END`,
        errorMessage: reason, updatedAt: new Date(),
      }).where(and(eq(enrichmentQueue.jobId, jobId), inArray(enrichmentQueue.id, ids), eq(enrichmentQueue.status, 'processing'),
        eq(sql<string>`${enrichmentQueue.aiMetadata}->>'agent'`, agent)))
        .returning({ status: enrichmentQueue.status });
      await countSettled(tx, jobId, 'failed', rows.filter(row => row.status === 'failed').length);
    });
  }

  /** Settle a claimed resource that needs no AI work. */
  async skipItem(jobId: number, id: number, reason: string): Promise<void> {
    await db.transaction(async tx => {
      await lockOwnedJob(tx, jobId);
      const rows = await tx.update(enrichmentQueue)
        .set({ status: 'skipped', errorMessage: reason, processedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(enrichmentQueue.jobId, jobId), eq(enrichmentQueue.id, id), eq(enrichmentQueue.status, 'processing')))
        .returning({ id: enrichmentQueue.id });
      await countSettled(tx, jobId, 'skipped', rows.length);
    });
  }

  /**
   * Update an enrichment queue item
   * @param id - Queue item ID
   * @param data - Partial queue item data to update (status, error, enriched data, etc.)
   * @returns Updated queue item object
   */
  async updateEnrichmentQueueItem(id: number, data: Partial<EnrichmentQueueItem>): Promise<EnrichmentQueueItem> {
    const [item] = await db
      .update(enrichmentQueue)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(enrichmentQueue.id, id))
      .returning();
    return item;
  }
}

export async function lockOwnedJob(tx: DbOrTx, jobId: number) {
  const [owned] = await tx.select({ id: enrichmentJobs.id }).from(enrichmentJobs)
    .where(and(eq(enrichmentJobs.id, jobId), eq(enrichmentJobs.status, 'processing'),
      eq(enrichmentJobs.workerId, WORKER_ID))).for('update');
  if (!owned) throw recoveryConflict();
}

/** Advance the run's counters in SQL: several agents settle resources at the same time. */
export async function countSettled(tx: DbOrTx, jobId: number, outcome: 'successful' | 'failed' | 'skipped', count: number) {
  if (!count) return;
  const column = `${outcome}Resources` as const;
  await tx.update(enrichmentJobs).set({
    processedResources: sql`coalesce(${enrichmentJobs.processedResources}, 0) + ${count}`,
    [column]: sql`coalesce(${enrichmentJobs[column]}, 0) + ${count}`,
  }).where(eq(enrichmentJobs.id, jobId));
}
