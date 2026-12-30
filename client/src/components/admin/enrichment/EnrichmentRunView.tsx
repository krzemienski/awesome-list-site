import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Play, RefreshCw, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { AgentCommsGraph } from "@/components/admin/AgentCommsGraph";
import { AgentEventLog } from "@/components/admin/AgentEventLog";
import { getStatusBadge } from "@/components/admin/researchDisplay";
import { focusElement } from "@/hooks/focus-handoff";
import { describeWriteError } from "@/lib/apiError";
import { queryUnavailableReason } from "@/lib/query-availability";
import { apiRequest } from "@/lib/queryClient";
import type { EnrichmentProgress } from "@shared/enrichmentContract";
import { count, COVERAGE_KEY, isActive, isCostUnknown, JOBS_KEY, resources, shownStatus, usd, type JobResponse, type JobsResponse } from "./enrichmentApi";
import { EnrichmentAgents, EnrichmentTimeline, FailedResources, RecentSaves } from "./EnrichmentRunActivity";
import { ResumeRun } from "./ResumeRun";
import "@/components/admin/research-run.css";
import { asEstimate } from "@shared/researcherContract";

const SCOPE_LABEL: Record<string, string> = { all: "Everything", unenriched: "Only unfinished", selected: "Chosen resources" };
/** The last events and the cost of interrupted requests arrive just after a run ends, so polling goes on briefly. */
const SETTLE_MS = 10_000;

