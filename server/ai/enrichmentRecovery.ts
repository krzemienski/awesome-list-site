import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { ENRICHMENT_AGENTS } from "@shared/enrichmentContract";
import { enrichmentJobs, type EnrichmentJob } from "@shared/schema";
import { db } from "../db";
import { databaseErrorCode, isDatabaseUnavailableError, markDatabaseOperationError } from "../db/errors";
import { createLogger } from "../lib/logger";
import { defaultEnrichmentModel } from "./agentRuntime";
import { currentHaikuResult } from "./enrichmentCoverage";

const logger = createLogger("enrichment");
type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** A run stops after this many batches in a row that saved nothing. */
export const MAX_BATCHES_WITHOUT_SAVES = 2 * ENRICHMENT_AGENTS;

/** Everything a run can end or retry with, in the words the admin sees. */
export const REASONS = {
  budget: "The run reached its spending limit. Resume with a new limit to finish the rest.",
  sharedLimit: "The server restarted, and this run no longer fits in the limit all runs share. Check ENRICHMENT_TOTAL_LIMIT_USD, then resume with a lower limit.",
  noSaves: `The AI service saved nothing in ${MAX_BATCHES_WITHOUT_SAVES} batches in a row, so the run stopped. Check the AI service, then resume.`,
  notSubmitted: "The agent finished without submitting this resource.",
  noAnswer: "The AI service did not complete the request.",
  changed: "The resource was edited while it was being enriched.",
  rejected: "The agent's answer was incomplete.",
  notSaved: "The database did not confirm the save.",
  page: "The page did not load.",
  read: "The database could not read this resource.",
} as const;
const knownReasons = new Set<string>(Object.values(REASONS));
export const failedItemsMessage = (count: number) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? "resource" : "resources"} failed after three tries.`;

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
  if (knownReasons.has(message) || message.startsWith("The AI service saved nothing in ") || /^[\d,]+ resources? failed after three tries\.$/.test(message) || message.startsWith("Not processed: ")) return message;
  if (/^Failed query: select .* from "resources" where "resources"."id"/i.test(message)) {
    return "The database could not read a resource. Review unfinished items before resuming.";
  }
  if (/orphaned by server restart/i.test(message)) return "Worker interrupted. Check usage for any in-flight batch.";
  if (/budget/i.test(message)) return "Batch budget reached. Review spend before resuming.";
  if (/turn cap|maximum number of turns/i.test(message)) return "Batch turn limit reached. Review incomplete items.";
  if (/^(Resource read failed before AI|AI request started\.|Already enriched$|No longer eligible$)/.test(message)) return message;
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
    job_id: number; total: number; saved: number; failed: number; skipped: number;
  }>(sql`
    SELECT job_id, count(*)::int AS total,
      count(*) FILTER (WHERE status='completed')::int AS saved,
      count(*) FILTER (WHERE status='failed')::int AS failed,
      count(*) FILTER (WHERE status='skipped')::int AS skipped
    FROM enrichment_queue WHERE job_id IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)})
    GROUP BY job_id`);
  const counts = new Map(result.rows.map(row => [row.job_id, row]));
  return jobs.map(job => {
    const row = counts.get(job.id);
    // Queue rows cascade on resource deletion; an incomplete ledger cannot
    // disprove a historical success.
    if (row?.total !== job.totalResources) return job;
    return { ...job, processedResources: row.saved + row.failed + row.skipped,
      successfulResources: row.saved, failedResources: row.failed, skippedResources: row.skipped };
  });
}

const RESUMABLE = ["failed", "turn_stopped", "budget_stopped", "cancelled"];

/**
 * What a new run can pick up from an ended one: every resource that run did not
 * save, that is still approved and that nothing has enriched since. The ended
 * run is never reopened, so a late write from its worker cannot claim the new one.
 */
export async function recoveryPlan(job: EnrichmentJob, executor: Executor = db) {
  if (!RESUMABLE.includes(job.status) && !(job.status === "completed" && job.failedResources)) return null;
  const [child] = await executor.select({ id: enrichmentJobs.id }).from(enrichmentJobs)
    .where(eq(sql<string>`${enrichmentJobs.metadata}->>'continuedFrom'`, String(job.id))).limit(1);
  if (child) return null;
  const since = job.createdAt?.toISOString() ?? "";
  const { rows } = await executor.execute<{ resource_id: number; eligible: boolean | null }>(sql`
    SELECT DISTINCT q.resource_id,
      (r.status = 'approved' AND coalesce(r.metadata->>'manuallyEnriched','false') = 'false'
        AND (${job.filter ?? 'all'} <> 'unenriched' OR NOT ${currentHaikuResult})
        AND NOT EXISTS (SELECT 1 FROM resource_audit_log a WHERE a.resource_id = q.resource_id
          AND a.action = 'ai_enriched' AND a.created_at >= ${since}::timestamp)
      ) AS eligible
    FROM enrichment_queue q LEFT JOIN resources r ON r.id = q.resource_id
    WHERE q.job_id = ${job.id} AND q.status NOT IN ('completed','skipped') ORDER BY q.resource_id`);
  const resourceIds = rows.filter(row => row.eligible).map(row => row.resource_id);
  const model = job.model ?? defaultEnrichmentModel();
  const fingerprint = createHash("sha256").update(JSON.stringify([job.id, model, resourceIds])).digest("hex");
  return {
    resourceIds,
    preview: { eligible: resourceIds.length, excluded: rows.length - resourceIds.length, model, fingerprint },
  };
}
