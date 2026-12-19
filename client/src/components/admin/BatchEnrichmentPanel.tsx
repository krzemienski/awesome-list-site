import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { formatAdminDateTime, formatRelativeAgo } from "@/lib/utils";
import { 
  Sparkles, 
  Zap,
  Play, 
  XCircle, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Clock,
  Info,
  Eye,
  Activity,
  Settings2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Server,
  KeyRound
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAiDefaults } from "@/hooks/useAiDefaults";
import { apiRequest, ApiError } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { describeWriteError } from "@/lib/apiError";
import { AgentEventLog } from "@/components/admin/AgentEventLog";
import { AgentCommsGraph } from "@/components/admin/AgentCommsGraph";
import { Stat, StatusChip, TableScrollHint, TableShell } from "@/components/admin/AdminOpsPrimitives";
import { useHorizontalScrollCue } from "@/hooks/use-horizontal-scroll-cue";
import type { EnrichmentJob } from "@shared/schema";
import { baseUrlSyntaxError, insecureHttpRefusal, plainHttpHost } from "@shared/validation";
import { Checkbox } from "@/components/ui/checkbox";
import "./queues-agent.css";
import { apiFetch } from "@/lib/api-fetch";
import { queryUnavailableReason } from "@/lib/query-availability";

const CANONICAL_JOB_ROWS = 6;

interface JobsResponse {
  success: boolean;
  jobs: EnrichmentJob[];
}

interface JobStatusResponse {
  success: boolean;
  job: EnrichmentJob;
  recovery?: { eligible: number; excluded: number; review: number; model: string; fingerprint: string } | null;
}

function usage(job: EnrichmentJob) {
  return job.metadata?.agent as { model?: string; costBasis?: string; estimatedCostUsd?: string } | undefined;
}

/**
 * Enrichment colors use the global DS status constants:
 * DS-OK: var(--status-ok) ok / var(--status-warn) warn / var(--status-bad) bad / var(--status-info) info.
 */
const JOB_PROCESSING_CLASS = 'bg-[var(--status-info)] text-black hover:bg-[var(--status-info)]/90 animate-pulse'; // DS-OK: cyan info (DS chart/info constant)
const JOB_COMPLETED_CLASS = 'bg-[var(--status-ok)] text-black hover:bg-[var(--status-ok)]/90'; // DS-OK: status ok
const JOB_FAILED_CLASS = 'bg-[var(--status-bad)] text-black hover:bg-[var(--status-bad)]/90'; // DS-OK: status bad
const INFO_PANEL_CLASS = 'border-[var(--status-info)]/20'; // DS-OK: cyan info (DS chart/info constant)
const WARN_PANEL_CLASS = 'border-[var(--status-warn)]/20 bg-[var(--status-warn)]/5'; // DS-OK: status warn
const OK_TEXT_CLASS = 'text-[var(--status-ok)]'; // DS-OK: status ok
const WARN_TEXT_CLASS = 'text-[var(--status-warn)]'; // DS-OK: status warn
const BAD_TEXT_CLASS = 'text-[var(--status-bad)]'; // DS-OK: status bad
const INFO_TEXT_CLASS = 'text-[var(--status-info)]'; // DS-OK: cyan info (DS chart/info constant)
const OK_BORDER_CLASS = 'border-[var(--status-ok)]/20'; // DS-OK: status ok
const WARN_BORDER_CLASS = 'border-[var(--status-warn)]/20'; // DS-OK: status warn
const BAD_BORDER_CLASS = 'border-[var(--status-bad)]/20'; // DS-OK: status bad
const OK_OUTLINE_CLASS = 'border-[var(--status-ok)] text-[var(--status-ok)]'; // DS-OK: status ok
const WARN_OUTLINE_CLASS = 'border-[var(--status-warn)] text-[var(--status-warn)]'; // DS-OK: status warn
const BAD_OUTLINE_CLASS = 'border-[var(--status-bad)] text-[var(--status-bad)]'; // DS-OK: status bad

/**
 * Mean of the per-job cost the enrichment agent records
 * (metadata.agent.estimatedCostUsd) over the jobs that carry one and
 * processed at least one resource (a no-op run costs $0 and would drag the
 * mean down, as in costPerResource); "—" until such a job exists.
 */
function averageBatchCost(jobs: EnrichmentJob[]): string {
  const costs = jobs
    .filter((job) => Number(job.processedResources) > 0)
    .map((job) => {
      const metadata = job.metadata as { agent?: { estimatedCostUsd?: unknown } } | null | undefined;
      return Number(metadata?.agent?.estimatedCostUsd);
    })
    .filter((cost) => Number.isFinite(cost) && cost >= 0);
  if (costs.length === 0) return "—";
  const mean = costs.reduce((sum, cost) => sum + cost, 0) / costs.length;
  return `$${mean.toFixed(2)}`;
}

/**
 * Recorded agent cost divided by resources processed, over jobs that carry
 * both; null until a job has reported a cost. A run's cost scales with the
 * resources it processes, not with its batch size.
 */
function costPerResource(jobs: EnrichmentJob[]): number | null {
  let cost = 0;
  let processed = 0;
  for (const job of jobs) {
    const metadata = job.metadata as { agent?: { estimatedCostUsd?: unknown } } | null | undefined;
    const jobCost = Number(metadata?.agent?.estimatedCostUsd);
    const jobProcessed = Number(job.processedResources);
    if (Number.isFinite(jobCost) && jobCost >= 0 && jobProcessed > 0) {
      cost += jobCost;
      processed += jobProcessed;
    }
  }
  return processed > 0 ? cost / processed : null;
}

