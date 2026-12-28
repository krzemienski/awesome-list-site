import { sql } from "drizzle-orm";
import type { EnrichmentJob } from "@shared/schema";
import type { EnrichmentAgentState, EnrichmentPhase, EnrichmentProgress, EnrichmentSharedLimit, EnrichmentSpend } from "@shared/enrichmentContract";
import type { CostBasis } from "@shared/researcherContract";
import { db } from "../db";
import { safeReason } from "./enrichmentRecovery";

const RATE_WINDOW_MINUTES = 5;

function spendOf(job: EnrichmentJob): EnrichmentSpend {
  const usage = (job.metadata?.agent ?? {}) as {
    estimatedCostUsd?: string; assumedUsd?: number; costBasis?: CostBasis; totalInputTokens?: number; totalOutputTokens?: number;
  };
  const held = Object.values((job.metadata?.reservations ?? {}) as Record<string, number>).reduce((sum, usd) => sum + usd, 0);
  return {
    usd: Number(usage.estimatedCostUsd ?? 0),
    limitUsd: typeof job.metadata?.budgetUsd === "number" ? job.metadata.budgetUsd : null,
    reservedUsd: held, basis: usage.costBasis ?? "unknown", assumedUsd: usage.assumedUsd ?? 0,
    tokensIn: usage.totalInputTokens ?? 0, tokensOut: usage.totalOutputTokens ?? 0,
  };
}

/**
 * What all runs in this database have spent, and what they hold for requests
 * whose cost is not known yet. Cancelled runs count too: their last requests
 * can still report a cost, and a hold nobody settles may have been spent.
 */
export async function totalEnrichmentSpend(executor: Pick<typeof db, "execute"> = db): Promise<{ spentUsd: number; heldUsd: number }> {
  const { rows } = await executor.execute<{ spentUsd: number; heldUsd: number }>(sql`
    SELECT coalesce(sum((metadata->'agent'->>'estimatedCostUsd')::numeric), 0)::float AS "spentUsd",
      coalesce(sum((SELECT sum(held.value::numeric) FROM jsonb_each_text(metadata->'reservations') AS held)), 0)::float AS "heldUsd"
    FROM enrichment_jobs`);
  return rows[0];
}

/** Kept free under the shared limit: the last requests of a run can each cost one response more than their own limit. */
const SHARED_LIMIT_RESERVE_USD = 0.05;

/**
 * The limit all runs share (ENRICHMENT_TOTAL_LIMIT_USD), and the largest limit
 * a new run may have under it. Null when the setting is absent. A value that is
 * not an amount leaves nothing to spend, so a typing mistake cannot lift the limit.
 */
export function sharedLimit({ spentUsd, heldUsd }: { spentUsd: number; heldUsd: number }): EnrichmentSharedLimit | null {
  const setting = process.env.ENRICHMENT_TOTAL_LIMIT_USD;
  if (setting === undefined) return null;
  const limitUsd = /^\d+(\.\d+)?$/.test(setting.trim()) ? Number(setting) : null;
  if (limitUsd === null) return { limitUsd, leftUsd: 0 };
  // Whole cents, rounded down, because run limits are entered in cents.
  const leftUsd = Math.max(0, Math.floor((limitUsd - spentUsd - heldUsd - SHARED_LIMIT_RESERVE_USD) * 100 + 1e-6) / 100);
  return { limitUsd, leftUsd };
}

export async function enrichmentProgress(job: EnrichmentJob): Promise<EnrichmentProgress> {
  const [counts, perAgent, saves, failures] = await Promise.all([
    db.execute<EnrichmentProgress["queue"] & { recent: number }>(sql`
      SELECT count(*)::int AS total,
        count(*) FILTER (WHERE status = 'pending')::int AS waiting,
        count(*) FILTER (WHERE status = 'pending' AND retry_count > 0)::int AS retrying,
        count(*) FILTER (WHERE status = 'processing')::int AS working,
        count(*) FILTER (WHERE status = 'completed')::int AS saved,
        count(*) FILTER (WHERE status = 'skipped')::int AS skipped,
        count(*) FILTER (WHERE status = 'failed')::int AS failed,
        count(*) FILTER (WHERE status = 'cancelled')::int AS "notReached",
        count(*) FILTER (WHERE status IN ('completed', 'skipped', 'failed')
          AND processed_at > now() - make_interval(mins => ${RATE_WINDOW_MINUTES}))::int AS recent
      FROM enrichment_queue WHERE job_id = ${job.id}`),
    db.execute<{ agent: string; saved: number }>(sql`
      SELECT ai_metadata->>'agent' AS agent, count(*)::int AS saved FROM enrichment_queue
      WHERE job_id = ${job.id} AND status = 'completed' AND ai_metadata->>'agent' IS NOT NULL GROUP BY 1`),
    db.execute<EnrichmentProgress["recentSaves"][number]>(sql`
      SELECT q.resource_id AS "resourceId", r.title, q.ai_metadata->>'agent' AS agent, q.ai_metadata->>'savedAt' AS "savedAt",
        coalesce(q.ai_metadata->'fields', '{}'::jsonb) AS fields
      FROM enrichment_queue q JOIN resources r ON r.id = q.resource_id
      WHERE q.job_id = ${job.id} AND q.status = 'completed' ORDER BY q.processed_at DESC, q.id DESC LIMIT 10`),
    db.execute<EnrichmentProgress["failures"][number]>(sql`
      SELECT q.resource_id AS "resourceId", r.title, q.error_message AS reason, coalesce(q.retry_count, 0) AS tries
      FROM enrichment_queue q JOIN resources r ON r.id = q.resource_id
      WHERE q.job_id = ${job.id} AND q.status = 'failed' ORDER BY q.id LIMIT 200`),
  ]);
  const { recent, ...queueRows } = counts.rows[0];
  const savedBy = new Map(perAgent.rows.map(row => [row.agent, row.saved]));
  const agents = Object.entries((job.metadata?.agents ?? {}) as Record<string, EnrichmentAgentState>)
    .map(([name, state]) => [name, { ...state, saved: savedBy.get(name) ?? 0 }]);
  const active = job.status === "pending" || job.status === "processing";
  // Older runs kept no queue rows; their totals are on the job itself.
  const jobTotal = job.totalResources ?? 0;
  const queue = active || queueRows.total >= jobTotal ? queueRows : (() => {
    const saved = job.successfulResources ?? 0, skipped = job.skippedResources ?? 0, failed = job.failedResources ?? 0;
    return { ...queueRows, total: jobTotal, saved, skipped, failed, notReached: Math.max(0, jobTotal - saved - skipped - failed) };
  })();
  const minutes = Math.min(RATE_WINDOW_MINUTES, Math.max(0.5, (Date.now() - (job.startedAt?.getTime() ?? Date.now())) / 60_000));
  const ratePerMinute = active ? recent / minutes : 0;
  return {
    jobId: job.id, status: job.status, queue, ratePerMinute,
    phase: active ? ((job.metadata?.phase as EnrichmentPhase | undefined) ?? "preparing") : null,
    phases: (job.metadata?.phases ?? {}) as EnrichmentProgress["phases"],
    agents: Object.fromEntries(agents) as EnrichmentProgress["agents"],
    etaSeconds: ratePerMinute > 0 ? Math.round(((queue.waiting + queue.working) / ratePerMinute) * 60) : null,
    spend: spendOf(job),
    recentSaves: saves.rows,
    failures: failures.rows.map(row => ({ ...row, reason: safeReason(row.reason) })),
  };
}
