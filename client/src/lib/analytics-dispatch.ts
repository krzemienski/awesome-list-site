import { documentTemplate } from "@shared/doc-template";
// Shared custom-event fan-out (tracking plan: docs/ANALYTICS.md → "Tracking
// plan"). Every custom event the app emits arrives here exactly once via the
// module-private `track()` in analytics.ts, gets its properties cleaned ONCE
// (analytics-hygiene.ts), and is handed to each vendor's own dispatcher:
//
//   GA4        sendGaEvent  (analytics.ts)  — legacy GA name/params when the
//                                             event predates the catalog
//   Mixpanel   mpTrack      (mixpanel.ts)
//   PostHog    phCapture    (posthog.ts)
//   Amplitude  ampTrack     (amplitude.ts)
//   Replit     replitTrack  (replit-analytics.ts) — platform-injected Umami
//                                             tracker; page views are its own
//
// Admin sessions and QA paths: nothing is sent (track() decides; queued
// events are re-checked here). See analytics-suppression.ts.
//
// Consent: the four banner-named vendors only get events after a grant.
// Replit Analytics is cookie-free and carries no identifiers, so it also gets
// events while the visitor has not chosen; an explicit Decline stops it too.
//
// Each vendor dispatcher keeps its own consent gate, pre-SDK buffer and revoke
// kill switch, so this module adds no new queueing semantics — it only
// decides WHICH vendors get the event. Base properties are cleaned identically;
// optional submission-flow correlation is added only to Amplitude. It is loaded
// with a dynamic import on the first event,
// so neither the hygiene rules nor the fan-out ship in the entry bundle (the
// vendor wrappers it calls are already there; their SDKs are not).
import { getAnalyticsConsent, sendGaEvent } from './analytics';
import { gaPageContext, likelyAudience, sanitizeEventProps } from './analytics-hygiene';
import { mpTrack } from './mixpanel';
import { phCapture } from './posthog';
import { ampTrack } from './amplitude';
import { replitTrack } from './replit-analytics';
import { isAdminAnalyticsSession } from './analytics-suppression';
import { safeSessionGetItem, safeSessionSetItem } from "./safeStorage";
import { siteErrorDetail, type SiteErrorSource } from './site-error-detail';
import { failedRead } from './failed-read';
import { unlessLeaving } from './left-page';

type EventProps = Record<string, unknown>;

/** In-memory only; id becomes undefined when its consent grant is revoked. */
export interface SubmitAnalyticsFlow {
  readonly id?: string;
}

export interface AnalyticsDispatchRequest {
  /** Catalog (product-analytics) name: Mixpanel, PostHog and Amplitude. */
  name: string;
  props: EventProps;
  /** GA4 half, or null when the event is not sent to GA4. */
  ga: { name: string; params: EventProps } | null;
  /** False for legacy GA4-only events (page_view, performance, ...). */
  product: boolean;
  /** Outcome events can be routed to individual consented vendors. */
  amplitude: boolean;
  amplitudeSubmitFlow?: SubmitAnalyticsFlow;
  posthog: boolean;
  /** Replit Analytics; sent without a grant unless the visitor declined. */
  replit: boolean;
  /** location.href when track() received the event, before the chunk loaded. */
  pageUrl: string;
  /** site_error only. Never sent as is; becomes the allowlisted `detail`. */
  siteErrorSource?: SiteErrorSource;
  /** page_viewed only: which visit it is (page-title.ts). Never sent. */
  visit?: number;
}

const EVENT_NAME = /^[a-z][a-z0-9_]*$/;

// Last sanitized page_location handed to GA4 (SPA referrer fallback below).
let lastGaLocation: string | null = null;

const safely = (send: () => void) => {
  try {
    send();
  } catch {
    // One vendor failing must never stop the others or break the app.
  }
};

