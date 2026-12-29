import { Fragment, type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiRequest } from "@/lib/queryClient";
import { describeWriteError, NOTHING_CHANGED_OUTCOME } from "@/lib/apiError";

import { formatAdminDate, formatRelativeAgo, maskEmail } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { queryUnavailableReason } from "@/lib/query-availability";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { handoffFocusOnUnmount, watchForMove } from "@/hooks/focus-handoff";
import { TableScrollHint } from "@/components/admin/AdminOpsPrimitives";
import { useHorizontalScrollCue } from "@/hooks/use-horizontal-scroll-cue";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ExternalLink, Calendar, User, FolderTree, RefreshCw, AlertCircle } from "lucide-react";
import type { Resource } from "@shared/schema";
import { isReservedTestHost } from "@shared/validation";
import "./queues-review.css";
import { RetryButton } from "@/components/layout/StatePanel";

// Bulk actions process resources one by one, so a server failure can leave
// some of the selection already changed.
const BULK_WRITE_OUTCOME = "Some selected resources may already have changed. Refresh the queue, then try again.";

// BUG-040 (run19): the detail dialog renders whatever string is stored in
// resource.url — only make it clickable when it is a well-formed http(s)
// URL with no embedded whitespace.
function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw || /\s/.test(raw)) return false;
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

type PendingResource = Resource & { submittedByEmail?: string | null; relatedGroup?: number | null };

interface PendingResourcesResponse {
  resources: PendingResource[];
  total: number;
}

interface BulkResourceResponse {
  message?: string;
  succeeded: number;
  failed: number;
}

interface BulkResourceOutcome {
  action: "approved" | "rejected";
  requested: number;
  succeeded: number;
  failed: number;
}

// Keep queue bulk requests within the shared API body-array ceiling.
const MAX_BULK_RESOURCE_IDS = 10_000;
const MIN_REJECTION_REASON_LENGTH = 10;