function duration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return "Under a minute";
  return minutes < 60 ? `About ${minutes} min` : `About ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

interface Props {
  jobId: number;
  /** Move focus to the heading, after the admin started or opened this run. */
  focusOnMount: boolean;
  sharedLimit: JobsResponse["sharedLimit"] | undefined;
  blocked: string | null;
  onStarted: (jobId: number) => void;
  onClose: () => void;
}

/** One enrichment run, live or ended: phases, agents, progress, spend, saves and every agent event. */
export function EnrichmentRunView({ jobId, focusOnMount, sharedLimit, blocked, onStarted, onClose }: Props) {
  const queryClient = useQueryClient();
  const heading = useRef<HTMLHeadingElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [settling, setSettling] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const progressQuery = useQuery<EnrichmentProgress>({
    queryKey: [JOBS_KEY, jobId, "progress"],
    queryFn: () => apiRequest(`${JOBS_KEY}/${jobId}/progress`),
    refetchInterval: query => (settling || (query.state.data && isActive(query.state.data.status)) ? 2000 : false),
  });
  const jobQuery = useQuery<JobResponse>({ queryKey: [JOBS_KEY, jobId], queryFn: () => apiRequest(`${JOBS_KEY}/${jobId}`) });
  const progress = progressQuery.data;
  const job = jobQuery.data?.job;
  const active = !!progress && isActive(progress.status);

  useEffect(() => {
    if (focusOnMount) focusElement(heading.current);
  }, [focusOnMount]);

  // Announce phases and the ending; the changing numbers stay silent.
  const phase = progress?.phase;
  const status = progress?.status;
  const wasActive = useRef(false);
  useEffect(() => {
    if (!status) return;
    if (isActive(status)) {
      wasActive.current = true;
      setAnnouncement(phase ? `Phase: ${phase}.` : "");
      return;
    }
    if (!wasActive.current) return;
    wasActive.current = false;
    setAnnouncement(`Run ended: ${status.replace("_", " ")}.`);
    void queryClient.invalidateQueries({ queryKey: [JOBS_KEY] });
    void queryClient.invalidateQueries({ queryKey: [COVERAGE_KEY] });
    setSettling(true);
    const timer = window.setTimeout(() => {
      setSettling(false);
      void queryClient.invalidateQueries({ queryKey: [JOBS_KEY] });
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [status, phase, queryClient]);

  const cancel = useMutation({
    mutationFn: () => apiRequest(`${JOBS_KEY}/${jobId}`, { method: "DELETE" }),
    onSuccess: () => {
      setConfirming(false);
      void queryClient.invalidateQueries({ queryKey: [JOBS_KEY] });
    },
  });

  const failedQuery = !progress && queryUnavailableReason(progressQuery) ? progressQuery : !job && queryUnavailableReason(jobQuery) ? jobQuery : null;
  const outcomes = progress ? progress.queue.saved + progress.queue.skipped + progress.queue.failed : 0;
  // The oldest runs stored an outcome per attempt, so one resource can be counted twice.
  const countsAttempts = !!progress && outcomes > progress.queue.total;
  const settled = countsAttempts ? progress.queue.total : outcomes;
  const spend = progress?.spend;
  const costUnknown = !active && settled > 0 && isCostUnknown(spend?.usd, spend?.basis);
  const model = (job?.metadata?.agent as { model?: string } | undefined)?.model ?? job?.model;

  return (
    <section className="research-run" aria-labelledby="enrichment-run-heading" data-testid="enrichment-run-view" data-job-id={jobId}>
      <div className="research-run__head">
        <div className="min-w-0">
          <h3 id="enrichment-run-heading" ref={heading} tabIndex={-1} className="text-base font-semibold">Enrichment run #{jobId}</h3>
          <p className="break-words text-xs text-muted-foreground">
            {job ? [SCOPE_LABEL[job.filter ?? "all"] ?? job.filter, resources(job.totalResources ?? 0), model, job.baseUrl].filter(Boolean).join(" · ") : "\u00a0"}
          </p>
        </div>
        <div className="research-run__head-actions">
          {progress && getStatusBadge(!active && job ? shownStatus({ ...job, status: progress.status }) : progress.status)}
          {active ? (
            <Button size="sm" variant="outline" className="min-h-11" onClick={() => { cancel.reset(); setConfirming(true); }} data-testid="button-cancel-enrichment">
              <XCircle className="mr-1 h-3 w-3" aria-hidden="true" />Cancel run
            </Button>
          ) : (
            <Button size="sm" variant="outline" className="min-h-11" onClick={onClose} data-testid="button-close-enrichment-run">
              <Play className="mr-1 h-3 w-3" aria-hidden="true" />New run
            </Button>
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>

      {failedQuery ? (
        <AdminLoadError subject={`run #${jobId}`} error={failedQuery.error} offline={queryUnavailableReason(failedQuery) === "offline"} onRetry={() => { void failedQuery.refetch(); }}
          retrying={failedQuery.isFetching} testId="error-enrichment-run" retryTestId="button-retry-enrichment-run" />
      ) : !progress || !spend || !jobQuery.data || !job ? (
        <div className="research-run__skeleton" role="status"><span className="sr-only">Loading run #{jobId}…</span><Skeleton className="h-full w-full" /></div>
      ) : (
        <>
          {progressQuery.isError && (
            <p className="text-xs text-muted-foreground" role="status">
              <RefreshCw className="mr-1 inline h-3 w-3" aria-hidden="true" />Live updates failed. Showing the last good data and trying again.
            </p>
          )}
          {Object.keys(progress.phases).length > 0 && <EnrichmentTimeline progress={progress} endedAt={job.completedAt} />}

          <dl className="research-run__meters" data-testid="enrichment-meters">
            <div>
              <dt className="text-xs text-muted-foreground">Resources</dt>
              <dd className="text-sm font-medium">{count(settled)} of {count(progress.queue.total)} settled</dd>
              <Progress value={progress.queue.total ? (settled / progress.queue.total) * 100 : 0} className="mt-1 h-1.5" aria-label="Resources settled" />
              <dd className="mt-1 text-xs text-muted-foreground">
                {[
                  `${count(progress.queue.saved)} saved`, `${count(progress.queue.skipped)} skipped`, `${count(progress.queue.failed)} failed`,
                  active && `${count(progress.queue.waiting)} waiting`,
                  active && progress.queue.retrying > 0 && `${count(progress.queue.retrying)} of them to try again`,
                  progress.queue.notReached > 0 && `${count(progress.queue.notReached)} not reached`,
                  countsAttempts && "this old run counted a resource again on each attempt",
                ].filter(Boolean).join(" · ")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Spend</dt>
              <dd className="text-sm font-medium">{costUnknown ? "Not recorded" : asEstimate(usd(spend.usd))}{spend.limitUsd !== null && ` of ${usd(spend.limitUsd)}`}</dd>
              {spend.limitUsd ? <Progress value={Math.min(100, (spend.usd / spend.limitUsd) * 100)} className="mt-1 h-1.5" aria-label="Spend against the limit" /> : null}
              <dd className="mt-1 text-xs text-muted-foreground">
                {[
                  active && spend.reservedUsd > 0 && `${usd(spend.reservedUsd)} held for running requests`,
                  spend.assumedUsd > 0 && `includes ${usd(spend.assumedUsd)} counted at the held amount, because the service did not report it`,
                  !costUnknown && spend.assumedUsd === 0 && spend.basis !== "reported" && settled > 0 && "the service did not report the full cost",
                ].filter(Boolean).join(" · ")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{active ? "Time left" : "Tokens"}</dt>
              {active ? <>
                <dd className="text-sm font-medium">{progress.etaSeconds === null ? "Working it out" : duration(progress.etaSeconds)}</dd>
                <dd className="mt-1 text-xs text-muted-foreground">{progress.ratePerMinute.toFixed(1)} resources a minute</dd>
              </> : <>
                <dd className="text-sm font-medium">{count(spend.tokensIn)} in · {count(spend.tokensOut)} out</dd>
                <dd className="mt-1 text-xs text-muted-foreground">Cached input is not counted</dd>
              </>}
            </div>
          </dl>

          {!active && (
            <Alert live="off" variant={progress.status === "failed" ? "destructive" : "default"} data-testid="enrichment-ending">
              {progress.status === "completed" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              <AlertDescription className="space-y-3 break-words">
                <p>
                  {progress.status === "cancelled" ? "The run was cancelled. " : ""}{job.errorMessage ? `${job.errorMessage} ` : ""}
                  {resources(progress.queue.saved)} saved.
                </p>
                <ResumeRun data={jobQuery.data} sharedLimit={sharedLimit} blocked={blocked} onStarted={onStarted} />
              </AlertDescription>
            </Alert>
          )}

          <EnrichmentAgents agents={progress.agents} active={active} />
          <RecentSaves saves={progress.recentSaves} />
          <FailedResources failures={progress.failures} total={progress.queue.failed} />
          <AgentCommsGraph jobType="enrichment" jobId={jobId} isActive={active || settling} />
          <AgentEventLog jobType="enrichment" jobId={jobId} isActive={active || settling} />
        </>
      )}

      <AlertDialog open={confirming} onOpenChange={open => { if (!open && !cancel.isPending) setConfirming(false); }}>
        <AlertDialogContent data-testid="dialog-cancel-enrichment">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel enrichment run #{jobId}?</AlertDialogTitle>
            <AlertDialogDescription>
              The run stops now. Saved resources keep their new details. You can resume the rest later. Money already spent is not refunded.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {cancel.isError && <p role="alert" className="text-sm text-destructive">{describeWriteError(cancel.error, { outcome: "The run may still be going. Try cancelling again." })}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancel.isPending}>Keep running</AlertDialogCancel>
            <AlertDialogAction disabled={cancel.isPending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={event => { event.preventDefault(); cancel.mutate(); }} data-testid="button-confirm-cancel-enrichment">
              {cancel.isPending ? "Cancelling…" : "Cancel run"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
