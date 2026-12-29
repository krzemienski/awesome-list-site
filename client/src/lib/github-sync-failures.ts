import { formatAdminDate } from "@/lib/utils";

export interface SyncJobOutcome {
  status: string;
  errorMessage?: string | null;
  createdAt: string;
  processedAt?: string | null;
}

export type SyncFailureCause = "interrupted" | "unrecorded" | "error";

const jobTime = (job: SyncJobOutcome) => new Date(job.processedAt ?? job.createdAt).getTime();

export function syncFailureCause(job: SyncJobOutcome): SyncFailureCause {
  if (!job.errorMessage) return "unrecorded";
  // The restart sweep writes this message (server/ai/jobLiveness.ts).
  return job.errorMessage.startsWith("Orphaned by server restart") ? "interrupted" : "error";
}

/**
 * A sync that completed after a failure proves the integration works again, so
 * only failures newer than the last success need action. Older ones are history.
 */
export function splitSyncFailures<T extends SyncJobOutcome>(jobs: T[]) {
  const failed = jobs.filter((job) => job.status === "failed").sort((a, b) => jobTime(b) - jobTime(a));
  const lastSuccess = jobs.filter((job) => job.status === "completed").sort((a, b) => jobTime(b) - jobTime(a))[0];
  const needsAction = failed.filter((job) => !lastSuccess || jobTime(job) > jobTime(lastSuccess));
  return { needsAction, earlier: failed.slice(needsAction.length), lastSuccess };
}

export function describeEarlierFailures(earlier: SyncJobOutcome[], lastSuccess?: SyncJobOutcome): string {
  const count = (cause: SyncFailureCause) => earlier.filter((job) => syncFailureCause(job) === cause).length;
  const parts = [
    [count("interrupted"), "interrupted by a server restart"],
    [count("unrecorded"), "with no reason recorded"],
    [count("error"), "stopped by an error"],
  ].filter(([n]) => n).map(([n, label]) => `${n} ${label}`);
  const since = lastSuccess ? ` before the last completed sync job (${formatAdminDate(lastSuccess.processedAt ?? lastSuccess.createdAt)})` : "";
  return `${earlier.length} earlier job${earlier.length === 1 ? "" : "s"} failed${since}: ${parts.join(", ")}. They need no action.`;
}
