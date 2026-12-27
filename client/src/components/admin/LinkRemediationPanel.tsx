import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiRequest } from "@/lib/queryClient";
import { describeWriteError } from "@/lib/apiError";
import { useToast } from "@/hooks/use-toast";
import { formatAdminDateTime } from "@/lib/utils";
import { AdminOpsTable as Table, TableShell } from "@/components/admin/AdminOpsPrimitives";
import { AdminLoadError } from "@/components/admin/AdminLoadError";

type RemediationKind = "archive" | "restore" | "rewrite-url" | "duplicate" | "review" | "watch";

interface RemediationAction {
  resourceId: number;
  title: string;
  url: string;
  kind: RemediationKind;
  reason: string;
  jobId: number;
  to?: string;
}

interface RemediationResponse {
  intervalHours: number;
  nextDueAt: string | null;
  lastCompleted: { id: number; completedAt: string | null; checked: number; healthy: number; broken: number } | null;
  plan: { jobId: number | null; checked: number; counts: Partial<Record<RemediationKind, number>>; actions: RemediationAction[] };
  ignored: { id: number; title: string; url: string }[];
}

const QUERY_KEY = ["/api/admin/link-health/remediation"];

// The plan can run to hundreds of rows. The plan region is a fixed 28rem box in
// every state (loading, empty, short, long), so Member reports below never
// moves when the plan arrives or changes size.
const PLAN_TABLE_SHELL = { title: "Planned changes", sub: "From the last three scans. Nothing is deleted." };

// The two variable text rows get a fixed box in every state instead of a
// placeholder that "probably" wraps like the real text. Each box holds the
// longest real form at its breakpoint (3 lines under 640px, 2 under 1024px,
// 1 above) and clamps beyond it; the full text is in the title attribute.
const VARIABLE_ROW_BOX = "h-[3lh] line-clamp-3 sm:h-[2lh] sm:line-clamp-2 lg:h-[1lh] lg:line-clamp-1";
const SCHEDULE_ROW_BOX = "h-[2lh] line-clamp-2 sm:h-[1lh] sm:line-clamp-1";

const KIND_LABEL: Record<RemediationKind, string> = {
  archive: "Hide (dead)",
  restore: "Restore",
  "rewrite-url": "Update URL",
  duplicate: "Duplicate",
  review: "Review",
  watch: "Watching",
};

