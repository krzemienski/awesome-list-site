import { lazy, Suspense, useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Info,
  XCircle,
  TrendingUp,
  Link2,
  AlertTriangle
} from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { formatAdminDateTime, formatAdminDate } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useKeepPressedInView } from "@/hooks/use-keep-pressed-in-view";
import { apiRequest } from "@/lib/queryClient";
import { describeWriteError } from "@/lib/apiError";
import { useToast } from "@/hooks/use-toast";
import type { LinkHealthJob, LinkHealthCheck } from "@shared/schema";
import { AdminOpsTable as Table, StatusChip, TableShell } from "@/components/admin/AdminOpsPrimitives";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { queryUnavailableReason } from "@/lib/query-availability";
import LinkReportsPanel from "@/components/admin/LinkReportsPanel";
import LinkRemediationPanel from "@/components/admin/LinkRemediationPanel";
import "@/styles/pages/admin-ops-github-links.css";
import type { LinkHealthTrendPoint } from "@/components/admin/LinkHealthTrendChart";

const LinkHealthTrendChart = lazy(() => import("@/components/admin/LinkHealthTrendChart"));

interface LinkHealthStatusResponse {
  success: boolean;
  job: LinkHealthJob | null;
}

interface LinkHealthHistoryResponse {
  success: boolean;
  jobs: LinkHealthJob[];
}

type CheckWithResource = LinkHealthCheck & {
  redirected: boolean;
  resource?: {
    id: number;
    title: string;
    category: string;
  };
};

interface BrokenLinksResponse {
  success: boolean;
  checks: CheckWithResource[];
}

// C3-V5B-06: both problem-link tables name and link the resource the same way.
function ResourceTitle({ check }: { check: CheckWithResource }) {
  if (!check.resource) return <>{`Resource #${check.resourceId}`}</>;
  return (
    <a href={`/resource/${check.resource.id}`} className="inline-flex min-h-6 max-lg:min-h-11 max-lg:min-w-11 items-center hover:underline">
      {check.resource.title}
    </a>
  );
}

/**
 * Link-health colors use the global DS status constants:
 * DS-OK: var(--status-ok) ok / var(--status-warn) warn / var(--status-bad) bad / var(--status-info) info / var(--status-info-2) info-2.
 */
const JOB_PROCESSING_CLASS = 'bg-[var(--status-info)] text-black hover:bg-[var(--status-info)]/90 animate-pulse'; // DS-OK: cyan info (DS chart/info constant)
const JOB_COMPLETED_CLASS = 'bg-[var(--status-ok)] text-black hover:bg-[var(--status-ok)]/90'; // DS-OK: status ok
const JOB_FAILED_CLASS = 'bg-[var(--status-bad)] text-black hover:bg-[var(--status-bad)]/90'; // DS-OK: status bad
const OK_TEXT_CLASS = 'text-[var(--status-ok)]'; // DS-OK: status ok
const WARN_TEXT_CLASS = 'text-[var(--status-warn)]'; // DS-OK: status warn
const BAD_TEXT_CLASS = 'text-[var(--status-bad)]'; // DS-OK: status bad
const INFO_TEXT_CLASS = 'text-[var(--status-info)]'; // DS-OK: cyan info (DS chart/info constant)
const INFO_PANEL_CLASS = 'border-[var(--status-info)]/20 bg-[var(--status-info)]/5'; // DS-OK: cyan info (DS chart/info constant)

type StatusTone = 'ok' | 'warn' | 'bad';

// One status -> tone map for stat cards, summary counters, chips and badges:
// hard failures are bad, reachable-but-questionable links are warn.
const LINK_STATUS_TONE: Record<string, StatusTone> = {
  healthy: 'ok',
  redirect: 'warn',
  timeout: 'warn',
  suspect: 'warn',
  broken: 'bad',
  dns_failure: 'bad',
};
const TONE_TEXT_CLASS: Record<StatusTone, string> = { ok: OK_TEXT_CLASS, warn: WARN_TEXT_CLASS, bad: BAD_TEXT_CLASS };
const statusTone = (status: string): StatusTone => LINK_STATUS_TONE[status] ?? 'warn';

// Never round a partial result up to 100%: one decimal, floored.
const formatHealthPercentage = (healthy: number, total: number) => {
  if (total <= 0) return '0';
  if (healthy >= total) return '100';
  return (Math.floor((healthy / total) * 1000) / 10).toFixed(1);
};

// A check is dated by when it finished. One still running has no finish time,
// so it is dated by its start and `finished` lets the label say so.
const checkTime = (job: LinkHealthJob) =>
  job.completedAt
    ? { at: job.completedAt, finished: true }
    : { at: job.startedAt ?? job.createdAt, finished: false };

