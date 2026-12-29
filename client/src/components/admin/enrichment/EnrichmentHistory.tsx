import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { StatusChip, TableScrollHint, TableShell } from "@/components/admin/AdminOpsPrimitives";
import { useHorizontalScrollCue } from "@/hooks/use-horizontal-scroll-cue";
import { useKeepPressedInView } from "@/hooks/use-keep-pressed-in-view";
import { queryUnavailableReason } from "@/lib/query-availability";
import { formatAdminDateTime } from "@/lib/utils";
import { count, isCostUnknown, JOBS_LISTED, shownStatus, usd, type JobsResponse } from "./enrichmentApi";
import { asEstimate } from "@shared/researcherContract";

const FIRST_ROWS = 6;

export function EnrichmentHistory({ query, openId, onOpen }: { query: UseQueryResult<JobsResponse>; openId: number | null; onOpen: (jobId: number) => void }) {
  const cue = useHorizontalScrollCue();
  const [showAll, setShowAll] = useState(false);
  const showAllRef = useKeepPressedInView(showAll);
  const jobs = query.data?.jobs ?? [];
  const unavailable = queryUnavailableReason(query);

  return (
    <TableShell title="Run history" sub={jobs.length < JOBS_LISTED ? "Every enrichment run, newest first" : `The latest ${JOBS_LISTED} enrichment runs`}>
      <TableScrollHint overflows={cue.overflows} className="admin-ops-scroll-hint">Swipe the table sideways to see results, cost and the open button.</TableScrollHint>
      <div ref={cue.ref} onKeyDown={cue.onKeyDown} tabIndex={0} role="region" aria-label="Enrichment run history, scrollable" aria-busy={query.isLoading}
        className="queues-agent__canonical-table relative focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        <table className="table">
          <thead><tr><th>Run</th><th>Status</th><th>Started</th><th>Ended</th><th>Saved</th><th>Failed</th><th>Cost</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {(showAll ? jobs : jobs.slice(0, FIRST_ROWS)).map(job => {
              const agent = job.metadata?.agent as { estimatedCostUsd?: string; costBasis?: string } | undefined;
              const spent = Number(agent?.estimatedCostUsd ?? 0);
              return (
                <tr key={job.id} data-testid={`row-enrichment-${job.id}`}>
                  <td className="mono queues-agent__cell-mono">#{job.id}</td>
                  <td><StatusChip status={shownStatus(job)} /></td>
                  <td className="mono queues-agent__cell-mono queues-agent__cell-muted whitespace-nowrap">{job.startedAt ? formatAdminDateTime(job.startedAt) : "—"}</td>
                  <td className="mono queues-agent__cell-mono queues-agent__cell-muted whitespace-nowrap">{job.completedAt ? formatAdminDateTime(job.completedAt) : "—"}</td>
                  <td className="mono queues-agent__cell-mono whitespace-nowrap">{count(job.successfulResources ?? 0)} of {count(job.totalResources ?? 0)}</td>
                  <td className="mono queues-agent__cell-mono">{count(job.failedResources ?? 0)}</td>
                  <td className="mono queues-agent__cell-mono">{isCostUnknown(spent, agent?.costBasis) ? "—" : asEstimate(usd(spent))}</td>
                  <td className="actions">
                    <button type="button" className="btn ghost" onClick={() => onOpen(job.id)} disabled={job.id === openId} aria-label={`Open run #${job.id}`} data-testid={`button-open-enrichment-${job.id}`}>
                      {job.id === openId ? "Open above" : "Open"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {unavailable ? (
          <AdminLoadError subject="enrichment runs" error={query.error} offline={unavailable === "offline"}
            note={query.data ? "The rows above may be out of date." : undefined} onRetry={() => { void query.refetch(); }} retrying={query.isFetching}
            className="queues-agent__inline-error" testId="error-enrichment-jobs" retryTestId="button-retry-enrichment-jobs" />
        ) : query.isLoading ? <p className="queues-agent__empty" role="status">Loading runs…</p>
          : jobs.length === 0 ? <p className="queues-agent__empty">No enrichment runs yet.</p> : null}
      </div>
      {jobs.length > FIRST_ROWS && (
        <div className="queues-agent__table-more">
          <Button ref={showAllRef} type="button" variant="ghost" className="btn ghost" aria-expanded={showAll} onClick={() => setShowAll(open => !open)}>
            {showAll ? "Show fewer" : `Show all ${jobs.length} runs`}
          </Button>
        </div>
      )}
    </TableShell>
  );
}
