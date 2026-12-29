import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/queryClient";
import { formatRelativeAgo, maskEmail } from "@/lib/utils";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye, Search, RefreshCw } from "lucide-react";
import { parseIntInRange, PG_INT4_MAX } from "@shared/validation";
import {
  AdminOpsScrollArea as ScrollArea,
  AdminOpsTable as Table,
  StatusChip,
  TableShell,
} from "@/components/admin/AdminOpsPrimitives";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import "@/styles/pages/admin-ops-users-audit.css";
import "@/styles/pages/admin-ops-audit.css";
import { auditActionInfo } from "@shared/auditActions";
import { apiFetch } from "@/lib/api-fetch";
import { queryUnavailableReason } from "@/lib/query-availability";

interface AuditLogEntry {
  id: number;
  resourceId: number | null;
  originalResourceId: number | null;
  action: string;
  performedBy: string | null;
  performedByEmail: string | null;
  resourceTitle: string | null;
  changes: Record<string, any> | null;
  notes: string | null;
  createdAt: string | null;
}

interface AuditLogsResponse {
  logs: AuditLogEntry[];
  total: number;
}

/** The entry's note, with the recorded rejection reason when the note leaves it out. */
const entryNote = ({ notes, changes }: AuditLogEntry): string => {
  const reason = typeof changes?.reason === "string" ? changes.reason.trim() : "";
  const note = notes ?? "";
  if (!reason || note.includes(reason)) return note;
  return note ? `${note}: ${reason}` : reason;
};

/* User-management and journey entries carry their own target identity in
   `changes.target` (copied at write time so it survives deletion). User
   targets are emails, so they follow the same mask as the actor column. */
const recordedTarget = (changes: AuditLogEntry["changes"]): string | null => {
  // Category rows store the whole item, so its name is the target.
  const named = [changes?.after, changes?.category, changes?.subcategory, changes?.subSubcategory]
    .find((value) => value && typeof value === "object" && typeof value.name === "string");
  if (named) return named.name;
  const target = changes?.target;
  if (!target || typeof target !== "object") return null;
  if (target.type === "user") {
    return typeof target.email === "string" && target.email
      ? `User ${maskEmail(target.email)}`
      : `User ${String(target.id ?? "").slice(0, 12)}`;
  }
  if (target.type === "journey") {
    return typeof target.label === "string" ? `Journey: ${target.label}` : `Journey #${target.id}`;
  }
  return typeof target.label === "string" && target.label ? target.label : null;
};

/** Recorded values can hold an email address; the log shows people masked. */
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const maskEmails = (text: string): string => text.replace(EMAIL, (email) => maskEmail(email));

const LIMIT_OPTIONS = ["25", "50", "100", "200"];

