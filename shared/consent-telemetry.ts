import { z } from "zod";
import { DOC_TEMPLATES } from "./doc-template";

export const CONSENT_OUTCOMES = ["shown", "granted", "declined", "dismissed"] as const;
export const VIEWPORT_CLASSES = ["phone", "tablet", "desktop"] as const;

export type ConsentOutcome = (typeof CONSENT_OUTCOMES)[number];
export type ViewportClass = (typeof VIEWPORT_CLASSES)[number];

/** Body of `POST /api/telemetry/consent`: three enums and nothing else. */
export const consentBeaconSchema = z.object({
  outcome: z.enum(CONSENT_OUTCOMES),
  template: z.enum(DOC_TEMPLATES),
  viewport_class: z.enum(VIEWPORT_CLASSES),
}).strict();

export type ConsentBeacon = z.infer<typeof consentBeaconSchema>;

export function viewportClass(width: number): ViewportClass {
  if (width < 640) return "phone";
  if (width < 1024) return "tablet";
  return "desktop";
}
