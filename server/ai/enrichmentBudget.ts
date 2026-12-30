import { sql } from "drizzle-orm";
import { ENRICHMENT_AGENTS, type EnrichmentSharedLimit } from "@shared/enrichmentContract";
import { db } from "../db";
import { defaultEnrichmentModel } from "./agentRuntime";

type Executor = Pick<typeof db, "execute">;
/** Matches Haiku 5.5, with or without a router prefix or date. */
export const haiku55 = /(?:^|\/)claude-haiku-5-5(?:-\d{8})?$/;
const DEFAULT_BATCH_SIZE = 10;

/** The most one request for this many resources can sensibly cost. */
export function requestCap(model: string, items: number): number {
  return haiku55.test(model) ? items * 0.004 + 0.02 : Math.min(2, items * 0.03 + 0.05);
}

/**
 * Kept free under the shared limit. The Agent SDK compares cost with its limit
 * after each response, so every agent can end one response above its hold. One
 * response is estimated at a tenth of a Haiku 5.5 hold and half of any other.
 */
function overshootReserve(model: string, batchSize: number): number {
  return ENRICHMENT_AGENTS * requestCap(model, batchSize) * (haiku55.test(model) ? 0.1 : 0.5);
}

/**
 * What the runs in this database have spent, what they hold for requests whose
 * cost is not known yet, and what is committed: an active run counts at its whole
 * limit. Ended runs keep their holds, because that money may have been spent.
 */
export async function totalEnrichmentSpend(executor: Executor = db): Promise<{ spentUsd: number; heldUsd: number; committedUsd: number }> {
  const { rows } = await executor.execute<{ spentUsd: number; heldUsd: number; committedUsd: number }>(sql`
    SELECT coalesce(sum(spent), 0)::float AS "spentUsd", coalesce(sum(held), 0)::float AS "heldUsd",
      coalesce(sum(CASE WHEN active THEN greatest(spent + held, budget) ELSE spent + held END), 0)::float AS "committedUsd"
    FROM (
      SELECT status IN ('pending', 'processing') AS active, (metadata->>'budgetUsd')::numeric AS budget,
        coalesce((metadata->'agent'->>'estimatedCostUsd')::numeric, 0) AS spent,
        coalesce((SELECT sum(hold.value::numeric) FROM jsonb_each_text(
          CASE WHEN jsonb_typeof(metadata->'reservations') = 'object' THEN metadata->'reservations' ELSE '{}'::jsonb END) AS hold), 0) AS held
      FROM enrichment_jobs
    ) AS runs`);
  return rows[0];
}

/** ENRICHMENT_TOTAL_LIMIT_USD: undefined when absent, null when it is not an amount. */
function limitSetting(): number | null | undefined {
  const setting = process.env.ENRICHMENT_TOTAL_LIMIT_USD;
  if (setting === undefined) return undefined;
  const amount = /^\d+(\.\d+)?$/.test(setting.trim()) ? Number(setting) : NaN;
  return Number.isFinite(amount) ? amount : null;
}

/**
 * The limit all runs share, and the largest limit a new run may have under it.
 * Null when the setting is absent. A value that is not an amount leaves nothing
 * to spend, so a typing mistake cannot lift the limit.
 */
export function sharedLimit(committedUsd: number, model = defaultEnrichmentModel(), batchSize = DEFAULT_BATCH_SIZE): EnrichmentSharedLimit | null {
  const limitUsd = limitSetting();
  if (limitUsd === undefined) return null;
  if (limitUsd === null) return { limitUsd, leftUsd: 0 };
  // Whole cents, rounded down, because run limits are entered in cents.
  const leftUsd = Math.max(0, Math.floor((limitUsd - committedUsd - overshootReserve(model, batchSize)) * 100 + 1e-6) / 100);
  return { limitUsd, leftUsd };
}

/** Refuse a new run whose own limit does not fit in what is left of the shared limit. */
export async function assertWithinSharedLimit(executor: Executor, run: { budgetUsd: number; model?: string | null; batchSize?: number | null }): Promise<void> {
  if (limitSetting() === undefined) return;
  const shared = sharedLimit((await totalEnrichmentSpend(executor)).committedUsd, run.model ?? undefined, run.batchSize ?? undefined);
  if (!shared || run.budgetUsd <= shared.leftUsd) return;
  const message = shared.limitUsd === null
    ? "ENRICHMENT_TOTAL_LIMIT_USD is not a valid amount, so no enrichment run can start. Correct the setting first."
    : `This run could pass the $${shared.limitUsd.toFixed(2)} limit that all enrichment runs share. With this model and batch size, a run can use at most $${shared.leftUsd.toFixed(2)} now.`;
  throw Object.assign(new Error(message), { code: "ENRICHMENT_SHARED_LIMIT", leftUsd: shared.leftUsd });
}

/**
 * Whether a run may continue after a restart: the setting can have been added or
 * lowered since it started. The run is still active, so the total holds it at its
 * whole limit, or at what it really spent when that is more.
 */
export async function mayContinue(executor: Executor, job: { model: string | null; batchSize: number | null }): Promise<boolean> {
  const limitUsd = limitSetting();
  if (limitUsd === undefined) return true;
  if (limitUsd === null) return false;
  const { committedUsd } = await totalEnrichmentSpend(executor);
  const reserve = overshootReserve(job.model ?? defaultEnrichmentModel(), job.batchSize ?? DEFAULT_BATCH_SIZE);
  return committedUsd + reserve <= limitUsd + 1e-6;
}