// Keep only allowlisted details and numeric resource paths, never messages,
// search text or raw URLs. Fall back to memory if storage is unavailable.
const reportKey = "reported-site-errors";
let reported: Set<string> | undefined;
function repeatedReport(request: AnalyticsDispatchRequest, detail: unknown) {
  reported ??= new Set(safeSessionGetItem(reportKey)?.split("\n").slice(-128) ?? []);
  const page = /^\/resource\/\d+$/.exec(new URL(request.pageUrl).pathname)?.[0] ?? "";
  const signature = [page, request.props.error_type, detail].join("|");
  if (reported.has(signature)) return true;
  if (reported.size >= 128) reported.delete([...reported][0]);
  reported.add(signature);
  safeSessionSetItem(reportKey, [...reported].join("\n"));
  return false;
}

// A read or listing that got no response, which leaving the page also causes.
function gotNoResponse(source: SiteErrorSource | undefined) {
  if (source?.kind === 'read') return !(source.error as { status?: number }).status;
  return source?.kind === 'page' && source.network && !source.status;
}

export const dispatchAnalyticsEvent = (request: AnalyticsDispatchRequest) => {
  if (gotNoResponse(request.siteErrorSource)) unlessLeaving(() => send(request));
  else send(request);
};

const send = (request: AnalyticsDispatchRequest) => {
  // Re-checked here as well as in track(): events queued while this chunk
  // was loading must not go out if consent was revoked in the meantime.
  // Same for an admin session that started while this chunk was loading.
  if (isAdminAnalyticsSession()) return;
  const consent = getAnalyticsConsent();
  if (consent === 'denied') return;
  const granted = consent === 'granted';
  if (!granted && !request.replit) return;
  if (import.meta.env.DEV && !EVENT_NAME.test(request.name)) {
    console.warn(`[analytics] event "${request.name}" is not snake_case — see docs/ANALYTICS.md`);
  }

  // A failed read arrives as the query saw it; most of the decision is here so
  // the entry bundle does not carry it.
  let { siteErrorSource: source, ga } = request;
  if (source?.kind === 'read') {
    const read = failedRead(source);
    if (!read) return;
    source = { kind: 'api', url: read.url, status: read.status };
    // The route template, never the address: it can hold an id or a share id.
    const route = siteErrorDetail(source).replace(/ \S+$/, '');
    if (ga) ga = { name: ga.name, params: { ...ga.params, error_message: `${route}: ${read.reason}` } };
  }

  const path = new URL(request.pageUrl).pathname;
  const dimensions = { page_type: documentTemplate(path), audience: likelyAudience(navigator.userAgent, window.screen) };

  const props = sanitizeEventProps({
    ...dimensions, ...request.props,
    ...(source ? { detail: siteErrorDetail(source) } : {}),
  });
  if (request.name === "site_error" && repeatedReport(request, props.detail)) return;
  if (request.replit) safely(() => replitTrack(request.name, props, request.pageUrl));
  if (!granted) return;

  if (ga) {
    const gaParams =
      ga.params === request.props ? props : sanitizeEventProps({ ...dimensions, ...ga.params });
    const gaName = ga.name;
    const context = gaPageContext({
      href: request.pageUrl,
      referrer: document.referrer,
      title: document.title,
    });
    // With no document.referrer, gtag fills dr on SPA navigations from the RAW
    // previous URL (query included). Supply the previous sanitized location
    // instead so that fallback never runs.
    if (context.page_referrer === undefined && lastGaLocation && context.page_location !== lastGaLocation) {
      context.page_referrer = lastGaLocation;
    }
    if (typeof context.page_location === 'string') lastGaLocation = context.page_location;
    safely(() => sendGaEvent(gaName, gaParams, context, request.visit));
  }
  if (request.product) safely(() => mpTrack(request.name, props, request.visit));
  if (request.amplitude) safely(() => ampTrack(request.name, request.amplitudeSubmitFlow?.id
    ? { ...props, submission_flow_id: request.amplitudeSubmitFlow.id }
    : props, request.visit));
  if (request.posthog) safely(() => phCapture(request.name, props, request.visit));
};
