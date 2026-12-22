import { useState } from "react";
import { ChevronDown, ChevronRight, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAiDefaults } from "@/hooks/useAiDefaults";
import { baseUrlSyntaxError, insecureHttpRefusal, plainHttpHost } from "@shared/validation";

export interface EndpointChoice { model: string; baseUrl: string; authToken: string; allowInsecureHttp: boolean; batchSize: string }
export const DEFAULT_ENDPOINT: EndpointChoice = { model: "", baseUrl: "", authToken: "", allowInsecureHttp: false, batchSize: "10" };

/** The same rules the start route applies, or null when the choice can be sent. */
export function endpointProblem(choice: EndpointChoice): { field: "baseUrl" | "authToken" | "allowInsecureHttp" | "batchSize"; message: string } | null {
  const batch = Number(choice.batchSize);
  if (!Number.isInteger(batch) || batch < 1 || batch > 50) return { field: "batchSize", message: "Batch size must be a whole number from 1 to 50." };
  if (!choice.baseUrl.trim()) return null;
  const syntax = baseUrlSyntaxError(choice.baseUrl);
  if (syntax) return { field: "baseUrl", message: `${syntax}.` };
  if (!choice.authToken.trim()) return { field: "authToken", message: "A custom base URL needs an auth token. The platform key is never sent to a custom endpoint." };
  return insecureHttpRefusal(choice.baseUrl, choice.allowInsecureHttp)
    ? { field: "allowInsecureHttp", message: "Confirm that the token may be sent over plain http." } : null;
}

/** Optional model, endpoint and batch settings, closed until asked for. */
export function EndpointFields({ value, onChange }: { value: EndpointChoice; onChange: (next: EndpointChoice) => void }) {
  const [open, setOpen] = useState(false);
  const defaults = useAiDefaults();
  const problem = endpointProblem(value);
  const set = (patch: Partial<EndpointChoice>) => onChange({ ...value, ...patch });

  const field = (name: "model" | "baseUrl" | "authToken" | "batchSize", label: string, help: string, placeholder?: string, type = "text") => {
    const wrong = problem?.field === name;
    return (
      <div className="min-w-0 space-y-2">
        <Label htmlFor={`enrich-${name}`}>{label}</Label>
        <Input id={`enrich-${name}`} type={type} value={value[name]} placeholder={placeholder} autoComplete="off"
          {...(name === "batchSize" ? { min: 1, max: 50 } : {})}
          aria-invalid={wrong} aria-describedby={`enrich-${name}-help${wrong ? ` enrich-${name}-error` : ""}`}
          onChange={event => set(name === "baseUrl" ? { baseUrl: event.target.value, allowInsecureHttp: false } : { [name]: event.target.value })}
          data-testid={`input-enrich-${name}`} />
        <p id={`enrich-${name}-help`} className="text-xs text-muted-foreground">{help}</p>
        {wrong && <p id={`enrich-${name}-error`} role="alert" className="text-xs font-medium text-destructive">{problem.message}</p>}
      </div>
    );
  };

  return (
    <div>
      <Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-between whitespace-normal px-3 text-left text-sm"
        aria-expanded={open} aria-controls="enrich-advanced" onClick={() => setOpen(v => !v)} data-testid="button-toggle-advanced-enrichment">
        <span className="flex items-center gap-2"><Settings2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />Model, endpoint and batch size (optional)</span>
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </Button>
      {!open && problem && (
        <p role="alert" className="px-3 text-xs font-medium text-destructive">{problem.message} Open this section to fix it.</p>
      )}
      {open && (
        <div id="enrich-advanced" className="research-guide__step-body !pl-0">
          <div className="research-guide__advanced">
            {field("model", "Model", "Blank uses the default.", defaults.flowModel("enrichment"))}
            {field("baseUrl", "Base URL", "Blank uses the server's endpoint.", defaults.config?.baseUrl)}
            {field("authToken", "Auth token", "Needed with a base URL. Stored encrypted.", undefined, "password")}
            {field("batchSize", "Batch size", "Resources per request, 1 to 50.", undefined, "number")}
          </div>
          {plainHttpHost(value.baseUrl) && (<>
            <Label htmlFor="enrich-insecure" className="flex min-h-11 cursor-pointer items-start gap-2 py-2 font-normal">
              <Checkbox id="enrich-insecure" aria-describedby={problem?.field === "allowInsecureHttp" ? "enrich-insecure-error" : undefined} checked={value.allowInsecureHttp} onCheckedChange={checked => set({ allowInsecureHttp: checked === true })} />
              <span className="text-xs">Send the auth token to this plain http:// endpoint unencrypted. Anyone on the network path can read it.</span>
            </Label>
            {problem?.field === "allowInsecureHttp" && <p id="enrich-insecure-error" role="alert" className="text-xs font-medium text-destructive">{problem.message}</p>}
          </>)}
        </div>
      )}
    </div>
  );
}
