import { useMemo } from "react";
import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminOpsScrollArea as ScrollArea, StatusChip } from "@/components/admin/AdminOpsPrimitives";
import { GitHubImportRunNotes } from "@/components/admin/GitHubImportRunNotes";
import { syncFailureCause } from "@/lib/github-sync-failures";
import { formatAdminDateTime as formatSyncDate } from "@/lib/utils";

export interface SyncQueueItem {
  id: number;
  repositoryUrl: string;
  branch?: string | null;
  action: string;
  status: string;
  errorMessage?: string;
  /** The export's commit landed on GitHub; only post-commit bookkeeping failed. */
  committedDespiteError?: boolean;
  commitSha?: string;
  importResult?: { imported?: number; updated?: number; skipped?: number; errors?: number; outcome?: string; errorMessages?: string[]; notes?: number; linkChanges?: number };
  createdAt: string;
  processedAt?: string;
}

/** Every queued import and export, newest first, with repeated runs collapsed. */
export function GitHubSyncJobList({ jobs: syncQueue }: { jobs: SyncQueueItem[] }) {
  // Run17 BUG-031: repeated retries of the same action/status/error read as
  // duplicate rows — collapse them into one entry with a ×N counter (most
  // recent occurrence shown).
  const dedupedQueue = useMemo(() => {
    const map = new Map<string, { item: SyncQueueItem; count: number }>();
    for (const item of syncQueue) {
      const key = [item.action, item.status, item.repositoryUrl, item.errorMessage || ""].join("|");
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (new Date(item.createdAt) > new Date(existing.item.createdAt)) {
          existing.item = item;
        }
      } else {
        map.set(key, { item, count: 1 });
      }
    }
    // Run23 NB-037: the queue endpoint returns rows oldest-first, and the
    // dedup map preserves insertion order — sort the collapsed entries
    // newest→oldest so "Recent Sync Jobs" actually leads with recent jobs.
    return Array.from(map.values()).sort((a, b) =>
      new Date(b.item.processedAt || b.item.createdAt).getTime() -
      new Date(a.item.processedAt || a.item.createdAt).getTime()
    );
  }, [syncQueue]);

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold">Recent Sync Jobs</h4>
      <ScrollArea className="h-[200px] rounded border" scrollLabel="Recent sync jobs, scrollable">
        <div className="p-2 space-y-2">
          {dedupedQueue.map(({ item, count }) => (
            <div
              key={item.id}
              className="p-2 rounded bg-muted/50 text-sm space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  {item.status === 'completed' && <CheckCircle2 className={"h-4 w-4 text-[var(--status-ok)]" /* DS-OK: status ok */} />}
                  {item.status === 'failed' && <XCircle className={"h-4 w-4 text-[var(--status-bad)]" /* DS-OK: status bad */} />}
                  {(item.status === 'pending' || item.status === 'processing') && (
                    <RefreshCw className={"h-4 w-4 text-[var(--status-warn)] animate-spin" /* DS-OK: status warn */} />
                  )}
                  <span className="whitespace-nowrap font-mono text-xs" data-testid={`sync-queue-id-${item.id}`}>{`Job #${item.id}`}</span>
                  <span className="font-medium capitalize">{item.action}</span>
                  {item.branch && (
                    <span className="font-mono text-xs text-muted-foreground" title="Branch recorded for this job">
                      {item.branch}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {formatSyncDate(item.processedAt || item.createdAt)}
                  </span>
                  {count > 1 && (
                    <Badge variant="outline" className="text-xs" data-testid={`badge-repeat-${item.id}`}>
                      ×{count}
                    </Badge>
                  )}
                </div>
                <StatusChip status={item.status}>
                  {item.status}
                </StatusChip>
              </div>
              {/* Run16 BUG-015: failed jobs must show WHY they failed. */}
              {item.importResult && (
                <p data-testid={`sync-queue-counts-${item.id}`}>
                  Imported: {item.importResult.imported ?? 0}; updated: {item.importResult.updated ?? 0}; skipped: {item.importResult.skipped ?? 0}; failed: {item.importResult.errors ?? 0}.
                </p>
              )}
              {item.committedDespiteError && item.errorMessage && (
                <p className="text-xs text-muted-foreground break-words pl-6" data-testid={`sync-queue-committed-note-${item.id}`}>
                  {item.errorMessage}
                </p>
              )}
              {(item.status === 'failed' || item.status === 'partial') && (
                item.importResult?.errorMessages && item.importResult.errorMessages.length > 0 ? (
                  <ul className="ops-github-panel__error-list" data-testid={`sync-queue-errors-${item.id}`}>
                    {item.importResult.errorMessages.map((message, i) => <li key={i}>{message}</li>)}
                  </ul>
                ) : syncFailureCause(item) !== "error" ? (
                  <p className="text-xs text-muted-foreground break-words pl-6">
                    {syncFailureCause(item) === "interrupted" ? "Interrupted by a server restart." : "No reason was recorded."}
                  </p>
                ) : (
                  <p className="text-xs font-mono text-destructive break-words pl-6">
                    {item.errorMessage}
                  </p>
                )
              )}
              <GitHubImportRunNotes jobId={item.id} notes={item.importResult?.notes} linkChanges={item.importResult?.linkChanges} />
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