export default function AuditTab() {
  const [resourceIdFilter, setResourceIdFilter] = useState("");
  const [limit, setLimit] = useState("25");
  const [appliedFilter, setAppliedFilter] = useState<string>("");
  const [appliedLimit, setAppliedLimit] = useState("25");
  // Run16 BUG-083: clicking a row opens a detail view with the full payload.
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [showTools, setShowTools] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  // Run17 BUG-010: real pagination — the tab used to silently cap at the row
  // limit with no way to reach older entries.
  const [offset, setOffset] = useState(0);
  // Reaching the first/last page disables the pager button that was just
  // pressed; hand focus to its sibling so keyboard users don't drop to <body>.
  const prevButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  // Run23 NB-041: surface fetch failures as a distinct error state instead of
  // letting them render as the "No audit log entries found" empty state.
  const auditQuery = useQuery<AuditLogsResponse>({
    queryKey: ['/api/admin/audit-logs', appliedFilter, appliedSearch, appliedLimit, offset],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: appliedLimit, offset: String(offset) });
      if (appliedFilter) params.set('resourceId', appliedFilter);
      if (appliedSearch) params.set('q', appliedSearch);
      const response = await apiFetch(`/api/admin/audit-logs?${params}`, { credentials: 'include' });
      if (!response.ok) throw new ApiError(response.status, 'Failed to fetch audit logs');
      return response.json();
    },
    // R5-037: refresh admin data when the operator returns to the tab.
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    // F1080: keep the current page (and the focused pager button) mounted
    // while the next page loads instead of swapping in the skeleton.
    placeholderData: keepPreviousData,
  });
  const { data, isLoading, error, refetch, isFetching, isPaused, isPlaceholderData, dataUpdatedAt } = auditQuery;
  // A fetch started offline is paused, not failed (sweep NEW-002).
  const unavailable = queryUnavailableReason(auditQuery);

  // C9-V5B-01: a taller next page can push the focused pager button below the
  // fold; bring it back into view once the new page has rendered.
  useEffect(() => {
    if (isPlaceholderData) return;
    const active = document.activeElement;
    if (active === prevButtonRef.current || active === nextButtonRef.current) {
      (active as HTMLElement).scrollIntoView({ block: "nearest" });
    }
  }, [offset, isPlaceholderData]);

  // ADM-08: validate the Resource ID filter client-side against the SAME rule
  // the server enforces (positive integer within int4). An out-of-range value
  // (99999999999) or 0 used to reach the API, 400, and surface a misleading
  // "server error — try again" alert that failed identically on every retry.
  // A blank filter is valid (means "no filter").
  const trimmedFilter = resourceIdFilter.trim();
  const resourceIdInvalid =
    trimmedFilter.length > 0 &&
    parseIntInRange(trimmedFilter, { min: 1, max: PG_INT4_MAX }) === null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Client-side gate: never send an out-of-range/invalid id to the server.
    if (resourceIdInvalid) return;
    setAppliedFilter(trimmedFilter);
    setAppliedSearch(searchText.trim());
    setAppliedLimit(limit);
    setOffset(0);
  };

  const clearFilter = () => {
    setResourceIdFilter("");
    setAppliedFilter("");
    setSearchText("");
    setAppliedSearch("");
    setOffset(0);
    // C5-V5B-03: Clear unmounts itself; hand focus to the now-empty filter.
    searchInputRef.current?.focus();
  };

  const formatDate = (date: string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  // Same target identity the overview's recent-activity list renders: the
  // recorded title (nested `changes.resource.title` for delete/approve rows,
  // flat `changes.title` for edits), else the resource number, else "System".
  const targetLabel = (log: AuditLogEntry): string => {
    const recorded = recordedTarget(log.changes);
    if (recorded) return recorded;
    const nested = log.changes?.resource;
    const title = (nested && typeof nested === "object" && typeof nested.title === "string"
      ? nested.title
      : typeof log.changes?.title === "string"
        ? log.changes.title
        : "").trim();
    if (title) return title;
    if (log.resourceTitle) return log.resourceTitle;
    const id = log.originalResourceId ?? log.resourceId;
    return id ? `#${id}` : log.notes ?? "System";
  };

  const actorLabel = (log: AuditLogEntry): string => {
    if (log.performedByEmail) return maskEmail(log.performedByEmail);
    if (log.performedBy) return log.performedBy.slice(0, 12);
    return "system";
  };

  if (isLoading) {
    return (
      <div className="admin-ops-audit-stack">
        <TableShell
          title={<Skeleton className="h-5 w-32" />}
          className="admin-ops-audit-shell"
        >
          <div className="admin-ops-loading space-y-4">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        </TableShell>
      </div>
    );
  }

  return (
    <div className="admin-ops-audit-stack">
    <TableShell
      title="Audit log"
      actions={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowTools((visible) => !visible)}
          aria-expanded={showTools}
          data-testid="button-audit-tools"
        >
          {showTools ? "Hide tools" : "Tools"}
        </Button>
      }
      description={`Append-only · ${appliedLimit} events per page`}
      className="admin-ops-audit-shell"
    >
      <div className="space-y-4">
        <form onSubmit={handleSearch} className="admin-ops-audit-toolbar flex flex-col sm:flex-row sm:flex-wrap sm:items-start gap-3">
          <div className="relative sm:flex-[2_1_18rem]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-[var(--text-2)]" aria-hidden="true" />
            <Input
              ref={searchInputRef}
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by person, item, action or reason"
              aria-label="Search the audit log"
              maxLength={200}
              className="pl-10"
              data-testid="input-audit-search"
            />
          </div>
          {showTools && <div className="sm:flex-[1_1_14rem]">
            {/* C3-V5B-08: the icon centres against the input alone, not the
                wrapper that also grows to hold the error line below; the
                toolbar aligns to the top so its controls stay level with the
                input too. */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-[var(--text-2)]" />
              <Input
                placeholder="Filter by Resource ID..."
                aria-label="Filter by resource ID"
                value={resourceIdFilter}
                onChange={(e) => setResourceIdFilter(e.target.value)}
                className="pl-10"
                type="number"
                min={1}
                max={PG_INT4_MAX}
                aria-invalid={resourceIdInvalid}
                aria-describedby={resourceIdInvalid ? "audit-resource-id-error" : undefined}
                data-testid="input-audit-resource-id"
              />
            </div>
            {/* ADM-08: honest inline validation instead of a misleading
                server-error alert after a failed request. */}
            {resourceIdInvalid && (
              <p
                id="audit-resource-id-error"
                role="alert"
                className="mt-1 text-xs font-medium text-destructive"
                data-testid="error-audit-resource-id"
              >
                Enter a Resource ID between 1 and {PG_INT4_MAX.toLocaleString()}.
              </p>
            )}
          </div>}
          <div className="flex flex-wrap items-center gap-2">
            {/* Run16 BUG-040: apply the row limit immediately on change — it
                previously only took effect after also pressing Search. */}
            <Select
              value={limit}
              onValueChange={(v) => { setLimit(v); setAppliedLimit(v); setOffset(0); }}
            >
              <SelectTrigger className="w-32" aria-label="Rows to show">
                <SelectValue placeholder="Limit" />
              </SelectTrigger>
              <SelectContent>
                {LIMIT_OPTIONS.map(opt => (
                  <SelectItem key={opt} value={opt}>{opt} rows</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="submit" variant="outline" size="sm" className="min-h-[44px] sm:min-h-10" aria-label="Search" disabled={resourceIdInvalid}>
              <Search className="h-4 w-4 sm:mr-0 mr-1.5" aria-hidden="true" />
              <span className="sm:sr-only">Search</span>
            </Button>
            {(appliedFilter || appliedSearch) && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px] sm:min-h-10" onClick={clearFilter}>
                Clear
              </Button>
            )}
            {/* C3-V5B-09: aria-disabled (not disabled) so a keyboard user keeps
                focus on the button while the refetch runs. */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[44px] sm:min-h-10"
              onClick={() => { if (!isFetching) void refetch(); }}
              aria-disabled={isFetching}
              aria-busy={isFetching}
              aria-label="Refresh"
              data-testid="button-audit-refresh"
            >
              <RefreshCw className={`h-4 w-4 sm:mr-0 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="sm:sr-only">Refresh</span>
            </Button>
            {/* Refresh feedback: the log rarely changes between clicks, so name
                when it was last read instead of leaving the click silent. */}
            <p className="text-xs text-muted-foreground" role="status" data-testid="text-audit-updated">
              {isPaused && data ? "You're offline. The log will refresh when your connection returns." : isFetching ? "Refreshing…" : dataUpdatedAt ? `Updated ${new Date(dataUpdatedAt).toLocaleTimeString()}` : null}
            </p>
          </div>
        </form>

        {/* Run23 NB-041: fetch failures render a distinct, retryable error
            state — never the "No audit log entries found" empty state. */}
        {unavailable ? (
          <AdminLoadError
            subject="the audit log"
            error={error}
            offline={unavailable === "offline"}
            note={appliedFilter || appliedSearch ? "Your filter is still applied." : undefined}
            onRetry={() => { void refetch(); }}
            retrying={isFetching}
            testId="alert-audit-error"
            retryTestId="button-audit-retry"
          />
        ) : (
        <>
        <div className="admin-ops-table-wrap relative">
          <Table className="admin-ops-table admin-ops-audit-table" scrollLabel="Audit log table, scrollable">
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.logs && data.logs.length > 0 ? (
                data.logs.map((log) => (
                  <TableRow
                    key={log.id}
                    className="admin-ops-clickable-row cursor-pointer"
                    onClick={() => setSelectedLog(log)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedLog(log);
                      }
                    }}
                    tabIndex={0}
                    aria-label={`${auditActionInfo(log.action).label}: ${targetLabel(log)}. View details for audit entry ${log.id}`}
                    data-testid={`row-audit-log-${log.id}`}
                  >
                    <TableCell className="text-xs text-muted-foreground">
                       <span>TX#{log.id}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="admin-ops-audit-detail-button ml-1 h-8 w-8"
                        aria-label={`View details for audit entry ${log.id}`}
                        data-testid={`button-audit-detail-${log.id}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedLog(log);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[160px] truncate">
                      {actorLabel(log)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {auditActionInfo(log.action).label}
                      {entryNote(log) && entryNote(log) !== targetLabel(log) && (
                        <span className="admin-ops-audit-note" title={maskEmails(entryNote(log))}>{maskEmails(entryNote(log))}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm" title={targetLabel(log)}>
                       {targetLabel(log)}
                    </TableCell>
                    <TableCell>
                      <StatusChip status={auditActionInfo(log.action).outcome} className="text-xs">
                        {auditActionInfo(log.action).outcome}
                      </StatusChip>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                       {formatRelativeAgo(log.createdAt)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <div className="flex flex-col items-center gap-3">
                      <p>
                        {appliedSearch || appliedFilter
                          ? "No audit log entries match. Try fewer words or clear the search."
                          : "No audit log entries found"}
                      </p>
                      {appliedSearch || appliedFilter ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-[44px] sm:min-h-9"
                          onClick={clearFilter}
                        >
                          Clear search
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-[44px] sm:min-h-9"
                          onClick={() => { if (!isFetching) void refetch(); }}
                          aria-disabled={isFetching}
                        >
                          Refresh
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        </>
        )}

        {/* Run17 BUG-010: range readout + Previous/Next through the full log. */}
        {data && data.total > 0 && (
          <div className="admin-ops-pagination flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-sm text-muted-foreground" data-testid="text-audit-range">
              {/* C6-V5B-01: format every number alike and don't print "1–1". */}
              {(() => {
                const first = offset + 1;
                const last = Math.min(offset + (data.logs?.length || 0), data.total);
                const range = first === last ? first.toLocaleString() : `${first.toLocaleString()}–${last.toLocaleString()}`;
                return `${range} of ${data.total.toLocaleString()} ${data.total === 1 ? "entry" : "entries"}`;
              })()}
            </p>
            <div className="flex gap-2">
              <Button
                ref={prevButtonRef}
                type="button"
                variant="outline"
                size="sm"
                disabled={offset === 0}
                aria-busy={isPlaceholderData}
                onClick={() => {
                  if (isPlaceholderData) return;
                  const nextOffset = Math.max(0, offset - parseInt(appliedLimit, 10));
                  if (nextOffset === 0) nextButtonRef.current?.focus();
                  setOffset(nextOffset);
                }}
                data-testid="button-audit-prev"
              >
                Previous
              </Button>
              <Button
                ref={nextButtonRef}
                type="button"
                variant="outline"
                size="sm"
                disabled={offset + parseInt(appliedLimit, 10) >= data.total}
                aria-busy={isPlaceholderData}
                onClick={() => {
                  if (isPlaceholderData) return;
                  const nextOffset = offset + parseInt(appliedLimit, 10);
                  if (nextOffset + parseInt(appliedLimit, 10) >= data.total) prevButtonRef.current?.focus();
                  setOffset(nextOffset);
                }}
                data-testid="button-audit-next"
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {/* Run16 BUG-083: full-entry detail view — complete changes payload
            and notes, no truncation. */}
        <Dialog open={!!selectedLog} onOpenChange={(open) => { if (!open) setSelectedLog(null); }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Audit entry #{selectedLog?.id}</DialogTitle>
              <DialogDescription>
                {selectedLog && (
                  <>
                    {auditActionInfo(selectedLog.action).label} ·{" "}
                    {targetLabel(selectedLog)}
                    {selectedLog.originalResourceId ?? selectedLog.resourceId
                      ? ` (resource #${selectedLog.originalResourceId ?? selectedLog.resourceId})`
                      : ""}{" "}
                    · {formatDate(selectedLog.createdAt)}
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            {selectedLog && (
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Performed by: </span>
                  {actorLabel(selectedLog)}
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Notes</div>
                  <p className="whitespace-pre-wrap break-words" data-testid="text-audit-detail-notes">
                    {maskEmails(entryNote(selectedLog)) || "—"}
                  </p>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Changes</div>
                  {selectedLog.changes && Object.keys(selectedLog.changes).length > 0 ? (
                    <ScrollArea className="max-h-[300px] border rounded p-2" scrollLabel="Changes, scrollable">
                      <pre className="text-xs whitespace-pre-wrap break-all" data-testid="text-audit-detail-changes">
                        {maskEmails(JSON.stringify(selectedLog.changes, null, 2))}
                      </pre>
                    </ScrollArea>
                  ) : (
                    <p>—</p>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TableShell>
    </div>
  );
}
