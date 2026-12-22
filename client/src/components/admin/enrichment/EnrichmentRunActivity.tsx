import { Check } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { ENRICHMENT_FIELDS, ENRICHMENT_PHASES, type EnrichmentAgentStatus, type EnrichmentPhase, type EnrichmentProgress } from "@shared/enrichmentContract";
import { count, FIELD_LABEL, isActive } from "./enrichmentApi";

const PHASE_LABEL: Record<EnrichmentPhase, string> = {
  preparing: "Preparing", enriching: "Enriching", retrying: "Trying again", finishing: "Finishing",
};
const END_LABEL: Record<string, string> = {
  completed: "Completed", failed: "Failed", cancelled: "Cancelled", budget_stopped: "Stopped at budget", turn_stopped: "Stopped at turn cap",
};
const AGENT_LABEL: Record<EnrichmentAgentStatus, string> = {
  starting: "Starting", reading: "Reading pages", enriching: "Enriching", waiting: "Waiting", finished: "Finished",
};
const clock = (at: string | Date | null | undefined) =>
  at ? new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : null;

/** The run's phases, then how it ended. A phase the run never needed stays unmarked. */
export function EnrichmentTimeline({ progress, endedAt }: { progress: EnrichmentProgress; endedAt: string | Date | null }) {
  const ended = !isActive(progress.status);
  const steps = [
    ...ENRICHMENT_PHASES.map(phase => ({ id: phase, label: PHASE_LABEL[phase], at: clock(progress.phases[phase]), current: !ended && progress.phase === phase })),
    { id: "done", label: ended ? END_LABEL[progress.status] ?? progress.status : "Done", at: ended ? clock(endedAt) : null, current: ended },
  ];
  return (
    <ol className="research-run__timeline" aria-label="Run phases" data-testid="enrichment-timeline">
      {steps.map(step => {
        const done = !step.current && !!step.at;
        const tone = step.id === "done" && ended && progress.status !== "completed" ? ` research-run__step--${progress.status}` : "";
        return (
          <li key={step.id} aria-current={step.current ? "step" : undefined} data-testid={`enrichment-phase-${step.id}`}
            className={`research-run__step${step.current ? " research-run__step--current" : ""}${done ? " research-run__step--done" : ""}${tone}`}>
            <span className="research-run__step-dot" aria-hidden="true">
              {step.current && <span className="research-run__step-marker" />}
              {done && <Check className="h-3 w-3" />}
            </span>
            <span className="research-run__step-label">
              <span className="text-sm font-medium">{step.label}</span>
              <span className="block text-xs text-muted-foreground">{step.at ?? (ended ? "not needed" : "\u00a0")}</span>
            </span>
            <span className="sr-only">{step.current ? " (current)" : done ? " (done)" : " (not reached)"}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function EnrichmentAgents({ agents, active }: { agents: EnrichmentProgress["agents"]; active: boolean }) {
  const list = Object.entries(agents).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  if (!list.length) return null;
  return (
    <section className="research-run__scouts" aria-labelledby="enrichment-agents-heading">
      <h4 id="enrichment-agents-heading" className="text-sm font-semibold">Agents</h4>
      <ul className="research-run__scout-list">
        {list.map(([name, agent]) => {
          const idle = !active && agent.batches === 0;
          const busy = active && (agent.status === "reading" || agent.status === "enriching");
          return (
            <li key={name} className={`research-run__scout${busy ? " research-run__scout--running" : ""}`} data-testid={`enrichment-${name}`}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium">{name.replace("agent-", "Agent ")}</span>
                <Badge variant="outline" className="shrink-0 text-xs">{active ? AGENT_LABEL[agent.status] : idle ? "Not needed" : "Finished"}</Badge>
              </div>
              {active && agent.working.length > 0 && (
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground" title={agent.working.map(item => item.title).join(", ")}>
                  {agent.working.map(item => item.title).join(", ")}
                </p>
              )}
              {!idle && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {count(agent.saved)} saved in {count(agent.batches)} {agent.batches === 1 ? "batch" : "batches"}
                </p>
              )}
              {agent.lastProblem && <p className="mt-1 text-xs text-[var(--status-warn)]">Last batch: {agent.lastProblem}</p>}
              {busy && <span className="research-run__scout-bar" aria-hidden="true" />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function RecentSaves({ saves }: { saves: EnrichmentProgress["recentSaves"] }) {
  if (!saves.length) return null;
  return (
    <section className="research-run__review" aria-labelledby="enrichment-saves-heading">
      <h4 id="enrichment-saves-heading" className="text-sm font-semibold">Latest saves</h4>
      <ul className="research-run__discoveries" data-testid="enrichment-recent-saves">
        {saves.map(save => {
          const having = (outcome: string) => ENRICHMENT_FIELDS.filter(field => save.fields[field] === outcome).map(field => FIELD_LABEL[field]).join(", ");
          const missing = having("not_determinable");
          return (
            <li key={save.resourceId} className="research-run__discovery !block">
              <Link href={`/resource/${save.resourceId}`} className="inline-flex min-h-11 items-center break-words text-sm font-medium underline-offset-4 hover:underline lg:min-h-0">{save.title}</Link>
              <p className="text-xs text-muted-foreground">
                {[save.agent?.replace("agent-", "Agent "), clock(save.savedAt)].filter(Boolean).join(" · ")}
              </p>
              {having("saved") && <p className="mt-1 text-xs">Saved: {having("saved")}</p>}
              {missing && <p className="mt-1 text-xs text-muted-foreground">Could not be determined: {missing}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function FailedResources({ failures, total }: { failures: EnrichmentProgress["failures"]; total: number }) {
  if (!failures.length) return null;
  return (
    <details className="research-run__detail" data-testid="enrichment-failures">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
        {count(total)} failed{total > failures.length ? ` (first ${failures.length} shown)` : ""}
      </summary>
      <ul className="space-y-2">
        {failures.map(row => (
          <li key={row.resourceId} className="text-xs">
            <Link href={`/resource/${row.resourceId}`} className="font-medium underline-offset-4 hover:underline">{row.title}</Link>
            <span className="block text-muted-foreground">{row.reason ?? "No reason recorded."} Tried {row.tries} {row.tries === 1 ? "time" : "times"}.</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
