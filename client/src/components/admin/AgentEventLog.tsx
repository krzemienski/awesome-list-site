import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, ChevronDown } from "lucide-react";
import type { AgentEvent } from "@shared/schema";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { Button } from "@/components/ui/button";
import { describeLoadError } from "@/lib/apiError";
import { queryUnavailableReason } from "@/lib/query-availability";
import { useAgentEvents } from "./useAgentEvents";
import "./queues-agent.css";
import { asEstimate } from "@shared/researcherContract";

/**
 * Agent actors and event kinds use the global DS status/info constants.
 * Related event variants retain hierarchy through opacity.
 */
const ACTOR_TYPE_STYLES: Record<string, string> = {
  orchestrator: "border-[var(--status-info)]/50 text-[var(--status-info)]", // DS-OK: cyan info (DS chart/info constant)
  subagent: "border-[var(--status-info-2)]/50 text-[var(--status-info-2)]", // DS-OK: violet info (DS chart/info constant)
  tool: "border-[var(--status-info)]/50 text-[var(--status-info)]", // DS-OK: cyan info (DS chart/info constant)
  system: "border-[var(--status-warn)]/50 text-[var(--status-warn)]", // DS-OK: status warn
};

const EVENT_TYPE_STYLES: Record<string, string> = {
  lifecycle: "border-[var(--status-warn)]/50 text-[var(--status-warn)]", // DS-OK: status warn
  message: "border-[var(--status-info)]/50 text-[var(--status-info)]", // DS-OK: cyan info (DS chart/info constant)
  thinking: "border-muted-foreground/40 text-muted-foreground",
  tool_call: "border-[var(--status-info)]/50 text-[var(--status-info)]", // DS-OK: cyan info (DS chart/info constant)
  tool_result: "border-[var(--status-ok)]/50 text-[var(--status-ok)]", // DS-OK: status ok
  delegation: "border-[var(--status-info-2)]/50 text-[var(--status-info-2)]", // DS-OK: violet info (DS chart/info constant)
  delegation_result: "border-[var(--status-info-2)]/30 text-[var(--status-info-2)]/80", // DS-OK: violet info (DS chart/info constant)
  result: "border-[var(--status-ok)]/60 text-[var(--status-ok)]", // DS-OK: status ok
  error: "border-[var(--status-bad)]/50 text-[var(--status-bad)]", // DS-OK: status bad
  phase: "border-[var(--status-warn)]/60 text-[var(--status-warn)]", // DS-OK: status warn
  scout_start: "border-[var(--status-info-2)]/50 text-[var(--status-info-2)]", // DS-OK: violet info (DS chart/info constant)
  scout_end: "border-[var(--status-info-2)]/30 text-[var(--status-info-2)]/80", // DS-OK: violet info (DS chart/info constant)
};

const DELEGATION_TARGET_TEXT = "text-[var(--status-info-2)]/80"; // DS-OK: violet info (DS chart/info constant)
const TRUNCATION_TEXT = "text-[var(--status-warn)]/80"; // DS-OK: status warn

interface AgentEventLogProps {
  jobType: "research" | "enrichment";
  jobId: number;
  isActive?: boolean;
  height?: string;
}

/**
 * Structured, persisted agent-event stream viewer for a single Agent SDK run.
 * Reads from GET /api/{researcher|enrichment}/jobs/:id/events (ordered by the
 * per-run seq) and renders per-actor / per-tool attribution with tokens, cost,
 * timing, and expandable raw detail. Polls every 2s while the run is active.
 */
