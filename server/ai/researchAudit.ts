import { and, eq, sql } from "drizzle-orm";
import { researchJobs, resourceAuditLog } from "@shared/schema";
import { db } from "../db";

/**
 * Writes the audit entry that closes a research run, however it ended. Only the
 * first caller writes: a reclaimed or cancelled run has more than one.
 */
export async function recordResearchFinished(jobId: number): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('research_finished'), ${jobId})`);
    const [written] = await tx.select({ id: resourceAuditLog.id }).from(resourceAuditLog)
      .where(and(eq(resourceAuditLog.action, 'research_finished'), sql`${resourceAuditLog.changes}->>'jobId' = ${String(jobId)}`))
      .limit(1);
    if (written) return;

    const [finished] = await tx.select({
      status: researchJobs.status,
      model: researchJobs.model,
      turnsUsed: researchJobs.turnsUsed,
      estimatedCostUsd: researchJobs.estimatedCostUsd,
      totalDiscoveries: researchJobs.totalDiscoveries,
      startedBy: researchJobs.startedBy,
      startedAt: researchJobs.startedAt,
      completedAt: researchJobs.completedAt,
    }).from(researchJobs).where(eq(researchJobs.id, jobId));

    // Mirror every terminal state, including clean successful completion, so
    // the run's cost and outcome are reviewable next to its launch entry.
    await tx.insert(resourceAuditLog).values({
      action: 'research_finished',
      performedBy: finished?.startedBy ?? null,
      changes: {
        jobId,
        model: finished?.model ?? null,
        status: finished?.status ?? null,
        turnsUsed: finished?.turnsUsed ?? null,
        estimatedCostUsd: finished?.estimatedCostUsd ?? null,
        totalDiscoveries: finished?.totalDiscoveries ?? null,
        startedAt: finished?.startedAt ?? null,
        completedAt: finished?.completedAt ?? null,
        durationMs: finished?.startedAt && finished?.completedAt
          ? new Date(finished.completedAt).getTime() - new Date(finished.startedAt).getTime()
          : null,
      },
      notes: `Research run #${jobId} finished (${finished?.status ?? 'unknown'})`,
    });
  });
}
