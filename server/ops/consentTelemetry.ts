import type { ConsentOutcome, ViewportClass } from "@shared/consent-telemetry";
import type { DocTemplate } from "@shared/doc-template";

export interface ConsentDelta {
  hour: Date;
  template: DocTemplate;
  outcome: ConsentOutcome;
  viewportClass: ViewportClass;
  count: number;
}

const HOUR_MS = 3_600_000;
/** Counts not yet written to `consent_hourly`, keyed by hour|template|outcome|viewport class. */
const consentDeltas = new Map<string, ConsentDelta>();

function addConsentDelta(delta: ConsentDelta): void {
  const key = `${delta.hour.getTime()}|${delta.template}|${delta.outcome}|${delta.viewportClass}`;
  const existing = consentDeltas.get(key);
  if (existing) existing.count += delta.count;
  else consentDeltas.set(key, { ...delta });
}

/** Counts only; the caller keeps no IP, user agent, cookie or id. */
export function recordConsentOutcome(
  template: DocTemplate,
  outcome: ConsentOutcome,
  viewport: ViewportClass,
): void {
  addConsentDelta({
    hour: new Date(Math.floor(Date.now() / HOUR_MS) * HOUR_MS),
    template,
    outcome,
    viewportClass: viewport,
    count: 1,
  });
}

/** Hands the unflushed counts to the writer and starts a fresh delta set. */
export function takeConsentDeltas(): ConsentDelta[] {
  const taken = [...consentDeltas.values()];
  consentDeltas.clear();
  return taken;
}

/** Puts counts from a failed write back so the next flush retries them. */
export function restoreConsentDeltas(deltas: ConsentDelta[]): void {
  for (const delta of deltas) addConsentDelta(delta);
}