export function AgentEventLog({ jobType, jobId, isActive, height = "360px" }: AgentEventLogProps) {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const { data, isPending, isPaused, isLoading, isError, error, isFetching, refetch, earlier, hasEarlier } = useAgentEvents(jobType, jobId, isActive);
  const unavailable = queryUnavailableReason({ isPending, isPaused, isError });
  const events = data ?? [];
  // An enrichment log holds only part of a long run, so its newest events come first.
  const shown = jobType === "enrichment" ? [...events].reverse() : events;

  const toggle = (id: number) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const hasDetail = (d: AgentEvent["detail"]) =>
    !!d && typeof d === "object" && Object.keys(d).length > 0;

  // R4-078: event payloads can arrive as raw stderr / minified source / stack
  // dumps. Strip ANSI colour codes + non-printable control chars so they can't
  // smuggle escape sequences into the DOM, then clamp the length so a single
  // huge line can't blow out the layout (full text stays in the title attr /
  // is reachable via the expand affordance).
  const sanitizeText = (raw: unknown): string => {
    if (raw == null) return "";
    const s = typeof raw === "string" ? raw : String(raw);
    return s
      // eslint-disable-next-line no-control-regex
      .replace(/\x1b\[[0-9;]*m/g, "")
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "");
  };
  const SUMMARY_MAX = 280;
  const DETAIL_MAX = 2000;

  return (
    <section className="queues-agent__event-log space-y-2" aria-labelledby={`agent-events-heading-${jobType}-${jobId}`}>
      <div className="queues-agent__event-heading">
        <h3 id={`agent-events-heading-${jobType}-${jobId}`}>Agent Events (structured)</h3>
        <span className="text-xs text-muted-foreground" data-testid="text-event-count">
          {hasEarlier ? `latest ${events.length.toLocaleString("en-US")} of ${(events[events.length - 1].seq + 1).toLocaleString("en-US")} events` : `${events.length.toLocaleString("en-US")} event${events.length === 1 ? "" : "s"}`}
        </span>
        {hasEarlier && (
          <Button type="button" size="sm" variant="outline" className="min-h-11" disabled={earlier.isPending}
            onClick={() => earlier.mutate()} data-testid="button-earlier-events">
            {earlier.isPending ? "Loading…" : "Load earlier events"}
          </Button>
        )}
      </div>

      {earlier.isError && <p role="alert" className="text-xs text-destructive">{describeLoadError(earlier.error)}</p>}
      {unavailable && (
        <AdminLoadError
          subject="agent events"
          error={error}
          offline={unavailable === "offline"}
          note={data ? "The events below may be out of date." : undefined}
          onRetry={() => { void refetch(); }}
          retrying={isFetching}
          testId="alert-agent-events-error"
          retryTestId="button-retry-agent-events"
        />
      )}
      {unavailable && !data ? null : isLoading && events.length === 0 ? (
        <div className="h-[120px] border rounded p-4 flex items-center justify-center text-xs text-muted-foreground">
          Loading events…
        </div>
      ) : events.length === 0 ? (
        <div className="h-[120px] border rounded p-4 flex items-center justify-center text-xs text-muted-foreground">
          {isActive ? "Waiting for first event…" : "No events recorded."}
        </div>
      ) : (
        <ScrollArea
          className="border rounded p-2 bg-black/40 [&_[data-radix-scroll-area-viewport]>div]:!block" /* C6-V5A-03: Radix wraps the content in display:table, which grows past the box; block keeps rows at its width */
          style={{ height }}
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-busy={isLoading}
          aria-label={`Structured agent events for ${jobType} job ${jobId}`}
          tabIndex={0}
        >
          <div className="space-y-1.5 font-mono text-xs" role="list">
            {shown.map((ev) => {
              const showDetail = hasDetail(ev.detail);
              const isOpen = !!expanded[ev.id];
              return (
                <div key={ev.id} className="border-b border-border/30 pb-1.5 last:border-0" data-testid={`row-event-${ev.seq}`} role="listitem">
                  {/* Metadata and message are separate groups so the message drops to
                      its own full-width line when the badges leave it too little room. */}
                  <div className="flex flex-wrap gap-x-2 gap-y-1 items-start">
                    <div className="flex flex-wrap gap-2 items-start max-w-full">
                    <span className="text-muted-foreground shrink-0 w-[64px]">
                      {ev.ts ? new Date(ev.ts).toLocaleTimeString() : ""}
                    </span>
                    <Badge
                      variant="outline"
                      className={"shrink-0 h-5 text-[10px] " + (ACTOR_TYPE_STYLES[ev.actorType] || "")}
                    >
                      {ev.actor}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={"shrink-0 h-5 text-[10px] " + (EVENT_TYPE_STYLES[ev.eventType] || "")}
                    >
                      {ev.eventType}
                    </Badge>
                    {ev.targetActor && (
                      <span className={`${DELEGATION_TARGET_TEXT} shrink-0`}>→ {ev.targetActor}</span>
                    )}
                    </div>
                    <div className="flex gap-2 items-start flex-1 min-w-[min(100%,14rem)]">
                    {(() => {
                      const clean = sanitizeText(ev.summary);
                      const isLong = clean.length > SUMMARY_MAX;
                      return (
                        <span
                          className="whitespace-pre-wrap [overflow-wrap:anywhere] min-w-0 flex-1 text-foreground/90"
                          title={isLong ? clean : undefined}
                        >
                          {isLong ? `${clean.slice(0, SUMMARY_MAX)}…` : clean}
                        </span>
                      );
                    })()}
                    {showDetail && (
                      <button
                        type="button"
                        onClick={() => toggle(ev.id)}
                        className="shrink-0 inline-flex items-center justify-center min-h-11 min-w-11 min-[1025px]:min-h-6 min-[1025px]:min-w-6 -my-1 text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2"
                        aria-label={isOpen ? `Hide detail for event ${ev.seq}` : `Show detail for event ${ev.seq}`}
                        aria-expanded={isOpen}
                        data-testid={`button-toggle-detail-${ev.seq}`}
                      >
                        {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </button>
                    )}
                    </div>
                  </div>

                  {(ev.model || ev.tokensIn != null || ev.tokensOut != null || ev.costUsd || ev.durationMs != null) && (
                    <div className="flex gap-3 sm:pl-[72px] mt-0.5 text-[10px] text-muted-foreground flex-wrap">
                      {ev.model && <span>{ev.model}</span>}
                      {ev.tokensIn != null && (
                        <span title={
                          (ev.detail && typeof ev.detail === "object" && (ev.detail as any).cache_read != null)
                            ? `raw: ${(ev.detail as any).input_tokens_raw ?? "?"} + cache_read: ${(ev.detail as any).cache_read ?? 0} + cache_creation: ${(ev.detail as any).cache_creation ?? 0}`
                            : undefined
                        }>
                          in {ev.tokensIn.toLocaleString()}
                          {ev.detail && typeof ev.detail === "object" && ((ev.detail as any).cache_read > 0 || (ev.detail as any).cache_creation > 0) && (
                            <span className="opacity-60 ml-1">
                              ({(ev.detail as any).cache_read > 0 ? `↩${((ev.detail as any).cache_read as number).toLocaleString()} ` : ""}{(ev.detail as any).cache_creation > 0 ? `⊕${((ev.detail as any).cache_creation as number).toLocaleString()}` : ""})
                            </span>
                          )}
                        </span>
                      )}
                      {ev.tokensOut != null && <span>out {ev.tokensOut.toLocaleString()}</span>}
                      {ev.costUsd && <span>{asEstimate(`$${ev.costUsd}`)}</span>}
                      {ev.durationMs != null && <span>{ev.durationMs}ms</span>}
                    </div>
                  )}

                  {showDetail && isOpen && (() => {
                    const raw = sanitizeText(JSON.stringify(ev.detail, null, 2));
                    const truncated = raw.length > DETAIL_MAX;
                    return (
                      <pre className="sm:pl-[72px] mt-1 text-[10px] text-muted-foreground whitespace-pre-wrap [overflow-wrap:anywhere]">
                        {truncated ? raw.slice(0, DETAIL_MAX) : raw}
                        {truncated && (
                          <span className={TRUNCATION_TEXT}>
                            {`\n… (truncated ${(raw.length - DETAIL_MAX).toLocaleString()} more characters)`}
                          </span>
                        )}
                      </pre>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </section>
  );
}
