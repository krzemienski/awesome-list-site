import type { EnrichmentJob } from "@shared/schema";
import type { EnrichmentField, EnrichmentSharedLimit } from "@shared/enrichmentContract";

export const JOBS_KEY = "/api/enrichment/jobs";
/** The most runs the server lists at once. */
export const JOBS_LISTED = 100;
export const COVERAGE_KEY = "/api/admin/enrichment/coverage";

export interface JobsResponse { jobs: EnrichmentJob[]; totalSpentUsd: number; totalHeldUsd: number; sharedLimit: EnrichmentSharedLimit | null }
export interface JobResponse {
  job: EnrichmentJob;
  recovery: { eligible: number; excluded: number; model: string; fingerprint: string } | null;
}
export interface Coverage { approvedTotal: number; complete: number; remaining: number }

export const isActive = (status: string) => status === "pending" || status === "processing";
export const count = (n: number) => n.toLocaleString("en-US");
export const resources = (n: number) => `${count(n)} ${n === 1 ? "resource" : "resources"}`;
/** A stored zero that no service reported means nobody knows. */
export const isCostUnknown = (amount: number | undefined, basis: string | null | undefined) => !amount && basis !== "reported";
export const usd = (n: number) => `$${n.toFixed(n < 1 ? 4 : 2)}`;

/** Room for retries and for requests a restart interrupts (those count at their full hold), up to $8 for the whole catalog or what the shared limit leaves. */
export const suggestedLimit = (n: number, shared: EnrichmentSharedLimit | null | undefined) =>
  Math.min(8, Math.max(0.5, Math.ceil(n * 0.2) / 100), Math.max(0.01, shared?.leftUsd ?? 8)).toFixed(2);
export const sharedLimitText = ({ limitUsd, leftUsd }: EnrichmentSharedLimit) => limitUsd === null
  ? "The limit all runs share is not a valid amount, so no run can start. Correct ENRICHMENT_TOTAL_LIMIT_USD first."
  : `All runs share a limit of $${limitUsd.toFixed(2)}. A run with the default model and batch size can use at most $${leftUsd.toFixed(2)} now.`;
/** Why the shared limit leaves no run at all, whatever its model or batch size. */
export const sharedLimitUsedUp = ({ sharedLimit, totalSpentUsd, totalHeldUsd }: Pick<JobsResponse, "sharedLimit" | "totalSpentUsd" | "totalHeldUsd">) =>
  !sharedLimit ? null
    : sharedLimit.limitUsd === null ? "No run can start until ENRICHMENT_TOTAL_LIMIT_USD is a valid amount."
      : totalSpentUsd + totalHeldUsd >= sharedLimit.limitUsd ? "The limit all runs share is used up, so no run can start." : null;
export const limitProblem = (text: string) => {
  const value = Number(text);
  return !text.trim() || !Number.isFinite(value) || value < 0.01 ? "Enter a spending limit of at least $0.01." : null;
};

export const FIELD_LABEL: Record<EnrichmentField, string> = {
  title: "title", description: "description", tags: "tags", category: "category", subcategory: "subcategory",
  subSubcategory: "third-level topic", kind: "kind", provider: "provider", resourceFormat: "format",
  skillLevel: "skill level", image: "image", link: "link check",
};

/** What the run is worth calling: old runs stored "completed" even when nothing was saved. */
export function shownStatus(job: EnrichmentJob): string {
  const { processedResources: done, totalResources: total, successfulResources: saved, failedResources: failed } = job;
  return job.status === "completed" && !saved && (failed || (!done && total)) ? "failed" : job.status;
}
