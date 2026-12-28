import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AlertCircle, Play } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAiDefaults } from "@/hooks/useAiDefaults";
import { describeWriteError } from "@/lib/apiError";
import { apiRequest } from "@/lib/queryClient";
import { ENRICHMENT_AGENTS, type EnrichmentScope } from "@shared/enrichmentContract";
import { count, limitProblem, resources, suggestedLimit, usd, type Coverage, type JobsResponse } from "./enrichmentApi";
import { ConfirmPaidRun } from "./ConfirmPaidRun";
import { DEFAULT_ENDPOINT, EndpointFields, endpointProblem } from "./EndpointFields";
import { ResourcePicker, type PickedResource } from "./ResourcePicker";
import { asEstimate } from "@shared/researcherContract";

interface Props {
  coverage: Coverage | undefined;
  spend: Pick<JobsResponse, "totalSpentUsd" | "totalHeldUsd" | "sharedLimit"> | undefined;
  /** Why a run cannot start now, or null. */
  blocked: string | null;
  onStarted: (jobId: number) => void;
}

/** Choose what to enrich and how much it may cost, then start. */
export function EnrichmentLauncher({ coverage, spend, blocked, onStarted }: Props) {
  const [scope, setScope] = useState<EnrichmentScope>("all");
  const [picked, setPicked] = useState<PickedResource[]>([]);
  // Null until the admin types one: the suggestion follows the chosen scope.
  const [typedLimit, setTypedLimit] = useState<string | null>(null);
  const [endpoint, setEndpoint] = useState(DEFAULT_ENDPOINT);
  const [confirming, setConfirming] = useState(false);
  const startRef = useRef<HTMLButtonElement>(null);
  const defaults = useAiDefaults();

  const size = scope === "selected" ? picked.length : scope === "all" ? coverage?.approvedTotal : coverage?.remaining;
  const limit = typedLimit ?? (size === undefined ? "8.00" : suggestedLimit(size));
  const limitError = limitProblem(limit);
  const model = endpoint.model.trim() || defaults.flowModel("enrichment");
  let host = defaults.config?.baseUrlHost;
  if (endpoint.baseUrl.trim() && !endpointProblem(endpoint)) host = new URL(endpoint.baseUrl.trim()).host;

  const start = useMutation({
    mutationFn: () => apiRequest("/api/enrichment/start", {
      method: "POST",
      body: JSON.stringify({
        scope, resourceIds: scope === "selected" ? picked.map(item => item.id) : undefined,
        budgetUsd: Number(limit), batchSize: Number(endpoint.batchSize), model,
        baseUrl: endpoint.baseUrl.trim() || undefined, authToken: endpoint.authToken.trim() || undefined,
        allowInsecureHttp: endpoint.allowInsecureHttp || undefined,
      }),
    }) as Promise<{ jobId: number }>,
    onSuccess: ({ jobId }) => onStarted(jobId),
  });

  const choices: { value: EnrichmentScope; label: string; help: string }[] = [
    { value: "all", label: "Everything", help: coverage ? `All ${resources(coverage.approvedTotal)}, including finished ones` : "Every published resource" },
    { value: "unenriched", label: "Only unfinished", help: coverage ? `${resources(coverage.remaining)} without a complete result` : "Resources without a complete result" },
    { value: "selected", label: "Choose resources", help: picked.length ? `${resources(picked.length)} chosen` : "Search and pick them yourself" },
  ];
  const cannotStart = blocked ?? (size === 0 ? (scope === "selected" ? "Choose at least one resource." : "Every resource already has a complete result.") : null);

  return (
    <form className="research-guide" data-testid="enrichment-launcher" onSubmit={event => { event.preventDefault(); if (!start.isPending) setConfirming(true); }}>
      <fieldset className="research-guide__step">
        <legend className="mb-2 text-sm font-semibold">What to enrich</legend>
        <RadioGroup value={scope} onValueChange={value => setScope(value as EnrichmentScope)}>
          {choices.map(choice => (
            <Label key={choice.value} htmlFor={`enrich-scope-${choice.value}`} className="research-guide__choice font-normal">
              <RadioGroupItem id={`enrich-scope-${choice.value}`} value={choice.value} data-testid={`radio-enrich-${choice.value}`} />
              <span><span className="block text-sm font-medium">{choice.label}</span>
                <span className="block text-xs text-muted-foreground">{choice.help}</span></span>
            </Label>
          ))}
        </RadioGroup>
        {scope === "selected" && <ResourcePicker picked={picked} onChange={setPicked} />}
      </fieldset>

      <div className="research-guide__step space-y-2">
        <Label htmlFor="enrich-limit" className="block">Spending limit (USD)</Label>
        <Input id="enrich-limit" type="number" inputMode="decimal" min="0.01" step="0.01" className="max-w-48" value={limit}
          onChange={event => setTypedLimit(event.target.value)} aria-invalid={!!limitError}
          aria-describedby={`enrich-limit-help${limitError ? " enrich-limit-error" : ""}`} data-testid="input-enrich-limit" />
        <p id="enrich-limit-help" className="text-xs text-muted-foreground">
          The run stops sending work before it passes this amount.
          {spend && ` All runs so far: ${asEstimate(usd(spend.totalSpentUsd))}`}
          {!!spend?.totalHeldUsd && `, plus ${usd(spend.totalHeldUsd)} held for requests whose cost is not known yet`}
        </p>
        {spend?.sharedLimit && (
          <p className="text-xs text-muted-foreground" data-testid="text-enrich-shared-limit">
            {spend.sharedLimit.limitUsd === null
              ? "The limit all runs share is not a valid amount, so no run can start. Correct ENRICHMENT_TOTAL_LIMIT_USD first."
              : `All runs share a limit of $${spend.sharedLimit.limitUsd.toFixed(2)}. The most this run can use is $${spend.sharedLimit.leftUsd.toFixed(2)}.`}
          </p>
        )}
        {limitError && <p id="enrich-limit-error" role="alert" className="text-xs font-medium text-destructive">{limitError}</p>}
      </div>

      <div className="research-guide__step"><EndpointFields value={endpoint} onChange={setEndpoint} /></div>

      <div className="research-guide__step space-y-3">
        {size !== 0 && (
          <p className="text-sm" data-testid="text-enrich-summary">
            {size === undefined ? "The number of resources is not loaded yet." : <>
              {size > ENRICHMENT_AGENTS ? `${ENRICHMENT_AGENTS} agents` : "Agents"} will work through <strong>{count(size)}</strong> {size === 1 ? "resource" : "resources"} with{" "}
              {model ?? "the default model"}{host ? ` on ${host}` : ""}. The run continues on the server if you leave this page.
            </>}
          </p>
        )}
        {start.isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{describeWriteError(start.error, { outcome: "The run may not have started. Check the run history before starting another." })}</AlertDescription>
          </Alert>
        )}
        <Button ref={startRef} type="submit" className="min-h-11" data-testid="button-start-enrichment"
          disabled={!!cannotStart || size === undefined || !!limitError || !!endpointProblem(endpoint)}
          // Not natively disabled while starting: focus returns here as the dialog closes.
          aria-disabled={start.isPending || undefined}
          aria-describedby={cannotStart ? "enrich-blocked" : undefined}>
          <Play className="mr-2 h-4 w-4" aria-hidden="true" />{start.isPending ? "Starting…" : "Start enrichment"}
        </Button>
        {cannotStart && <p id="enrich-blocked" className="text-xs text-muted-foreground">{cannotStart}</p>}
      </div>

      <ConfirmPaidRun open={confirming} onOpenChange={setConfirming} title="Start enrichment?" confirmLabel="Start run"
        returnFocus={startRef} onConfirm={() => start.mutate()} testId="start-enrichment"
        scope={`${resources(size ?? 0)}${scope === "all" ? ", including finished ones" : ""}`} limit={Number(limit)} />
    </form>
  );
}
