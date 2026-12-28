import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ResearchJob } from "@shared/schema";
import { responseError } from "@/lib/queryClient";
import { formatRelativeAgo } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { getResearchRunBadge } from "@/components/admin/researchDisplay";
import { queryUnavailableReason } from "@/lib/query-availability";
import "./queues-agent.css";
import { apiFetch } from "@/lib/api-fetch";

const RESEARCH_WORKSPACE_LIMIT = 4;
const NOTE_TITLE_MAX = 80;

/**
 * A heading-sized name for a research brief. Scheduled briefs are several
 * thousand characters; they name their focus as "campaign angle: …", which is
 * the useful title. Other briefs use their first sentence, clipped.
 */
function researchNoteTitle(brief: string): string {
  const angle = brief.match(/campaign angle:\s*([^.\n]+)/i)?.[1]?.trim();
  const lead = angle || brief.split(/(?<=[.!?])\s|\n/)[0].trim();
  if (lead.length <= NOTE_TITLE_MAX) return lead;
  const clipped = lead.slice(0, NOTE_TITLE_MAX);
  return `${clipped.slice(0, clipped.lastIndexOf(" ") > 40 ? clipped.lastIndexOf(" ") : NOTE_TITLE_MAX).trimEnd()}…`;
}

/** Mirror of the frozen note card: title, candidate count, freshness. */
function toResearchNote(job: ResearchJob, now = Date.now()) {
  const active = job.status === "pending" || job.status === "processing";
  const brief = job.prompt?.trim() || `Research job #${job.id}`;
  const title = researchNoteTitle(brief);
  return {
    id: job.id,
    title,
    brief,
    candidates: job.totalDiscoveries ?? 0,
    freshness: active ? "Active" : formatRelativeAgo(job.completedAt ?? job.startedAt ?? job.createdAt, now),
  };
}

/**
 * The Research workspace binds the frozen design's note cards to the latest
 * researcher jobs: one note per job, its discovery count as "candidates", and
 * "Active" while the agent is still running. An empty job list renders an
 * empty grid rather than invented notes.
 */
