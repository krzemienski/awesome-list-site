import { AudienceReport } from "./AudienceReport";
import { useQuery } from "@tanstack/react-query";
import { auditActionInfo } from "@shared/auditActions";
import type { UseQueryResult } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { EnrichmentJob, LinkHealthJob } from "@shared/schema";
import StatStatusChip from "@/components/admin/canonical/StatusChip";
import TableShell from "@/components/admin/canonical/TableShell";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { formatRelativeAgo, maskEmail } from "@/lib/utils";
import "@/styles/pages/admin-overview.css";

interface OverviewStats {
  users?: number;
  resources?: number;
  journeys?: number;
  pendingApprovals?: number;
  pendingEdits?: number;
  totalPublic?: number;
  totalPending?: number;
  totalRejected?: number;
}

interface AdminOverviewProps {
  stats?: OverviewStats;
}

interface AuditEntry {
  id: number;
  resourceId: number | null;
  originalResourceId: number | null;
  action: string;
  performedBy: string | null;
  performedByEmail: string | null;
  notes: string | null;
  resourceTitle: string | null;
  changes?: Record<string, unknown> | null;
  createdAt: string | null;
}

/**
 * Same target identity the audit tab renders: the recorded title when the log
 * carries one, otherwise the resource number, otherwise "System".
 */
const auditTarget = (entry: AuditEntry): string => {
  const changes = entry.changes ?? null;
  const nested = changes?.resource;
  const title = (nested && typeof nested === "object" && typeof (nested as { title?: unknown }).title === "string"
    ? (nested as { title: string }).title
    : typeof changes?.title === "string"
      ? changes.title
      : "").trim();
  if (title) return title;
  const label = (changes?.target as { label?: unknown } | undefined)?.label;
  if (typeof label === "string" && label) return label;
  if (entry.resourceTitle) return entry.resourceTitle;
  const id = entry.originalResourceId ?? entry.resourceId;
  return id ? `#${id}` : entry.notes ?? "System";
};

interface AuditResponse {
  logs: AuditEntry[];
  total: number;
}

interface OperationsHealth {
  status?: "ready" | "degraded";
  readiness?: {
    lastProbe?: {
      ready?: boolean;
      durationMs?: number;
      checkedAt?: string;
      reason?: string;
    } | null;
  };
}

interface GithubQueueItem {
  id: number;
  status: string;
  createdAt: string;
  processedAt?: string | null;
  errorMessage?: string | null;
}

interface GithubQueueResponse {
  total: number;
  items: GithubQueueItem[];
}

interface GithubHistoryItem {
  id: number;
  status?: string;
  createdAt: string | null;
  commitMessage?: string | null;
}

interface LinkHistoryResponse {
  success: boolean;
  jobs: LinkHealthJob[];
}

// Same payload the Link Health tab reads: problem links of the latest
// completed scan whose resources are still listed.
interface BrokenLinksResponse {
  success: boolean;
  checks: { status: string }[];
}

interface EnrichmentResponse {
  success: boolean;
  jobs: EnrichmentJob[];
}

interface CategorySummary {
  id?: number;
  name: string;
  slug?: string;
  icon?: string | null;
  resourceCount?: number;
}

type HealthState = "ok" | "warn" | "bad" | "unknown";

/**
 * The frozen admin uses one glyph per top-level category. The public
 * categories endpoint intentionally returns taxonomy and approved counts, not
 * presentation metadata, so keep this small canonical mapping at the panel
 * boundary rather than changing the shared/API category contract.
 */
import { CATEGORY_GLYPHS as CATEGORY_ICONS } from "@/lib/category-glyph";

const categoryIcon = (category: CategorySummary) =>
  category.icon ?? (category.slug ? CATEGORY_ICONS[category.slug] : undefined) ?? "◆";

interface HealthRow {
  label: string;
  detail: string;
  state: HealthState;
  /** A job is pending or processing right now; a finished, stopped or cancelled run is not. */
  working?: boolean;
}

const ACTIVITY_ROWS = 6;
const TOP_CATEGORY_ROWS = 5;

// A sync older than this no longer says the catalog is current.
const GITHUB_SYNC_STALE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const title = (value: string) =>
  value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const auditActor = (entry: AuditEntry) => {
  if (entry.performedByEmail) return maskEmail(entry.performedByEmail);
  return entry.performedBy ?? "system";
};

const dateValue = (value: string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
};

/** One relative-age vocabulary across the admin surface (Database, Enrichment, Overview). */
const relativeAge = (value: string | null | undefined) => formatRelativeAgo(value);