export default function LinkRemediationPanel() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const query = useQuery<RemediationResponse>({
    queryKey: QUERY_KEY,
    queryFn: () => apiRequest(QUERY_KEY[0]),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ["/api/admin/link-health/broken-links"] });
  };

  const apply = useMutation({
    mutationFn: (): Promise<{ results: { outcome: string }[]; breaker?: string }> =>
      apiRequest("/api/admin/link-health/remediation/apply", { method: "POST" }),
    onSuccess: (data) => {
      const applied = data.results.filter((r) => r.outcome === "applied").length;
      toast({
        title: data.breaker ? "Dead links not hidden" : "Remediation applied",
        description: `${applied} of ${data.results.length} changes made. Each one is in the resource audit log.${data.breaker ? ` ${data.breaker}` : ""}`,
        variant: data.breaker ? "destructive" : undefined,
      });
      refresh();
    },
    onError: (error: Error) => error instanceof ApiError && error.status === 409
      ? toast({ title: "Nothing applied", description: error.message, variant: "destructive" })
      : toast({
      title: "Remediation failed",
      description: describeWriteError(error, { fallback: "The plan could not be applied.", outcome: "Some changes may have been made. Reload the plan before trying again." }),
      variant: "destructive",
    }),
  });

  const ignore = useMutation({
    mutationFn: ({ id, ignored }: { id: number; ignored: boolean }) =>
      apiRequest(`/api/admin/link-health/resources/${id}/ignore`, { method: "POST", body: JSON.stringify({ ignored }) }),
    onSuccess: (_data, { ignored }) => {
      toast({ title: ignored ? "Link marked fine" : "Checks resumed", description: ignored ? "Remediation will leave this resource alone." : "Remediation acts on this link again." });
      refresh();
    },
    onError: (error: Error) => toast({ title: "Could not update the link", description: describeWriteError(error, { fallback: "The change was not saved." }), variant: "destructive" }),
  });

  if (query.isError) return <AdminLoadError subject="link remediation" error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  const data = query.data;
  const actions = data?.plan.actions ?? [];
  const changes = actions.filter((a) => a.kind === "archive" || a.kind === "restore" || a.kind === "rewrite-url").length;
  const schedule = !data
    ? "Loading schedule…"
    : data.intervalHours
      ? `A full scan runs every ${data.intervalHours} h.${data.nextDueAt ? ` Next due ${formatAdminDateTime(data.nextDueAt)}.` : ""}`
      : "Scheduled scans are off.";
  const lastScan = data?.lastCompleted
    ? `Last scan #${data.lastCompleted.id} finished ${data.lastCompleted.completedAt ? formatAdminDateTime(data.lastCompleted.completedAt) : "—"}: ${data.lastCompleted.checked} checked, ${data.lastCompleted.healthy} healthy, ${data.lastCompleted.broken} dead.`
    : "No scan has finished yet.";

  return (
    <Card data-testid="link-remediation-panel">
      <CardHeader>
        <CardTitle>Remediation plan</CardTitle>
        <CardDescription>
          <span className={SCHEDULE_ROW_BOX} title={schedule} data-testid="text-schedule">{schedule}</span>
          {"Nothing is changed automatically. Hide, Restore and Update URL items wait for Apply here; Review, Watching and Duplicate items always wait for a person."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isLoading ? (
          <p className={`${VARIABLE_ROW_BOX} text-sm`} aria-hidden="true" data-testid="skeleton-last-scan">
            <span className="skeleton block h-[1lh] w-3/4" />
          </p>
        ) : (
          <p className={`${VARIABLE_ROW_BOX} text-sm text-[color:var(--text-2)]`} title={lastScan} data-testid="text-last-scan">
            {lastScan}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2" data-testid="remediation-counts">
          {(Object.keys(KIND_LABEL) as RemediationKind[]).map((k) => (
            <Badge key={k} variant="outline">{KIND_LABEL[k]}: {data ? data.plan.counts[k] ?? 0 : "…"}</Badge>
          ))}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button className="ml-auto" disabled={!changes || apply.isPending} data-testid="button-apply-remediation">
                {apply.isPending ? "Applying…" : changes ? `Apply ${changes} change${changes === 1 ? "" : "s"}` : data ? "No changes to apply" : "Loading plan…"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Apply the remediation plan?</AlertDialogTitle>
                <AlertDialogDescription>
                  {`Dead links to hide: ${data?.plan.counts.archive ?? 0} (refused if more than 2% of the catalog at once). Links to restore: ${data?.plan.counts.restore ?? 0}. Addresses to update: ${data?.plan.counts["rewrite-url"] ?? 0}. Duplicate listings are not touched (${data?.plan.counts.duplicate ?? 0}). Nothing is deleted, and every change is logged in the resource audit log with its previous value.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => apply.mutate()}>Apply changes</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <TableShell {...PLAN_TABLE_SHELL}>
          {query.isLoading ? (
            <div className="h-[28rem]" role="status" aria-busy="true" data-testid="skeleton-remediation-plan">
              <span className="sr-only">Loading plan…</span>
              <span aria-hidden="true" className="skeleton block h-full w-full" />
            </div>
          ) : actions.length === 0 ? (
            <div className="flex h-[28rem] items-center justify-center" data-testid="remediation-plan-empty">
              <p className="text-sm text-[color:var(--text-2)]">No link needs attention.</p>
            </div>
          ) : (
            <div
              className="flex h-[28rem] flex-col [&>div.relative]:flex [&>div.relative]:min-h-0 [&>div.relative]:flex-1 [&>div.relative]:flex-col [&_[role=region]]:min-h-0 [&_[role=region]]:flex-1"
              data-testid="remediation-plan-scroller"
            >
              <Table scrollLabel="Planned link remediation">
                <TableHeader>
                  <TableRow>
                    <TableHead>Resource</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Why</TableHead>
                    <TableHead><span className="sr-only">Override</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {actions.map((a) => (
                    <TableRow key={`${a.resourceId}-${a.kind}`} data-testid={`remediation-row-${a.resourceId}`}>
                      <TableCell>
                        <a href={`/resource/${a.resourceId}`} className="inline-flex min-h-6 max-lg:min-h-11 max-lg:min-w-11 items-center hover:underline">{a.title}</a>
                        <div className="break-all text-xs text-[color:var(--text-2)]">{a.url}{a.to ? ` → ${a.to}` : ""}</div>
                      </TableCell>
                      <TableCell><Badge variant={a.kind === "archive" ? "destructive" : "outline"}>{KIND_LABEL[a.kind]}</Badge></TableCell>
                      <TableCell className="text-sm">{a.reason}</TableCell>
                      <TableCell>
                        {a.kind !== "restore" && a.kind !== "duplicate" && (
                          <Button variant="ghost" size="sm" disabled={ignore.isPending} onClick={() => ignore.mutate({ id: a.resourceId, ignored: true })}
                            aria-label={`Link is fine for ${a.title}`}>
                            Link is fine
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TableShell>
        {(data?.ignored.length ?? 0) > 0 && (
          <details data-testid="remediation-ignored">
            <summary className="cursor-pointer text-sm">Marked fine by an admin ({data?.ignored.length})</summary>
            <ul className="mt-2 space-y-1">
              {data?.ignored.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <a href={`/resource/${r.id}`} className="hover:underline">{r.title}</a>
                  <Button variant="ghost" size="sm" disabled={ignore.isPending} onClick={() => ignore.mutate({ id: r.id, ignored: false })}
                    aria-label={`Resume checks for ${r.title}`}>
                    Resume checks
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
