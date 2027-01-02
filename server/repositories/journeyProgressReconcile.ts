import { eq } from 'drizzle-orm';
import { journeySteps, userJourneyProgress, type JourneyStep } from '@shared/schema';
import { areAllLogicalJourneyStepsComplete } from '@shared/journeyProgress';
import type { db } from '../db';

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function listStepRows(tx: DbTransaction, journeyId: number): Promise<JourneyStep[]> {
  return tx.select().from(journeySteps).where(eq(journeySteps.journeyId, journeyId));
}

/**
 * `completedAt` means every step a member must finish is finished, so each
 * structural change re-reads it for everyone on the journey: a member who had
 * finished is no longer complete after a required step is added. The first
 * completion date is kept while the journey stays complete. The caller holds
 * the journey's lock in `tx`.
 */
export async function reconcileJourneyProgress(
  tx: DbTransaction,
  journeyId: number,
  steps: JourneyStep[],
  removed: ReadonlySet<number> = new Set(),
): Promise<void> {
  const progressRows = await tx.select().from(userJourneyProgress)
    .where(eq(userJourneyProgress.journeyId, journeyId)).for('update');
  for (const progress of progressRows) {
    const completedSteps = (progress.completedSteps ?? []).map(Number).filter(id => !removed.has(id));
    await tx.update(userJourneyProgress).set({
      completedSteps,
      completedAt: areAllLogicalJourneyStepsComplete(steps, new Set(completedSteps)) ? progress.completedAt ?? new Date() : null,
      currentStepId: progress.currentStepId != null && removed.has(progress.currentStepId) ? null : progress.currentStepId,
    }).where(eq(userJourneyProgress.id, progress.id));
  }
}
