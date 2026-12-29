import { duplicateFrom, DuplicateLink } from "@/components/resource/DuplicateUrl";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiRequest } from "@/lib/queryClient";
import { describeWriteError, NOTHING_CHANGED_OUTCOME } from "@/lib/apiError";
import { formatAdminDateTime, formatRelativeAgo, maskEmail } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { queryUnavailableReason } from "@/lib/query-availability";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { RECENT_EDITS_KEY, RecentResourceEdits } from "@/components/admin/RecentResourceEdits";
import { handoffFocusOnUnmount, watchForMove } from "@/hooks/focus-handoff";
import { TableScrollHint } from "@/components/admin/AdminOpsPrimitives";
import { useHorizontalScrollCue } from "@/hooks/use-horizontal-scroll-cue";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ExternalLink, AlertTriangle, Sparkles, RefreshCw, AlertCircle } from "lucide-react";
import type { Resource, ResourceEdit } from "@shared/schema";
import { Link } from "wouter";
import "./queues-review.css";
import { RetryButton } from "@/components/layout/StatePanel";

interface ResourceEditWithResource extends ResourceEdit {
  resource: Resource;
  /** Joined submitter email (null when the user row is gone). */
  submittedByEmail?: string | null;
}

const MIN_REJECTION_REASON_LENGTH = 10;

// BUG-012 (run25): invisible characters must be VISIBLE in review. A
// zero-width-only value used to render as a blank "+ " line, so a reviewer
// could approve an edit that visibly changed nothing. Replace each invisible
// code point with its ‹U+XXXX› escape and flag values that contain them.
// (Covers Cf/Cs zero-widths, bidi controls, BOM, blank-rendering glyphs.)
// eslint-disable-next-line no-control-regex, no-misleading-character-class -- deliberate: each invisible code point is matched on its own
const INVISIBLE_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0]/g;

function revealInvisible(value: string): { text: string; count: number } {
  let count = 0;
  const text = value.replace(INVISIBLE_CHAR_RE, (ch) => {
    count++;
    return `‹U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}›`;
  });
  return { text, count };
}

function DiffValue({ value }: { value: unknown }) {
  if (value === null || value === undefined || String(value) === "") {
    return <>(empty)</>;
  }
  if (Array.isArray(value)) return <>{value.map(String).join(", ") || "(empty)"}</>;
  if (typeof value !== "string") return <>{typeof value === "object" ? JSON.stringify(value) : String(value)}</>;
  const { text, count } = revealInvisible(value);
  const visibleRest = text.replace(/‹U\+[0-9A-F]{4,6}›/g, "").trim();
  return (
    <>
      <span className="[overflow-wrap:anywhere]">{text}</span>
      {count > 0 && (
        <span className={"ml-1 inline-block align-middle rounded bg-[var(--status-warn)]/15 px-1 text-[10px] font-medium uppercase tracking-wide text-[var(--status-warn)]" /* DS-OK: status warn */}>
          {visibleRest === "" ? "invisible characters only" : `${count} invisible char${count === 1 ? "" : "s"}`}
        </span>
      )}
    </>
  );
}

