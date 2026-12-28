import type { ReactElement } from "react";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertCircle, Archive, CheckCircle2, Clock, Star, ThumbsDown, ThumbsUp, XCircle } from "lucide-react";
import { asEstimate, type CostBasis } from "@shared/researcherContract";
import type { ResearchDiscovery } from "@shared/schema";

export const INFO_STATUS_BADGE = "bg-[var(--status-info)]/20 text-[var(--status-info)] border-[var(--status-info)]/30"; // DS-OK: cyan info (DS chart/info constant)
export const OK_STATUS_BADGE = "bg-[var(--status-ok)]/20 text-[var(--status-ok)] border-[var(--status-ok)]/30"; // DS-OK: status ok
export const WARN_OUTLINE = "border-[var(--status-warn)]/30 text-[var(--status-warn)]"; // DS-OK: status warn
const OK_OUTLINE = "text-xs shrink-0 text-[var(--status-ok)] border-[var(--status-ok)]/30"; // DS-OK: status ok
export const WARN_TEXT = "text-[var(--status-warn)]"; // DS-OK: status warn
export const OK_SOLID_BUTTON = "bg-[var(--status-ok)] text-black hover:bg-[var(--status-ok)]/90"; // DS-OK: status ok
export const OK_TEXT = "text-[var(--status-ok)]"; // DS-OK: status ok
export const BAD_TEXT = "text-[var(--status-bad)]"; // DS-OK: status bad

/** Research job statuses that mean the agent may still be working. */
export function isActiveJobStatus(status: string | null | undefined): boolean {
  return status === "pending" || status === "processing";
}

/**
 * A research job's turn count is one run's total (researchService.ts sums its
 * in-run rounds against a single cap). It passes `maxTurns` when the budget or
 * turn stop cut off the turn already running; some older runs also ended over
 * their cap in other ways, and why was not recorded.
 */
const stoppedByCap = (status: string | null | undefined) => status === "budget_stopped" || status === "turn_stopped";

export function isOverTurnCap(
  status: string | null | undefined,
  turnsUsed: number,
  maxTurns: number | null | undefined,
): boolean {
  return !!status && !isActiveJobStatus(status) && !!maxTurns && turnsUsed > maxTurns;
}

export function turnCapNote(status: string | null | undefined): string {
  return stoppedByCap(status) ? "last turn cut off by the stop" : "over the cap";
}

export function turnCapTitle(status: string | null | undefined, maxTurns: number): string {
  return stoppedByCap(status) ? `Cap ${maxTurns}; the last turn was cut off by the stop` : `Cap ${maxTurns}; this run went over it`;
}

interface FinishedRun {
  status: string;
  targetDiscoveries?: number | null;
  totalDiscoveries?: number | null;
}

/** A run that finished normally with fewer discoveries than it was asked for. */
export function isBelowTarget(job: FinishedRun): boolean {
  return job.status === "completed" && !!job.targetDiscoveries && (job.totalDiscoveries ?? 0) < job.targetDiscoveries;
}

/** A research run's badge: every list and view names the same outcome. */
export function getResearchRunBadge(job: FinishedRun) {
  return isBelowTarget(job)
    ? <Badge variant="outline" className={WARN_OUTLINE}>Below target</Badge>
    : getStatusBadge(job.status);
}

export function getStatusBadge(status: string) {
  const statusClass =
    status === "completed" || status === "approved"
      ? "queues-agent__status--ok"
      : status === "failed" || status === "rejected"
        ? "queues-agent__status--bad"
        : status === "processing" || status === "pending" || status === "pending_review" || status === "budget_stopped" || status === "turn_stopped"
          ? "queues-agent__status--warn"
          : "queues-agent__status--muted";
  switch (status) {
    case "processing":
      return <Badge variant="default" className={`queues-agent__status ${statusClass} ${INFO_STATUS_BADGE}`}><Activity className="w-3 h-3 mr-1 animate-pulse" />Running</Badge>;
    case "completed":
      return <Badge variant="default" className={`queues-agent__status ${statusClass} ${OK_STATUS_BADGE}`}><CheckCircle2 className="w-3 h-3 mr-1" />Completed</Badge>;
    case "failed":
      return <Badge variant="destructive" className={`queues-agent__status ${statusClass}`}><AlertCircle className="w-3 h-3 mr-1" />Failed</Badge>;
    case "cancelled":
      return <Badge variant="outline" className={`queues-agent__status ${statusClass}`}><XCircle className="w-3 h-3 mr-1" />Cancelled</Badge>;
    case "exhausted":
    case "usage_unavailable":
    case "stalled":
      return <Badge variant="outline" className={WARN_OUTLINE}>{status === "usage_unavailable" ? "Usage unavailable" : status === "stalled" ? "Stalled" : "Exhausted"}</Badge>;
    case "budget_stopped":
      // The run spent its configured USD cap — not a crash, not a normal finish.
      return <Badge variant="outline" className={`queues-agent__status ${statusClass} ${WARN_OUTLINE}`}><AlertCircle className="w-3 h-3 mr-1" />Stopped at budget</Badge>;
    case "turn_stopped":
      // The run used its configured turn cap — not a crash, not a normal finish.
      return <Badge variant="outline" className={`queues-agent__status ${statusClass} ${WARN_OUTLINE}`}><AlertCircle className="w-3 h-3 mr-1" />Stopped at turn cap</Badge>;
    default:
      return <Badge variant="outline" className={`queues-agent__status ${statusClass}`}><Clock className="w-3 h-3 mr-1" />{status}</Badge>;
  }
}

