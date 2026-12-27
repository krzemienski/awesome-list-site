import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { splitByDecision, type Decision, type QueueItem, type ReviewStatus } from "@shared/contribution-review";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatAdminDateTime } from "@/lib/utils";

const path = "/api/admin/contribution-review";
function ReviewCard({
  item,
  busy,
  submit,
}: {
  item: QueueItem;
  busy: boolean;
  submit: (action: Decision, reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [choice, setChoice] = useState<Decision>();
  return (
    <article className="space-y-2 border-t py-4 [overflow-wrap:anywhere]">
      <h3 className="font-semibold">
        <a className="underline" href={item.href}>
          {item.key}
        </a>{" "}
        · <bdi>{item.title}</bdi>
      </h3>
      <p>
        {item.recommendation} — {item.evidence.join(" · ")}
      </p>
      {item.key === "readme" ? (
        <p>{item.details}</p>
      ) : (
        <>
          {item.previous && <p>Last decision: {item.previous}</p>}
          <details>
            <summary className="cursor-pointer py-2.5 min-h-[44px]">Review submitted content</summary>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap p-2 text-xs">
              {item.details}
            </pre>
            {!item.resourceId && (
              <p>
                PR decisions are private.{" "}
                <a className="underline" href="/admin/github">
                  Stage additions in GitHub sync
                </a>
                . No merge or comment will be sent.
              </p>
            )}
            <div className="flex flex-wrap gap-2 py-2">
              {(["approve", "reject", "defer"] as const).map((action) => (
                <Button
                  type="button"
                  key={action}
                  disabled={busy || item.incomplete === true || (action === "approve" && item.blocked)}
                  variant={choice === action ? "default" : "outline"}
                  onClick={() => setChoice(action)}
                >
                  {action === "approve" ? "Approve" : action === "reject" ? "Reject" : "Defer"}
                </Button>
              ))}
            </div>
            {item.blocked && (
              <p>Approval blocked. Resolve the flagged content or conflict first.</p>
            )}
            {choice && (
              <div className="space-y-2">
                <label>
                  Reason (10–1000 characters) ·{" "}
                  {item.resourceId && choice === "reject" ? "Visible to contributor" : "Internal"}
                  <Textarea
                    maxLength={1000}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </label>
                {item.resourceId && choice === "approve" && (
                  <p>
                    This publishes the reviewed content to the site. A GitHub PR requires separate
                    confirmation.
                  </p>
                )}
                <Button
                  type="button"
                  disabled={busy || item.incomplete === true || reason.trim().length < 10}
                  onClick={() => submit(choice, reason)}
                >
                  Confirm {choice}
                </Button>
              </div>
            )}
          </details>
        </>
      )}
    </article>
  );
}

export default function ReviewInbox() {
  const client = useQueryClient();
  const selected = new URLSearchParams(window.location.search).get("review");
  const status = useQuery<ReviewStatus>({ queryKey: [path], refetchInterval: 60000 });
  const preview = useQuery<QueueItem[]>({
    queryKey: [`${path}/preview`],
    enabled: !!selected,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 0,
  });
  const decision = useMutation({
    mutationFn: (body: {
      key: string;
      revision: string;
      action: Decision;
      reason: string;
    }): Promise<{ message: string }> =>
      apiRequest(path, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: async () => {
      await Promise.all(
        [path, `${path}/alert`].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
      await preview.refetch();
    },
  });
  const data = status.data;
  const last = data?.runs[0];
  const automatic = data?.runs.find(
    (run) => !run.manual && (run.state === "complete" || run.state === "incomplete"),
  );
  const run = useMutation({
    mutationFn: (): Promise<{ message: string }> =>
      apiRequest(`${path}/run`, {
        method: "POST",
        body: JSON.stringify({ requestId: crypto.randomUUID() }),
      }),
    onSettled: async () => {
      await client.invalidateQueries({ queryKey: [path] });
      await client.invalidateQueries({ queryKey: [`${path}/alert`] });
      if (preview.data) await preview.refetch();
    },
  });
  const busy = preview.isFetching || decision.isPending || run.isPending;
  const items = preview.data?.filter((item) => !selected || item.key === selected);
  return (
    <section
      className="admin-panel mb-4 space-y-3 p-4 text-sm [overflow-wrap:anywhere]"
      aria-label="Contribution reviews"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Contribution reviews</h2>
          <p>Every day at 09:00 America/New_York · Private admin alerts</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={busy} onClick={() => run.mutate()}>
            {run.isPending ? "Running…" : "Catch up now"}
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              decision.reset();
              void preview.refetch();
            }}
          >
            {busy ? "Checking…" : "Preview queue"}
          </Button>
        </div>
      </div>
      {run.isError && <p role="alert">{run.error.message}</p>}
      {run.isSuccess && <p role="status">{run.data.message}</p>}
      {status.isError ? (
        <p role="alert">
          Review history unavailable.{" "}
          <button type="button" className="inline-flex min-h-11 items-center underline" onClick={() => void status.refetch()}>
            Retry
          </button>
        </p>
      ) : (
        data && (
          <>
            <p>
              Next scheduled time: {data.next} New York ·{" "}
              {automatic
                ? `Last automatic review: ${formatAdminDateTime(automatic.at)}`
                : "No recent automatic review"}
            </p>
            {data.overdue && !(last?.day === data.day && last.state === "paused" && last.retryAt && Date.parse(last.retryAt) > Date.now()) && (
              <p role="alert">
                Review due {data.day} at 09:00 New York. Catch up now or wait for the next daily
                run.
              </p>
            )}
            {last ? (
              <p role={last.state === "failed" ? "alert" : "status"}>
                Last run · {last.day} {last.manual && "· Manual"} · {formatAdminDateTime(last.at)} ·{" "}
                {last.state === "paused"
                  ? "Paused by GitHub"
                  : last.state === "incomplete"
                  ? "Delivered read-only"
                  : last.state === "complete"
                  ? "Delivered to private inbox"
                  : last.state === "running"
                    ? "Delivery pending"
                    : "Not delivered — retry with Catch up now"}
                {" · "}
                {last.summary}
              </p>
            ) : (
              <p>No runs recorded.</p>
            )}
            <details>
              <summary className="cursor-pointer py-2.5 min-h-[44px]">Digests and run history</summary>
              {!data.runs.length && <p className="py-2 text-muted-foreground">No digest runs recorded yet.</p>}
              {data.runs.map((run, index) => (
                <details key={run.at + index} className="py-2">
                  <summary className="cursor-pointer py-2.5 min-h-[44px]">
                    {run.manual ? "Manual" : run.day} · {run.state} · {formatAdminDateTime(run.at)}{" "}
                    · {run.summary}
                  </summary>
                  {run.items?.map((item) => (
                    <p className="py-1" key={item.key}>
                      <a
                        href={
                          item.key === "readme"
                            ? "/admin/github"
                            : `/admin/approvals?review=${item.key}`
                        }
                        className="underline"
                      >
                        Review {item.key}
                      </a>{" "}
                      · {item.recommendation} — {item.evidence.join(" · ")}
                    </p>
                  ))}
                </details>
              ))}
            </details>
            <details>
              <summary className="cursor-pointer py-2.5 min-h-[44px]">Recent decisions and PR handoff</summary>
              {!data.decisions.length && <p>No review decisions yet.</p>}
              {data.decisions.map((d, index) => (
                <p key={d.at + index} className="py-2">
                  {formatAdminDateTime(d.at)} · {d.key} · {d.action} by {d.actor} — {d.reason}{" "}
                  {d.action === "approve" && (
                    <a
                      className="underline"
                      href={
                        d.resourceId ? `/admin/github?proposal=${d.resourceId}` : "/admin/github"
                      }
                    >
                      {d.resourceId ? `Review README for #${d.resourceId}` : "Stage from GitHub"}
                    </a>
                  )}
                </p>
              ))}
            </details>
          </>
        )
      )}
      {selected && (
        <a className="underline" href="/admin/approvals">
          Show all contributions
        </a>
      )}
      {decision.isSuccess && <p role="status">{decision.data.message}</p>}
      {decision.isError && <p role="alert">{decision.error.message}</p>}
      {preview.isError ? (
        <p role="alert">{preview.error.message}</p>
      ) : (
        items && (
          <>
            <p role="status">
              {items.length
                ? `${splitByDecision(items).undecided.length} undecided · ${splitByDecision(items).decided} already decided · Preview only. Nothing is decided automatically.`
                : selected
                  ? "This contribution is no longer open."
                  : "No pending submissions, edits or open PRs."}
            </p>
            {items.map((item) => (
              <ReviewCard
                key={item.revision}
                item={item}
                busy={busy}
                submit={(action, reason) =>
                  decision.mutate({ key: item.key, revision: item.revision, action, reason })
                }
              />
            ))}
          </>
        )
      )}
    </section>
  );
}
