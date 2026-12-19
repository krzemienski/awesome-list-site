import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { enrichmentJobs, type EnrichmentJob } from "@shared/schema";
import { db } from "../db";
import { databaseErrorCode, isDatabaseUnavailableError, markDatabaseOperationError } from "../db/errors";
import { createLogger } from "../lib/logger";
import { defaultEnrichmentModel } from "./agentRuntime";

const logger = createLogger("enrichment");
type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];
export const READ_FAILURE = "Resource read failed before AI processing";
export const REVIEW = "AI request started. Check usage and saved work before retrying.";

/** Only for reads and idempotent checkpoints, never for an SDK query. */
export async function retryRead<T>(operation: () => Promise<T>, resourceId?: number): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      markDatabaseOperationError(error);
      const transient = isDatabaseUnavailableError(error);
      logger.warn("Enrichment database operation failed", {
        resourceId, attempt: attempt + 1, transient, code: databaseErrorCode(error) || "unknown",
        cause: error instanceof Error && error.cause instanceof Error ? error.cause.name : "unknown",
      });
      if (!transient || attempt >= 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 500 * 3 ** attempt));
    }
  }
}

export function safeReason(message: string | null) {
  if (!message) return null;
  if (/^Failed query: select .* from "resources" where "resources"."id"/i.test(message)) {
    return "The database could not read a resource. Review unfinished items before resuming.";
  }
  if (/orphaned by server restart/i.test(message)) return "Worker interrupted. Check usage for any in-flight batch.";
  if (/budget/i.test(message)) return "Batch budget reached. Review spend before resuming.";
  if (/turn cap|maximum number of turns/i.test(message)) return "Batch turn limit reached. Review incomplete items.";
  if (message === READ_FAILURE || message === REVIEW) return message;
  if (/model|unavailable|401|403|404/i.test(message)) return "AI request failed. Check model availability, endpoint and credentials.";
  return "Enrichment stopped. Check database and AI service availability, then review unfinished items.";
}

export function recoveryConflict() {
  return Object.assign(new Error("Recovery changed or was already started. Refresh job details."), { code: "RECOVERY_CONFLICT" });
}

/** Legacy workers incremented counters separately and sometimes counted a retry
 * twice. Prefer the terminal queue ledger without rewriting historical jobs. */
export async function reconcileCounts(jobs: EnrichmentJob[]) {
  const ids = jobs.filter(job => !['pending', 'processing'].includes(job.status)).map(job => job.id);
  if (!ids.length) return jobs;
  const result = await db.execute<{
    job_id: number; total: number; saved: number[] | null; failed: number[] | null; skipped: number;
  }>(sql`
    SELECT job_id, count(*)::int AS total,
      array_agg(resource_id ORDER BY id) FILTER (WHERE status='completed') AS saved,
      array_agg(resource_id ORDER BY id) FILTER (WHERE status='failed') AS failed,
      count(*) FILTER (WHERE status='skipped')::int AS skipped
    FROM enrichment_queue WHERE job_id IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)})
    GROUP BY job_id`);
  const counts = new Map(result.rows.map(row => [row.job_id, row]));
  return jobs.map(job => {
    const row = counts.get(job.id);
    // Queue rows cascade on resource deletion; an incomplete ledger cannot
    // disprove a historical success.
    if (row?.total !== job.totalResources) return job;
    const saved = row.saved ?? [];
    const failed = row.failed ?? [];
    return { ...job, processedResources: saved.length + failed.length + row.skipped,
      successfulResources: saved.length, failedResources: failed.length, skippedResources: row.skipped,
      processedResourceIds: saved, failedResourceIds: failed };
  });
}

// A continuation is a new immutable run. Never reopen the original: a delayed
// heartbeat, tool or result from its worker cannot claim the continuation.
export async function recoveryPlan(job: EnrichmentJob, executor: Executor = db) {
  if (!["failed", "turn_stopped", "budget_stopped"].includes(job.status)) return null;
  const [child] = await executor.select({ id: enrichmentJobs.id }).from(enrichmentJobs)
    .where(eq(sql<string>`${enrichmentJobs.metadata}->>'continuedFrom'`, String(job.id))).limit(1);
  if (child) return null;
  // Old queues had no dispatch marker. Only accept the known pre-dispatch
  // resource SELECT failure with a fully accounted series of previous batches.
  const marked = job.metadata?.dispatchTracking === true;
  const legacyRead = /^Failed query: select .* from "resources" where "resources"."id" = \$1\s+params: \d+$/i.test(job.errorMessage ?? "");
  const rows = await executor.execute<{ id: number; resource_id: number; eligible: boolean; attempted: boolean; url: string | null }>(sql`
    SELECT q.id, q.resource_id, r.url,
      (q.status = 'processing' OR q.retry_count > 0 OR q.error_message = ${REVIEW}) AS attempted,
      (r.status = 'approved' AND coalesce(r.metadata->>'manuallyEnriched','false') = 'false'
        AND (${job.filter} = 'all' OR coalesce(jsonb_typeof(r.metadata->'tags') <> 'array' OR r.metadata->'tags' = '[]'::jsonb, true))
        AND coalesce(r.metadata->>'aiEnrichedAt','') < ${job.createdAt?.toISOString() ?? ''}
        AND q.ai_metadata IS NULL AND q.retry_count = 0
        AND (q.status IN ('cancelled','pending') OR (q.status='failed' AND q.error_message=${READ_FAILURE}))
        AND NOT EXISTS (SELECT 1 FROM enrichment_queue saved WHERE saved.resource_id=q.resource_id
          AND saved.id >= q.id AND (saved.status IN ('completed','processing') OR saved.retry_count > 0))
        AND NOT EXISTS (SELECT 1 FROM resource_audit_log a WHERE a.resource_id=q.resource_id
          AND a.action='ai_enriched' AND a.created_at >= ${job.createdAt?.toISOString()}::timestamp)
      ) AS eligible
    FROM enrichment_queue q LEFT JOIN resources r ON r.id=q.resource_id
    WHERE q.job_id=${job.id} AND q.status NOT IN ('completed','skipped') ORDER BY q.id`);
  const agent = job.metadata?.agent as { batches?: number } | undefined;
  const trusted = marked || (legacyRead && job.processedResources === job.successfulResources
    && Number(agent?.batches) * (job.batchSize ?? 10) === job.successfulResources);
  const ids = new Set<number>();
  for (const row of rows.rows) {
    if (!trusted || !row.eligible || row.attempted || !row.url) continue;
    try {
      if (["https:", "http:"].includes(new URL(row.url).protocol)) ids.add(row.resource_id);
    } catch { /* malformed URLs are not recoverable */ }
  }
  const model = job.model ?? defaultEnrichmentModel();
  const resourceIds = [...ids];
  const fingerprint = createHash("sha256").update(JSON.stringify([job.id, model, resourceIds])).digest("hex");
  return {
    resourceIds,
    preview: { eligible: ids.size, excluded: rows.rows.length - ids.size, model, fingerprint,
      review: rows.rows.filter(row => !trusted || row.attempted).length },
  };
}