// Whole minutes a finished scan ran, or null when it has no start or end time.
const scanMinutes = (job: LinkHealthJob) =>
  job.startedAt && job.completedAt
    ? Math.max(1, Math.round((new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime()) / 60_000))
    : null;

const formatMinutes = (minutes: number) => {
  const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (minutes < 60) return plural(minutes, 'minute');
  const rest = minutes % 60;
  return `${plural(Math.floor(minutes / 60), 'hour')}${rest ? ` ${plural(rest, 'minute')}` : ''}`;
};

export default function LinkHealthDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<'all' | 'broken' | 'timeout' | 'redirect' | 'suspect'>('all');
  const [isPolling, setIsPolling] = useState(false);
  // Run23 NB-040: explicit confirmation before starting a link-check job.
  const [confirmRun, setConfirmRun] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const moreRef = useKeepPressedInView(showDetails);
  // F10: cancelling a running scan is destructive to its progress — confirm.
  const [confirmCancel, setConfirmCancel] = useState(false);

  const statusQuery = useQuery<LinkHealthStatusResponse>({
    queryKey: ['/api/admin/link-health/status'],
    refetchInterval: isPolling ? 3000 : 60000
  });
  const { data: statusData, isLoading: isStatusLoading, error: statusErrorValue, isFetching: statusFetching, refetch: retryStatus } = statusQuery;

  const historyQuery = useQuery<LinkHealthHistoryResponse>({
    queryKey: ['/api/admin/link-health/history'],
    // R5-037: refresh admin data when the operator returns to the tab.
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
  const { data: historyData, isLoading: isHistoryLoading, error: historyErrorValue, isFetching: historyFetching, refetch: retryHistory } = historyQuery;

  // R4-044: fetch the full problem-links set once and filter client-side so the
  // summary counters and the table rows are driven by the SAME dataset. The old
  // server-filtered query made the counters (from the job record) reconcile
  // against a different/stale set than the visible rows.
  const linksQuery = useQuery<BrokenLinksResponse>({
    queryKey: ['/api/admin/link-health/broken-links'],
    queryFn: () => apiRequest('/api/admin/link-health/broken-links'),
    // R5-037: refresh admin data when the operator returns to the tab.
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
  const { data: brokenLinksData, isLoading: isLinksLoading, error: linksErrorValue, isFetching: linksFetching, refetch: retryLinks } = linksQuery;

  // BUG-014 (run25): current approved-catalog size, used to state the check's
  // honest scope (a completed job's totalLinks snapshots the catalog at check
  // start and goes stale as the catalog grows).
  const coverageQuery = useQuery<{ approvedTotal: number }>({
    queryKey: ['/api/admin/enrichment/coverage'],
    staleTime: 60_000,
  });
  const { data: coverageData, error: coverageErrorValue, isFetching: coverageFetching, refetch: retryCoverage } = coverageQuery;
  // A fetch started offline is paused, not failed (sweep NEW-002): treat both
  // as "can't show data" so no empty state reads as a completed-scan result.
  const statusUnavailable = queryUnavailableReason(statusQuery);
  const historyUnavailable = queryUnavailableReason(historyQuery);
  const linksUnavailable = queryUnavailableReason(linksQuery);
  const coverageUnavailable = queryUnavailableReason(coverageQuery);
  const statusError = statusUnavailable !== null;
  const historyError = historyUnavailable !== null;
  const linksError = linksUnavailable !== null;
  const coverageError = coverageUnavailable !== null;
  const approvedTotal = coverageData?.approvedTotal;

  const runCheckMutation = useMutation({
    mutationFn: async (): Promise<unknown> => {
      return await apiRequest('/api/admin/link-health/run', {
        method: 'POST'
      });
    },
    onSuccess: () => {
      setIsPolling(true);
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/status'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/history'] });
      toast({
        title: "Link health check started",
        description: "The system is now checking all resource links."
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to start check",
        description: describeWriteError(error, { fallback: "An error occurred while starting the link health check.", outcome: "The scan may not have started. Check its status before starting another." }),
        variant: "destructive"
      });
    }
  });

  // F10: cancel the running scan; the server aborts in-flight requests and
  // keeps the previous completed results.
  const cancelScanMutation = useMutation({
    mutationFn: async (jobId: number): Promise<unknown> =>
      apiRequest(`/api/admin/link-health/jobs/${jobId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/status'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/history'] });
      toast({ title: "Link health scan cancelled", description: "Previous completed results remain available." });
    },
    onError: (error: Error) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/status'] });
      toast({
        title: "Could not cancel the scan",
        description: describeWriteError(error, { fallback: "The cancel request failed.", outcome: "The scan may still be running. Please try again." }),
        variant: "destructive",
      });
    },
  });

  const latestJob = statusData?.job;
  const latestJobTime = latestJob ? checkTime(latestJob) : null;
  // BUG-031 (run18): the history endpoint can echo the same job multiple times
  // (one row per job×check join), which plotted duplicate trend points for a
  // single run — dedupe by job id in the render layer.
  const jobs = Array.from(
    new Map((historyData?.jobs ?? []).map((j) => [j.id, j])).values()
  );
  // R4-043: a job can sit in 'pending' before it starts 'processing' — treat
  // both as in-progress so the panel never presents a stale all-clear/last-run
  // summary while a sweep is queued or running.
  const isJobInProgress = latestJob?.status === 'processing' || latestJob?.status === 'pending';
  const isActiveJob = isJobInProgress;
  const isTerminalWithoutResults = latestJob?.status === 'failed' || latestJob?.status === 'cancelled';
  // R4-044: one source of truth. The table filters this client-side; the
  // summary counters tally the same API array. The recent-failures table
  // includes problem statuses and review flags, while the residual problem
  // table intentionally keeps every problem record available to its filters.
  const listedLinks = brokenLinksData?.checks ?? [];
  // A healthy link is listed only for redirecting, which is not a problem.
  const allProblemLinks = listedLinks.filter((c) => c.status !== 'healthy');
  const redirectedLinks = listedLinks.filter((c) => c.redirected);
  const recentFailures = allProblemLinks.filter(
    (check) =>
      check.flaggedForReview ||
      check.status === 'broken' ||
      check.status === 'dns_failure' ||
      check.status === 'timeout',
  );
  // A failed status or problem-link read means the empty lists below are
  // unverified — never present them as an all-clear.
  const problemLinksUnverified = statusError || linksError;
  const brokenLinks = statusFilter === 'all'
    ? allProblemLinks
    : statusFilter === 'redirect'
    ? redirectedLinks
    : allProblemLinks.filter((c) =>
        statusFilter === 'broken'
          ? c.status === 'broken' || c.status === 'dns_failure'
          : c.status === statusFilter
      );

  // R4-044: problem counters tally the SAME array the table renders, so they
  // always reconcile with the visible rows (dns_failure folds into Broken,
  // matching the table's badge semantics). Total and Healthy are the check's
  // own recorded counts: deriving either from the listed problems miscounts
  // the checks the table excludes (resources deleted since the scan).
  const countByStatus = (statuses: string[]) =>
    allProblemLinks.filter((c) => statuses.includes(c.status)).length;
  // R5-009 (run24): while a check runs, the in-progress job's counters are all
  // zero — binding the summary cards to it read as "0 healthy / 0% health" for
  // the whole ~20-minute sweep. Keep showing the LAST COMPLETED job's results
  // (with a "last completed" note) until the new run lands.
  // The status read can know a finished scan before the history does.
  const lastCompletedJob = (latestJob ? [latestJob, ...jobs] : jobs)
    .filter((job) => job.status === 'completed')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  const summaryJob = lastCompletedJob;
  const lastScanMinutes = lastCompletedJob ? scanMinutes(lastCompletedJob) : null;
  // The listed rows are those of the last completed scan, also while a new scan
  // runs or after one was cancelled. The totals saved on the job include links
  // already hidden from the catalog, so they are only the fallback.
  const countsFromListedLinks = summaryJob !== undefined;
  // Counts shown before their sources resolve would flip once they land, and an
  // empty list read before problem links arrive is not an all-clear.
  const countsLoading = isStatusLoading || isHistoryLoading || (countsFromListedLinks && isLinksLoading);
  const summaryCounts = {
    total: summaryJob?.checkedLinks || 0,
    healthy: summaryJob?.healthyLinks || 0,
    ...(countsFromListedLinks && brokenLinksData
      ? {
          broken: countByStatus(['broken', 'dns_failure']),
          redirect: redirectedLinks.length,
          timeout: countByStatus(['timeout']),
          suspect: countByStatus(['suspect']),
        }
      : {
          broken: summaryJob?.brokenLinks || 0,
          redirect: summaryJob?.redirectLinks ?? null,
          timeout: summaryJob?.timeoutLinks || 0,
          suspect: summaryJob?.suspectLinks || 0,
        }),
  };

  // Total and Healthy come from the scan; the problem counts come from the
  // rows still listed, which are the approved ones. The gap is the scan's other
  // links: ones remediation archived (scans keep checking them, so they can be
  // restored) and ones removed or changed since. The summary names all three.
  const unlistedLinks = Math.max(
    0,
    summaryCounts.total -
      (summaryCounts.healthy + summaryCounts.broken + summaryCounts.timeout + summaryCounts.suspect),
  );

  useEffect(() => {
    setIsPolling(isJobInProgress);
    if (!isActiveJob && latestJob && ['completed', 'failed', 'cancelled'].includes(latestJob.status)) {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/history'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/broken-links'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/link-health/remediation'] });
    }
    // A short scan can finish between two polls, so a new id with the same status counts too.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- latestJob object identity changes every poll; keying on id and status is intentional
  }, [isActiveJob, latestJob?.id, latestJob?.status]);

  const calculateHealthPercentage = (job: LinkHealthJob | null | undefined) =>
    formatHealthPercentage(job?.healthyLinks || 0, job?.totalLinks || 0);

  const calculateProgress = (job: LinkHealthJob | null | undefined) => {
    if (!job?.totalLinks || job.totalLinks === 0) return 0;
    return Math.round(((job.checkedLinks || 0) / job.totalLinks) * 100);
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
        return 'bg-muted text-foreground hover:bg-muted/80';
      default:
        return '';
    }
  };

  const getHealthStatusIcon = (status: string) => {
    const className = `h-4 w-4 ${TONE_TEXT_CLASS[statusTone(status)]}`;
    switch (status) {
      case 'healthy':
        return <CheckCircle2 className={className} />;
      case 'redirect':
        return <TrendingUp className={className} />;
      case 'broken':
        return <XCircle className={className} />;
      case 'timeout':
        return <Clock className={className} />;
      case 'dns_failure':
        return <AlertCircle className={className} />;
      case 'suspect':
        return <AlertTriangle className={className} />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  // Failed/cancelled runs never finished counting, so plotting their partial
  // healthy count would draw a false drop to ~0%. Trend completed runs only.
  const trendJobs = jobs.filter((job) => job.status === 'completed').slice(0, 10).reverse();
  const trendTimes = trendJobs.map((job) => checkTime(job).at);
  const trendDates = trendTimes.map(formatAdminDate);
  const trendNeedsTime = new Set(trendDates).size < trendDates.length;
  const trendData: LinkHealthTrendPoint[] = trendJobs.map((job, i) => ({
    date: trendNeedsTime ? formatAdminDateTime(trendTimes[i]) : trendDates[i],
    healthy: ((job.healthyLinks || 0) / (job.totalLinks || 1)) * 100,
    broken: ((job.brokenLinks || 0) / (job.totalLinks || 1)) * 100,
    redirect: job.redirectLinks === null ? null : (job.redirectLinks / (job.totalLinks || 1)) * 100,
    timeout: ((job.timeoutLinks || 0) / (job.totalLinks || 1)) * 100,
  }));

  // One load-error banner names every failed request; Retry re-runs them all.
  const failedLinkHealthParts = [
    { failed: statusError, unavailable: statusUnavailable, label: "scan status", error: statusErrorValue, fetching: statusFetching, retry: retryStatus },
    { failed: historyError, unavailable: historyUnavailable, label: "scan history", error: historyErrorValue, fetching: historyFetching, retry: retryHistory },
    { failed: linksError, unavailable: linksUnavailable, label: "problem links", error: linksErrorValue, fetching: linksFetching, retry: retryLinks },
    { failed: coverageError, unavailable: coverageUnavailable, label: "catalog coverage", error: coverageErrorValue, fetching: coverageFetching, retry: retryCoverage },
  ].filter((part) => part.failed);

  return (
    <div className="ops-link-health">
      {failedLinkHealthParts.length > 0 && (
        <AdminLoadError
          subject={failedLinkHealthParts.map((part) => part.label).join(", ")}
          error={failedLinkHealthParts[0].error}
          offline={failedLinkHealthParts.every((part) => part.unavailable === "offline")}
          note="Previously loaded results may be out of date; missing counts are not evidence of healthy links."
          onRetry={() => failedLinkHealthParts.forEach((part) => { void part.retry(); })}
          retrying={failedLinkHealthParts.some((part) => part.fetching)}
          testId="alert-link-health-error"
          retryTestId="button-retry-link-health"
        />
      )}
      {((statusError && !statusData) || (historyError && !historyData) || (linksError && !brokenLinksData) || (coverageError && !coverageData)) ? <p className="text-sm text-muted-foreground">Link health results will appear once the failed requests load.</p> : <>
      {/* F09/F10: the latest scan's state is always visible — a running scan
          can be cancelled, and a failed or cancelled scan states its reason
          while the counts below are labelled as the previous completed scan. */}
      {latestJob && isActiveJob && (
        <div className="card ops-link-health__job-banner" role="status" data-testid="link-health-job-running">
          <p>
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />{" "}
            Scan #{latestJob.id} running — {(latestJob.checkedLinks || 0).toLocaleString()} of{" "}
            {(latestJob.totalLinks || 0).toLocaleString()} links checked ({calculateProgress(latestJob)}%).
          </p>
          <Button
            variant="outline"
            onClick={() => { if (!cancelScanMutation.isPending) setConfirmCancel(true); }}
            aria-disabled={cancelScanMutation.isPending}
            aria-busy={cancelScanMutation.isPending}
            data-testid="button-cancel-running-scan"
          >
            {cancelScanMutation.isPending ? "Cancelling…" : "Cancel running scan"}
          </Button>
        </div>
      )}
      {latestJob && isTerminalWithoutResults && (
        <div
          className="card ops-link-health__job-banner ops-link-health__job-banner--terminal"
          role={latestJob.status === 'failed' ? 'alert' : 'status'}
          data-testid={`link-health-job-${latestJob.status}`}
        >
          <div>
            <p>
              <strong>Scan #{latestJob.id} {latestJob.status === 'failed' ? 'failed' : 'was cancelled'}</strong>
              {latestJob.completedAt ? ` at ${formatAdminDateTime(latestJob.completedAt)}` : ''}:{" "}
              <span data-testid="link-health-job-reason">{latestJob.errorMessage || 'No reason was recorded.'}</span>
            </p>
            <p>
              {lastCompletedJob
                ? `Counts and problem links below are from the previous completed scan (#${lastCompletedJob.id}, ${formatAdminDateTime(checkTime(lastCompletedJob).at)}).`
                : historyError
                  ? "Scan history couldn't be loaded, so the previous completed scan is unknown."
                  : isHistoryLoading
                    ? 'Loading the previous completed scan…'
                    : 'No scan has completed yet, so there are no verified results to show.'}
            </p>
          </div>
          <Button
            onClick={() => { if (!runCheckMutation.isPending) setConfirmRun(true); }}
            aria-disabled={runCheckMutation.isPending}
            data-testid="button-link-health-rerun"
          >
            Run scan again
          </Button>
        </div>
      )}
      {/* Until a scan completes there are no measured counts; zeros here
          read as "0 healthy links", so the tiles show a dash instead. */}
      {!countsLoading && !lastCompletedJob && !historyError && !(latestJob && isTerminalWithoutResults) && (
        <p className="text-sm text-muted-foreground" data-testid="link-health-no-results">
          No scan has completed yet. Counts appear here when a scan finishes.
        </p>
      )}
      <div className="ops-link-health__stat-grid" aria-label="Link health status summary" aria-busy={countsLoading}>
        {([
          ["Healthy", summaryCounts.healthy, statusTone("healthy")],
          ["Redirect", summaryCounts.redirect, statusTone("redirect")],
          ["Broken", summaryCounts.broken, statusTone("broken")],
          ["Timeout", summaryCounts.timeout, statusTone("timeout")],
          ["Suspect", summaryCounts.suspect, statusTone("suspect")],
        ] as const).map(([label, value, tone]) => (
          <div key={label} className={`card ops-link-health__stat-card ops-link-health__stat-card--${tone}`}>
            <div className="mono ops-link-health__stat-label">{label}</div>
            <div>{countsLoading
              ? <><span className="skeleton inline-block h-[1em] w-16 align-middle" aria-hidden="true" /><span className="sr-only">Loading</span></>
              : !lastCompletedJob ? <span aria-label="No result yet">—</span> : value === null ? <span aria-label="Not counted">—</span> : typeof value === "number" ? value.toLocaleString() : value}</div>
          </div>
        ))}
      </div>
      {countsLoading ? (
        <p className="text-xs text-muted-foreground" role="status" data-testid="status-link-health-loading">
          Loading link health results…
        </p>
      ) : lastCompletedJob ? (
        <p className="text-xs text-muted-foreground" data-testid="text-link-health-count-source">
          {countsFromListedLinks && brokenLinksData
            ? `Counts are from scan #${lastCompletedJob.id} (${formatAdminDateTime(checkTime(lastCompletedJob).at)}). Healthy is the total saved when the scan finished; Broken, Redirect, Timeout and Suspect count only resources still in the catalog, so the cards can add up to slightly more than the live catalog. Redirect counts links that end at a different address; each is also in one of the other cards.${
                (lastCompletedJob.brokenLinks ?? 0) !== summaryCounts.broken
                  ? ` When it finished, the scan recorded ${(lastCompletedJob.brokenLinks ?? 0).toLocaleString()} broken; ${summaryCounts.broken.toLocaleString()} of those resources are still listed.`
                  : ""
              }`
            : `Counts are the totals saved when scan #${lastCompletedJob.id} finished (${formatAdminDateTime(checkTime(lastCompletedJob).at)}). Redirect links are also counted in another card.`}
        </p>
      ) : null}

      <LinkRemediationPanel />

      <LinkReportsPanel />

      {/* Summary Card */}
      {showDetails && <Card className="ops-link-health__summary-card">
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Link Health Summary
            </span>
            {latestJob && (
              <StatusChip status={latestJob.status} className={getStatusBadgeClassName(latestJob.status)}>
                {latestJob.status === 'processing' && (
                  <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                )}
                {latestJob.status}
              </StatusChip>
            )}
          </CardTitle>
          <CardDescription>
            {latestJobTime
              ? `${latestJobTime.finished ? 'Last check:' : 'Check started'} ${formatAdminDateTime(latestJobTime.at)}`
              : isStatusLoading
                ? 'Loading the last check…'
                : statusError
                ? 'Last check unavailable'
                : 'No link health checks performed yet'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isStatusLoading ? (
            <div className="flex items-center justify-center py-8" aria-busy="true">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Loading the last check</span>
            </div>
          ) : latestJob ? (
            <>
              {isActiveJob && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-mono font-semibold">
                        {calculateProgress(latestJob)}%
                      </span>
                    </div>
                    <Progress
                      value={calculateProgress(latestJob)}
                      className="h-2"
                    />
                  </div>
                  <Separator />
                </>
              )}

              {summaryJob && summaryJob !== latestJob && (
                <p className="text-xs text-muted-foreground" data-testid="text-summary-last-completed">
                  {isJobInProgress
                    ? 'Showing results from the last completed check'
                    : `This check ${latestJob.status === 'failed' ? 'failed' : 'was cancelled'} before it finished. Results below are from the last completed check`}{' '}
                  (scan #{summaryJob.id}, {formatAdminDateTime(checkTime(summaryJob).at)})
                  {isJobInProgress ? ' while the current check runs.' : '.'}
                </p>
              )}
              {approvedTotal != null && summaryCounts.total > 0 && (
                <p className="text-xs text-muted-foreground" data-testid="text-linkhealth-scope">
                  Scope: {summaryJob && summaryJob !== latestJob ? `scan #${summaryJob.id}` : 'this check'} covered {summaryCounts.total.toLocaleString()} resource URLs
                  {summaryCounts.total < approvedTotal
                    ? ` — the catalog has since grown to ${approvedTotal.toLocaleString()} approved resources, so run a new check for full coverage.`
                    : " (the approved catalog, and links archived as broken, at check time)."}
                </p>
              )}
              <div className="ops-link-health__summary-meta" aria-label="Detailed link counts">
                <span data-testid="counter-total-links">Checked {summaryCounts.total.toLocaleString()}</span>
                <span className={TONE_TEXT_CLASS[statusTone('healthy')]} data-testid="counter-healthy-links">
                  Healthy {summaryCounts.healthy.toLocaleString()}
                </span>
                <span className={TONE_TEXT_CLASS[statusTone('broken')]} data-testid="counter-broken-links">
                  Broken {summaryCounts.broken.toLocaleString()}
                </span>
                <span className={TONE_TEXT_CLASS[statusTone('redirect')]} data-testid="counter-redirect-links">
                  Redirects {summaryCounts.redirect?.toLocaleString() ?? "not counted"}
                </span>
                <span className={TONE_TEXT_CLASS[statusTone('timeout')]} data-testid="counter-timeout-links">
                  Timeouts {summaryCounts.timeout.toLocaleString()}
                </span>
                <span className={TONE_TEXT_CLASS[statusTone('suspect')]} data-testid="counter-suspect-links">
                  Suspect {summaryCounts.suspect.toLocaleString()}
                </span>
              </div>
              {unlistedLinks > 0 && (
                <p className="text-xs text-muted-foreground" data-testid="text-linkhealth-unlisted">
                  Checked is every link the scan covered. {unlistedLinks.toLocaleString()} of them {unlistedLinks === 1 ? "belongs to a resource that is" : "belong to resources that are"} archived, removed or given a new address, so Healthy plus the problem counts adds up to {(summaryCounts.total - unlistedLinks).toLocaleString()}.
                </p>
              )}

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Health Percentage</div>
                  {/* R4-044: derived from the same summaryCounts dataset. */}
                  <div className="text-3xl font-bold font-mono">
                    {summaryCounts.total > 0
                      ? formatHealthPercentage(summaryCounts.healthy, summaryCounts.total)
                      : calculateHealthPercentage(summaryJob)}%
                  </div>
                </div>
                {/* BUG-024 (run19): default themed Button — the hardcoded
                    blue palette override was off-theme against the DS accent. */}
                <Button
                  onClick={() => setConfirmRun(true)}
                  disabled={isActiveJob || runCheckMutation.isPending}
                >
                  {runCheckMutation.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Activity className="h-4 w-4 mr-2" />
                      Run Check Now
                    </>
                  )}
                </Button>
              </div>

              {isActiveJob && (
                <Alert live="off" className={INFO_PANEL_CLASS}>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Link health check is currently running. Please wait for it to complete.
                  </AlertDescription>
                </Alert>
              )}
            </>
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">
                No link health data available yet
              </p>
              <Button
                onClick={() => setConfirmRun(true)}
                disabled={runCheckMutation.isPending}
              >
                {runCheckMutation.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    <Activity className="h-4 w-4 mr-2" />
                    Run Link Check
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>}

      {showDetails && trendData.length > 0 && (
        <Suspense
          fallback={
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Link Health Trends
                </CardTitle>
                <CardDescription>
                  Health status trends across the last {trendData.length} completed{" "}
                  {trendData.length === 1 ? "check" : "checks"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground" aria-busy="true">
                  Loading trend chart…
                </div>
              </CardContent>
            </Card>
          }
        >
          <LinkHealthTrendChart data={trendData} />
        </Suspense>
      )}

      <TableShell
        title="Recent failures"
        sub="Broken, DNS and timeout failures plus links flagged for review from the last sweep"
        className="ops-link-health__flagged-card"
        actions={
          /* The server only checks the whole catalog, so there is no per-row
             recheck — one action states what it actually runs. */
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmRun(true)}
            disabled={isJobInProgress}
            data-testid="button-link-health-run-full"
          >
            Run full check
          </Button>
        }
      >
          {recentFailures.length === 0 ? (
            <div className="ops-link-health__flagged-table-wrap" aria-busy={isStatusLoading || isLinksLoading}>
              <table className="table">
                <thead>
                  <tr><th>Resource</th><th>URL</th><th>Status</th><th>Last checked</th></tr>
                </thead>
              </table>
              <p className="ops-link-health__empty" role="status" data-testid="text-recent-failures-empty">
                {problemLinksUnverified
                  ? "Recent failures couldn't be loaded. This is not evidence that links are healthy."
                  : isStatusLoading || isLinksLoading
                  ? "Loading recent failures…"
                  : isJobInProgress
                  ? "Recent failures will appear when the current check completes."
                  : latestJob
                    ? "No recent failures or review flags were found."
                    : "No link check has been run yet."}
              </p>
            </div>
          ) : (
            <div className="ops-link-health__flagged-table-wrap">
              <Table className="table" scrollLabel="Recent failures table, scrollable">
                <TableHeader>
                  <TableRow>
                    <TableHead>Resource</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last checked</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentFailures.map((check) => (
                    <TableRow key={`flagged-${check.id}`}>
                      <TableCell className="ops-link-health__resource-cell">
                        <ResourceTitle check={check} />
                        {check.resource?.category && (
                          <span className="mt-1 block text-xs text-muted-foreground">{check.resource.category}</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[24rem]">
                        <a
                          href={check.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex min-h-7 max-lg:min-h-11 items-center font-mono text-xs hover:underline ${INFO_TEXT_CLASS}`}
                          title={check.url}
                        >
                          <span className="min-w-0 truncate">{check.url}</span>
                        </a>
                        {check.errorMessage && (
                          <span className="mt-1 block truncate text-xs text-muted-foreground" title={check.errorMessage}>
                            {check.errorMessage}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className={`chip ${statusTone(check.status)} ops-link-health__failure-chip`}>
                          {check.status.replace(/_/g, " ")}
                        </span>
                      </TableCell>
                      <TableCell className="ops-link-health__checked-cell">
                        {formatAdminDateTime(check.lastCheckedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
      </TableShell>

      <div className="admin-ops-more ops-link-health__more-row">
        <button
          ref={moreRef}
          type="button"
          className="btn ghost"
          onClick={() => setShowDetails((visible) => !visible)}
          aria-expanded={showDetails}
          data-testid="button-link-health-more"
        >
          {showDetails ? "Less" : "More"}
        </button>
      </div>

      {showDetails && <Card className="ops-link-health__problem-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Link2 className="h-5 w-5" />
              Problem Links
            </span>
            {brokenLinks.length > 0 && (
              <Badge variant="outline">
                {brokenLinks.length} {statusFilter === 'redirect' ? 'redirects' : 'issues'}
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Links that require attention from the latest sweep.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as 'all' | 'broken' | 'timeout' | 'redirect' | 'suspect')}
            >
              {/* C5-V5B-02: size to the selected label (as C5-V2-02 did for the
                  explorer sort) — a fixed 200px clipped "Suspect (takeover/parked)". */}
              <SelectTrigger className="w-auto min-w-[200px]" aria-label="Filter by link status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Issues</SelectItem>
                <SelectItem value="broken">Broken Links</SelectItem>
                <SelectItem value="timeout">Timeouts</SelectItem>
                <SelectItem value="redirect">Redirects</SelectItem>
                <SelectItem value="suspect">Suspect (takeover/parked)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isStatusLoading || isLinksLoading ? (
            <div className="flex items-center justify-center py-8" aria-busy="true">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : brokenLinks.length === 0 ? (
            <Alert live="off">
              <Info className="h-4 w-4" />
              <AlertDescription>
                {/* Run16 BUG-043: don't claim "all links are healthy" when no
                    link check has ever run — there is no data to back it. */}
                {/* BUG-030 (run18): reference the button by its ACTUAL label —
                    the empty-state summary button reads "Run Link Check", not
                    "Run Check Now", so the instruction now matches. */}
                {/* R4-043: never claim an all-clear while a check is still
                    running — results aren't in yet, so say so instead. */}
                {problemLinksUnverified
                  ? "Problem links couldn't be loaded. This is not evidence that links are healthy."
                  : !latestJob
                  ? 'No link check has been run yet. Click "Run Link Check" to scan the catalog.'
                  : isJobInProgress
                    ? 'Link check in progress — results will appear here when it completes.'
                    : statusFilter === 'all'
                      ? 'No problem links found. All links are healthy!'
                      : `No ${statusFilter} links found.`
                }
              </AlertDescription>
            </Alert>
          ) : (
            // R5-004 (run24): plain two-axis overflow-auto scroller — the
            // Radix ScrollArea viewport clipped horizontal overflow, making
            // right-hand columns unreachable at ≤768px.
            <div className="max-h-[400px] overflow-auto" data-testid="scroller-link-health-table">
              <Table className="table" scrollLabel="Problem links table, scrollable">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Status</TableHead>
                    <TableHead>Resource</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead className="text-center">Failures</TableHead>
                    <TableHead className="text-center">Flagged</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {brokenLinks.map((check) => (
                    <TableRow key={check.id}>
                      <TableCell>
                        <StatusChip status={statusTone(check.status)}>
                          {getHealthStatusIcon(check.status)}
                          <span className="ml-1">{check.status}</span>
                        </StatusChip>
                      </TableCell>
                      <TableCell className="font-medium">
                        <ResourceTitle check={check} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {check.resource?.category ?? '-'}
                      </TableCell>
                      <TableCell className="text-sm font-mono max-w-md">
                        <a
                          href={check.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex min-h-7 max-lg:min-h-11 items-center hover:underline ${INFO_TEXT_CLASS}`}
                        >
                          <span className="min-w-0 truncate">{check.url}</span>
                        </a>
                        {check.redirected && (
                          <div className="text-xs text-muted-foreground truncate" title={check.finalUrl}>
                            Ends at {check.finalUrl}
                          </div>
                        )}
                        {/* Suspicion detail (why the heuristic fired) or fetch error */}
                        {check.errorMessage && (
                          <div className="text-xs text-muted-foreground truncate" title={check.errorMessage}>
                            {check.errorMessage}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        {check.consecutiveFailures || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {check.flaggedForReview ? (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            Flagged
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>}

      <AlertDialog open={confirmCancel} onOpenChange={(open) => { if (!open) setConfirmCancel(false); }}>
        <AlertDialogContent data-testid="dialog-confirm-cancel-scan">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel the running scan?</AlertDialogTitle>
            <AlertDialogDescription>
              In-flight link requests stop immediately and this scan's partial results are discarded.
              The previous completed scan stays available, and you can start a new scan right away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-keep-scan">Keep scanning</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmCancel(false);
                if (latestJob && isActiveJob) cancelScanMutation.mutate(latestJob.id);
              }}
              data-testid="button-confirm-cancel-scan"
            >
              Cancel scan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Run23 NB-040: explicit confirmation before starting a link-check job. */}
      <AlertDialog open={confirmRun} onOpenChange={(open) => { if (!open) setConfirmRun(false); }}>
        <AlertDialogContent data-testid="dialog-confirm-link-check">
          <AlertDialogHeader>
            <AlertDialogTitle>Run link health check?</AlertDialogTitle>
            <AlertDialogDescription>
              This checks the URL of every approved resource in the catalog
              {approvedTotal != null ? ` (currently ${approvedTotal.toLocaleString()})` : ""} against the
              live web. The job runs in the background.{" "}
              {lastCompletedJob && lastScanMinutes !== null
                ? `The last full scan (#${lastCompletedJob.id}, ${lastCompletedJob.checkedLinks.toLocaleString()} links) took ${formatMinutes(lastScanMinutes)}.`
                : "How long it takes depends on the catalog size and how quickly each site answers; a large catalog can take over an hour."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-link-check">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { setConfirmRun(false); runCheckMutation.mutate(); }}
              data-testid="button-confirm-link-check"
            >
              Run check
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>}
    </div>
  );
}
