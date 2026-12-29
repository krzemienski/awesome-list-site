import { useRef, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiRequest } from "@/lib/queryClient";
import { describeWriteError, NOTHING_CHANGED_OUTCOME } from "@/lib/apiError";
import { useToast } from "@/hooks/use-toast";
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
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, ChevronLeft, ChevronRight, Eye, EyeOff, RefreshCw, Trash2 } from "lucide-react";
import { AdminOpsTable as Table, TableShell } from "@/components/admin/AdminOpsPrimitives";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import "@/styles/pages/admin-ops-users-audit.css";
import { apiFetch } from "@/lib/api-fetch";
import { queryUnavailableReason } from "@/lib/query-availability";
import { handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import { maskEmail } from "@/lib/utils";

interface ContactSubmission {
  id: string;
  name: string;
  replyTo: string;
  subject: string;
  message: string;
  createdAt: string | Date;
}

interface ContactSubmissionsResponse {
  submissions: ContactSubmission[];
  total: number;
  limit: number;
  offset: number;
}

const PAGE_SIZE = 20;
const DELETE_TIMEOUT_MS = 15_000;

// A DELETE that timed out: the server's outcome is unknown.
class TimedOutError extends Error {}

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function errorStatus(error: unknown): number | null {
  return error instanceof ApiError ? error.status : null;
}

export default function ContactSubmissions() {
  const [offset, setOffset] = useState(0);
  const [selectedSubmission, setSelectedSubmission] = useState<ContactSubmission | null>(null);
  // Reply-to stays masked until an admin explicitly reveals it for the open submission.
  const [revealedId, setRevealedId] = useState<string | null>(null);

  const submissionsQuery = useQuery<ContactSubmissionsResponse>({
    queryKey: ["/api/admin/contact-submissions", PAGE_SIZE, offset],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(offset),
      });
      const response = await apiFetch(`/api/admin/contact-submissions?${params}`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new ApiError(response.status, "Failed to fetch contact submissions");
      }
      return (await response.json()) as ContactSubmissionsResponse;
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    // No local retry override: the global policy retries only short 429s.
    // The old predicate (retry unless 404) returned true forever, so a 5xx
    // kept the skeleton on screen instead of ever reaching the error state.
  });
  const { data, isLoading, error, refetch, isFetching, isPaused } = submissionsQuery;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  // After a delete the row that opened the dialog is gone, so focus goes to
  // the table region instead of the dialog's default return target.
  const deletedRef = useRef(false);
  const removeSubmission = useMutation({
    // The confirm cannot be dismissed while the DELETE is pending, so a request
    // that never answers must end on its own: the timeout turns it into an
    // error, onError closes the confirm and the dialog shows the message.
    mutationFn: async (id: string): Promise<void> => {
      try {
        await apiRequest(`/api/admin/contact-submissions/${id}`, {
          method: "DELETE",
          signal: AbortSignal.timeout(DELETE_TIMEOUT_MS),
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "TimeoutError") {
          throw new TimedOutError("The server took too long to answer, so the message may not have been deleted. Check the inbox, then try again.");
        }
        throw error;
      }
    },
    onSuccess: () => {
      deletedRef.current = true;
      setConfirmDelete(false);
      // Deleting the only row of a later page leaves that page empty; go back
      // one page instead of showing "No submissions on this page".
      if (data?.submissions.length === 1 && currentOffset > 0) {
        setOffset(Math.max(0, currentOffset - pageSize));
      }
      closeSubmission();
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/contact-submissions"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/audit-logs"] });
      toast({ title: "Message deleted" });
    },
    onError: (error) => {
      setConfirmDelete(false);
      // After a timeout the server may have committed the delete: re-read the
      // inbox and the audit feed so neither keeps showing stale state.
      if (error instanceof TimedOutError) {
        void queryClient.invalidateQueries({ queryKey: ["/api/admin/contact-submissions"] });
        void queryClient.invalidateQueries({ queryKey: ["/api/admin/audit-logs"] });
      }
    },
  });
  const closeSubmission = () => {
    setSelectedSubmission(null);
    setRevealedId(null);
    // A failed delete's message belongs to that submission only.
    removeSubmission.reset();
  };
  const openSubmission = (submission: ContactSubmission) => {
    removeSubmission.reset();
    setSelectedSubmission(submission);
  };
  // A fetch started offline is paused, not failed (sweep NEW-002).
  const unavailable = queryUnavailableReason(submissionsQuery);
  // The pager buttons switch off while a page loads and at either end, which
  // would drop keyboard focus: move it to the table with the new page.
  const goToOffset = (next: number) => {
    document.querySelector<HTMLElement>('[aria-label="Contact submissions table, scrollable"]')?.focus();
    setOffset(next);
  };

  const pageSize = data?.limit ?? PAGE_SIZE;
  const total = data?.total ?? 0;
  const currentOffset = data?.offset ?? offset;
  const hasPreviousPage = currentOffset > 0;
  const hasNextPage = currentOffset + pageSize < total;

  if (isLoading) {
    return (
      // aria-busy: a Try again focus handoff waits for the result instead of
      // giving up on the skeleton (handoffFocusOnUnmount polls while busy).
      <div data-testid="contact-submissions-shell" aria-busy="true">
        <TableShell
          title={<Skeleton className="h-5 w-44" />}
          className="admin-ops-contact-shell"
        >
          <div className="admin-ops-loading space-y-4">
            {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        </TableShell>
      </div>
    );
  }

  return (
    <div data-testid="contact-submissions-shell">
      <TableShell
        title="Contact submissions"
        description={data ? `Private inbox · ${total} ${total === 1 ? "message" : "messages"}` : "Private inbox"}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            onClick={() => { if (!isFetching) void refetch(); }}
            aria-disabled={isFetching}
            aria-busy={isFetching}
            data-testid="button-contact-submissions-refresh"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </Button>
        }
        className="admin-ops-contact-shell"
      >
        <p className="px-4 text-sm font-medium text-[var(--accent-ink)] empty:sr-only" role="status" data-testid="text-contact-offline">
          {isPaused && data ? "You're offline. The inbox will refresh when your connection returns." : null}
        </p>
        {unavailable ? (
          errorStatus(error) === 404 ? (
            <div
              className="admin-ops-status-panel"
              role="status"
              data-testid="alert-contact-submissions-not-found"
            >
              <AlertCircle className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
              <p className="font-medium mb-1">Contact inbox unavailable</p>
              <p className="text-sm text-muted-foreground mb-4">
                This server isn&apos;t providing the contact inbox right now. Nothing was changed — try again later.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={(event) => {
                  // The panel unmounts while the retry runs: refocus its new
                  // Try again if the 404 repeats, else the page heading.
                  handoffFocusOnUnmount(event.currentTarget, () =>
                    document.querySelector<HTMLElement>('[data-testid="button-contact-submissions-retry"]'));
                  void refetch();
                }}
                disabled={isFetching}
                data-testid="button-contact-submissions-retry"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
                Try again
              </Button>
            </div>
          ) : (
            <AdminLoadError
              subject="contact submissions"
              error={error}
              offline={unavailable === "offline"}
              onRetry={() => { void refetch(); }}
              retrying={isFetching}
              testId="alert-contact-submissions-error"
              retryTestId="button-contact-submissions-retry"
            />
          )
        ) : !data?.submissions || data.submissions.length === 0 ? (
          <div className="admin-ops-status-panel" data-testid="text-contact-submissions-empty">
            <p className="font-medium mb-1">
              {total === 0 ? "No contact submissions yet" : "No contact submissions on this page"}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              {total === 0
                ? "Messages sent through the public contact form will appear here."
                : `${total.toLocaleString()} ${total === 1 ? "message" : "messages"} in total.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {offset > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  onClick={() => setOffset(0)}
                >
                  Back to first page
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                onClick={() => { if (!isFetching) void refetch(); }}
                aria-disabled={isFetching}
                aria-busy={isFetching}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
                Refresh
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="admin-ops-table-wrap relative">
              <Table className="admin-ops-table admin-ops-contact-table" scrollLabel="Contact submissions table, scrollable">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Reply-to</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Received</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.submissions.map((submission) => {
                      const maskedEmail = maskEmail(submission.replyTo);
                      return (
                        <TableRow
                          key={submission.id}
                          className="admin-ops-clickable-row cursor-pointer"
                          onClick={() => openSubmission(submission)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              openSubmission(submission);
                            }
                          }}
                          tabIndex={0}
                          aria-label={`View contact submission from ${submission.name || maskedEmail}`}
                          data-testid={`row-contact-submission-${submission.id}`}
                        >
                          <TableCell className="admin-ops-cell-name max-w-[220px] truncate" title={submission.name}>
                            {submission.name || "—"}
                          </TableCell>
                          <TableCell className="admin-ops-cell-email">
                            <span
                              title={maskedEmail}
                              aria-label={`Reply-to email ${maskedEmail}`}
                              data-testid={`text-contact-email-${submission.id}`}
                            >
                              {maskedEmail}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-[280px] truncate" title={submission.subject}>
                            {submission.subject || "—"}
                          </TableCell>
                          <TableCell className="admin-ops-cell-joined whitespace-nowrap">
                            {formatDate(submission.createdAt)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>
            {total > 0 && (
              <div className="admin-ops-pagination flex flex-wrap items-center justify-between gap-3 pt-4">
                <p className="text-sm text-muted-foreground" data-testid="text-contact-submissions-range">
                  {(data?.submissions.length ?? 0) === 0
                    ? `No submissions on this page, ${total.toLocaleString()} in total`
                    : total === 1 ? "1 submission" : `${currentOffset + 1}–${Math.min(currentOffset + (data?.submissions.length ?? 0), total)} of ${total.toLocaleString()} submissions`}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!hasPreviousPage || isFetching}
                    onClick={() => goToOffset(Math.max(0, currentOffset - pageSize))}
                    aria-label="Previous contact submissions page"
                    data-testid="button-contact-submissions-prev"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!hasNextPage || isFetching}
                    onClick={() => goToOffset(currentOffset + pageSize)}
                    aria-label="Next contact submissions page"
                    data-testid="button-contact-submissions-next"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      <Dialog
        open={!!selectedSubmission}
        onOpenChange={(open) => {
          if (!open) closeSubmission();
        }}
      >
        <DialogContent
          className="admin-ops-contact-dialog max-w-2xl"
          onCloseAutoFocus={(event) => {
            if (!deletedRef.current) return;
            deletedRef.current = false;
            event.preventDefault();
            document.querySelector<HTMLElement>('[aria-label="Contact submissions table, scrollable"]')?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Contact submission</DialogTitle>
            <DialogDescription>
              {selectedSubmission ? `Received ${formatDate(selectedSubmission.createdAt)}` : ""}
            </DialogDescription>
          </DialogHeader>
          {selectedSubmission && (
            <div className="admin-ops-contact-detail space-y-4 text-sm">
              <div className="admin-ops-contact-detail-grid">
                <div>
                  <div className="text-muted-foreground mb-1">Name</div>
                  <p className="[overflow-wrap:anywhere]" data-testid="text-contact-detail-name">{selectedSubmission.name || "—"}</p>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Reply-to</div>
                  <div className="flex min-w-0 items-center gap-1.5">
                    {revealedId === selectedSubmission.id ? (
                      <a
                        href={`mailto:${selectedSubmission.replyTo}?subject=${encodeURIComponent(`Re: ${selectedSubmission.subject}`)}`}
                        className="inline-flex min-h-6 min-w-0 max-lg:min-h-11 items-center break-all underline underline-offset-4"
                        data-testid="text-contact-detail-email"
                      >
                        {selectedSubmission.replyTo}
                      </a>
                    ) : (
                      <p className="min-w-0 break-all" data-testid="text-contact-detail-email">
                        {maskEmail(selectedSubmission.replyTo)}
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="shrink-0"
                      onClick={() => setRevealedId(revealedId === selectedSubmission.id ? null : selectedSubmission.id)}
                      aria-label={revealedId === selectedSubmission.id ? "Mask reply-to email" : "Reveal reply-to email"}
                      data-testid="button-contact-detail-reveal"
                    >
                      {revealedId === selectedSubmission.id ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                    </Button>
                  </div>
                </div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Subject</div>
                <p className="break-words" data-testid="text-contact-detail-subject">
                  {selectedSubmission.subject || "—"}
                </p>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Message</div>
                <p className="whitespace-pre-wrap break-words" data-testid="text-contact-detail-message">
                  {selectedSubmission.message || "—"}
                </p>
              </div>
              {removeSubmission.isError && (
                <p role="alert" className="text-sm text-destructive" data-testid="text-contact-delete-error">
                  {describeWriteError(removeSubmission.error, { fallback: "The message could not be deleted. Please try again.", outcome: NOTHING_CHANGED_OUTCOME })}
                </p>
              )}
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => setConfirmDelete(true)}
                  data-testid="button-contact-detail-delete"
                >
                  <Trash2 className="h-4 w-4 mr-2" aria-hidden="true" />
                  Delete message
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={confirmDelete} onOpenChange={(open) => { if (!removeSubmission.isPending) setConfirmDelete(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this message?</AlertDialogTitle>
            <AlertDialogDescription>
              The message is removed from the inbox for good. The audit log records that a message was deleted, not what it said.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeSubmission.isPending} data-testid="button-contact-delete-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (selectedSubmission && !removeSubmission.isPending) removeSubmission.mutate(selectedSubmission.id);
              }}
              aria-busy={removeSubmission.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-contact-delete-confirm"
            >
              {removeSubmission.isPending ? "Deleting…" : "Delete message"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </TableShell>
    </div>
  );
}