const dateLabel = relativeAge;

const latestByDate = <T extends { createdAt?: string | null }>(items: T[]) =>
  [...items].sort(
    (left, right) =>
      (dateValue(right.createdAt)?.getTime() ?? 0) -
      (dateValue(left.createdAt)?.getTime() ?? 0),
  )[0];

function operationHealthRow(
  query: UseQueryResult<OperationsHealth>,
): HealthRow {
  if (query.isPending) {
    return { label: "Database", detail: "checking…", state: "unknown" };
  }
  if (query.isError || !query.data) {
    return { label: "Database", detail: "unavailable", state: "bad" };
  }
  const probe = query.data.readiness?.lastProbe;
  const ready = query.data.status === "ready" && probe?.ready !== false;
  return {
    label: "Database",
    detail: ready
      ? `ready${probe?.durationMs === undefined ? "" : ` · ${probe.durationMs}ms`}`
      : `degraded${probe?.reason ? ` · ${probe.reason}` : ""}`,
    state: ready ? "ok" : "bad",
  };
}

function renderHealthRows(
  operations: UseQueryResult<OperationsHealth>,
  githubQueue: UseQueryResult<GithubQueueResponse>,
  githubHistory: UseQueryResult<GithubHistoryItem[]>,
  linkStatus: UseQueryResult<{ success: boolean; job: LinkHealthJob | null }>,
  linkHistory: UseQueryResult<LinkHistoryResponse>,
  brokenLinks: UseQueryResult<BrokenLinksResponse>,
  ai: UseQueryResult<{ status?: string }>,
  enrichment: UseQueryResult<EnrichmentResponse>,
): HealthRow[] {
  const database = operationHealthRow(operations);
  const activeGithub = githubQueue.data?.items
    .filter((item) => item.status === "pending" || item.status === "processing")
    .sort(
      (left, right) =>
        (dateValue(right.createdAt)?.getTime() ?? 0) -
        (dateValue(left.createdAt)?.getTime() ?? 0),
    )[0];
  const latestGithub = latestByDate(githubHistory.data ?? []);

  let github: HealthRow;
  if (githubQueue.isPending || githubHistory.isPending) {
    github = { label: "GitHub sync", detail: "checking…", state: "unknown" };
  } else if (githubQueue.isError || githubHistory.isError) {
    github = { label: "GitHub sync", detail: "unavailable", state: "bad" };
  } else if (activeGithub) {
    github = {
      label: "GitHub sync",
      detail: `${title(activeGithub.status)} · ${relativeAge(activeGithub.createdAt)}`,
      state: "warn",
      working: true,
    };
  } else if (latestGithub?.status === "failed") {
    github = {
      label: "GitHub sync",
      detail: `failed · ${relativeAge(latestGithub.createdAt)}`,
      state: "bad",
    };
  } else if (latestGithub) {
    const syncedAt = dateValue(latestGithub.createdAt)?.getTime();
    const stale = syncedAt === undefined || Date.now() - syncedAt > GITHUB_SYNC_STALE_DAYS * DAY_MS;
    github = {
      label: "GitHub sync",
      detail: stale
        ? `last sync ${relativeAge(latestGithub.createdAt)}`
        : `${title(latestGithub.status ?? "completed")} · ${relativeAge(latestGithub.createdAt)}`,
      state: stale ? "warn" : "ok",
    };
  } else {
    github = { label: "GitHub sync", detail: "no runs", state: "unknown" };
  }

  const completedLinks = (linkHistory.data?.jobs ?? [])
    .filter((job) => job.status === "completed")
    .sort(
      (left, right) =>
        (dateValue(right.completedAt ?? right.createdAt)?.getTime() ?? 0) -
        (dateValue(left.completedAt ?? left.createdAt)?.getTime() ?? 0),
    );
  const lastCompletedLink = completedLinks[0];
  const currentLink = linkStatus.data?.job;
  let link: HealthRow;
  if (linkStatus.isPending || linkHistory.isPending || brokenLinks.isPending) {
    link = { label: "Link checker", detail: "checking…", state: "unknown" };
  } else if (linkStatus.isError || linkHistory.isError || brokenLinks.isError || linkStatus.data?.success === false) {
    link = { label: "Link checker", detail: "unavailable", state: "bad" };
  } else if (currentLink?.status === "pending" || currentLink?.status === "processing") {
    link = {
      label: "Link checker",
      detail: `${title(currentLink.status)} · ${relativeAge(currentLink.createdAt)}`,
      state: "warn",
      working: true,
    };
  } else if (currentLink?.status === "failed" || currentLink?.status === "cancelled") {
    link = {
      label: "Link checker",
      detail: `${title(currentLink.status)} · ${relativeAge(currentLink.createdAt)}`,
      state: "bad",
    };
  } else if (lastCompletedLink) {
    // The job's own brokenLinks also counts links whose resources were hidden
    // or removed since the scan. Count what the Link Health tab shows as Broken.
    const broken = (brokenLinks.data?.checks ?? []).filter(
      (check) => check.status === "broken" || check.status === "dns_failure",
    ).length;
    link = {
      label: "Link checker",
      detail: `last ${relativeAge(lastCompletedLink.completedAt ?? lastCompletedLink.createdAt)}${broken ? ` · ${broken} broken` : ""}`,
      state: broken ? "warn" : "ok",
    };
  } else {
    link = { label: "Link checker", detail: "no completed runs", state: "unknown" };
  }

  let aiRow: HealthRow;
  if (ai.isPending) {
    aiRow = { label: "Researcher API", detail: "checking…", state: "unknown" };
  } else if (ai.isError || !ai.data) {
    // A failed refetch keeps the last good body in ai.data; it no longer
    // describes the API, so read it the same way as the Database row.
    aiRow = { label: "Researcher API", detail: "unavailable", state: "bad" };
  } else if (ai.data.status !== "healthy") {
    aiRow = {
      label: "Researcher API",
      detail: ai.data.status ? title(ai.data.status) : "unavailable",
      state: "bad",
    };
  } else {
    aiRow = { label: "Researcher API", detail: "healthy", state: "ok" };
  }

  // Like the link checker, health reflects the queue now: active work, else the
  // most recent run. Failures already followed by successful runs are history.
  let enrichmentRow: HealthRow;
  const jobs = enrichment.data?.jobs ?? [];
  const activeJobs = jobs.filter((job) => job.status === "pending" || job.status === "processing").length;
  const jobTime = (job: EnrichmentJob) => dateValue(String(job.createdAt ?? ""))?.getTime() ?? 0;
  const latestJob = [...jobs].sort((left, right) => jobTime(right) - jobTime(left))[0];
  if (enrichment.isPending) {
    enrichmentRow = { label: "Enrichment queue", detail: "checking…", state: "unknown" };
  } else if (enrichment.isError || enrichment.data?.success === false) {
    enrichmentRow = { label: "Enrichment queue", detail: "unavailable", state: "bad" };
  } else if (activeJobs) {
    enrichmentRow = {
      label: "Enrichment queue",
      detail: `${activeJobs} active`,
      state: "warn",
      working: true,
    };
  } else if (latestJob) {
    const status = latestJob.status ?? "completed";
    const finished = String(latestJob.completedAt ?? latestJob.createdAt ?? "");
    enrichmentRow = {
      label: "Enrichment queue",
      detail: `last run ${status === "budget_stopped" ? "stopped at budget" : status === "turn_stopped" ? "stopped at turn cap" : status} · ${relativeAge(finished)}`,
      // An admin cancelling a run is a choice, not a fault.
      state: status === "failed" ? "bad" : status === "budget_stopped" || status === "turn_stopped" ? "warn" : "ok",
    };
  } else {
    enrichmentRow = { label: "Enrichment queue", detail: "no runs", state: "unknown" };
  }

  return [database, github, link, enrichmentRow, aiRow];
}