export default function BatchEnrichmentPanel() {
  const { toast } = useToast();
  // The jobs table scrolls sideways inside its card; the shared cue says so.
  const jobsScrollCue = useHorizontalScrollCue();
  const queryClient = useQueryClient();
  const aiDefaults = useAiDefaults();
  const defaultEnrichmentModel = aiDefaults.flowModel("enrichment");
  const defaultBaseUrl = aiDefaults.config?.baseUrl;
  
  const [filter, setFilter] = useState<'all' | 'unenriched'>('unenriched');
  // C6-V5A-02: the field's own text, so it can be emptied; the number is derived.
  const [batchSizeText, setBatchSizeText] = useState("10");
  const [pilot, setPilot] = useState(true);
  const [budgetText, setBudgetText] = useState('');
  const budgetUsd = Number(budgetText);
  const budgetInvalid = !Number.isFinite(budgetUsd) || budgetUsd < 0.01;
  const budgetField = (id: string) => (
    <div className="space-y-2">
      <Label htmlFor={id}>Budget for this job (USD)</Label>
      <Input id={id} type="number" min="0.01" step="0.01" value={budgetText}
        onChange={event => setBudgetText(event.target.value)} required />
      <p className="text-xs text-muted-foreground">
        The SDK checks spend between turns. A final turn can exceed this amount. Use a provider limit for a hard ceiling.
      </p>
    </div>
  );
  // Number, not parseInt: "2.5" must stay 2.5 so the integer rule rejects it
  // instead of silently becoming 2.
  const batchSize = batchSizeText.trim() === "" ? 0 : Number(batchSizeText);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [authToken, setAuthToken] = useState("");
  const [confirmInsecureHttp, setConfirmInsecureHttp] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  // R2-H04 companion: cancel-job confirmation via AlertDialog, not confirm().
  const [jobToCancel, setJobToCancel] = useState<number | null>(null);
  // Run23 NB-040: explicit confirmation before starting a paid enrichment job.
  const [confirmStart, setConfirmStart] = useState(false);
  const [resumePreview, setResumePreview] = useState<JobStatusResponse | null>(null);
  const [showAllJobs, setShowAllJobs] = useState(false);

  const [isPolling, setIsPolling] = useState(false);

  // Audit2 BUG-047: single source of truth for the 1–50 rule so the input can
  // show inline feedback the moment an out-of-range value is typed — the bare
  // min/max attributes never validated anything (999 sat there silently until
  // Start was clicked).
  const batchSizeInvalid = !Number.isInteger(batchSize) || batchSize < 1 || batchSize > 50;
  // Same rules /api/enrichment/start applies, checked before the paid-job
  // dialog can open (the server adds its DNS check on top).
  const baseUrlError = baseUrl.trim() ? baseUrlSyntaxError(baseUrl) : null;
  const authTokenMissing = !!baseUrl.trim() && !baseUrlError && !authToken.trim();
  const insecureHttpUnconfirmed = !!insecureHttpRefusal(baseUrl, confirmInsecureHttp);
  const startConfigInvalid = batchSizeInvalid || !!baseUrlError || authTokenMissing || insecureHttpUnconfirmed;
  const insecureHost = plainHttpHost(baseUrl);
  const customHost = baseUrl.trim() && !baseUrlError ? new URL(baseUrl.trim()).host : null;
  const startHost = customHost ?? aiDefaults.config?.baseUrlHost ?? null;

  const jobsQuery = useQuery<JobsResponse>({
    queryKey: ['/api/enrichment/jobs'],
    refetchInterval: isPolling ? 3000 : false,
    // R5-037: refresh admin data when the operator returns to the tab.
    staleTime: 30_000,
    refetchOnWindowFocus: true
  });
  const {
    data: jobsData,
    error: jobsError,
    isError: jobsIsError,
    isLoading,
    isFetching: jobsIsFetching,
    refetch: refetchJobs,
  } = jobsQuery;
  // A fetch started offline is paused, not failed (sweep NEW-002).
  const jobsUnavailable = queryUnavailableReason(jobsQuery);

  // Run23 NB-046: surface how much of the approved catalog actually has tags.
  // The July bulk import left over half the corpus untagged and there was no
  // admin surface showing the gap.
  const { data: coverage } = useQuery<{
    approvedTotal: number;
    complete: number;
    remaining: number;
    tagged: number;
    untagged: number;
    coveragePct: number;
  }>({
    queryKey: ['/api/admin/enrichment/coverage'],
    refetchInterval: isPolling ? 5000 : false,
    // R5-037: refresh admin data when the operator returns to the tab.
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  const {
    data: selectedJobData,
    error: selectedJobError,
    isError: selectedJobIsError,
    isFetching: selectedJobIsFetching,
    refetch: refetchSelectedJob,
  } = useQuery<JobStatusResponse>({
    queryKey: ['/api/enrichment/jobs', selectedJobId],
    enabled: !!selectedJobId && isDetailsModalOpen,
    // Explicit queryFn — the default fetcher only reads queryKey[0] and would
    // hit the LIST endpoint, leaving selectedJobData.job undefined (stats +
    // config would all render defaults).
    queryFn: async () => {
      const res = await apiFetch(`/api/enrichment/jobs/${selectedJobId}`, { credentials: 'include' });
      if (!res.ok) throw new ApiError(res.status, `Failed to fetch enrichment job ${selectedJobId}: ${res.status}`);
      return res.json();
    },
    refetchInterval: isDetailsModalOpen ? 5000 : false
  });

  const startMutation = useMutation({
    mutationFn: async (config: {
      filter: 'all' | 'unenriched';
      batchSize: number;
      pilot: boolean;
      budgetUsd: number;
      model?: string;
      baseUrl?: string;
      authToken?: string;
      allowInsecureHttp?: true;
    }) => {
      return await apiRequest('/api/enrichment/start', {
        method: 'POST',
        body: JSON.stringify(config)
      });
    },
    onSuccess: () => {
      setIsPolling(true);
      setAuthToken("");
      setConfirmStart(false);
      void queryClient.invalidateQueries({ queryKey: ['/api/enrichment/jobs'] });
      toast({
        title: "Batch enrichment started",
        description: "AI enrichment job has been queued successfully."
      });
    },
    // The confirmation dialog remains open on failure so the inline error is
    // visible and the operator can retry without reopening/remounting it.
  });

  const resumeMutation = useMutation({
    mutationFn: (preview: JobStatusResponse) => apiRequest(`/api/enrichment/jobs/${preview.job.id}/resume`, {
      method: 'POST',
      body: JSON.stringify({ fingerprint: preview.recovery?.fingerprint, budgetUsd, allowInsecureHttp: !!plainHttpHost(preview.job.baseUrl ?? '') }),
    }),
    onSuccess: () => {
      setResumePreview(null);
      setIsDetailsModalOpen(false);
      setIsPolling(true);
      void queryClient.invalidateQueries({ queryKey: ['/api/enrichment/jobs'] });
      toast({ title: 'Recovery queued as a new job' });
    },
    onError: () => { void queryClient.invalidateQueries({ queryKey: ['/api/enrichment/jobs'] }); },
  });

  const cancelMutation = useMutation({
    mutationFn: async (jobId: number) => {
      return await apiRequest(`/api/enrichment/jobs/${jobId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['/api/enrichment/jobs'] });
      setJobToCancel(null);
      toast({
        title: "Job cancelled",
        description: "Enrichment job has been cancelled."
      });
    },
    // The confirmation dialog remains open on failure so the inline error is
    // visible and the operator can retry without reopening/remounting it.
  });

  const jobs = jobsData?.jobs || [];
  // Until the list arrives, or when it failed with nothing cached, the tiles
  // have no jobs to describe; an empty list would read as idle and zero.
  const jobsUnknownNote = isLoading ? "Loading…" : jobsUnavailable && !jobsData ? "unavailable" : null;
  const visibleJobs = showAllJobs ? jobs : jobs.slice(0, CANONICAL_JOB_ROWS);
  // A missing or failed list response cannot establish whether another job is
  // active. Keep paid launches disabled until the active-job state is known.
  const activeJobStateKnown =
    !isLoading &&
    !jobsIsFetching &&
    !jobsIsError &&
    Array.isArray(jobsData?.jobs);
  // Pending jobs are already accepted by the queue and must keep polling until
  // the worker claims them. Treating only processing as active made queued jobs
  // look idle and left the operator with stale progress.
  const activeJob = jobs.find(job => job.status === 'processing' || job.status === 'pending');
  const hasActiveJob = !!activeJob;

  useEffect(() => {
    setIsPolling(hasActiveJob);
    if (!hasActiveJob && isPolling) void queryClient.invalidateQueries({ queryKey: ['/api/admin/enrichment/coverage'] });
  }, [hasActiveJob, isPolling, queryClient]);

  const startScopeCount = coverage && Number.isInteger(coverage.remaining)
    ? Math.min(pilot ? batchSize : Infinity, filter === 'unenriched' ? coverage.remaining : coverage.approvedTotal)
    : null;
  const startCostPerResource = costPerResource(jobs);

  const handleStartEnrichment = () => {
    if (!activeJobStateKnown) {
      toast({
        title: jobsIsError ? "Unable to check active jobs" : "Checking active jobs",
        description: jobsIsError
          ? "Retry loading job history before starting a paid enrichment job."
          : "Please wait until the current job status is known.",
        variant: jobsIsError ? "destructive" : undefined,
      });
      return;
    }
    if (startConfigInvalid) return;
    // Run23 NB-040: explicit confirmation before starting a paid AI job.
    setBudgetText('');
    setConfirmStart(true);
  };

  const launchEnrichment = () => {
    if (!activeJobStateKnown || hasActiveJob || budgetInvalid) return;
    startMutation.mutate({
      filter,
      batchSize,
      pilot,
      budgetUsd,
      model: model.trim() || defaultEnrichmentModel,
      baseUrl: baseUrl.trim() || undefined,
      authToken: authToken.trim() || undefined,
      allowInsecureHttp: insecureHost && confirmInsecureHttp ? true : undefined,
    });
  };

  // The details dialog is opened from state, so Radix has no trigger to
  // return focus to; remember the button that opened it instead.
  const detailsTriggerRef = useRef<HTMLElement | null>(null);

  const handleViewDetails = (jobId: number, trigger: HTMLElement) => {
    detailsTriggerRef.current = trigger;
    setSelectedJobId(jobId);
    setIsDetailsModalOpen(true);
  };

  const handleCancelJob = (jobId: number) => {
    setJobToCancel(jobId);
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'processing':
        return 'default';
      case 'completed':
        return 'default';
      case 'failed':
        return 'destructive';
      case 'cancelled':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const getStatusBadgeClassName = (status: string) => {
    switch (status) {
      case 'processing':
        return JOB_PROCESSING_CLASS;
      case 'completed':
        return JOB_COMPLETED_CLASS;
      case 'failed':
        return JOB_FAILED_CLASS;
      case 'cancelled':
        return 'bg-secondary text-foreground hover:bg-secondary/80'; /* WP-6 a11y: contrast is now driven by the paired DS surface and text tokens. */
      default:
        return '';
    }
  };

  // BUG-013 (run25): the rate's denominator must match the DISPLAYED processed
  // count (clamped below) — mixing raw and clamped figures produced
  // contradictions like "31/49 ok" beside "32 / 32 processed".
  const calculateSuccessRate = (job: EnrichmentJob) => {
    const total = displayProcessed(job);
    if (total === 0) return 0;
    return Math.round((Math.min(job.successfulResources || 0, total) / total) * 100);
  };

  const calculateProgress = (job: EnrichmentJob) => {
    if (!job.totalResources || job.totalResources === 0) return 0;
    return Math.min(100, Math.round(((job.processedResources || 0) / job.totalResources) * 100));
  };

  // R2-M04: some legacy jobs recorded processed > total (retries were counted
  // twice). Clamp the DISPLAYED processed count so the table never shows
  // impossible "49 / 32" style figures; the raw values stay in the DB.
  const displayProcessed = (job: EnrichmentJob) => {
    const total = job.totalResources || 0;
    const processed = job.processedResources || 0;
    return total > 0 ? Math.min(processed, total) : processed;
  };

  // R2-M06: a "completed" job in which every processed resource failed is a
  // failure from the operator's perspective — badge it as failed.
  // Run17 BUG-029: same for a "completed" job that had work to do but never
  // processed anything (0/N) — "completed" there contradicted the counts.
  // ADM-05: but a completed job whose processed resources were all SKIPPED
  // (0 successful, 0 failed — nothing to do, e.g. already enriched) is NOT a
  // failure. Only treat 0-successful as failed when there were real failures
  // or nothing was processed at all. Skipped != failed.
  const effectiveStatus = (job: EnrichmentJob) => {
    if (job.status === 'completed') {
      const processed = job.processedResources || 0;
      const total = job.totalResources || 0;
      const successful = job.successfulResources || 0;
      const failed = job.failedResources || 0;
      const nothingProcessed = processed === 0 && total > 0;
      if (successful === 0 && (failed > 0 || nothingProcessed)) {
        return 'failed';
      }
    }
    return job.status;
  };

  const estimateTimeRemaining = (job: EnrichmentJob) => {
    if (!job.startedAt || !job.processedResources || job.processedResources === 0) {
      return 'Calculating...';
    }
    
    const elapsed = Date.now() - new Date(job.startedAt).getTime();
    const avgTimePerResource = elapsed / job.processedResources;
    const remaining = (job.totalResources || 0) - job.processedResources;
    const estimatedMs = avgTimePerResource * remaining;
    
    const minutes = Math.floor(estimatedMs / 60000);
    const seconds = Math.floor((estimatedMs % 60000) / 1000);
    
    if (minutes > 0) {
      return `~${minutes}m ${seconds}s`;
    }
    return `~${seconds}s`;
  };

  return (
    <div className="queues-agent queues-agent--enrichment">
      <div className="queues-agent__canonical">
        <div className="queues-agent__stat-strip">
          {(() => {
            // The most recently finished job that enriched anything, whatever
            // its end state: a cancelled run still wrote the resources it
            // reached, while a "completed" run with nothing to do enriched
            // nothing. Jobs arrive newest-created first, which is not the
            // order they finished in.
            let lastEnriching: EnrichmentJob | undefined;
            for (const job of jobs) {
              if (!job.completedAt || (job.successfulResources ?? 0) === 0) continue;
              if (!lastEnriching?.completedAt || new Date(job.completedAt) > new Date(lastEnriching.completedAt)) {
                lastEnriching = job;
              }
            }
            const enrichedCount = lastEnriching?.successfulResources ?? 0;
            return (
              <Stat
                className="queues-agent__stat"
                label="Last enriched"
                value={formatRelativeAgo(lastEnriching?.completedAt ?? null)}
                sub={jobsUnknownNote
                  ?? (lastEnriching
                    ? `batch #${lastEnriching.id} · ${enrichedCount} ${enrichedCount === 1 ? "resource" : "resources"}${lastEnriching.status === "completed" ? "" : ` · ${lastEnriching.status === "budget_stopped" ? "stopped at budget" : lastEnriching.status === "turn_stopped" ? "stopped at turn cap" : lastEnriching.status}`}`
                    : "No recent batch enriched resources")}
              />
            );
          })()}
          <Stat
            className="queues-agent__stat"
            label="Queue"
            value={jobsUnknownNote ? "—" : jobs.filter((job) => job.status === "pending" || job.status === "processing").length}
            sub={jobsUnknownNote ?? (hasActiveJob ? "active" : "idle")}
          />
          <Stat className="queues-agent__stat" label="Avg cost" value={averageBatchCost(jobs)} sub={jobsUnknownNote ?? "per batch"} />
        </div>
        <TableShell
          title="Enrichment jobs"
          sub="LLM-driven metadata enhancement"
          actions={
            <Button
              className="btn primary"
              onClick={handleStartEnrichment}
              disabled={!activeJobStateKnown || hasActiveJob || startMutation.isPending || startConfigInvalid}
              data-testid="button-start-enrichment-canonical"
            >
              {/* The frozen Run job action carries the bolt glyph. */}
              <Zap className="h-3 w-3" aria-hidden="true" />
              Run job
            </Button>
          }
        >
          <TableScrollHint overflows={jobsScrollCue.overflows} className="admin-ops-scroll-hint" data-testid="hint-swipe-enrichment-jobs">
            Swipe the table sideways to see when each job finished and its logs.
          </TableScrollHint>
          <div
            ref={jobsScrollCue.ref}
            onKeyDown={jobsScrollCue.onKeyDown}
            className="queues-agent__canonical-table focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            tabIndex={0}
            role="region"
            aria-label="Enrichment jobs table, scrollable"
            aria-busy={isLoading}
          >
            <table className="table">
              <thead>
                <tr><th>Job</th><th>Status</th><th>Started</th><th>Completed</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {visibleJobs.map((job) => (
                  <tr key={job.id}>
                    <td className="mono queues-agent__cell-mono">#{job.id}</td>
                    <td>
                      <StatusChip status={effectiveStatus(job)} />
                    </td>
                    <td className="mono muted queues-agent__cell-mono queues-agent__cell-muted">{job.startedAt ? new Date(job.startedAt).toLocaleString("en-US") : "—"}</td>
                    <td className="mono muted queues-agent__cell-mono queues-agent__cell-muted">{job.completedAt ? new Date(job.completedAt).toLocaleString("en-US") : "—"}</td>
                    <td className="actions">
                      <button
                        className="btn ghost"
                        onClick={(e) => handleViewDetails(job.id, e.currentTarget)}
                        aria-label={`View logs for job #${job.id}`}
                        data-testid={`button-view-job-${job.id}-canonical`}
                      >
                        Logs
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {jobsUnavailable ? (
              <AdminLoadError
                subject="enrichment jobs"
                error={jobsError}
                offline={jobsUnavailable === "offline"}
                note={jobsData ? "The rows above may be out of date." : undefined}
                onRetry={() => { void refetchJobs(); }}
                retrying={jobsIsFetching}
                className="queues-agent__inline-error"
                testId="error-enrichment-jobs-canonical"
                retryTestId="button-retry-enrichment-jobs-canonical"
              />
            ) : isLoading ? (
              <p className="queues-agent__empty" role="status" data-testid="status-enrichment-jobs-loading">
                <RefreshCw className="mr-2 inline h-4 w-4 animate-spin" aria-hidden="true" />
                Loading jobs…
              </p>
            ) : jobs.length === 0 ? <p className="queues-agent__empty">No enrichment jobs found.</p> : null}
          </div>
          {jobs.length > CANONICAL_JOB_ROWS ? (
            <div className="queues-agent__table-more">
              <Button
                type="button"
                className="btn ghost"
                variant="ghost"
                onClick={() => setShowAllJobs((open) => !open)}
                aria-expanded={showAllJobs}
                data-testid="button-show-all-enrichment-jobs"
              >
                {showAllJobs ? "Show fewer" : `Show all ${jobs.length} jobs`}
              </Button>
            </div>
          ) : null}
        </TableShell>
      </div>
      <details className="queues-agent__more">
        <summary className="btn ghost">Job controls &amp; monitoring</summary>
      <Card className="queues-agent__control-shell">
        <CardHeader>
          <CardTitle className="queues-agent__section-title flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Job Control
          </CardTitle>
          <CardDescription className="queues-agent__section-description">
            Configure and start a new batch enrichment job
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {coverage && (
            <p className="text-sm text-muted-foreground" data-testid="text-tag-coverage">
              Tag coverage: {coverage.tagged.toLocaleString()} of{' '}
              {coverage.approvedTotal.toLocaleString()} approved resources have tags
              ({coverage.coveragePct}%).
              {' '}Verified Haiku 5.5: {coverage.complete?.toLocaleString() ?? 'unknown'} complete,
              {' '}{coverage.remaining?.toLocaleString() ?? 'unknown'} remaining.
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="filter">Filter</Label>
              <Select
                value={filter}
                onValueChange={(value) => setFilter(value as 'all' | 'unenriched')}
                disabled={hasActiveJob}
              >
                <SelectTrigger id="filter" data-testid="select-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Resources (redo completed work)</SelectItem>
                  <SelectItem value="unenriched">Missing verified Haiku 5.5</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Other models do not count toward Haiku 5.5 coverage.
              </p>
              <Label className="flex items-center gap-2">
                <Checkbox checked={pilot} disabled={hasActiveJob} onCheckedChange={checked => setPilot(checked === true)} />
                Stop after one batch
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="batch-size">Batch Size</Label>
              <Input
                id="batch-size"
                type="number"
                min={1}
                max={50}
                value={batchSizeText}
                onChange={(e) => {
                  // Run15 BUG-019: parseInt(...) || 10 coerced 0 to 10, silently
                  // bypassing the 1-50 guard and starting a real job. Keep the
                  // raw text; empty/NaN derives 0 so the 1-50 guard rejects it.
                  setBatchSizeText(e.target.value);
                }}
                disabled={hasActiveJob}
                aria-invalid={batchSizeInvalid}
                aria-describedby={batchSizeInvalid ? "batch-size-error" : "batch-size-help"}
                data-testid="input-batch-size"
              />
              <p id="batch-size-help" className="text-xs text-muted-foreground">
                Resources per batch (1-50)
              </p>
              {batchSizeInvalid && (
                <p
                  id="batch-size-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                  data-testid="error-batch-size"
                >
                  Batch size must be a whole number between 1 and 50.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-md border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowAdvanced(v => !v)}
              className="flex h-auto w-full items-center justify-between whitespace-normal px-3 py-2 text-left text-sm font-medium hover:bg-muted/50"
              disabled={hasActiveJob}
              aria-expanded={showAdvanced}
              aria-controls="advanced-enrichment-region"
              data-testid="button-toggle-advanced-enrichment"
            >
              <span className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-muted-foreground" />
                Custom Model &amp; Endpoint (optional)
              </span>
              {showAdvanced ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </Button>
            {!showAdvanced && (!!baseUrlError || authTokenMissing || insecureHttpUnconfirmed) && (
              <p role="alert" className="border-t px-3 py-2 text-xs font-medium text-destructive" data-testid="error-enrich-endpoint-collapsed">
                The custom endpoint needs fixing before a job can start. Open this section to fix it.
              </p>
            )}
            {showAdvanced && (
              <div id="advanced-enrichment-region" className="space-y-3 border-t px-3 py-3">
                <div className="space-y-2">
                  <Label htmlFor="enrich-model" className="flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-muted-foreground" />Model
                  </Label>
                  <Input
                    id="enrich-model"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder={defaultEnrichmentModel ? `${defaultEnrichmentModel} (default)` : "Default model"}
                    className="font-mono text-xs"
                    disabled={hasActiveJob}
                    data-testid="input-enrich-model"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="enrich-baseurl" className="flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5 text-muted-foreground" />Base URL
                  </Label>
                  <Input
                    id="enrich-baseurl"
                    value={baseUrl}
                    onChange={(e) => { setBaseUrl(e.target.value); setConfirmInsecureHttp(false); }}
                    placeholder={defaultBaseUrl ? `${defaultBaseUrl} (default)` : "Default endpoint"}
                    className="font-mono text-xs"
                    disabled={hasActiveJob}
                    aria-invalid={!!baseUrlError}
                    aria-describedby={baseUrlError ? "enrich-baseurl-error enrich-baseurl-help" : "enrich-baseurl-help"}
                    data-testid="input-enrich-baseurl"
                  />
                  <p id="enrich-baseurl-help" className="text-[11px] text-muted-foreground">http or https; requires an auth token below (over plain http the token is sent unencrypted). Leave blank to use the server's configured endpoint.</p>
                  {baseUrlError && (
                    <p id="enrich-baseurl-error" role="alert" className="text-xs font-medium text-destructive" data-testid="error-enrich-baseurl">
                      {baseUrlError}.
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="enrich-token" className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-muted-foreground" />Auth Token
                  </Label>
                  <Input
                    id="enrich-token"
                    type="password"
                    value={authToken}
                    onChange={(e) => setAuthToken(e.target.value)}
                    placeholder="Required if a base URL is set (blank = server default credentials)"
                    className="font-mono text-xs"
                    autoComplete="off"
                    disabled={hasActiveJob}
                    aria-invalid={authTokenMissing}
                    aria-describedby={authTokenMissing ? "enrich-token-error enrich-token-help" : "enrich-token-help"}
                    data-testid="input-enrich-token"
                  />
                  <p id="enrich-token-help" className="text-[11px] text-muted-foreground">Encrypted at rest (AES-256-GCM). Only the last 4 characters are ever shown afterwards.</p>
                  {authTokenMissing && (
                    <p id="enrich-token-error" role="alert" className="text-xs font-medium text-destructive" data-testid="error-enrich-token">
                      A custom base URL needs an auth token. The platform key is never sent to a custom endpoint.
                    </p>
                  )}
                </div>
                {insecureHost && (
                  <Label htmlFor="enrich-confirm-insecure-http" className="flex min-h-6 max-lg:min-h-11 cursor-pointer items-start gap-2 py-1 font-normal">
                    <Checkbox id="enrich-confirm-insecure-http" checked={confirmInsecureHttp} disabled={hasActiveJob}
                      onCheckedChange={(v) => setConfirmInsecureHttp(v === true)} data-testid="checkbox-enrich-confirm-insecure-http" />
                    <span className="text-xs">Send the auth token to this plain http:// endpoint unencrypted. Anyone on the network path can read it.</span>
                  </Label>
                )}
              </div>
            )}
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <Button
              onClick={handleStartEnrichment}
              disabled={!activeJobStateKnown || hasActiveJob || startMutation.isPending || startConfigInvalid}
             
              data-testid="button-start-enrichment"
            >
              {startMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Enrichment
                </>
              )}
            </Button>
            
            {hasActiveJob ? (
              <Alert live="off" className={`flex-1 ml-4 ${WARN_PANEL_CLASS}`}>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  A job is currently running. Please wait for it to complete.
                </AlertDescription>
              </Alert>
            ) : !activeJobStateKnown && (
              <Alert variant={jobsIsError ? "destructive" : "default"} className="flex-1 ml-4" live={jobsIsError ? "assertive" : "off"}>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {jobsIsError
                    ? "Unable to check for active jobs. Retry Job History before starting a paid enrichment job."
                    : "Checking for active jobs. The paid launch will be enabled when the current status is known."}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {activeJob && (
        <Card className={`queues-agent__active-shell ${INFO_PANEL_CLASS}`}>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <RefreshCw className={`h-5 w-5 animate-spin ${INFO_TEXT_CLASS}`} />
                Active Job Monitor
              </span>
              <Badge className={`queues-agent__status queues-agent__status--warn ${JOB_PROCESSING_CLASS}`}>
                {activeJob.status === 'pending' ? 'Pending' : 'Processing'}
              </Badge>
            </CardTitle>
            <CardDescription>
              Job #{activeJob.id} - Real-time progress tracking
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-mono font-semibold">
                  {calculateProgress(activeJob)}%
                </span>
              </div>
              <Progress 
                value={calculateProgress(activeJob)} 
                className="h-2"
                data-testid="progress-bar"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold font-mono">
                  {activeJob.processedResources || 0} / {activeJob.totalResources || 0}
                </div>
                <div className="text-xs text-muted-foreground">Processed</div>
              </div>
              <div>
                <div className={`text-2xl font-bold font-mono ${OK_TEXT_CLASS}`}>
                  {activeJob.successfulResources || 0}
                </div>
                <div className="text-xs text-muted-foreground">Successful</div>
              </div>
              <div>
                <div className={`text-2xl font-bold font-mono ${BAD_TEXT_CLASS}`}>
                  {activeJob.failedResources || 0}
                </div>
                <div className="text-xs text-muted-foreground">Failed</div>
              </div>
              <div>
                <div className={`text-2xl font-bold font-mono ${WARN_TEXT_CLASS}`}>
                  {activeJob.skippedResources || 0}
                </div>
                <div className="text-xs text-muted-foreground">Skipped</div>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Estimated time remaining: {estimateTimeRemaining(activeJob)}
              </div>
              <Button
                onClick={() => handleCancelJob(activeJob.id)}
                variant="destructive"
                size="sm"
                disabled={cancelMutation.isPending}
                data-testid={`button-cancel-job-${activeJob.id}`}
              >
                {cancelMutation.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 mr-2" />
                    Cancel Job
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="queues-agent__table-shell">
        <CardHeader className="queues-agent__table-heading">
          <CardTitle className="queues-agent__table-title flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Job History
            </span>
            {/* Run16 BUG-072: single text node — the Badge is inline-flex,
                and separate JSX text children become flex items whose
                boundary whitespace is dropped ("31 totaljobs"). */}
            {jobs.length > 0 && (
              <Badge variant="outline" className="queues-agent__status">{`${jobs.length} total jobs`}</Badge>
            )}
          </CardTitle>
          <CardDescription className="queues-agent__table-description">
            Complete history of all enrichment jobs
          </CardDescription>
        </CardHeader>
        <CardContent className="queues-agent__table-body">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : jobsUnavailable ? (
            <AdminLoadError
              subject="enrichment jobs"
              error={jobsError}
              offline={jobsUnavailable === "offline"}
              onRetry={() => { void refetchJobs(); }}
              retrying={jobsIsFetching}
              className="queues-agent__inline-error"
              testId="error-enrichment-jobs"
              retryTestId="button-retry-enrichment-jobs"
            />
          ) : jobs.length === 0 ? (
            <Alert live="off">
              <Info className="h-4 w-4" />
              <AlertDescription>
                No enrichment jobs found. Start your first job above.
              </AlertDescription>
            </Alert>
          ) : (
            // R5-004 (run24): plain two-axis overflow-auto scroller — the
            // Radix ScrollArea viewport clipped horizontal overflow, making
            // Processed/Success Rate/Actions unreachable at ≤768px.
            <div
              className="queues-agent__jobs-scroll max-h-[400px] overflow-auto"
              tabIndex={0}
              role="region"
              aria-label="Job history table, scrollable"
              data-testid="scroller-enrichment-jobs-table"
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Started</TableHead>
                    {/* Run16 BUG-070: "Ended" — failed/cancelled jobs also
                        carry this timestamp, "Completed" implied success. */}
                    <TableHead>Ended</TableHead>
                    <TableHead className="text-center">Processed</TableHead>
                    <TableHead className="text-center">Success Rate</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="font-mono">#{job.id}</TableCell>
                      <TableCell>
                        <Badge
                          variant={getStatusBadgeVariant(effectiveStatus(job))}
                          className={`queues-agent__status ${
                            effectiveStatus(job) === 'completed' ? 'queues-agent__status--ok' :
                            effectiveStatus(job) === 'failed' ? 'queues-agent__status--bad' :
                            effectiveStatus(job) === 'processing' || effectiveStatus(job) === 'pending' || effectiveStatus(job) === 'budget_stopped' || effectiveStatus(job) === 'turn_stopped' ? 'queues-agent__status--warn' :
                            'queues-agent__status--muted'
                          } ${getStatusBadgeClassName(effectiveStatus(job))}`}
                          data-testid={`status-badge-${job.id}`}
                        >
                          {effectiveStatus(job) === 'processing' && (
                            <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                          )}
                          {effectiveStatus(job) === 'completed' && (
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                          )}
                          {(effectiveStatus(job) === 'failed' || effectiveStatus(job) === 'budget_stopped' || effectiveStatus(job) === 'turn_stopped') && (
                            <AlertCircle className="h-3 w-3 mr-1" />
                          )}
                          {effectiveStatus(job) === 'budget_stopped' ? 'stopped at budget' : effectiveStatus(job) === 'turn_stopped' ? 'stopped at turn cap' : effectiveStatus(job)}
                        </Badge>
                        {/* BUG-029: a job stored as "failed" even though every
                            processed resource succeeded reads as a
                            contradiction — say what actually happened. */}
                        {job.status === 'failed' && (job.successfulResources || 0) > 0 && (
                          <span className="block text-[10px] text-muted-foreground mt-1">
                            ended in error after {job.successfulResources}/{job.processedResources || 0} succeeded
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {job.startedAt 
                          ? formatAdminDateTime(job.startedAt)
                          : '-'}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {/* BUG-029 (run18): the Ended cell must show the REAL
                            end timestamp or an explicit "—" — a cancelled job
                            with no recorded end previously showed a bare "-"
                            that read like missing data rather than "never
                            ended". */}
                        {job.completedAt 
                          ? formatAdminDateTime(job.completedAt)
                          : job.status === 'processing' ? 'In progress...' : '—'}
                        {/* BUG-029: some legacy rows recorded "Ended" long after
                            "Started" (the end was stamped when the stale job was
                            cleaned up, not when processing stopped) — annotate
                            instead of presenting impossible date math. */}
                        {job.completedAt && job.startedAt &&
                          new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime() > 24 * 60 * 60 * 1000 && (
                          <span className="block text-[10px] text-muted-foreground mt-1">
                            end recorded at cleanup, not when processing stopped
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        {/* BUG-029 (run18): a completed job with nothing to do
                            showed "0 / 0", which read as a contradiction —
                            say so in words instead. */}
                        {(job.totalResources || 0) === 0 && effectiveStatus(job) !== 'processing' ? (
                          <span className="text-muted-foreground font-sans text-xs">Nothing to process</span>
                        ) : (
                          <>{displayProcessed(job)} / {job.totalResources || 0}</>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {(job.processedResources || 0) === 0 ? (
                          /* R2-M05: no resources processed → no meaningful rate. */
                          <Badge variant="outline" className="text-muted-foreground">
                            N/A
                          </Badge>
                        ) : (job.successfulResources || 0) === 0 &&
                            (job.failedResources || 0) === 0 &&
                            (job.skippedResources || 0) > 0 ? (
                          /* ADM-05: every processed resource was SKIPPED (nothing
                             to do), none failed — a red "0/N ok (0%)" misrepresents
                             a clean run as a failure. Report the skips honestly. */
                           <Badge variant="outline" className={WARN_OUTLINE_CLASS} data-testid={`skipped-rate-${job.id}`}>
                            {job.skippedResources} skipped
                          </Badge>
                        ) : (
                          /* Run17 BUG-029: show the fraction the rate is over —
                             a bare "100%" on a failed job read as a
                             contradiction when only the processed subset
                             succeeded before the job died. */
                          <Badge variant="outline" className={
                             calculateSuccessRate(job) >= 90 ? OK_OUTLINE_CLASS :
                             calculateSuccessRate(job) >= 70 ? WARN_OUTLINE_CLASS :
                             BAD_OUTLINE_CLASS
                          }>
                            {Math.min(job.successfulResources || 0, displayProcessed(job))}/{displayProcessed(job)} ok ({calculateSuccessRate(job)}%)
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          onClick={(e) => handleViewDetails(job.id, e.currentTarget)}
                          variant="ghost"
                          size="sm"
                          aria-label={`View details for job #${job.id}`}
                          data-testid={`button-view-details-${job.id}`}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {/* BUG-013 (run25): say what the numbers mean so "failed" +
                  "10/10 ok (100%)" can't read as a contradiction. */}
              <p className="text-[11px] text-muted-foreground mt-2" data-testid="text-enrichment-legend">
                Processed = resources attempted out of the job's target. Success
                rate = successful ÷ processed (not ÷ target). A job marked
                failed with successes means the run stopped on an error after
                those resources were enriched — open View Details for the error.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
        <DialogContent
          className="queues-agent__dialog max-w-3xl max-h-[80vh]"
          onCloseAutoFocus={(event) => {
            if (!detailsTriggerRef.current?.isConnected) return;
            event.preventDefault();
            detailsTriggerRef.current.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Job Details #{selectedJobId}
            </DialogTitle>
          </DialogHeader>
          
          {selectedJobIsError && (
            <AdminLoadError
              subject="this job's details"
              error={selectedJobError}
              note={selectedJobData?.job ? "The details below may be out of date." : undefined}
              onRetry={() => { void refetchSelectedJob(); }}
              retrying={selectedJobIsFetching}
              className="queues-agent__inline-error"
              testId="error-enrichment-job-detail"
              retryTestId="button-retry-enrichment-job-detail"
            />
          )}
          {selectedJobData?.job && (
            // Radix wraps viewport content in an inline display:table div that
            // grows to the widest descendant's max-content (a long log line or
            // model id), pushing the second grid column off-screen on mobile.
            // Forcing it to block makes everything wrap to the dialog width.
            <ScrollArea className="max-h-[60vh] pr-4" viewportClassName="[&>div]:!block [&>div]:!w-full [&>div]:!min-w-0">
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Configuration
                  </h3>
                  {/* min-w-0 + break-all: a long model id must wrap inside its
                      column, or grid min-content widens the ScrollArea's table
                      wrapper and clips the second column off-screen on mobile. */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm [&>div]:min-w-0">
                    <div>
                      <div className="text-muted-foreground">Filter</div>
                      <div className="font-mono break-all">{selectedJobData.job.filter || 'all'}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Batch Size</div>
                      <div className="font-mono">{selectedJobData.job.batchSize || 10}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Model</div>
                      <div className="font-mono break-words">{usage(selectedJobData.job)?.model ?? selectedJobData.job.model ?? 'Not recorded'}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Base URL</div>
                      <div className="font-mono break-words">{selectedJobData.job.baseUrl || 'Platform default'}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Auth Token</div>
                      <div className="font-mono">{selectedJobData.job.authTokenLast4 ? `••••${selectedJobData.job.authTokenLast4}` : 'Platform key'}</div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Statistics
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                    <div className="text-center p-3 border rounded">
                      <div className="text-2xl font-bold font-mono">
                        {selectedJobData.job.totalResources || 0}
                      </div>
                      <div className="text-xs text-muted-foreground">Total</div>
                    </div>
                    <div className="text-center p-3 border rounded">
                      <div className="text-2xl font-bold font-mono">
                        {selectedJobData.job.processedResources || 0}
                      </div>
                      <div className="text-xs text-muted-foreground">Processed</div>
                    </div>
                    <div className={`text-center p-3 border rounded ${OK_BORDER_CLASS}`}>
                      <div className={`text-2xl font-bold font-mono ${OK_TEXT_CLASS}`}>
                        {selectedJobData.job.successfulResources || 0}
                      </div>
                      <div className="text-xs text-muted-foreground">Successful</div>
                    </div>
                    <div className={`text-center p-3 border rounded ${BAD_BORDER_CLASS}`}>
                      <div className={`text-2xl font-bold font-mono ${BAD_TEXT_CLASS}`}>
                        {selectedJobData.job.failedResources || 0}
                      </div>
                      <div className="text-xs text-muted-foreground">Failed</div>
                    </div>
                    <div className={`text-center p-3 border rounded ${WARN_BORDER_CLASS}`}>
                      <div className={`text-2xl font-bold font-mono ${WARN_TEXT_CLASS}`}>
                        {selectedJobData.job.skippedResources || 0}
                      </div>
                      <div className="text-xs text-muted-foreground">Skipped</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <p>Not processed: {Math.max(0, (selectedJobData.job.totalResources ?? 0) - displayProcessed(selectedJobData.job))}</p>
                  <p>Recorded cost: {usage(selectedJobData.job)?.estimatedCostUsd ? `$${usage(selectedJobData.job)?.estimatedCostUsd}` : 'Not recorded'}
                    {selectedJobData.job.metadata?.inFlight === true || usage(selectedJobData.job)?.costBasis === 'unknown'
                      ? ' · Incomplete usage; check provider charges' : usage(selectedJobData.job)?.costBasis === 'lower_bound' ? ' · Lower bound' : ''}
                  </p>
                  {selectedJobData.recovery && <>
                    <p>{selectedJobData.recovery.eligible} eligible for recovery · {selectedJobData.recovery.excluded} excluded</p>
                    {selectedJobData.recovery.review > 0 && <p>{selectedJobData.recovery.review} excluded because AI usage may have occurred. Review the event log before any new run.</p>}
                    {selectedJobData.recovery.eligible > 0 && <Button
                      disabled={!activeJobStateKnown || hasActiveJob || selectedJobIsError || resumeMutation.isPending}
                      onClick={() => { resumeMutation.reset(); setBudgetText(''); setResumePreview(selectedJobData); }}>
                      Resume unfinished items
                    </Button>}
                  </>}
                </div>

                {selectedJobData.job.processedResourceIds && selectedJobData.job.processedResourceIds.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <CheckCircle2 className={`h-4 w-4 ${OK_TEXT_CLASS}`} />
                        Processed Resources ({selectedJobData.job.processedResourceIds.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedJobData.job.processedResourceIds.slice(0, 50).map((id) => (
                          <Badge key={id} variant="outline" className="font-mono">
                            #{id}
                          </Badge>
                        ))}
                        {selectedJobData.job.processedResourceIds.length > 50 && (
                          <Badge variant="secondary">
                            +{selectedJobData.job.processedResourceIds.length - 50} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {selectedJobData.job.failedResourceIds && selectedJobData.job.failedResourceIds.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <AlertCircle className={`h-4 w-4 ${BAD_TEXT_CLASS}`} />
                        Failed Resources ({selectedJobData.job.failedResourceIds.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedJobData.job.failedResourceIds.slice(0, 50).map((id) => (
                          <Badge key={id} variant="destructive" className="font-mono">
                            #{id}
                          </Badge>
                        ))}
                        {selectedJobData.job.failedResourceIds.length > 50 && (
                          <Badge variant="secondary">
                            +{selectedJobData.job.failedResourceIds.length - 50} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {selectedJobData.job.errorMessage && (
                  <>
                    <Separator />
                    <div>
                      <h3 className={`font-semibold mb-2 flex items-center gap-2 ${BAD_TEXT_CLASS}`}>
                        <AlertCircle className="h-4 w-4" />
                        Error Message
                      </h3>
                      <Alert variant="destructive">
                        <AlertDescription className="font-mono text-sm">
                          {selectedJobData.job.errorMessage}
                        </AlertDescription>
                      </Alert>
                    </div>
                  </>
                )}

                {selectedJobId && (
                  <>
                    <Separator />
                    <AgentCommsGraph
                      jobType="enrichment"
                      jobId={selectedJobId}
                      isActive={selectedJobData.job.status === 'processing' || selectedJobData.job.status === 'pending'}
                    />
                    <Separator />
                    <AgentEventLog
                      jobType="enrichment"
                      jobId={selectedJobId}
                      isActive={selectedJobData.job.status === 'processing' || selectedJobData.job.status === 'pending'}
                    />
                  </>
                )}
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={jobToCancel !== null} onOpenChange={(open) => { if (!open && !cancelMutation.isPending) setJobToCancel(null); }}>
        <AlertDialogContent data-testid="dialog-cancel-job">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this enrichment job?</AlertDialogTitle>
            <AlertDialogDescription>
              Job #{jobToCancel} will stop processing. Resources already enriched
              keep their metadata; unprocessed resources stay unchanged. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {cancelMutation.isError && (
            <Alert variant="destructive" className="queues-agent__inline-error">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{describeWriteError(cancelMutation.error, { outcome: "The job may still be running. Refresh the job list, then try again." })}</AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-job-dismiss" disabled={cancelMutation.isPending}>Keep running</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (jobToCancel !== null) cancelMutation.mutate(jobToCancel);
              }}
              disabled={cancelMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-cancel-job-confirm"
            >
              Cancel job
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Run23 NB-040: explicit confirmation before starting a paid enrichment job. */}
      <AlertDialog open={!!resumePreview} onOpenChange={open => { if (!open && !resumeMutation.isPending) setResumePreview(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Resume job #{resumePreview?.job.id}?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              Start a new paid job for {resumePreview?.recovery?.eligible} eligible resources using {resumePreview?.recovery?.model} on {resumePreview?.job.baseUrl ?? defaultBaseUrl ?? 'the configured endpoint'}.
              Saved, skipped and potentially charged items will not run again.
              {plainHttpHost(resumePreview?.job.baseUrl ?? '') && ' The saved token will be sent over unencrypted HTTP.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {budgetField('recovery-budget')}
          {resumeMutation.isError && <p role="alert">Recovery not confirmed. Close this dialog and refresh job history before retrying.</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resumeMutation.isPending}>Cancel</AlertDialogCancel>
            <Button disabled={budgetInvalid || !resumePreview || resumeMutation.isPending || resumeMutation.isError || !activeJobStateKnown || hasActiveJob}
              onClick={() => resumePreview && resumeMutation.mutate(resumePreview)}>Confirm paid recovery</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmStart} onOpenChange={(open) => { if (!open && !startMutation.isPending) setConfirmStart(false); }}>
        <AlertDialogContent data-testid="dialog-confirm-enrichment">
          <AlertDialogHeader>
            <AlertDialogTitle>Start enrichment job?</AlertDialogTitle>
            <AlertDialogDescription>
              This starts a Claude AI enrichment run over {filter === 'unenriched' ? 'resources missing verified Haiku 5.5' : 'all resources, including completed work'}
              {' '}in batches of {batchSize} on {startHost ?? "the server's configured endpoint"}{customHost ? " (custom endpoint)" : ""}.
              {' '}Model: {model.trim() || defaultEnrichmentModel || 'Waiting for model configuration'}. The job runs in the background and incurs real API cost.
              {insecureHost && ` The auth token goes to ${insecureHost} over plain http, unencrypted.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1 text-center text-sm sm:text-left" data-testid="text-enrichment-scope">
            {startScopeCount === null ? (
              <p className="text-muted-foreground">
                The number of matching resources couldn&apos;t be loaded, so this run&apos;s size is unknown.
              </p>
            ) : startScopeCount === 0 ? (
              <p>No resources match this filter, so there is nothing to enrich.</p>
            ) : (
              <>
                <p>
                  It will process up to <strong>{startScopeCount.toLocaleString()}</strong>{' '}
                  {startScopeCount === 1 ? 'resource' : 'resources'}
                  {pilot ? ' (one batch only).' : ` in up to ${Math.ceil(startScopeCount / batchSize).toLocaleString()} batches based on current coverage.`}
                  {' '}Manually protected resources and invalid URLs remain visible in coverage but are excluded from processing.
                </p>
                {startCostPerResource !== null && (
                  <p className="text-muted-foreground">
                    Recent runs cost about ${startCostPerResource.toFixed(3)} per resource, so this run
                    could cost around ${(startCostPerResource * startScopeCount).toFixed(2)}. You can cancel it while it runs.
                  </p>
                )}
              </>
            )}
          </div>
          {budgetField('enrichment-budget')}
          {startMutation.isError && (
            <Alert variant="destructive" className="queues-agent__inline-error">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{describeWriteError(startMutation.error, { outcome: "The job may not have started. Check the job list before starting another." })}</AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-enrichment-start" disabled={startMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                launchEnrichment();
              }}
              disabled={budgetInvalid || startMutation.isPending || !activeJobStateKnown || hasActiveJob || !startScopeCount || !(model.trim() || defaultEnrichmentModel)}
              data-testid="button-confirm-enrichment-start"
            >
              {startMutation.isPending ? "Starting…" : "Start enrichment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </details>
    </div>
  );
}