export default function PendingEdits() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedEdit, setSelectedEdit] = useState<ResourceEditWithResource | null>(null);
  const [viewDetailsOpen, setViewDetailsOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [editToApprove, setEditToApprove] = useState<ResourceEditWithResource | null>(null);
  const [editToReject, setEditToReject] = useState<ResourceEditWithResource | null>(null);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<number | null>(null);
  const [approveSuperseded, setApproveSuperseded] = useState(false);
  const approveCancelRef = useRef<HTMLButtonElement>(null);
  // The focused Approve & Merge button unmounts once the edit is superseded.
  useEffect(() => {
    if (approveSuperseded) approveCancelRef.current?.focus();
  }, [approveSuperseded]);
  const [rejectError, setRejectError] = useState<string | null>(null);

  const editsQuery = useQuery<ResourceEditWithResource[]>({
    queryKey: ['/api/admin/resource-edits'],
    refetchInterval: 10000
  });
  const { data: edits = [], isLoading, refetch, isFetching } = editsQuery;
  // C9-V5A-03: a fetch paused while offline is not an empty queue.
  const unavailable = queryUnavailableReason(editsQuery);
  const [recheckState, setRecheckState] = useState<'idle' | 'checking' | 'checked' | 'offline'>('idle');
  // A fresh response ends an earlier "You're offline" note, as in Approvals.
  const { dataUpdatedAt } = editsQuery;
  useEffect(() => {
    setRecheckState((state) => (state === 'offline' ? 'idle' : state));
  }, [dataUpdatedAt]);

  // R5-013 (run24): the edits table clipped its Actions column at narrow
  // widths with no affordance that more columns existed.
  const scrollCue = useHorizontalScrollCue();

  // C6-SWEEP-13: approving/rejecting removes the row whose button opened the
  // dialog, so the dialog's return-focus target disappears. Plan a surviving
  // target (next row's Diff button, else previous, else the heading) first —
  // same pattern as PendingResources.planFocusAfterRemoval.
  const focusAfterRemovalRef = useRef<{ removedId: number; targetId: number | null } | null>(null);
  const editIds = edits.map((edit) => edit.id).join(",");

  const planFocusAfterRemoval = (removedId: number) => {
    const index = edits.findIndex((edit) => edit.id === removedId);
    const target =
      edits.slice(index + 1).find((edit) => edit.id !== removedId) ??
      edits.slice(0, Math.max(index, 0)).reverse().find((edit) => edit.id !== removedId) ??
      null;
    focusAfterRemovalRef.current = { removedId, targetId: target?.id ?? null };
  };

  const focusRemovalTarget = () => {
    const plan = focusAfterRemovalRef.current;
    if (!plan) return null;
    const el = plan.targetId !== null
      ? document.querySelector<HTMLElement>(`[data-testid="button-view-edit-${plan.targetId}"]`)
      : document.getElementById("pending-edits-heading");
    if (el && plan.targetId === null) el.setAttribute("tabindex", "-1");
    // The decided row is still above it: scrolling now would jump past the
    // place it takes once that row leaves.
    el?.focus({ preventScroll: true });
    return el;
  };

  const hasMovedRef = useRef<(() => boolean) | null>(null);
  const restoreFocusAfterRemoval = (event: Event) => {
    if (!focusAfterRemovalRef.current) return;
    event.preventDefault();
    focusRemovalTarget();
    hasMovedRef.current = watchForMove();
  };

  // The refetch that drops the row can land after the dialog closed;
  // re-apply the planned focus if it was lost to <body>.
  useEffect(() => {
    const plan = focusAfterRemovalRef.current;
    if (!plan || editIds.split(",").includes(String(plan.removedId))) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || !active.isConnected;
    const onTarget = active?.getAttribute("data-testid") === `button-view-edit-${plan.targetId}`;
    const target = lost || onTarget ? focusRemovalTarget() : null;
    // Someone who scrolled on in the meantime keeps their place.
    if (!hasMovedRef.current?.()) void target?.scrollIntoView({ block: "nearest" });
    hasMovedRef.current = null;
    focusAfterRemovalRef.current = null;
  }, [editIds]);

  const approveMutation = useMutation({
    mutationFn: async (editId: number) => {
      return await apiRequest(`/api/admin/resource-edits/${editId}/approve`, {
        method: 'POST'
      });
    },
    onSuccess: (_data, editId) => {
      const approvedTitle = editToApprove?.id === editId ? editToApprove.resource?.title : undefined;
      planFocusAfterRemoval(editId);
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resource-edits'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      setApproveDialogOpen(false);
      setEditToApprove(null);
      setApproveError(null);
      toast({
        title: "Edit approved",
        description: `Edit #${editId} was applied to ${approvedTitle ? `"${approvedTitle}"` : "the resource"}.`,
      });
    },
    onError: (error: Error) => {
      const duplicate = duplicateFrom(error);
      if (duplicate) {
        setDuplicateId(duplicate.conflictingResourceId);
        setApproveError(duplicate.message);
        return;
      }
      // 409: the server found the resource changed and marked this edit
      // superseded, so the queue the admin is looking at is stale.
      if (error instanceof ApiError && error.status === 409) {
        setApproveSuperseded(true);
        void queryClient.invalidateQueries({ queryKey: ['/api/admin/resource-edits'] });
        void queryClient.invalidateQueries({ queryKey: [RECENT_EDITS_KEY] });
      }
      setApproveError(describeWriteError(error, { fallback: "Failed to approve edit. Please try again.", outcome: NOTHING_CHANGED_OUTCOME }));
      // The dialog remains open so the inline error can be read and retried.
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ editId, reason }: { editId: number; reason: string }) => {
      return await apiRequest(`/api/admin/resource-edits/${editId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
    },
    onSuccess: (_data, { editId }) => {
      const rejectedTitle = editToReject?.id === editId ? editToReject.resource?.title : undefined;
      planFocusAfterRemoval(editId);
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resource-edits'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setRejectDialogOpen(false);
      setEditToReject(null);
      setRejectionReason("");
      setRejectError(null);
      toast({
        title: "Edit rejected",
        description: `Edit #${editId} for ${rejectedTitle ? `"${rejectedTitle}"` : "the resource"} was rejected; the contributor will see your reason.`,
      });
    },
    onError: (error: Error) => {
      setRejectError(describeWriteError(error, { fallback: "Failed to reject edit. Please try again.", outcome: NOTHING_CHANGED_OUTCOME }));
    }
  });

  const handleViewDetails = (edit: ResourceEditWithResource) => {
    setSelectedEdit(edit);
    setViewDetailsOpen(true);
  };

  const handleApproveClick = (edit: ResourceEditWithResource) => {
    setDuplicateId(null);
    setApproveError(null);
    setEditToApprove(edit);
    setApproveDialogOpen(true);
  };

  const handleRejectClick = (edit: ResourceEditWithResource) => {
    setRejectError(null);
    setEditToReject(edit);
    setRejectDialogOpen(true);
  };

  const handleRejectOpenChange = (open: boolean) => {
    setRejectDialogOpen(open);
    if (!open) {
      setRejectError(null);
      setRejectionReason("");
    }
  };

  const handleApproveConfirm = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (editToApprove) {
      approveMutation.mutate(editToApprove.id);
    }
  };

  const handleRejectConfirm = () => {
    if (editToReject && rejectionReason.trim().length >= MIN_REJECTION_REASON_LENGTH) {
      rejectMutation.mutate({
        editId: editToReject.id,
        reason: rejectionReason.trim()
      });
    } else {
      setRejectError(`Rejection reason must be at least ${MIN_REJECTION_REASON_LENGTH} characters.`);
    }
  };

  const hasConflict = (edit: ResourceEditWithResource) => {
    if (!edit.resource || !edit.originalResourceUpdatedAt) return false;
    const originalTime = new Date(edit.originalResourceUpdatedAt).getTime();
    const currentTime = edit.resource.updatedAt ? new Date(edit.resource.updatedAt).getTime() : Date.now();
    return currentTime > originalTime;
  };

  // BUG-027 (run19): shared site-wide date+time style from lib/utils.
  const formatDate = (dateString: string | Date) => formatAdminDateTime(dateString);

  // Legacy rows can hold malformed shapes; render them inertly instead of
  // crashing the queue (approval refuses such rows server-side).
  const renderDiff = (changes: unknown) => {
    const entries = changes && typeof changes === "object" && !Array.isArray(changes)
      ? Object.entries(changes as Record<string, unknown>) : [];
    return entries.map(([field, change]) => {
      const entry = change && typeof change === "object" ? change as { old?: unknown; new?: unknown } : {};
      const oldValue = entry.old;
      const newValue = entry.new;
      return (
      <div key={field} className={"border-l-4 border-[var(--status-warn)] pl-3 py-2 mb-2" /* DS-OK: status warn */}>
        <p className="text-sm font-semibold capitalize">{field}</p>
        <div className="mt-1 space-y-1">
          <p className={"text-sm text-[var(--status-bad)]" /* DS-OK: status bad */}>
            <span className="font-mono">- </span>
            <DiffValue value={oldValue} />
          </p>
          <p className={"text-sm text-[var(--status-ok)]" /* DS-OK: status ok */}>
            <span className="font-mono">+ </span>
            <DiffValue value={newValue} />
          </p>
        </div>
      </div>
      );
    });
  };

  if (unavailable) {
    return (
      <section className="admin-panel queue-review-shell" aria-label="Pending edits">
        <div className="admin-panel__heading queue-review-shell-heading"><h2>Pending edits</h2></div>
        {unavailable === "offline" ? (
          <div className="queue-review-empty" role="alert" data-testid="pending-edits-load-error">
            <p>
              {"You're offline, so pending edits can't be loaded. The queue may still contain suggestions awaiting review."}
            </p>
            <RetryButton
              variant="default"
              busy={isFetching}
              focusTarget={() => document.getElementById("pending-edits-heading")}
              onRetry={() => void refetch()}
              testId="pending-edits-retry"
            />
          </div>
        ) : (
          <AdminLoadError
            subject="pending edits"
            error={editsQuery.error}
            note="The queue may still contain suggestions awaiting review."
            onRetry={(event) => {
              handoffFocusOnUnmount(event.currentTarget, () => document.getElementById("pending-edits-heading"));
              void refetch();
            }}
            retrying={isFetching}
            testId="pending-edits-load-error"
            retryTestId="pending-edits-retry"
          />
        )}
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="admin-panel queue-review-shell" aria-labelledby="pending-edits-heading">
        <div className="admin-panel__heading queue-review-shell-heading">
          <div>
            <h2 id="pending-edits-heading">Edit history</h2>
            <p>Pending and recent edits to resources</p>
          </div>
        </div>
        <div className="queue-review-loading-table" aria-label="Loading pending edits">
          {[...Array(4)].map((_, i) => (
            <div className="queue-review-loading-row" key={i}>
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-1/6" />
              <Skeleton className="h-4 w-1/5" />
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-1/6" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (edits.length === 0) {
    return (
      <section className="admin-panel queue-review-shell" aria-labelledby="pending-edits-heading">
        <div className="admin-panel__heading queue-review-shell-heading">
          <div>
            <h2 id="pending-edits-heading">Edit history</h2>
            <p>Pending and recent edits to resources</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-disabled={recheckState === 'checking'}
            aria-busy={recheckState === 'checking'}
            onClick={() => {
              if (recheckState === 'checking') return;
              setRecheckState('checking');
              if (!navigator.onLine) {
                // Clear first so a repeat press while still offline empties and
                // refills the status text instead of re-setting the same value.
                setTimeout(() => setRecheckState('offline'), 400);
                return;
              }
              const done = () => setRecheckState(navigator.onLine && queryClient.getQueryState(['/api/admin/resource-edits'])?.status !== 'error' ? 'checked' : 'offline');
              // Query keys match per element, so the recent list's key is not
              // under ['/api/admin/resource-edits'] and needs its own refetch.
              void Promise.all([
                queryClient.invalidateQueries({ queryKey: ['/api/admin/resource-edits'] }),
                queryClient.invalidateQueries({ queryKey: [RECENT_EDITS_KEY] }),
              ]).then(done, done);
            }}
            data-testid="button-refresh-pending-edits"
          >
            <RefreshCw className={`h-3 w-3 mr-2 ${recheckState === 'checking' ? 'animate-spin' : ''}`} />
            {recheckState === 'checking' ? 'Checking…' : 'Check again'}
          </Button>
        </div>
        {/* An empty queue is a sentence, not a header-only table that clips
            on a phone with nothing to scroll to (same as Approvals). */}
        <p className="py-12 text-center text-sm text-[var(--text-2)]" data-testid="text-pending-edits-empty">No pending edits.</p>
        <p
          className={`system-state-note${recheckState === 'offline' ? ' font-medium text-[var(--accent-ink)]' : ''}`}
          role="status"
          aria-live="polite"
          data-testid="text-pending-edits-recheck"
        >
          {recheckState === 'checked'
            ? 'Checked — still no pending edits.'
            : recheckState === 'offline'
              ? "You're offline — couldn't check for new edits."
              : ''}
        </p>
        <RecentResourceEdits />
      </section>
    );
  }

  return (
    <>
      <section className="admin-panel queue-review-shell" aria-labelledby="pending-edits-heading">
        <div className="admin-panel__heading queue-review-shell-heading">
          <div>
            <h2 id="pending-edits-heading">Edit history</h2>
            <p>{edits.length} pending {edits.length === 1 ? "edit" : "edits"} awaiting review</p>
          </div>
        </div>
        {/* R4-012 (run21): shared narrow-admin-table strategy — a native
            overflow-auto viewport (scrolls BOTH axes) around a min-w table.
            The prior Radix ScrollArea rendered its viewport at
            min-width:100%, so it never scrolled horizontally and clipped the
            Actions column ≤768px. max-h keeps short lists compact; the
            desktop layout (table already fits, no scroll) is unchanged. */}
        <TableScrollHint overflows={scrollCue.overflows} className="admin-ops-scroll-hint" data-testid="text-swipe-hint-edits">
          Swipe the table sideways to see all columns, including Approve/Reject.
        </TableScrollHint>
        <div className="relative">
          {scrollCue.showCue && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent z-10"
              data-testid="gradient-scroll-cue-edits"
            />
          )}
          <div
            ref={scrollCue.ref}
            className="admin-table-wrap queue-review-table-wrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            tabIndex={0}
            role="region"
            aria-label="Pending edits table, scrollable"
            onKeyDown={scrollCue.onKeyDown}
          >
            <table className="table queue-review-table queue-review-table--edits">
              <colgroup>
                <col />
                <col className="queue-review-col-field" />
                <col className="queue-review-col-submitter" />
                <col className="queue-review-col-when" />
                <col className="queue-review-col-actions" />
              </colgroup>
              <thead>
                <tr>
                  <th>Resource</th>
                  <th>Field</th>
                  <th>Editor</th>
                  <th>When</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {edits.map((edit) => {
                  const fields = edit.proposedChanges && typeof edit.proposedChanges === "object"
                    ? Object.keys(edit.proposedChanges) : [];
                  const title = edit.resource?.title || 'Unknown Resource';
                  return (
                  <tr key={edit.id} data-testid={`row-pending-edit-${edit.id}`}>
                    <td>
                      <div className="queue-review-item-title">
                        {hasConflict(edit) && (
                          <AlertTriangle
                            className="queue-review-conflict"
                            aria-label="Resource changed since this edit was proposed"
                          />
                        )}
                        <span title={title}>
                          <Link href={`/resource/${edit.resourceId}`} className="inline-flex min-h-6 max-lg:min-h-11 items-center" data-testid={`link-edit-resource-detail-${edit.id}`}>
                            {title}
                          </Link>
                        </span>
                        {edit.resource?.url && (
                          <a
                            href={edit.resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="queue-review-item-link"
                            aria-label={`Open ${title} in a new tab`}
                            data-testid={`link-edit-resource-${edit.id}`}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {edit.claudeMetadata && (
                        <span className="queue-review-sub queue-review-ai">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          Unverified legacy analysis
                        </span>
                      )}
                    </td>
                    <td data-label="Field" className="mono queue-review-mono">
                      <span className="queue-review-truncate" title={fields.join(', ')}>
                        {fields.length > 0 ? fields.join(', ') : '—'}
                      </span>
                    </td>
                    <td data-label="Editor" className="mono queue-review-mono">
                      {/* C3-V5A-03: name the editor by (masked) email like the
                          other admin queues; the raw user id is only a fallback. */}
                      <span
                        className="queue-review-truncate"
                        title={edit.submittedByEmail ? maskEmail(edit.submittedByEmail) : edit.submittedBy}
                        data-testid={`text-edit-editor-${edit.id}`}
                      >
                        {edit.submittedByEmail ? maskEmail(edit.submittedByEmail) : edit.submittedBy}
                      </span>
                    </td>
                    <td data-label="When" className="mono queue-review-mono queue-review-when">
                      <time dateTime={new Date(edit.createdAt).toISOString()} title={formatDate(edit.createdAt)}>
                        {formatRelativeAgo(edit.createdAt)}
                      </time>
                    </td>
                    <td className="queue-review-action-cell">
                      <div className="queue-review-row-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetails(edit)}
                          aria-label={`View diff for ${title}`}
                          data-testid={`button-view-edit-${edit.id}`}
                        >
                          Diff
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleApproveClick(edit)}
                          disabled={approveMutation.isPending}
                          aria-label={`Approve edit for ${title}`}
                          data-testid={`button-approve-edit-${edit.id}`}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRejectClick(edit)}
                          disabled={rejectMutation.isPending}
                          aria-label={`Reject edit for ${title}`}
                          data-testid={`button-reject-edit-${edit.id}`}
                        >
                          Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <RecentResourceEdits />
      </section>

      {/* View Details Dialog */}
      <Dialog open={viewDetailsOpen} onOpenChange={setViewDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Suggestion Details</DialogTitle>
            <DialogDescription>
              Review the proposed changes before approving or rejecting
            </DialogDescription>
          </DialogHeader>
          {selectedEdit && (
            <div className="space-y-4">
              {hasConflict(selectedEdit) && (
                <div className={"bg-[var(--status-warn)]/10 border border-[var(--status-warn)]/30 rounded-lg p-4" /* DS-OK: status warn */}>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className={"h-5 w-5 text-[var(--status-warn)] mt-0.5" /* DS-OK: status warn */} />
                    <div>
                      <h4 className={"font-semibold text-[var(--status-warn)]" /* DS-OK: status warn */}>
                        Conflict Detected
                      </h4>
                      <p className="text-sm text-foreground mt-1">
                        The resource has been modified since this edit was suggested, so it
                        can no longer be approved. Reject it, or ask the contributor to resubmit.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-semibold mb-2">Resource Information</h3>
                <div className="bg-muted/50 rounded-lg p-3 space-y-1">
                  <p className="text-sm"><strong>Title:</strong> {selectedEdit.resource?.title}</p>
                  <p className="text-sm"><strong>URL:</strong> <a href={selectedEdit.resource?.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 max-lg:min-h-11 items-center text-primary hover:underline">{selectedEdit.resource?.url}</a></p>
                  <p className="text-sm"><strong>Category:</strong> {selectedEdit.resource?.category}</p>
                  <p className="text-sm" data-testid="text-edit-detail-editor"><strong>Suggested by:</strong> {selectedEdit.submittedByEmail ? maskEmail(selectedEdit.submittedByEmail) : selectedEdit.submittedBy}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Proposed Changes</h3>
                <div className="bg-muted/50 rounded-lg p-3">
                  {renderDiff(selectedEdit.proposedChanges)}
                </div>
              </div>

              {selectedEdit.claudeMetadata && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Sparkles className={"h-4 w-4 text-[var(--status-info-2)]" /* DS-OK: violet info (DS chart/info constant) */} />
                    Unverified legacy analysis
                  </h3>
                  <div className={"bg-[var(--status-info-2)]/10 rounded-lg p-3 space-y-2" /* DS-OK: violet info (DS chart/info constant) */}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Provenance</span>
                      <Badge variant="secondary">
                        Unverified — not trusted AI output
                      </Badge>
                    </div>
                    {Array.isArray(selectedEdit.claudeMetadata.keyTopics) && (
                      <div>
                        <span className="text-sm font-medium">Key Topics</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedEdit.claudeMetadata.keyTopics.map((topic: unknown, i: number) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {String(topic)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-semibold mb-2">Metadata</h3>
                <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-1">
                  <p><strong>Submitted:</strong> {formatDate(selectedEdit.createdAt)}</p>
                  <div><strong>Status:</strong> <Badge>{selectedEdit.status}</Badge></div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewDetailsOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <AlertDialog open={approveDialogOpen} onOpenChange={(open) => {
        setApproveDialogOpen(open);
        if (!open) {
          setApproveError(null);
          setApproveSuperseded(false);
        }
      }}>
        <AlertDialogContent onCloseAutoFocus={restoreFocusAfterRemoval}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {editToApprove && hasConflict(editToApprove) ? "Edit Out of Date" : "Approve Edit Suggestion?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {editToApprove && hasConflict(editToApprove) ? (
                <div className="space-y-2">
                  <div className={"flex items-start gap-2 text-[var(--status-warn)]" /* DS-OK: status warn */}>
                    <AlertTriangle className="h-4 w-4 mt-0.5" />
                    <span>
                      This edit can&apos;t be merged: "{editToApprove?.resource?.title}" was changed after it
                      was suggested, and merging it could undo those newer changes.
                    </span>
                  </div>
                  <p className="text-foreground">
                    Reject it with a reason, or ask the contributor to suggest it again against the
                    current version.
                  </p>
                </div>
              ) : (
                `This will merge the suggested changes into the resource "${editToApprove?.resource?.title}". This action cannot be undone.`
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {approveError && (
            <Alert variant="destructive" data-testid="error-approve-edit-dialog">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{approveError} <DuplicateLink admin id={duplicateId} /></AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel
              ref={approveCancelRef}
              onClick={() => setApproveError(null)}
              data-testid="button-cancel-approve-edit"
            >
              Cancel
            </AlertDialogCancel>
            {editToApprove && !hasConflict(editToApprove) && !approveSuperseded && (
              <AlertDialogAction
                onClick={handleApproveConfirm}
                disabled={approveMutation.isPending}
                className={"bg-[var(--status-ok)] text-black hover:bg-[var(--status-ok)]/90" /* DS-OK: status ok */}
                data-testid="button-confirm-approve-edit"
              >
                {approveMutation.isPending ? "Approving..." : "Approve & Merge"}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={handleRejectOpenChange}>
        <DialogContent onCloseAutoFocus={restoreFocusAfterRemoval}>
          <DialogHeader>
            <DialogTitle>Reject Edit Suggestion</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this edit suggestion (minimum {MIN_REJECTION_REASON_LENGTH} characters).
              This message is shown to the contributor, so keep internal moderation notes out of it.
            </DialogDescription>
          </DialogHeader>
          {rejectError && (
            <Alert variant="destructive" data-testid="error-reject-edit-dialog">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{rejectError}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rejection-reason">Rejection Reason</Label>
              <Textarea
                id="rejection-reason"
                placeholder="Explain why this edit is being rejected..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                data-testid="input-rejection-reason"
              />
              <p className="text-sm text-muted-foreground">
                {rejectionReason.trim().length} / {MIN_REJECTION_REASON_LENGTH} characters minimum · visible to the contributor
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => handleRejectOpenChange(false)}
              data-testid="button-cancel-reject-edit"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectConfirm}
              disabled={rejectionReason.trim().length < MIN_REJECTION_REASON_LENGTH || rejectMutation.isPending}
              data-testid="button-confirm-reject-edit"
            >
              {rejectMutation.isPending ? "Rejecting..." : "Reject Edit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
