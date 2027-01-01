// The one place the consented analytics tools are started.
import { initGA, trackPageView } from "@/lib/analytics";
import { initAmplitude } from "@/lib/amplitude";
import { initMixpanel } from "@/lib/mixpanel";
import { initPosthog } from "@/lib/posthog";
import { isPageViewWaiting } from "@/lib/page-title";

/**
 * Starts every vendor; each init checks consent itself. One that throws neither
 * stops the others nor reaches the caller.
 */
export function startAnalyticsVendors(): void {
  for (const start of [initGA, initMixpanel, initPosthog, initAmplitude]) {
    try {
      start();
    } catch (error) {
      console.warn("An analytics tool failed to start", error);
    }
  }
}

/**
 * For a grant that arrives after the page mounted, so it could not queue a page
 * view. A page still loading sends its own view as soon as it has a title.
 */
export function startAnalyticsOnThisPage(): void {
  startAnalyticsVendors();
  if (!isPageViewWaiting()) trackPageView(window.location.href);
}
