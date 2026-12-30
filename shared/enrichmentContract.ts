/** What the admin's enrichment run view reads from the server. */
import type { CostBasis } from "./researcherContract";

/** How many agents share one run. */
export const ENRICHMENT_AGENTS = 12;

export type EnrichmentScope = "all" | "unenriched" | "selected";

export const ENRICHMENT_PHASES = ["preparing", "enriching", "retrying", "finishing"] as const;
export type EnrichmentPhase = (typeof ENRICHMENT_PHASES)[number];

/** Every field a run settles for each resource. */
export const ENRICHMENT_FIELDS = [
  "title", "description", "tags", "category", "subcategory", "subSubcategory",
  "kind", "provider", "resourceFormat", "skillLevel", "image", "link",
] as const;
export type EnrichmentField = (typeof ENRICHMENT_FIELDS)[number];
/** saved: this run wrote it. kept: it already had a good value. not_determinable: the page gave no evidence. */
export type FieldOutcome = "saved" | "kept" | "not_determinable";

export type EnrichmentAgentStatus = "starting" | "reading" | "enriching" | "waiting" | "finished";

export interface EnrichmentAgentState {
  status: EnrichmentAgentStatus;
  /** Resources in the batch it is working on now. */
  working: { id: number; title: string }[];
  /** Counted from the saved resources, never from the agent's own tally. */
  saved: number;
  batches: number;
  /** Why its last batch left something unsaved. */
  lastProblem: string | null;
  updatedAt: string;
}

/** The limit all runs share. limitUsd is null when the setting is not a valid amount; no run can start then. */
export interface EnrichmentSharedLimit {
  limitUsd: number | null;
  /** The largest limit a new run with the default model and batch size may have. */
  leftUsd: number;
}

export interface EnrichmentSpend {
  usd: number;
  limitUsd: number | null;
  /** Held for requests that are running now. */
  reservedUsd: number;
  basis: CostBasis;
  /** Part of `usd` counted at its full reserved amount, because the service never reported the real cost. */
  assumedUsd: number;
  tokensIn: number;
  tokensOut: number;
}

export interface EnrichmentProgress {
  jobId: number;
  status: string;
  phase: EnrichmentPhase | null;
  /** When each phase was first entered; empty for runs from before phases were recorded. */
  phases: Partial<Record<EnrichmentPhase, string>>;
  queue: { total: number; waiting: number; retrying: number; working: number; saved: number; skipped: number; failed: number; notReached: number };
  agents: Record<string, EnrichmentAgentState>;
  /** Resources settled per minute over the last five minutes. */
  ratePerMinute: number;
  etaSeconds: number | null;
  spend: EnrichmentSpend;
  recentSaves: {
    resourceId: number; title: string; agent: string | null; savedAt: string;
    fields: Partial<Record<EnrichmentField, FieldOutcome>>;
  }[];
  failures: { resourceId: number; title: string; reason: string | null; tries: number }[];
}
