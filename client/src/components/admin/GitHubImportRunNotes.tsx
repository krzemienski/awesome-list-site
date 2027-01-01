import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { LinkChange } from "@shared/github-import";
import { apiRequest } from "@/lib/queryClient";

interface StoredRun {
  metadata?: { noteMessages?: string[]; linkChanges?: LinkChange[] } | null;
}

function StoredList({ title, total, items }: { title: string; total: number; items: string[] }) {
  if (total === 0) return null;
  return (
    <div>
      <p className="mb-1 text-muted-foreground">{title} ({total})</p>
      <ul className="ops-github-panel__error-list">
        {items.map((item, i) => <li key={i}>{item}</li>)}
      </ul>
      {total > items.length && <p className="mt-1 text-muted-foreground">and {total - items.length} more</p>}
    </div>
  );
}

/**
 * What a queued import said about entries it left out or merged, and which links it changed. The lists
 * carry only the counts; the text is read when an admin opens it. It quotes a
 * foreign README, so it is shown as text.
 */
export function GitHubImportRunNotes({ jobId, notes = 0, linkChanges = 0 }: { jobId: number; notes?: number; linkChanges?: number }) {
  const [open, setOpen] = useState(false);
  const run = useQuery<StoredRun>({
    queryKey: ["/api/github/sync-status", jobId],
    queryFn: () => apiRequest(`/api/github/sync-status/${jobId}`),
    enabled: open,
  });
  if (notes === 0 && linkChanges === 0) return null;
  const stored = run.data?.metadata;
  const loading = open && !stored && !run.isError;
  const label = [
    notes > 0 && `${notes} import note${notes === 1 ? "" : "s"}`,
    linkChanges > 0 && `${linkChanges} link change${linkChanges === 1 ? "" : "s"}`,
  ].filter(Boolean).join(", ");
  return (
    <div className="space-y-2">
      <div>
        <button
          type="button"
          className="btn ghost max-lg:min-h-11"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          data-testid={`button-run-notes-${jobId}`}
        >
          {open ? "Hide" : "Show"} {label}
        </button>
        {/* Always mounted: a screen reader announces text that changes inside a live region, not a region that arrives with its text. */}
        <p role="status" className={loading ? "mt-2 rounded border p-2 text-xs" : undefined}>{loading ? "Loading…" : null}</p>
      </div>
      {open && (run.isError || stored) && (
        <div className="space-y-2 rounded border p-2 text-xs [overflow-wrap:anywhere]" data-testid={`run-notes-${jobId}`}>
          {run.isError || !stored ? <p className="text-destructive" role="alert">The notes could not be loaded.</p>
            : <>
                <StoredList title="Notes" total={notes} items={stored.noteMessages ?? []} />
                <StoredList title="Link changes" total={linkChanges} items={(stored.linkChanges ?? []).map((l) => `${l.title}: ${l.from} → ${l.to}`)} />
              </>}
        </div>
      )}
    </div>
  );
}
