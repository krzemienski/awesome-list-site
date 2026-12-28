import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeWriteError } from "@/lib/apiError";
import { apiRequest } from "@/lib/queryClient";
import { plainHttpHost } from "@shared/validation";
import { ConfirmPaidRun } from "./ConfirmPaidRun";
import { limitProblem, resources, sharedLimitText, suggestedLimit, type JobResponse, type JobsResponse } from "./enrichmentApi";

/** Continue an ended run: a new run over only what the old one did not save. */
export function ResumeRun({ data, sharedLimit, blocked, onStarted }: { data: JobResponse; sharedLimit: JobsResponse["sharedLimit"] | undefined; blocked: string | null; onStarted: (jobId: number) => void }) {
  const { job, recovery } = data;
  const [typed, setTyped] = useState<string | null>(null);
  const [allowHttp, setAllowHttp] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const plainHost = plainHttpHost(job.baseUrl ?? "");
  const limit = typed ?? suggestedLimit(recovery?.eligible ?? 0, sharedLimit);
  const problem = limitProblem(limit);
  const resume = useMutation({
    mutationFn: () => apiRequest(`/api/enrichment/jobs/${job.id}/resume`, {
      method: "POST",
      body: JSON.stringify({ fingerprint: recovery?.fingerprint, budgetUsd: Number(limit), allowInsecureHttp: allowHttp || undefined }),
    }) as Promise<{ jobId: number }>,
    onSuccess: ({ jobId }) => onStarted(jobId),
  });
  if (!recovery?.eligible) return null;

  return (
    <form className="space-y-2" data-testid="enrichment-resume" onSubmit={event => { event.preventDefault(); if (!resume.isPending) setConfirming(true); }}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="resume-limit" className="block">New spending limit (USD)</Label>
          <Input id="resume-limit" type="number" min="0.01" step="0.01" className="w-40" value={limit} onChange={event => setTyped(event.target.value)}
            aria-invalid={!!problem} aria-describedby={problem ? "resume-problem" : undefined} />
        </div>
        <Button ref={resumeRef} type="submit" className="min-h-11 whitespace-normal" disabled={!!problem || !!blocked || (!!plainHost && !allowHttp)}
          aria-disabled={resume.isPending || undefined} data-testid="button-resume-enrichment">
          <Play className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />{resume.isPending ? "Resuming…" : `Resume the remaining ${resources(recovery.eligible)}`}
        </Button>
      </div>
      {plainHost && (
        <Label htmlFor="resume-http" className="flex min-h-11 cursor-pointer items-start gap-2 py-2 text-xs font-normal">
          <Checkbox id="resume-http" checked={allowHttp} onCheckedChange={checked => setAllowHttp(checked === true)} />
          Send the saved token to {plainHost} unencrypted.
        </Label>
      )}
      {problem && <p id="resume-problem" role="alert" className="text-xs text-destructive">{problem}</p>}
      {sharedLimit && <p className="text-xs text-muted-foreground">{sharedLimitText(sharedLimit)}</p>}
      {blocked && <p className="text-xs text-muted-foreground">{blocked}</p>}
      {resume.isError && <p role="alert" className="text-xs text-destructive">{describeWriteError(resume.error, { outcome: "Check the run history before trying again." })}</p>}
      <ConfirmPaidRun open={confirming} onOpenChange={setConfirming} title="Resume enrichment?" confirmLabel="Resume run"
        returnFocus={resumeRef} onConfirm={() => resume.mutate()} testId="resume-enrichment"
        scope={`the remaining ${resources(recovery.eligible)}`} limit={Number(limit)} note={`What run #${job.id} already spent does not count toward this limit.`} />
    </form>
  );
}