// Run16 BUG-026: raw SDK failures like "Claude Code process exited with code 1"
// are meaningless to an admin. Map known patterns to a plain-language
// explanation while keeping the raw text for debugging.
export function humanizeJobError(msg: string): string {
  if (/exited with code \d+/i.test(msg) || /process exited/i.test(msg)) {
    return `The research agent crashed before finishing. This is usually transient — try launching the job again; if it keeps happening, try setting explicit budget/turn limits. (Technical detail: ${msg})`;
  }
  if (/reached maximum budget/i.test(msg)) {
    return `The run reached its budget cap and stopped. Relaunch with a higher cap to let it go further. (Technical detail: ${msg})`;
  }
  if (/reached maximum number of turns/i.test(msg)) {
    return `The run reached its turn cap and stopped. Relaunch with a higher cap to let it go further. (Technical detail: ${msg})`;
  }
  if (isConfigJobError(msg)) {
    return `The AI provider rejected the request, which usually means a setting such as the model name or API key is wrong. Relaunching will fail the same way until the setting is fixed. (Technical detail: ${msg})`;
  }
  if (/abort/i.test(msg)) {
    return `The job was stopped before it could finish. (Technical detail: ${msg})`;
  }
  // Other raw agent/SDK errors get a plain lead sentence; the server's own
  // plain-language messages (e.g. orphaned by a restart) pass through.
  if (/^Claude Code returned an error result:|API Error:/i.test(msg)) {
    return `The research run stopped with an error. Try launching it again. (Technical detail: ${msg})`;
  }
  return msg;
}

/** A provider 4xx (bad model, key, or request) fails the same way on every relaunch. */
export function isConfigJobError(msg: string): boolean {
  // 408 (timeout) and 429 (rate limit) are retryable, so they are not settings errors.
  return /API Error:\s*4(?!08|29)\d\d\b/i.test(msg);
}

// NB-033 (run18): one cost formatter — always $X.XXXX (4 decimals) so the cost
// column/detail never mixes $0.00 / $0.0000 / $12.3801 representations.
export function formatCost(value: string | number | null | undefined): string {
  return asEstimate(`$${Number(value ?? 0).toFixed(4)}`);
}

/** A finished run that stored no usage has an unknown cost, not a free one. */
export function formatJobCost(job: { status: string; estimatedCostUsd?: string | number | null; costBasis?: CostBasis | null }): string {
  const active = job.status === "pending" || job.status === "processing";
  if (!active && Number(job.estimatedCostUsd ?? 0) === 0 && job.costBasis !== "reported") return "Not recorded";
  return formatCost(job.estimatedCostUsd);
}

/** Cheapest run that ended on its own and saved a discovery; costBasis null means an estimated cost. */
export interface CheapestSavingRun {
  costUsd: number;
  costBasis: CostBasis | null;
}

/** Short qualifier for a cost that is not the Agent SDK's reported total. */
export const COST_BASIS_NOTE: Record<CostBasis, string | null> = {
  reported: null,
  lower_bound: "lower bound",
  unknown: "not measured",
};

export function getDiscoveryStatusBadge(status: string) {
  switch (status) {
    case "pending_review":
      return <Badge variant="outline" className={`queues-agent__status queues-agent__status--warn ${WARN_OUTLINE}`}><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    case "approved":
      return <Badge variant="default" className={`queues-agent__status queues-agent__status--ok ${OK_STATUS_BADGE}`}><ThumbsUp className="w-3 h-3 mr-1" />Approved</Badge>;
    case "rejected":
      return <Badge variant="destructive" className="queues-agent__status queues-agent__status--bad"><ThumbsDown className="w-3 h-3 mr-1" />Rejected</Badge>;
    default:
      return <Badge variant="outline" className="queues-agent__status queues-agent__status--muted">{status}</Badge>;
  }
}

/**
 * WS3 (July 30, 2026): verification badges from the async post-save verifier.
 * Shows liveness (dead link / verified) and GitHub repo signals (stars,
 * archived). No badge at all = verification still pending or predates WS3.
 */
export function getVerificationBadges(d: ResearchDiscovery) {
  const v = d.verification;
  if (!v) return null;
  const badges: ReactElement[] = [];
  if (v.liveness === "dead") {
    badges.push(
      <Badge key="dead" variant="destructive" className="text-xs shrink-0" title={v.suspicion ?? v.error ?? undefined} data-testid={`badge-verification-dead-${d.id}`}>
        <XCircle className="w-3 h-3 mr-1" />{v.suspicion ? "Suspicious link" : "Link check failed"}
      </Badge>
    );
  } else if (v.liveness === "ok") {
    badges.push(
      <Badge key="ok" variant="outline" className={OK_OUTLINE} data-testid={`badge-verification-ok-${d.id}`}>
        <CheckCircle2 className="w-3 h-3 mr-1" />Link OK
      </Badge>
    );
  }
  if (v.github && !v.github.unavailable) {
    if (typeof v.github.stars === "number") {
      badges.push(
        <Badge key="stars" variant="secondary" className="text-xs shrink-0" title={v.github.pushedAt ? `Last push ${new Date(v.github.pushedAt).toLocaleDateString()}` : undefined}>
          <Star className="w-3 h-3 mr-1" />{v.github.stars.toLocaleString()}
        </Badge>
      );
    }
    if (v.github.archived) {
      badges.push(
        <Badge key="archived" variant="outline" className={`text-xs shrink-0 ${WARN_OUTLINE}`}>
          <Archive className="w-3 h-3 mr-1" />Archived repo
        </Badge>
      );
    }
  }
  return badges.length > 0 ? badges : null;
}