/**
 * The canonical overview deliberately contains only the four metric cards
 * (rendered by AdminStats) and these three source-backed panels: last-six
 * activity, operational health, and top-five category counts.
 */
export default function AdminOverview({ stats }: AdminOverviewProps) {
  const audit = useQuery<AuditResponse>({
    queryKey: ["/api/admin/audit-logs", "overview-last-six"],
    queryFn: () => apiRequest("/api/admin/audit-logs?limit=6&offset=0"),
    staleTime: 30_000,
  });
  const operations = useQuery<OperationsHealth>({
    queryKey: ["/api/admin/operations/health"],
    queryFn: () => apiRequest("/api/admin/operations/health"),
    staleTime: 30_000,
  });
  const ai = useQuery<{ status?: string }>({
    queryKey: ["/api/health/ai"],
    queryFn: () => apiRequest("/api/health/ai"),
    staleTime: 30_000,
  });
  const githubQueue = useQuery<GithubQueueResponse>({
    queryKey: ["/api/github/sync-status"],
    queryFn: () => apiRequest("/api/github/sync-status"),
    staleTime: 30_000,
  });
  const githubHistory = useQuery<GithubHistoryItem[]>({
    queryKey: ["/api/github/sync-history"],
    queryFn: () => apiRequest("/api/github/sync-history"),
    staleTime: 30_000,
  });
  const linkStatus = useQuery<{ success: boolean; job: LinkHealthJob | null }>({
    queryKey: ["/api/admin/link-health/status"],
    queryFn: () => apiRequest("/api/admin/link-health/status"),
    staleTime: 30_000,
  });
  const linkHistory = useQuery<LinkHistoryResponse>({
    queryKey: ["/api/admin/link-health/history"],
    queryFn: () => apiRequest("/api/admin/link-health/history"),
    staleTime: 30_000,
  });
  const enrichment = useQuery<EnrichmentResponse>({
    queryKey: ["/api/enrichment/jobs"],
    queryFn: () => apiRequest("/api/enrichment/jobs?limit=100"),
    staleTime: 30_000,
  });
  // Same key as the Link Health tab, so both read one cached response.
  const brokenLinks = useQuery<BrokenLinksResponse>({
    queryKey: ["/api/admin/link-health/broken-links"],
    queryFn: () => apiRequest("/api/admin/link-health/broken-links"),
    staleTime: 30_000,
  });
  // Same key and default fetcher as the metric strip (AdminStats), so a Retry
  // in either section recovers both.
  const categories = useQuery<CategorySummary[]>({
    queryKey: ["/api/categories"],
    staleTime: 60_000,
  });

  const healthRows = renderHealthRows(
    operations,
    githubQueue,
    githubHistory,
    linkStatus,
    linkHistory,
    brokenLinks,
    ai,
    enrichment,
  );
  // A failed health request renders its row as "unavailable"; say why and
  // offer one Retry for every failed request.
  const healthQueries: UseQueryResult<unknown>[] = [
    operations,
    githubQueue,
    githubHistory,
    linkStatus,
    linkHistory,
    brokenLinks,
    ai,
    enrichment,
  ];
  const failedHealthQueries = healthQueries.filter((query) => query.isError);
  const healthSubtitle = healthRows.some((row) => row.state === "bad")
    ? "One or more systems need attention"
    : healthRows.some((row) => row.state === "unknown")
      ? "Checking current readiness"
      // A job that is running is also a "warn" row with `working` set, so a
      // warn row that is not working is the one that needs a look and must
      // come first, or a running job would hide it.
      : healthRows.some((row) => row.state === "warn" && !row.working)
        ? "Some systems need a look"
        : healthRows.some((row) => row.working)
          ? "Some systems are still working"
          : "All systems nominal";
  const topCategories = (categories.data ?? [])
    .filter((category) => (category.resourceCount ?? 0) > 0)
    .sort((left, right) => (
      (right.resourceCount ?? 0) - (left.resourceCount ?? 0)
      || left.name.localeCompare(right.name)
    ))
    .slice(0, TOP_CATEGORY_ROWS);
  const categoryMax = Math.max(1, ...topCategories.map((category) => category.resourceCount ?? 0));

  return (
    <div className="admin-overview admin-overview-canonical" data-testid="admin-overview">
      <AudienceReport />
      <div className="admin-canonical-overview-grid">
        <TableShell
          title="Recent activity"
          subtitle={`Latest ${ACTIVITY_ROWS} events`}
          className="admin-panel admin-activity"
          testId="admin-overview-activity"
        >
          {audit.isPending ? (
            // Reserve the six two-line rows the loaded list fills, so the
            // panels below do not jump down (and off the fold) when it arrives.
            <div className="admin-canonical-activity-list admin-table-wrap relative" aria-busy="true">
              <p className="admin-canonical-empty absolute inset-x-0 top-0">Loading activity…</p>
              {Array.from({ length: ACTIVITY_ROWS }, (_, index) => (
                <div key={index} className="admin-canonical-activity-row invisible" aria-hidden="true">
                  <span className="admin-canonical-activity-id">TX#00000</span>
                  <span className="admin-canonical-activity-actor">a•••@example.com</span>
                  <span className="admin-canonical-activity-action">auth login</span>
                  <span className="admin-canonical-activity-target">Signed in with Clerk</span>
                  <span className="admin-canonical-activity-time">1m ago</span>
                </div>
              ))}
            </div>
          ) : audit.isError ? (
            <AdminLoadError
              subject="recent activity"
              error={audit.error}
              onRetry={() => { void audit.refetch(); }}
              retrying={audit.isFetching}
              testId="alert-overview-activity-error"
              retryTestId="button-retry-overview-activity"
            />
          ) : audit.data?.logs.length ? (
            <div className="admin-canonical-activity-list admin-table-wrap">
              {audit.data.logs.slice(0, ACTIVITY_ROWS).map((entry) => (
                <div key={entry.id} className="admin-canonical-activity-row">
                  <span className="admin-canonical-activity-id">
                    TX#{entry.id}
                  </span>
                  <span className="admin-canonical-activity-actor">
                    {auditActor(entry)}
                  </span>
                  <span className="admin-canonical-activity-action">
                    {auditActionInfo(entry.action).label}
                  </span>
                  <span className="admin-canonical-activity-target" title={auditTarget(entry)}>
                    {auditTarget(entry)}
                  </span>
                  <span className="admin-canonical-activity-time">
                    {dateLabel(entry.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="admin-canonical-empty">No audit activity recorded.</p>
          )}
        </TableShell>

        <TableShell
          title="System health"
          subtitle={healthSubtitle}
          className="admin-panel"
          testId="admin-overview-health"
        >
          <div className="admin-canonical-health-list admin-health-grid">
            {healthRows.map(({ label, detail, state }) => (
              <div
                key={label}
                className="admin-canonical-health-row admin-health-card"
                data-testid={`health-${label === "Link checker"
                  ? "linkhealth"
                  : label === "Researcher API"
                    ? "researcher"
                    : label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <StatStatusChip
                  status={state}
                  dot
                  className="admin-canonical-health-dot"
                  label={`${label}: ${state}`}
                />
                <span>{label}</span>
                <span>{detail}</span>
              </div>
            ))}
          </div>
          {failedHealthQueries.length > 0 ? (
            <AdminLoadError
              subject={failedHealthQueries.length === healthQueries.length ? "system health" : "some health checks"}
              error={failedHealthQueries[0].error}
              note="Rows marked unavailable could not be checked."
              onRetry={() => failedHealthQueries.forEach((query) => { void query.refetch(); })}
              retrying={failedHealthQueries.some((query) => query.isFetching)}
              className="mt-3"
              testId="alert-overview-health-error"
              retryTestId="button-retry-overview-health"
            />
          ) : null}
        </TableShell>

        <TableShell
          title="Top categories"
          subtitle="By resource count"
          className="admin-panel"
          testId="admin-overview-categories"
        >
          {/* The five rows a full list fills are always laid out (invisible) in
              the same grid cell as the current state, so the panels below do
              not move between loading, a short list, an empty list and an error. */}
          <div className="grid">
          <div className="admin-canonical-category-list invisible [grid-area:1/1]" aria-hidden="true">
            {Array.from({ length: TOP_CATEGORY_ROWS }, (_, index) => (
              <div key={index} className="admin-canonical-category-row">
                <div className="admin-canonical-category-label">
                  <span>Category name</span>
                  <strong>0,000</strong>
                </div>
                <div className="admin-canonical-category-track" />
              </div>
            ))}
          </div>
          <div className="min-w-0 [grid-area:1/1]">
          {categories.isPending ? (
            <p className="admin-canonical-empty" aria-busy="true">Loading categories…</p>
          ) : categories.isError ? (
            <AdminLoadError
              subject="top categories"
              error={categories.error}
              onRetry={() => { void categories.refetch(); }}
              retrying={categories.isFetching}
              testId="alert-overview-categories-error"
              retryTestId="button-retry-overview-categories"
            />
          ) : topCategories.length ? (
            <div className="admin-canonical-category-list">
              {topCategories.map((category, index) => {
                const count = category.resourceCount ?? 0;
                return (
                  <div
                    key={category.id ?? category.slug ?? category.name}
                    className="admin-canonical-category-row"
                    data-testid={`top-category-${index + 1}`}
                  >
                    <div className="admin-canonical-category-label">
                      <span>
                        <span aria-hidden="true">{categoryIcon(category)} </span>
                        {category.name}
                      </span>
                      <strong>{count.toLocaleString()}</strong>
                    </div>
                    <div className="admin-canonical-category-track" aria-hidden="true">
                      <span
                        className={`admin-canonical-category-bar admin-canonical-category-bar--${index === 0 ? "accent" : `ink-${index}`}`}
                        style={{ width: `${Math.max(2, (count / categoryMax) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="admin-canonical-empty">No categories have approved resources.</p>
          )}
          </div>
          </div>
        </TableShell>
      </div>
    </div>
  );
}