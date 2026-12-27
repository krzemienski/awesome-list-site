import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { asEstimate, type ResolvedResearchConfig } from "@shared/researcherContract";

const OVERRIDE_BADGE = "ml-1.5 h-4 px-1 text-[10px] uppercase tracking-wide border-[var(--status-warn)]/60 text-[var(--status-warn)]"; // DS-OK: status warn

function OverrideBadge({ children = "Override" }: { children?: string }) {
  return (
    <Badge variant="outline" className={OVERRIDE_BADGE}>
      {children}
    </Badge>
  );
}

function Row({ label, value, source, override, extra }: { label: string; value: string | null; source?: string; override?: boolean; extra?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">
        {label}
        {override && <OverrideBadge />}
        {extra && <OverrideBadge>{extra}</OverrideBadge>}
      </dt>
      {/* break-all split names mid-word ("ANTHROPIC_BASE_UR / L", "haik / u");
          wrap between the value and its source, and break a single token only
          when it cannot fit a line on its own. */}
      <dd className="mt-0.5 font-mono text-xs [overflow-wrap:anywhere]">
        <span className="inline-block max-w-full">{value ?? "unresolved"}</span>
        {/* The space between the spans is the line-break opportunity. */}
        {source && <>{" "}<span className="inline-block max-w-full text-muted-foreground">{"·\u00a0"}{source}</span></>}
      </dd>
    </div>
  );
}

/**
 * Where a research run goes and on which models, with every per-run override
 * labelled. Used before launch (preview from GET /api/researcher/config) and
 * on a job's details (the resolved_config stored on the run).
 */
export function ResearchRunConfigSummary({ config, testId }: { config: ResolvedResearchConfig; testId?: string }) {
  const o = config.overrides;
  const scoutSource =
    config.scout.source === "override" ? "override"
      : config.scout.source === "inherit" ? "inherits the orchestrator model"
        : `${config.scout.value} via ${config.scout.source}`;
  return (
    <div className="space-y-2" data-testid={testId}>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Row
          label="Endpoint"
          value={config.endpoint.host}
          source={config.endpoint.source === "env" ? "ANTHROPIC_BASE_URL" : config.endpoint.scheme ?? undefined}
          override={o.baseUrl}
          extra={o.insecureHttp ? "plain http" : undefined}
        />
        <Row label="Credential" value={config.credential.label} override={o.authToken} />
        <Row
          label="Orchestrator model"
          value={config.orchestrator.model}
          source={config.orchestrator.source === "override" ? undefined : config.orchestrator.source}
          override={o.model}
        />
        {config.categories && <Row label="Focus" value={config.categories.join(" + ") || "Automatic gap rotation"} />}
        {config.reader && <Row label="First-pass reader" value={config.reader.model} source={config.reader.source} />}
        <Row label="Scout model" value={config.scout.model} source={scoutSource} override={o.scoutModel} />
      </dl>
      {!config.preflight.ok && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc space-y-1 pl-4">
              {config.preflight.issues.map((issue) => (
                <li key={`${issue.code}:${issue.variable ?? ""}`} className="break-words">{issue.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

function searchTotals(queries: NonNullable<NonNullable<ResolvedResearchConfig['progress']>['queries']>) {
  const sum = (key: 'hits' | 'known' | 'supported') => queries.reduce((n, q) => n + q[key], 0);
  return `${queries.length} searches: ${sum('hits')} projects found, ${sum('known')} already known, ${sum('supported')} with usable evidence`;
}

export function ResearchCoverage({ config }: { config: ResolvedResearchConfig }) {
  const progress = config.progress;
  if (!progress) return null;
  return (
    <section aria-label="Research coverage" className="my-3 space-y-2 text-xs">
      <p className="font-medium">Round {progress.round} · {progress.historyQueries} previous searches excluded
        {config.minDurationMs ? ` · ${config.minDurationMs / 60000} min minimum` : ''}</p>
      <div className="max-h-40 overflow-auto">
        {progress.coverage.map(c => (
          <p key={`${c.category}/${c.topic}`}>{c.category} › {c.topic} · {c.searches} searches · {c.saved} saved</p>
        ))}
      </div>
      {!!progress.queries?.length && (
        <details data-testid="research-run-searches">
          <summary className="min-h-11 cursor-pointer content-center font-medium">{searchTotals(progress.queries)}</summary>
          <ul className="max-h-60 space-y-1 overflow-auto">
            {progress.queries.map(q => (
              <li key={q.query} className="break-words">{q.query} <span className="text-muted-foreground">· {q.hits === 0 ? 'nothing found' : `${q.hits} found, ${q.known} already known, ${q.supported} with evidence`}</span></li>
            ))}
          </ul>
        </details>
      )}
      {progress.conclusion && (
        <details open={progress.coverage.every(c => c.saved === 0)} data-testid="research-run-conclusion">
          <summary className="min-h-11 cursor-pointer content-center font-medium">What was kept and turned down, and why</summary>
          <p className="max-h-60 overflow-auto whitespace-pre-wrap break-words">{progress.conclusion.replace(/\*\*/g, '')}</p>
        </details>
      )}
      <h5 className="font-medium">Observed model usage</h5>
      {progress.usage.length === 0 && <p>Waiting for the first stage to report usage.</p>}
      {progress.usage.map(u => (
        <p key={`${u.role}/${u.model}`} className="break-words text-muted-foreground">
          {u.role} · {u.model} · {u.turns} {u.turns === 1 ? 'turn' : 'turns'} · {u.basis === 'unknown' ? 'cost unknown' : `${u.basis === 'lower_bound' ? 'at least ' : ''}${asEstimate(`$${u.usd.toFixed(4)}`)}`}
        </p>
      ))}
    </section>
  );
}
