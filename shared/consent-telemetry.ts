// Imported by the consent banner, which is in the initial bundle: no zod here.
// The request schema lives with its only consumer, the server route.
export const CONSENT_OUTCOMES = ["shown", "granted", "declined", "dismissed"] as const;
export const VIEWPORT_CLASSES = ["phone", "tablet", "desktop"] as const;

export type ConsentOutcome = (typeof CONSENT_OUTCOMES)[number];
export type ViewportClass = (typeof VIEWPORT_CLASSES)[number];

export function viewportClass(width: number): ViewportClass {
  if (width < 640) return "phone";
  if (width < 1024) return "tablet";
  return "desktop";
}