export function ResearchWorkspace() {
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const noteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const notesQuery = useQuery<{ jobs: ResearchJob[]; total: number }>({
    queryKey: ["/api/researcher/jobs", { limit: RESEARCH_WORKSPACE_LIMIT }],
    queryFn: async () => {
      const res = await apiFetch(`/api/researcher/jobs?limit=${RESEARCH_WORKSPACE_LIMIT}`, { credentials: "include" });
      if (!res.ok) throw await responseError(res);
      return res.json();
    },
    staleTime: 30_000,
    // Active notes change every few seconds (candidate count, status); idle
    // notes only need to notice a newly started job.
    refetchInterval: (query) =>
      query.state.data?.jobs.some((job) => job.status === "pending" || job.status === "processing") ? 5_000 : 30_000,
    refetchOnWindowFocus: true,
  });
  const { data, error, isLoading, isFetching, refetch } = notesQuery;
  // A fetch started offline is paused, not failed (sweep NEW-002).
  const unavailable = queryUnavailableReason(notesQuery);
  const detailQuery = useQuery<ResearchJob>({
    queryKey: ["/api/researcher/jobs", selectedJobId],
    enabled: selectedJobId !== null,
    queryFn: async () => {
      const res = await apiFetch(`/api/researcher/jobs/${selectedJobId}`, { credentials: "include" });
      if (!res.ok) throw await responseError(res);
      return res.json();
    },
    refetchInterval: (query) =>
      query.state.data && query.state.data.status !== "pending" && query.state.data.status !== "processing" ? false : 5_000,
    refetchOnWindowFocus: true,
  });
  const { data: selectedJob, error: detailErrorValue, isFetching: detailFetching, refetch: refetchDetail } = detailQuery;
  const detailUnavailable = queryUnavailableReason(detailQuery);
  const notes = (data?.jobs ?? []).map((job) => toResearchNote(job));

  return (
    <section className="admin-research-panel" aria-labelledby="admin-research-heading" data-testid="research-review-panel">
      <div className="card admin-research-workspace">
        <h2 id="admin-research-heading">Research workspace</h2>
        <p>Read-only briefs from the latest four research jobs. Open a brief to review its candidates in the researcher.</p>
        {unavailable ? (
          <AdminLoadError
            subject="research notes"
            error={error}
            offline={unavailable === "offline"}
            note={data ? "The notes below may be out of date." : undefined}
            onRetry={() => { void refetch(); }}
            retrying={isFetching}
            testId="research-notes-error"
            retryTestId="button-retry-research-notes"
          />
        ) : null}
        <div className="admin-research-notes" aria-busy={isLoading || undefined} data-testid="research-notes">
          {isLoading ? (
            <p role="status" className="admin-research-notes__status" data-testid="research-notes-loading">
              Loading research notes…
            </p>
          ) : notes.length === 0 && !unavailable ? (
            <p role="status" className="admin-research-notes__status" data-testid="research-notes-empty">
              No research notes yet.{" "}
              <a className="inline-flex min-h-6 max-lg:min-h-11 items-center text-primary underline" href="/admin/researcher">
                Open Researcher
              </a>
            </p>
          ) : notes.map((note, index) => {
            const job = data?.jobs.find((candidate) => candidate.id === note.id);
            return (
            <article className="card hoverable admin-research-note" key={note.id} data-testid={`research-note-${note.id}`}>
              <div className="admin-research-note__eyebrow">NOTE · {String(index + 1).padStart(2, "0")}</div>
              <button
                type="button"
                className="admin-research-note__open w-full text-left"
                onClick={(event) => {
                  noteTriggerRef.current = event.currentTarget;
                  if (job) setSelectedJobId(job.id);
                }}
                aria-haspopup="dialog"
                data-testid={`button-research-note-${note.id}`}
              >
                <h3 title={note.title}>{note.title}</h3>
                <div className="admin-research-note__meta">
                  <span>{note.candidates} {note.candidates === 1 ? "candidate" : "candidates"}</span>
                  <span>{note.freshness}</span>
                </div>
              </button>
            </article>
            );
          })}
        </div>
      </div>
      <Dialog
        open={selectedJobId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedJobId(null);
        }}
      >
        <DialogContent
          className="max-h-[80vh] max-w-2xl overflow-y-auto"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            noteTriggerRef.current?.focus();
          }}
          data-testid="dialog-research-note"
        >
          <DialogHeader className="pr-10">
            <DialogTitle>
              {selectedJob ? toResearchNote(selectedJob).title : "Research note details"}
            </DialogTitle>
            <DialogDescription asChild>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
                {selectedJob ? (
                  <>
                    <span>Research job #{selectedJob.id}</span>
                    {getResearchRunBadge(selectedJob)}
                    <span>{selectedJob.totalDiscoveries ?? 0} {(selectedJob.totalDiscoveries ?? 0) === 1 ? "candidate" : "candidates"}</span>
                  </>
                ) : "Read-only research note details"}
              </div>
            </DialogDescription>
          </DialogHeader>
          {detailUnavailable && (
            <AdminLoadError
              subject="research details"
              error={detailErrorValue}
              offline={detailUnavailable === "offline"}
              note={selectedJob ? "The details below may be out of date." : undefined}
              onRetry={() => { void refetchDetail(); }}
              retrying={detailFetching}
              testId="research-detail-error"
              retryTestId="button-retry-research-detail"
            />
          )}
          {!selectedJob && !detailUnavailable && <p role="status">Loading research details…</p>}
          {selectedJob && (
            <div className="space-y-4">
              <a className="inline-flex min-h-6 max-lg:min-h-11 items-center text-primary underline" href={`/admin/researcher?jobId=${selectedJob.id}`}>
                Review candidates for job #{selectedJob.id}
              </a>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Full research brief</h3>
                <div
                  className="whitespace-pre-wrap break-words rounded border p-3 text-sm leading-6"
                  data-testid="research-note-full-brief"
                >
                  {selectedJob.prompt}
                </div>
              </div>
              {selectedJob.categoryFocus && (
                <p className="text-sm text-muted-foreground">
                  Category focus: <span className="text-foreground">{selectedJob.categoryFocus}</span>
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