export default function PendingResources() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedResource, setSelectedResource] = useState<PendingResource | null>(null);
  const [viewDetailsOpen, setViewDetailsOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [resourceToApprove, setResourceToApprove] = useState<Resource | null>(null);
  const [resourceToReject, setResourceToReject] = useState<Resource | null>(null);
  const [selectedResourceIds, setSelectedResourceIds] = useState<Set<number>>(new Set());
  const [bulkApproveIds, setBulkApproveIds] = useState<number[]>([]);
  const [bulkRejectIds, setBulkRejectIds] = useState<number[]>([]);
  const [bulkApproveDialogOpen, setBulkApproveDialogOpen] = useState(false);
  const [bulkRejectDialogOpen, setBulkRejectDialogOpen] = useState(false);
  const [bulkRejectionReason, setBulkRejectionReason] = useState("");
  const [approveError, setApproveError] = useState<string | null>(null);
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [bulkApproveError, setBulkApproveError] = useState<string | null>(null);
  const [bulkRejectError, setBulkRejectError] = useState<string | null>(null);
  const [bulkOutcome, setBulkOutcome] = useState<BulkResourceOutcome | null>(null);
  // Run17 BUG-027: "Check again" busy/outcome state. An offline recheck keeps
  // the listed rows and says they may be out of date; a server failure shows
  // the load-error view instead.
  const [recheckState, setRecheckState] = useState<'idle' | 'checking' | 'checked' | 'offline'>('idle');

  // BUG-011 (run22): the swipe hint must appear whenever the table actually
  // overflows its scrollport (which is always the case at ≤768px, where the
  // 720px min-width table exceeds the content area) — the previous `sm:hidden`
  // class hid it between 640–768px even though the table still scrolled.
  const scrollCue = useHorizontalScrollCue();

  const pendingQuery = useQuery<PendingResourcesResponse>({
    queryKey: ['/api/admin/pending-resources'],
    refetchInterval: 10000
  });
  const { data, isLoading, refetch, isFetching } = pendingQuery;
  // C9-V5A-03: a fetch paused while offline is not an empty queue.
  // A background poll that fails keeps the last rows (TanStack Query v5 keeps
  // `data` and sets isError), so the full error view is only for a queue that
  // never loaded; with rows on screen the failure is a stale-data alert.
  // A 401/403 is not recoverable by waiting: the session no longer allows this
  // queue, so its rows must not stay on screen.
  const rejectedStatus = pendingQuery.error instanceof ApiError ? pendingQuery.error.status : null;
  const authRejected = rejectedStatus === 401 || rejectedStatus === 403;
  const unavailable = data && !authRejected ? null : queryUnavailableReason(pendingQuery);
  const staleData = Boolean(data) && pendingQuery.isError && !authRejected;

  // A fresh response supersedes an earlier failed re-check, so its
  // "may be out of date" notice does not outlive the problem.
  const { dataUpdatedAt } = pendingQuery;
  useEffect(() => {
    setRecheckState((state) => (state === 'offline' ? 'idle' : state));
  }, [dataUpdatedAt]);

  const pendingResourceData = data?.resources;
  const pendingResources = useMemo(
    () => pendingResourceData ?? [],
    [pendingResourceData],
  );
  const totalPending = data?.total ?? 0;
  const pendingResourceIds = useMemo(
    () => pendingResources.map((resource) => resource.id),
    [pendingResources],
  );
  const selectedPendingResourceIds = pendingResourceIds.filter((id) => selectedResourceIds.has(id));
  const allResourcesSelected = pendingResources.length > 0 && selectedPendingResourceIds.length === pendingResources.length;

  useEffect(() => {
    setSelectedResourceIds((previous) => {
      const next = new Set(previous);
      for (const id of previous) {
        if (!pendingResourceIds.includes(id)) next.delete(id);
      }
      return next.size === previous.size ? previous : next;
    });
  }, [pendingResourceIds]);

  // F890: approving/rejecting removes the row whose button opened the dialog,
  // so the dialog's return-focus target disappears. Plan a surviving target
  // (next row, else previous row, else the list heading) before it goes.
  // C5-V5A-01: the bulk paths plan the same way — their opener is disabled
  // once the selection clears, so Radix's return focus would land on <body>.
  const focusAfterRemovalRef = useRef<{ removedIds: number[]; targetId: number | null } | null>(null);

  const planFocusAfterRemoval = (removedIds: number[]) => {
    const removed = new Set(removedIds);
    const index = pendingResources.findIndex((resource) => removed.has(resource.id));
    const survives = (resource: Resource) => !removed.has(resource.id);
    const target =
      pendingResources.slice(index + 1).find(survives) ??
      pendingResources.slice(0, Math.max(index, 0)).reverse().find(survives) ??
      null;
    focusAfterRemovalRef.current = { removedIds, targetId: target?.id ?? null };
  };

  const focusRemovalTarget = () => {
    const plan = focusAfterRemovalRef.current;
    if (!plan) return null;
    const el = plan.targetId !== null
      ? document.querySelector<HTMLElement>(`[data-testid="button-view-details-${plan.targetId}"]`)
      : document.getElementById("pending-resources-heading");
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

  // The refetch that drops the row (or swaps in the empty view) can land after
  // the dialog closed; re-apply the planned focus if it was lost to <body>.
  useEffect(() => {
    const plan = focusAfterRemovalRef.current;
    if (!plan || plan.removedIds.every((id) => pendingResourceIds.includes(id))) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || !active.isConnected;
    const onTarget = active?.getAttribute("data-testid") === `button-view-details-${plan.targetId}`;
    const target = lost || onTarget ? focusRemovalTarget() : null;
    // Someone who scrolled on in the meantime keeps their place.
    if (!hasMovedRef.current?.()) void target?.scrollIntoView({ block: "nearest" });
    hasMovedRef.current = null;
    focusAfterRemovalRef.current = null;
  }, [pendingResourceIds]);

  // Success feedback names what changed: one title, or up to three titles
  // plus "and N more" for bulk actions.
  const titleFor = (id: number) => pendingResources.find((r) => r.id === id)?.title;
  const describeTitles = (ids: number[]) => {
    const titles = ids.map(titleFor).filter((t): t is string => Boolean(t)).map((t) => `"${t}"`);
    if (titles.length === 0) return "";
    const shown = titles.slice(0, 3).join(", ");
    return titles.length > 3 ? `${shown} and ${titles.length - 3} more` : shown;
  };

  const approveMutation = useMutation({
    mutationFn: async (resourceId: number): Promise<unknown> => {
      return await apiRequest(`/api/admin/resources/${resourceId}/approve`, {
        method: 'POST'
      });
    },
    // Read before sending: the list may refresh before the answer arrives.
    onMutate: (resourceId) => ({ approvedTitle: titleFor(resourceId) }),
    onSuccess: (_data, resourceId, { approvedTitle }) => {
      planFocusAfterRemoval([resourceId]);
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/pending-resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setApproveDialogOpen(false);
      setResourceToApprove(null);
      setApproveError(null);
      toast({
        title: "Resource approved",
        description: `${approvedTitle ? `"${approvedTitle}"` : "The resource"} is now live in the public catalog.`,
      });
    },
    onError: (error: Error) => {
      setApproveError(describeWriteError(error, { fallback: "Failed to approve resource. Please try again.", outcome: NOTHING_CHANGED_OUTCOME }));
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ resourceId, reason }: { resourceId: number; reason: string }): Promise<unknown> => {
      return await apiRequest(`/api/admin/resources/${resourceId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
    },
    onMutate: ({ resourceId }) => ({ rejectedTitle: titleFor(resourceId) }),
    onSuccess: (_data, { resourceId, reason }, { rejectedTitle }) => {
      planFocusAfterRemoval([resourceId]);
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/pending-resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setRejectDialogOpen(false);
      setResourceToReject(null);
      setRejectionReason("");
      setRejectError(null);
      toast({
        title: "Resource rejected",
        description: `${rejectedTitle ? `"${rejectedTitle}"` : "The resource"} was rejected. The contributor will see your reason: "${reason.trim()}"`,
      });
    },
    onError: (error: Error) => {
      setRejectError(describeWriteError(error, { fallback: "Failed to reject resource. Please try again.", outcome: NOTHING_CHANGED_OUTCOME }));
    }
  });

  const bulkApproveMutation = useMutation({
    mutationFn: async (ids: number[]): Promise<BulkResourceResponse> => {
      if (ids.length > MAX_BULK_RESOURCE_IDS) {
        throw new Error(`Select no more than ${MAX_BULK_RESOURCE_IDS.toLocaleString()} resources at a time.`);
      }
      return await apiRequest('/api/admin/resources/bulk/approve', {
        method: 'POST',
        body: JSON.stringify({ ids })
      }) as BulkResourceResponse;
    },
    onMutate: (ids) => ({ names: describeTitles(ids) }),
    onSuccess: (response, ids, { names }) => {
      const outcome = {
        action: "approved" as const,
        requested: ids.length,
        succeeded: response.succeeded,
        failed: response.failed
      };
      planFocusAfterRemoval(ids);
      setBulkOutcome(outcome);
      setSelectedResourceIds(new Set());
      setBulkApproveDialogOpen(false);
      setBulkApproveIds([]);
      setBulkApproveError(null);
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/pending-resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({
        title: response.failed > 0 ? "Bulk approval completed with failures" : "Resources approved",
        description: response.failed > 0
          ? `${response.succeeded} approved, ${response.failed} failed.${names ? ` Selected: ${names}.` : ""}`
          : `${response.succeeded} approved${names ? `: ${names}` : ""}.`,
        variant: response.failed > 0 ? "destructive" : undefined
      });
    },
    onError: (error: Error) => {
      setBulkApproveError(describeWriteError(error, { fallback: "Failed to approve selected resources. Please try again.", outcome: BULK_WRITE_OUTCOME }));
    }
  });

  const bulkRejectMutation = useMutation({
    mutationFn: async ({ ids, reason }: { ids: number[]; reason: string }): Promise<BulkResourceResponse> => {
      if (ids.length > MAX_BULK_RESOURCE_IDS) {
        throw new Error(`Select no more than ${MAX_BULK_RESOURCE_IDS.toLocaleString()} resources at a time.`);
      }
      if (reason.trim().length < MIN_REJECTION_REASON_LENGTH) {
        throw new Error(`Rejection reason must be at least ${MIN_REJECTION_REASON_LENGTH} characters.`);
      }
      return await apiRequest('/api/admin/resources/bulk/reject', {
        method: 'POST',
        body: JSON.stringify({ ids, reason })
      }) as BulkResourceResponse;
    },
    onMutate: ({ ids }) => ({ names: describeTitles(ids) }),
    onSuccess: (response, variables, { names }) => {
      const outcome = {
        action: "rejected" as const,
        requested: variables.ids.length,
        succeeded: response.succeeded,
        failed: response.failed
      };
      planFocusAfterRemoval(variables.ids);
      setBulkOutcome(outcome);
      setSelectedResourceIds(new Set());
      setBulkRejectDialogOpen(false);
      setBulkRejectIds([]);
      setBulkRejectionReason("");
      setBulkRejectError(null);
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/pending-resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({
        title: response.failed > 0 ? "Bulk rejection completed with failures" : "Resources rejected",
        description: response.failed > 0
          ? `${response.succeeded} rejected, ${response.failed} failed.${names ? ` Selected: ${names}.` : ""}`
          : `${response.succeeded} rejected${names ? `: ${names}` : ""}.`,
        variant: response.failed > 0 ? "destructive" : undefined
      });
    },
    onError: (error: Error) => {
      setBulkRejectError(describeWriteError(error, { fallback: "Failed to reject selected resources. Please try again.", outcome: BULK_WRITE_OUTCOME }));
    }
  });

  const handleViewDetails = (resource: Resource) => {
    setSelectedResource(resource);
    setViewDetailsOpen(true);
  };

  const handleApproveClick = (resource: Resource) => {
    setApproveError(null);
    setResourceToApprove(resource);
    setApproveDialogOpen(true);
  };

  const handleRejectClick = (resource: Resource) => {
    setRejectError(null);
    setResourceToReject(resource);
    setRejectDialogOpen(true);
  };

  const handleRejectOpenChange = (open: boolean) => {
    setRejectDialogOpen(open);
    if (!open) {
      setRejectError(null);
      setRejectionReason("");
    }
  };

  const handleBulkRejectOpenChange = (open: boolean) => {
    setBulkRejectDialogOpen(open);
    if (!open) {
      setBulkRejectError(null);
      setBulkRejectionReason("");
    }
  };

  const handleApproveConfirm = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (resourceToApprove) {
      approveMutation.mutate(resourceToApprove.id);
    }
  };

  const handleRejectConfirm = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (resourceToReject && rejectionReason.trim().length >= MIN_REJECTION_REASON_LENGTH) {
      rejectMutation.mutate({
        resourceId: resourceToReject.id,
        reason: rejectionReason.trim()
      });
    } else {
      setRejectError(`Rejection reason must be at least ${MIN_REJECTION_REASON_LENGTH} characters.`);
    }
  };

  const toggleResourceSelection = (resourceId: number, checked: boolean) => {
    setSelectedResourceIds((previous) => {
      const next = new Set(previous);
      if (checked) next.add(resourceId);
      else next.delete(resourceId);
      return next;
    });
  };

  const toggleAllResources = (checked: boolean) => {
    setSelectedResourceIds(checked ? new Set(pendingResourceIds) : new Set());
  };

  const openBulkApproveDialog = () => {
    const ids = selectedPendingResourceIds.length > 0 ? selectedPendingResourceIds : pendingResourceIds;
    if (ids.length === 0) return;
    setBulkApproveError(
      ids.length > MAX_BULK_RESOURCE_IDS
        ? `Select no more than ${MAX_BULK_RESOURCE_IDS.toLocaleString()} resources at a time.`
        : null,
    );
    setBulkApproveIds(ids);
    setBulkApproveDialogOpen(true);
  };

  const openBulkRejectDialog = () => {
    if (selectedPendingResourceIds.length === 0) return;
    setBulkRejectError(
      selectedPendingResourceIds.length > MAX_BULK_RESOURCE_IDS
        ? `Select no more than ${MAX_BULK_RESOURCE_IDS.toLocaleString()} resources at a time.`
        : null,
    );
    setBulkRejectIds(selectedPendingResourceIds);
    setBulkRejectDialogOpen(true);
  };

  const handleBulkRejectConfirm = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (
      bulkRejectIds.length > 0 &&
      bulkRejectIds.length <= MAX_BULK_RESOURCE_IDS &&
      bulkRejectionReason.trim().length >= MIN_REJECTION_REASON_LENGTH
    ) {
      bulkRejectMutation.mutate({
        ids: bulkRejectIds,
        reason: bulkRejectionReason.trim()
      });
    } else {
      setBulkRejectError(
        bulkRejectIds.length > MAX_BULK_RESOURCE_IDS
          ? `Select no more than ${MAX_BULK_RESOURCE_IDS.toLocaleString()} resources at a time.`
          : `Rejection reason must be at least ${MIN_REJECTION_REASON_LENGTH} characters.`,
      );
    }
  };

  // BUG-034 (run14): submissions carry tags in metadata.tags (the submit form
  // writes there); some rows also have a top-level tags column. Surface both.
  const getSubmissionTags = (resource: any): string[] => {
    const metaTags = resource?.metadata?.tags;
    const colTags = resource?.tags;
    const raw = Array.isArray(metaTags) && metaTags.length > 0 ? metaTags : colTags;
    if (!Array.isArray(raw)) return [];
    return raw.filter((t): t is string => typeof t === "string" && t.trim().length > 0);
  };

  // BUG-027 (run19): delegate to the shared site-wide formatter so resource
  // pages, admin tables, and journeys all render dates identically.
  const formatDate = (date: Date | null) => {
    if (!date) return 'Unknown';
    return formatAdminDate(date);
  };

  const recheck = () => {
    if (recheckState === 'checking') return;
    if (!navigator.onLine) {
      setRecheckState('offline');
      return;
    }
    setRecheckState('checking');
    const done = () => setRecheckState(navigator.onLine && queryClient.getQueryState(['/api/admin/pending-resources'])?.status !== 'error' ? 'checked' : 'offline');
    void queryClient
      .invalidateQueries({ queryKey: ['/api/admin/pending-resources'] })
      .then(done, done);
  };
  const recheckButton = (
    <Button
      variant="ghost"
      size="sm"
      aria-disabled={recheckState === 'checking'}
      aria-busy={recheckState === 'checking'}
      onClick={recheck}
      data-testid="button-refresh-pending-resources"
    >
      <RefreshCw className={`h-3 w-3 mr-2 ${recheckState === 'checking' ? 'animate-spin' : ''}`} />
      {recheckState === 'checking' ? 'Checking…' : 'Check again'}
    </Button>
  );

  if (unavailable) {
    return (
      <section className="admin-panel queue-review-shell" aria-label="Approvals">
        <div className="admin-panel__heading queue-review-shell-heading"><h2>Approvals</h2></div>
        {unavailable === "offline" ? (
          <div className="queue-review-empty" role="alert" data-testid="pending-resources-load-error">
            <p>
              {"You're offline, so the approvals queue can't be loaded. It may still contain items awaiting review."}
            </p>
            <RetryButton
              variant="default"
              busy={isFetching}
              focusTarget={() => document.getElementById("pending-resources-heading")}
              onRetry={() => void refetch()}
              testId="pending-resources-retry"
            />
          </div>
        ) : (
          <AdminLoadError
            subject="pending resources"
            error={pendingQuery.error}
            note="The queue may still contain items awaiting review."
            onRetry={(event) => {
              handoffFocusOnUnmount(event.currentTarget, () => document.getElementById("pending-resources-heading"));
              void refetch();
            }}
            retrying={isFetching}
            testId="pending-resources-load-error"
            retryTestId="pending-resources-retry"
          />
        )}
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="admin-panel queue-review-shell" aria-labelledby="pending-resources-heading">
        <div className="admin-panel__heading queue-review-shell-heading">
          <div>
            <h2 id="pending-resources-heading">Pending approvals</h2>
            <p>Resources awaiting admin review</p>
          </div>
        </div>
        <div className="queue-review-loading-table" aria-label="Loading pending approvals">
          {Array.from({ length: 4 }).map((_, i) => (
            <div className="queue-review-loading-row" key={i}>
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-1/5" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-1/6" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  // One visible alert for both views: a failed poll, or an offline "Check
  // again", says the shown queue (rows, or the empty message) may be out of date.
  const recheckAlert = staleData ? (
    <div className="queue-review-result queue-review-result--error" role="alert" data-testid="pending-resources-stale">
      <strong>Couldn&apos;t refresh the approvals queue.</strong>
      <span>This list may be out of date. It rechecks every 10 seconds, or use Check again.</span>
    </div>
  ) : recheckState === 'offline' ? (
    <div className="queue-review-result queue-review-result--error" role="alert" data-testid="pending-resources-recheck-failed">
      <strong>Couldn&apos;t check for new submissions.</strong>
      <span>You&apos;re offline, so this list may be out of date.</span>
    </div>
  ) : null;

  if (totalPending === 0) {
    return (
      <section className="admin-panel queue-review-shell" aria-labelledby="pending-resources-heading">
        <div className="admin-panel__heading queue-review-shell-heading">
          <div>
            <h2 id="pending-resources-heading" tabIndex={-1}>Pending approvals</h2>
            <p>0 submissions awaiting review</p>
          </div>
          <div className="queue-review-actions">
            <button type="button" className="btn ghost" disabled>Bulk reject</button>
            <button type="button" className="btn primary" disabled>Approve all</button>
            {recheckButton}
          </div>
        </div>
        {bulkOutcome && (
          <div className={`queue-review-result ${bulkOutcome.failed > 0 ? "queue-review-result--error" : ""}`} role={bulkOutcome.failed > 0 ? "alert" : "status"} data-testid="bulk-result-resources">
            <strong>{bulkOutcome.action === "approved" ? "Bulk approval" : "Bulk rejection"} complete.</strong>
            <span>{bulkOutcome.succeeded} succeeded · {bulkOutcome.failed} failed · {bulkOutcome.requested} requested</span>
          </div>
        )}
        {recheckAlert}
        {/* An empty queue is a sentence, not a header-only table: the
            five-column header overflowed a phone's scrollport ("WHE…") with
            nothing to scroll to. */}
        <p className="py-12 text-center text-sm text-[var(--text-2)]" data-testid="text-pending-empty">No pending submissions.</p>
        <span className="sr-only" role="status" aria-live="polite">
          {recheckState === 'checked' ? 'Checked — still no pending resources.' : ''}
        </span>
      </section>
    );
  }

  return (
    <>
      <section className="admin-panel queue-review-shell" aria-labelledby="pending-resources-heading">
        <div className="admin-panel__heading queue-review-shell-heading">
          <div>
            <h2 id="pending-resources-heading" tabIndex={-1}>Pending approvals</h2>
            <p>{totalPending} {totalPending === 1 ? "submission" : "submissions"} awaiting review</p>
          </div>
          <div className="queue-review-actions" role="toolbar" aria-label="Pending approval actions">
            {recheckButton}
            <Button
              variant="ghost"
              onClick={openBulkRejectDialog}
              disabled={selectedPendingResourceIds.length === 0 || bulkRejectMutation.isPending || bulkApproveMutation.isPending}
              title={selectedPendingResourceIds.length === 0 ? "Select rows to bulk reject" : undefined}
              data-testid="button-bulk-reject"
            >
              Bulk reject{selectedPendingResourceIds.length > 0 ? ` (${selectedPendingResourceIds.length})` : ""}
            </Button>
            <Button
              onClick={openBulkApproveDialog}
              disabled={pendingResources.length === 0 || bulkApproveMutation.isPending || bulkRejectMutation.isPending}
              data-testid="button-bulk-approve"
            >
              {selectedPendingResourceIds.length > 0 ? `Approve selected (${selectedPendingResourceIds.length})` : "Approve all"}
            </Button>
          </div>
        </div>
        {bulkOutcome && (
          <div className={`queue-review-result ${bulkOutcome.failed > 0 ? "queue-review-result--error" : ""}`} role={bulkOutcome.failed > 0 ? "alert" : "status"} data-testid="bulk-result-resources">
            <strong>{bulkOutcome.action === "approved" ? "Bulk approval" : "Bulk rejection"} complete.</strong>
            <span>{bulkOutcome.succeeded} succeeded · {bulkOutcome.failed} failed · {bulkOutcome.requested} requested</span>
          </div>
        )}
        {recheckAlert}
        {/* R4-011 (run21): shared narrow-admin-table strategy — a single
              contained overflow-auto viewport (scrolls BOTH axes) around a
              min-w table. The previous sticky-right Actions cell (338px) was
              WIDER than the ≤768px scrollport and clamped over the Title cell;
              dropping sticky + letting the whole row scroll together keeps rows
              readable and Approve/Reject reachable at 375/768 while leaving the
              desktop layout (table already fits, no scroll) unchanged. */}
          {/* R5-058: the scroller is keyboard-operable (tabbable region with
              arrow-key scrolling) and shows a right-edge gradient cue while
              more columns remain off-screen. */}
          <TableScrollHint overflows={scrollCue.overflows} className="admin-ops-scroll-hint" data-testid="hint-swipe-pending-table">
            Swipe the table sideways to see all columns, including Approve/Reject.
          </TableScrollHint>
          <div className="relative">
            {scrollCue.showCue && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent z-10"
                data-testid="gradient-scroll-cue"
              />
            )}
            <div
              ref={scrollCue.ref}
              className="admin-table-wrap queue-review-table-wrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
              tabIndex={0}
              role="region"
              aria-label="Pending approvals table, scrollable"
              onKeyDown={scrollCue.onKeyDown}
            >
            {/* BUG-011 (run22): fixed layout with <col> widths keeps the
                table inside its container at desktop (no scroll) while the
                60rem min-width keeps the ≤768px scroll + hint behavior. */}
            <table className="table queue-review-table queue-review-table--resources">
              <colgroup>
                <col className="queue-review-col-select" />
                <col />
                <col className="queue-review-col-category" />
                <col className="queue-review-col-submitter" />
                <col className="queue-review-col-when" />
                <col className="queue-review-col-actions" />
              </colgroup>
              <thead>
                <tr>
                  <th className="queue-review-select-cell">
                    <Checkbox
                      checked={allResourcesSelected ? true : selectedPendingResourceIds.length > 0 ? "indeterminate" : false}
                      onCheckedChange={(checked) => toggleAllResources(checked === true)}
                      aria-label="Select all pending resources"
                      className="max-lg:h-11 max-lg:w-11"
                      data-testid="checkbox-select-all-pending-resources"
                    />
                  </th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Submitted by</th>
                  <th>When</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {pendingResources.map((resource, index) => {
                  // Same masking as Edits, Audit and Link reports: no full email in the queue (PE02).
                  const submitter = resource.submittedByEmail ? maskEmail(resource.submittedByEmail) : resource.submittedBy;
                  const tags = getSubmissionTags(resource);
                  const group = resource.relatedGroup ?? null;
                  const previousGroup = pendingResources[index - 1]?.relatedGroup ?? null;
                  return (
                  <Fragment key={resource.id}>
                  {group !== previousGroup && (
                    <tr className="queue-review-group" data-testid={`related-group-${group ?? "none"}`}>
                      <th colSpan={6} scope="colgroup">
                        <span>
                          {group === null
                            ? "Other submissions"
                            : `${pendingResources.filter((other) => other.relatedGroup === group).length} related submissions · same sender or website`}
                        </span>
                      </th>
                    </tr>
                  )}
                  <tr data-testid={`row-pending-resource-${resource.id}`}>
                    <td className="queue-review-select-cell">
                      <Checkbox
                        checked={selectedResourceIds.has(resource.id)}
                        onCheckedChange={(checked) => toggleResourceSelection(resource.id, checked === true)}
                        aria-label={`Select ${resource.title}`}
                        className="max-lg:h-11 max-lg:w-11"
                        data-testid={`checkbox-pending-resource-${resource.id}`}
                      />
                    </td>
                    <td>
                      <div className="queue-review-item-title">
                        <span title={resource.title}>{resource.title}</span>
                        {(isReservedTestHost(resource.url) || resource.title.startsWith("__qa_test_")) && (
                          <Badge
                            variant="outline"
                            title="Looks like a leftover QA probe (reserved test domain or __qa_test_ title). Reject it to clear the queue."
                            data-testid={`badge-test-entry-${resource.id}`}
                          >
                            Test entry
                          </Badge>
                        )}
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="queue-review-item-link"
                          aria-label={`Open ${resource.title || resource.url} in a new tab`}
                          data-testid={`link-resource-url-${resource.id}`}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      {/* Reviewers still need the description and submitted
                          tags (BUG-034); they sit under the title so the
                          columns match the canonical approvals table. */}
                      {resource.description && (
                        <p className="queue-review-item-desc" title={resource.description}>
                          {resource.description}
                        </p>
                      )}
                      {tags.length > 0 && (
                        <div className="queue-review-item-tags" data-testid={`tags-pending-${resource.id}`}>
                          {tags.map((tag) => (
                            <Badge key={tag} variant="secondary">{tag}</Badge>
                          ))}
                        </div>
                      )}
                    </td>
                    <td data-label="Category">
                      <span className="queue-review-truncate" title={resource.category}>{resource.category}</span>
                      {resource.subcategory && (
                        <span className="queue-review-truncate queue-review-sub" title={resource.subcategory}>
                          {resource.subcategory}
                        </span>
                      )}
                    </td>
                    <td data-label="Submitted by" className="mono queue-review-mono">
                      <span className="queue-review-truncate" title={submitter ?? undefined}>{submitter ?? "—"}</span>
                    </td>
                    <td data-label="When" className="mono queue-review-mono queue-review-when">
                      <time
                        dateTime={resource.createdAt ? new Date(resource.createdAt).toISOString() : undefined}
                        title={formatDate(resource.createdAt)}
                      >
                        {formatRelativeAgo(resource.createdAt)}
                      </time>
                    </td>
                    <td className="queue-review-action-cell">
                      <div className="queue-review-row-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetails(resource)}
                          aria-label={`Review details for ${resource.title}`}
                          data-testid={`button-view-details-${resource.id}`}
                        >
                          Review
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleApproveClick(resource)}
                          disabled={approveMutation.isPending}
                          aria-label={`Approve ${resource.title}`}
                          data-testid={`button-approve-${resource.id}`}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRejectClick(resource)}
                          disabled={rejectMutation.isPending}
                          aria-label={`Reject ${resource.title}`}
                          data-testid={`button-reject-${resource.id}`}
                        >
                          Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                  </Fragment>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
      </section>

      {/* View Details Dialog */}
      <Dialog open={viewDetailsOpen} onOpenChange={setViewDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Resource Details</DialogTitle>
            <DialogDescription>
              Review full resource information before approval
            </DialogDescription>
          </DialogHeader>
          {selectedResource && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-semibold">Title</Label>
                <p className="text-sm mt-1">{selectedResource.title}</p>
              </div>
              <div>
                <Label className="text-sm font-semibold">URL</Label>
                {/* BUG-040 (run19): only render a live link when the stored
                    value is actually a well-formed http(s) URL — malformed
                    submissions render as plain text instead of a dead/unsafe
                    clickable anchor. */}
                {/* R4-017: the anchor is a flex container, so raw text becomes a
                    min-width:auto flex item that refuses to wrap — an unbroken
                    1,900-char URL blew the dialog out to ~15,000px. Wrap the URL
                    in a min-w-0 span with overflow-wrap:anywhere so it breaks. */}
                {isSafeHttpUrl(selectedResource.url) ? (
                  <a
                    href={selectedResource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline flex min-h-6 max-lg:min-h-11 items-center gap-1 mt-1 min-w-0"
                    data-testid="link-detail-url"
                  >
                    <span className="min-w-0 [overflow-wrap:anywhere]">{selectedResource.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <p
                    className="text-sm mt-1 break-all text-muted-foreground"
                    data-testid="text-detail-url-invalid"
                  >
                    {selectedResource.url}
                    <span className="ml-2 text-xs">(not a valid URL)</span>
                  </p>
                )}
              </div>
              <div>
                <Label className="text-sm font-semibold">Description</Label>
                {selectedResource.description?.trim() ? (
                  <p className="text-sm mt-1">{selectedResource.description}</p>
                ) : (
                  <p className="text-sm mt-1 text-muted-foreground" data-testid="text-detail-description-missing">
                    No description. Approving adds a generic one built from the title and site, which you can edit afterwards.
                  </p>
                )}
              </div>
              {/* BUG-034 (run14): tags visible in the detail modal too. */}
              {getSubmissionTags(selectedResource).length > 0 && (
                <div>
                  <Label className="text-sm font-semibold">Tags</Label>
                  <div className="flex flex-wrap gap-1 mt-1" data-testid="tags-detail-modal">
                    {getSubmissionTags(selectedResource).map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold flex items-center gap-1">
                    <FolderTree className="h-3 w-3" />
                    Category
                  </Label>
                  <p className="text-sm mt-1">{selectedResource.category}</p>
                </div>
                {selectedResource.subcategory && (
                  <div>
                    <Label className="text-sm font-semibold">Subcategory</Label>
                    <p className="text-sm mt-1">{selectedResource.subcategory}</p>
                  </div>
                )}
              </div>
              {selectedResource.subSubcategory && (
                <div>
                  <Label className="text-sm font-semibold">Sub-subcategory</Label>
                  <p className="text-sm mt-1">{selectedResource.subSubcategory}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Submitted Date
                  </Label>
                  <p className="text-sm mt-1">{formatDate(selectedResource.createdAt)}</p>
                </div>
                {(selectedResource.submittedByEmail ?? selectedResource.submittedBy) && (
                  <div>
                    <Label className="text-sm font-semibold flex items-center gap-1">
                      <User className="h-3 w-3" />
                      Submitted By
                    </Label>
                    <p className="text-sm mt-1 break-words">{selectedResource.submittedByEmail ? maskEmail(selectedResource.submittedByEmail) : selectedResource.submittedBy}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setViewDetailsOpen(false)}
              data-testid="button-close-details"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <AlertDialog open={approveDialogOpen} onOpenChange={(open) => {
        setApproveDialogOpen(open);
        if (!open) setApproveError(null);
      }}>
        <AlertDialogContent onCloseAutoFocus={restoreFocusAfterRemoval}>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve Resource?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this resource? It will be added to the public catalog.
              You can manually sync it to GitHub later using the GitHub Sync panel.
            </AlertDialogDescription>
          </AlertDialogHeader>
           {approveError && (
             <Alert variant="destructive" data-testid="error-approve-dialog">
               <AlertCircle className="h-4 w-4" />
               <AlertDescription>{approveError}</AlertDescription>
             </Alert>
           )}
          {resourceToApprove && (
            <div className="bg-muted p-4 rounded-md min-w-0">
              <p className="font-semibold min-w-0 break-words [overflow-wrap:anywhere]">{resourceToApprove.title}</p>
              <p className="text-sm text-muted-foreground mt-1 min-w-0 break-all">{resourceToApprove.url}</p>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-approve">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleApproveConfirm}
              disabled={approveMutation.isPending}
              className={"bg-[var(--status-ok)] text-black hover:bg-[var(--status-ok)]/90" /* DS-OK: status ok */}
              data-testid="button-confirm-approve"
            >
              {approveMutation.isPending ? "Approving..." : "Approve"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Confirmation Dialog */}
       <AlertDialog open={rejectDialogOpen} onOpenChange={handleRejectOpenChange}>
        <AlertDialogContent onCloseAutoFocus={restoreFocusAfterRemoval}>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Resource?</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a reason for rejecting this resource (minimum {MIN_REJECTION_REASON_LENGTH} characters).
              This message is shown to the contributor, so keep it factual and do not include internal notes.
            </AlertDialogDescription>
          </AlertDialogHeader>
           {rejectError && (
             <Alert variant="destructive" data-testid="error-reject-dialog">
               <AlertCircle className="h-4 w-4" />
               <AlertDescription>{rejectError}</AlertDescription>
             </Alert>
           )}
          {resourceToReject && (
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-md min-w-0">
                <p className="font-semibold min-w-0 break-words [overflow-wrap:anywhere]">{resourceToReject.title}</p>
                <p className="text-sm text-muted-foreground mt-1 min-w-0 break-all">{resourceToReject.url}</p>
              </div>
              <div>
                <Label htmlFor="rejection-reason">Rejection Reason *</Label>
                <Textarea
                  id="rejection-reason"
                  placeholder="Explain why this resource is being rejected (e.g., duplicate content, broken link, not relevant to category, quality concerns...)"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="mt-2 min-h-[100px]"
                  data-testid="textarea-rejection-reason"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {rejectionReason.trim().length > 0 && rejectionReason.trim().length < MIN_REJECTION_REASON_LENGTH ? <span className="text-destructive">Too short — add {MIN_REJECTION_REASON_LENGTH - rejectionReason.trim().length} more character{MIN_REJECTION_REASON_LENGTH - rejectionReason.trim().length === 1 ? "" : "s"} to enable Reject. </span> : null}
                  {rejectionReason.trim().length}/{MIN_REJECTION_REASON_LENGTH} characters minimum · visible to the contributor
                </p>
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reject">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRejectConfirm}
               disabled={rejectMutation.isPending || rejectionReason.trim().length < MIN_REJECTION_REASON_LENGTH}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-reject"
            >
              {rejectMutation.isPending ? "Rejecting..." : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

       {/* Bulk Approve Confirmation Dialog */}
       <AlertDialog open={bulkApproveDialogOpen} onOpenChange={(open) => {
         setBulkApproveDialogOpen(open);
         if (!open) setBulkApproveError(null);
       }}>
         <AlertDialogContent onCloseAutoFocus={restoreFocusAfterRemoval}>
           <AlertDialogHeader>
             <AlertDialogTitle>{bulkApproveIds.length === 1 ? "Approve pending resource?" : "Approve pending resources?"}</AlertDialogTitle>
             <AlertDialogDescription>
               This will approve {bulkApproveIds.length} pending {bulkApproveIds.length === 1 ? "resource" : "resources"} and add {bulkApproveIds.length === 1 ? "it" : "them"} to the public catalog.
             </AlertDialogDescription>
           </AlertDialogHeader>
           {bulkApproveError && (
             <Alert variant="destructive" data-testid="error-bulk-approve-dialog">
               <AlertCircle className="h-4 w-4" />
               <AlertDescription>{bulkApproveError}</AlertDescription>
             </Alert>
           )}
           <AlertDialogFooter>
             <AlertDialogCancel data-testid="button-cancel-bulk-approve">Cancel</AlertDialogCancel>
             <AlertDialogAction
                onClick={(event) => {
                  event.preventDefault();
                  bulkApproveMutation.mutate(bulkApproveIds);
                }}
                disabled={
                  bulkApproveMutation.isPending ||
                  bulkApproveIds.length === 0 ||
                  bulkApproveIds.length > MAX_BULK_RESOURCE_IDS
                }
               className={"bg-[var(--status-ok)] text-black hover:bg-[var(--status-ok)]/90" /* DS-OK: status ok */}
               data-testid="button-confirm-bulk-approve"
             >
               {bulkApproveMutation.isPending ? "Approving..." : `Approve ${bulkApproveIds.length}`}
             </AlertDialogAction>
           </AlertDialogFooter>
         </AlertDialogContent>
       </AlertDialog>

       {/* Bulk Reject Dialog */}
       <Dialog open={bulkRejectDialogOpen} onOpenChange={handleBulkRejectOpenChange}>
         <DialogContent onCloseAutoFocus={restoreFocusAfterRemoval}>
           <DialogHeader>
             <DialogTitle>{bulkRejectIds.length === 1 ? "Reject pending resource?" : "Reject pending resources?"}</DialogTitle>
             <DialogDescription>
               Provide a reason for rejecting {bulkRejectIds.length} pending {bulkRejectIds.length === 1 ? "resource" : "resources"}. This message is shown to contributors.
             </DialogDescription>
           </DialogHeader>
           {bulkRejectError && (
             <Alert variant="destructive" data-testid="error-bulk-reject-dialog">
               <AlertCircle className="h-4 w-4" />
               <AlertDescription>{bulkRejectError}</AlertDescription>
             </Alert>
           )}
           <div className="space-y-2">
             <Label htmlFor="bulk-rejection-reason">Rejection Reason *</Label>
             <Textarea
               id="bulk-rejection-reason"
               placeholder={bulkRejectIds.length === 1 ? "Explain why this resource is being rejected..." : "Explain why these resources are being rejected..."}
               value={bulkRejectionReason}
               onChange={(event) => setBulkRejectionReason(event.target.value)}
               className="min-h-[100px]"
               data-testid="textarea-bulk-rejection-reason"
             />
             <p className="text-xs text-muted-foreground">
                  {bulkRejectionReason.trim().length > 0 && bulkRejectionReason.trim().length < MIN_REJECTION_REASON_LENGTH ? <span className="text-destructive">Too short — add {MIN_REJECTION_REASON_LENGTH - bulkRejectionReason.trim().length} more character{MIN_REJECTION_REASON_LENGTH - bulkRejectionReason.trim().length === 1 ? "" : "s"} to enable Reject. </span> : null}
                  {bulkRejectionReason.trim().length}/{MIN_REJECTION_REASON_LENGTH} characters minimum · visible to contributors
             </p>
           </div>
           <DialogFooter>
             <Button
               variant="outline"
               onClick={() => handleBulkRejectOpenChange(false)}
               data-testid="button-cancel-bulk-reject"
             >
               Cancel
             </Button>
             <Button
               variant="destructive"
               onClick={handleBulkRejectConfirm}
                disabled={
                  bulkRejectMutation.isPending ||
                  bulkRejectionReason.trim().length < MIN_REJECTION_REASON_LENGTH ||
                  bulkRejectIds.length === 0 ||
                  bulkRejectIds.length > MAX_BULK_RESOURCE_IDS
                }
               data-testid="button-confirm-bulk-reject"
             >
               {bulkRejectMutation.isPending ? "Rejecting..." : `Reject ${bulkRejectIds.length}`}
             </Button>
           </DialogFooter>
         </DialogContent>
       </Dialog>
    </>
  );
}
