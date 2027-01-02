import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { Stat, TableShell } from "@/components/admin/AdminOpsPrimitives";
import { focusElement } from "@/hooks/focus-handoff";
import { queryUnavailableReason } from "@/lib/query-availability";
import { apiRequest } from "@/lib/queryClient";
import { count, COVERAGE_KEY, isActive, JOBS_KEY, JOBS_LISTED, sharedLimitUsedUp, usd, type Coverage, type JobsResponse } from "./enrichmentApi";
import { EnrichmentHistory } from "./EnrichmentHistory";
import { EnrichmentLauncher } from "./EnrichmentLauncher";
import { EnrichmentRunView } from "./EnrichmentRunView";
import "@/components/admin/queues-agent.css";
import "@/components/admin/research-run.css";
import { asEstimate } from "@shared/researcherContract";

/** The admin's Enrichment tab: start a run or watch one, with the history below. */
export default function EnrichmentPanel() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<{ id: number; focus: boolean } | null>(null);

  const jobsQuery = useQuery<JobsResponse>({
    queryKey: [JOBS_KEY],
    queryFn: () => apiRequest(`${JOBS_KEY}?limit=${JOBS_LISTED}`),
    refetchInterval: query => (query.state.data?.jobs.some(job => isActive(job.status)) ? 5000 : false),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
  const coverageQuery = useQuery<Coverage>({ queryKey: [COVERAGE_KEY], staleTime: 30_000, refetchOnWindowFocus: true });
  const coverage = coverageQuery.data;
  const coverageUnavailable = queryUnavailableReason(coverageQuery);
  const totalSpentUsd = jobsQuery.data?.totalSpentUsd;
  const running = jobsQuery.data?.jobs.find(job => isActive(job.status))?.id;

  // A run in progress opens by itself, and stays open when it ends.
  useEffect(() => {
    if (running) setOpen(current => current ?? { id: running, focus: false });
  }, [running]);

  const blocked = running ? `Run #${running} is still going.`
    : queryUnavailableReason(jobsQuery) ? "The run history did not load, so a run could already be going. Retry it below first."
      : jobsQuery.isLoading ? "Checking for a run in progress…" : jobsQuery.data ? sharedLimitUsedUp(jobsQuery.data) : null;
  const started = (id: number) => {
    setOpen({ id, focus: true });
    void queryClient.invalidateQueries({ queryKey: [JOBS_KEY] });
  };

  // Closing a run removes the focused button: go to the start form's first control.
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRun = (id: number) => {
    if (running && running !== id) return setOpen({ id: running, focus: true });
    flushSync(() => setOpen(null));
    // Two queries, not one selector list: a list returns the first match in the
    // page, which is the coverage Retry button when that request failed.
    focusElement(panelRef.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
      ?? panelRef.current?.querySelector<HTMLElement>('button:not(:disabled)'));
  };

  return (
    <div className="queues-agent queues-agent--enrichment">
      <div className="queues-agent__canonical">
        <div className="queues-agent__stat-strip">
          <Stat className="queues-agent__stat" label="Complete" value={coverage ? count(coverage.complete) : "—"}
            sub={coverage ? `of ${count(coverage.approvedTotal)} published resources` : coverageUnavailable ? "unavailable" : "Loading…"} />
          <Stat className="queues-agent__stat" label="Unfinished" value={coverage ? count(coverage.remaining) : "—"} sub="have no complete result yet" />
          <Stat className="queues-agent__stat" label="Total spent" value={totalSpentUsd === undefined ? "—" : asEstimate(usd(totalSpentUsd))} sub="on all enrichment runs" />
        </div>
        <TableShell title={open ? "Run details" : "Start a run"}
          sub={open ? undefined : "Agents read each page and fill in missing or poor details. Anything a person wrote is kept."}>
          <div ref={panelRef} className="p-4">
            {coverageUnavailable && !open && (
              <AdminLoadError subject="the resource counts" error={coverageQuery.error} offline={coverageUnavailable === "offline"} onRetry={() => { void coverageQuery.refetch(); }}
                retrying={coverageQuery.isFetching} testId="error-enrichment-coverage" retryTestId="button-retry-enrichment-coverage" />
            )}
            {open
              ? <EnrichmentRunView key={open.id} jobId={open.id} focusOnMount={open.focus} sharedLimit={jobsQuery.data?.sharedLimit} blocked={blocked} onStarted={started}
                  onClose={() => closeRun(open.id)} />
              : <EnrichmentLauncher coverage={coverage} spend={jobsQuery.data} blocked={blocked} onStarted={started} />}
          </div>
        </TableShell>
        <EnrichmentHistory query={jobsQuery} openId={open?.id ?? null} onOpen={id => setOpen({ id, focus: true })} />
      </div>
    </div>
  );
}
