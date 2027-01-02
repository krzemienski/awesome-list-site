// Vendor SDK configuration that only matters after consent. Loaded with a
// dynamic import next to each SDK chunk (posthog.ts, amplitude.ts), so none of
// it ships in the pre-consent initial bundle. The wrappers keep all consent,
// queueing and teardown state; this module is stateless.
import type { Config as MixpanelConfig } from 'mixpanel-browser';
import type { PostHogConfig } from 'posthog-js';
import { scrubSdkUrlFields } from './analytics-hygiene';
import { isAnalyticsSuppressed, isInternalTraffic } from './analytics-suppression';
import { consentWithdrawals, getAnalyticsConsent } from './analytics';

export interface IdentityUser {
  id: string;
  role?: string | null;
  createdAt?: string | Date | null;
}

/** Mixpanel people properties, set deliberately on identify (profile data). */
export const mixpanelPeopleProps = (
  user: IdentityUser,
  acquisition: Record<string, string>,
): Record<string, unknown> => {
  const people: Record<string, unknown> = { role: user.role ?? 'user', ...acquisition };
  if (user.createdAt) people.$created = new Date(user.createdAt).toISOString();
  return people;
};

/**
 * PostHog person properties. Deliberately NO name/email: PostHog also records
 * session replays, so it stays PII-minimal — the immutable DB id is enough to
 * join against other systems when needed.
 */
export const posthogPersonProps = (
  user: IdentityUser,
  acquisition: Record<string, string>,
): Record<string, unknown> => {
  const person: Record<string, unknown> = { role: user.role ?? 'user', ...acquisition };
  if (user.createdAt) person.created_at = new Date(user.createdAt).toISOString();
  return person;
};

/** mixpanel.init() options (everything except the project token). */
export const mixpanelInitOptions: Partial<MixpanelConfig> = {
  // EU/CA compliance: nothing is tracked unless explicitly opted in afterwards.
  opt_out_tracking_by_default: true,
  // The SDK otherwise treats navigator.doNotTrack="1" as a permanent opt-out
  // (has_opted_out_tracking() stays true even after opt_in_tracking()), so a
  // visitor who clicked Allow analytics with DNT on sent nothing. Explicit
  // consent decides here, as it does for PostHog and Amplitude, whose SDKs
  // ignore DNT by default. This init only runs after that consent.
  ignore_dnt: true,
  // Default api host (api-js.mixpanel.com) is allowlisted in the server CSP
  // connect-src (server/index.ts).
  debug: import.meta.env.DEV,
  // Page views are fired manually from use-analytics (single source shared
  // with GA4) so SPA route changes are counted exactly once.
  track_pageview: false,
  autocapture: false,
  record_sessions_percent: 0,
  batch_requests: false,
  persistence: 'localStorage',
  // The SDK persists the first full referrer URL (query included) as a super
  // property; $initial_referring_domain already carries the host.
  property_blacklist: ['$initial_referrer'],
};

// Text masking alone does not cover aria-label, title or image attributes.
// Exclude private subtrees and portalled controls before replay serialization.
const privateAreas = [
  ".account-page", ".header-account-menu", ".user-pill", "[data-private-analytics]",
  "[data-testid=card-api-keys]", "[role=dialog]", "[role=alertdialog]", "[role=menu]",
  "[role=listbox]", "[role=tooltip]", "[role=status]", "[role=alert]", "[data-radix-popper-content-wrapper]",
  "input", "textarea", "[contenteditable]", "[data-clerk-component]", "#ssr-seo-hold",
].join(", ");

/** posthog.init() options (everything except the project key). */
export const posthogInitOptions = (apiHost: string): Partial<PostHogConfig> => ({
  api_host: apiHost,
  // Modern defaults (2025-05-24): history-change pageviews for SPAs,
  // pageleave, sane autocapture config.
  defaults: '2025-05-24',
  // EU/CA compliance: nothing captured unless explicitly opted in afterwards.
  opt_out_capturing_by_default: true,
  persistence: 'localStorage+cookie',
  // Audit 2 BUG-039: the ph_* cookie half of the persistence defaults to
  // secure:false. Secure whenever the page is https (prod + replit.dev
  // preview); plain-http localhost dev keeps an unflagged cookie so
  // persistence still works there. SameSite already defaults to Lax.
  secure_cookie: window.location.protocol === 'https:',
  // Full feature set:
  autocapture: false,
  capture_pageview: 'history_change',
  capture_pageleave: true,
  capture_exceptions: false, // Use only the app’s allowlisted error shapes.
  capture_performance: true, // Web vitals / network timing
  enable_heatmaps: false,
  enable_recording_console_log: false,
  disable_session_recording: false, // Session replay ON post-consent
  session_recording: {
    // Privacy: never record what people type OR read. Replays show layout +
    // interactions with all text redacted — loosen deliberately (per-selector)
    // if readable replays are ever needed.
    maskAllInputs: true,
    recordHeaders: false,
    recordBody: false,
    blockSelector: privateAreas,
    maskAllElementAttributes: true,
    maskTextSelector: '*',
    // Also applied to the page addresses in the recording: queries can hold
    // search words or one-time sign-in codes.
    maskCapturedNetworkRequestFn: (request) => ({ ...request, name: request.name?.replace(/[?#].*$/, '') }),
  },
  // Privacy: automatic events ($pageview, web vitals, ...) carry full URLs,
  // also nested (web-vitals navigationURL / $current_url); query strings can
  // hold sensitive tokens (e.g. /reset-password?token=...). URLs are reduced to
  // origin + path, referrers to their origin. $snapshot (replay) bodies are
  // skipped — they are large and their inputs are already masked.
  // `token` is the public project key: PostHog rejects events without it.
  sanitize_properties: (props: Record<string, unknown>, eventName: string) => {
    if (eventName === '$snapshot') return props;
    const { token } = props;
    const scrubbed = scrubSdkUrlFields(props);
    return token === undefined ? scrubbed : { ...scrubbed, token };
  },
  // A running SDK drops its own events ($pageview, autocapture, ...) on a
  // QA path or once an admin session starts (analytics-suppression.ts).
  before_send: (event) => (isAnalyticsSuppressed() || getAnalyticsConsent() !== "granted" ? null : event),
  // opt_out_capturing() stops new captures but not the batch queue: events
  // queued in the last flush interval still upload after the visitor declines
  // (request-queue.js never checks consent). Sending each event when it is
  // captured leaves nothing consented waiting in a queue at withdrawal.
  request_batching: false,
  debug: import.meta.env.DEV,
});

/** amplitude.init() options (everything except the API key). */
export const amplitudeInitOptions = () => ({
  remoteConfig: { fetchRemoteConfig: false },
  autocapture: false,
  // Audit 2 BUG-039: AMP_* / AMP_MKTG_* cookies previously shipped with
  // secure:false on an HTTPS-only site. SameSite is pinned to the Lax the SDK
  // already defaults to; Secure is set whenever the page is https (prod +
  // replit.dev preview) — plain-http localhost keeps unflagged cookies so dev
  // persistence still works. HttpOnly is impossible by construction: these
  // cookies are written and read by JavaScript (document.cookie), which is
  // also why the audit's HttpOnly ask applies only to the platform's GAESA
  // cookie.
  cookieOptions: {
    sameSite: 'Lax' as const,
    secure: window.location.protocol === 'https:',
  },
  // setOptOut(true) only blocks events recorded afterwards; the destination
  // still uploads its queue on the next flush timer (analytics-core
  // destination.js has no opt-out hook), i.e. after the visitor declines.
  // Flushing on the next tick leaves no consented backlog at withdrawal.
  flushIntervalMillis: 0,
});

interface AmplitudeEnrichmentEvent {
  event_properties?: unknown;
  user_properties?: unknown;
}

type UploadSend = (url: string, payload: { events: { withdrawals?: number }[] }, compress?: boolean) => Promise<unknown>;

/**
 * Amplitude enrichment plugin. Autocapture adds full URLs ("[Amplitude] Page
 * Location", Guides-Surveys page query/hash, referrers) to event and user
 * properties; query strings can carry reset/auth tokens. Register it AFTER
 * init so it runs after the SDK's own enrichment plugins (enrichment runs in
 * add() order).
 */
export const amplitudeUrlScrubPlugin = {
  name: 'awesome-video-url-scrub',
  type: 'enrichment' as const,
  // setOptOut(true) stops new events only: a recorded one stays queued until an
  // upload succeeds. Each carries `withdrawals` (set below); the transport sends
  // only those recorded since the last refusal, and answers null when none are
  // left, on which the SDK drops the batch from its queue and storage
  // (analytics-core destination.js, which also removes the whole batch after a
  // successful upload of part of it). Replacing config.transportProvider from a
  // plugin is NOT a documented API: re-check this on every Amplitude upgrade.
  setup: (config: { transportProvider: { send: (...args: never[]) => Promise<unknown> } }): Promise<void> => {
    const transport = config.transportProvider as unknown as { send: UploadSend };
    const filtered: UploadSend = (url, payload, compress) => {
      if (isAnalyticsSuppressed() || getAnalyticsConsent() !== 'granted') return Promise.resolve(null);
      const current = consentWithdrawals();
      const events = payload.events
        .filter(({ withdrawals = 0 }) => withdrawals === current)
        .map((event) => ({ ...event, withdrawals: undefined })); // JSON drops the key
      return events.length ? transport.send(url, { ...payload, events }, compress) : Promise.resolve(null);
    };
    config.transportProvider = { send: filtered };
    return Promise.resolve();
  },
  // Also drops every event (autocapture page views included) on a QA path or
  // in an admin session, like PostHog's before_send. Autocapture records the
  // Decline/Save click before React's handler stores the withdrawal, but the
  // timeline runs enrichment on a later task, so checking consent here drops
  // that click instead of uploading it after the visitor said no.
  execute: <T extends AmplitudeEnrichmentEvent>(event: T): Promise<T | null> => {
    if (isAnalyticsSuppressed() || getAnalyticsConsent() !== 'granted') return Promise.resolve(null);
    Object.assign(event, { withdrawals: consentWithdrawals() });
    for (const field of [event.event_properties, event.user_properties]) {
      if (field && typeof field === 'object') {
        const props = scrubSdkUrlFields(field as Record<string, unknown>);
        // Search SEO titles contain the entered query, including during SPA transitions.
        const title = props['[Amplitude] Page Title'];
        if (typeof title === 'string' && title.startsWith('Search: ')) {
          props['[Amplitude] Page Title'] = 'Search';
        }
      }
    }
    // Internal (QA) browsers are tagged on every event, the first ones included.
    if (isInternalTraffic()) {
      event.event_properties = { ...(event.event_properties as Record<string, unknown> | undefined), internal_traffic: true };
    }
    return Promise.resolve(event);
  },
};

const mergeAbortSignals = (first: AbortSignal | undefined, second: AbortSignal): AbortSignal => {
  if (!first) return second;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([first, second]);
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (first.aborted || second.aborted) abort();
  else {
    first.addEventListener('abort', abort, { once: true });
    second.addEventListener('abort', abort, { once: true });
  }
  return controller.signal;
};

interface GuardedRequest {
  url: string;
  method?: string;
  headers?: HeadersInit;
  body?: unknown;
  signal?: AbortSignal;
  keepalive?: boolean;
}

/**
 * fetch() for Amplitude plugin transports (session replay, Guides & Surveys):
 * rejects with an AbortError once consent is revoked (`isBlocked()`), and ties
 * every request to the plugin's teardown `controller` so revoke cancels
 * in-flight uploads.
 */
const consentGuardedFetch =
  (isBlocked: () => boolean, controller: AbortController) =>
  (request: GuardedRequest): Promise<Response> => {
    if (isBlocked()) {
      return Promise.reject(new DOMException('Analytics consent revoked', 'AbortError'));
    }
    return fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body as BodyInit | undefined,
      signal: mergeAbortSignals(request.signal, controller.signal),
      keepalive: request.keepalive,
    });
  };

// Upload bodies hold each replay event as a JSON string inside JSON: values end
// at \" and escapes inside them start with two backslashes.
const REPLAY_VALUE = String.raw`(?:[^\\"]|\\\\(?:\\\\|\\"|[^\\"]))*`;
const REPLAY_URL_QUERY = new RegExp(String.raw`(\\"href\\":\\"https?:[^"\\?#]*)[?#]${REPLAY_VALUE}`, 'g');
const REPLAY_LABEL = new RegExp(
  String.raw`(\\"(?:aria-label|aria-description|title|alt|placeholder)\\":\\")${REPLAY_VALUE}`, 'g');

const throughStream = (data: BlobPart, transform: CompressionStream | DecompressionStream): Response =>
  new Response(new Blob([data]).stream().pipeThrough(transform));

/**
 * Amplitude's recorder masks attributes in full snapshots but not on elements
 * added later, and filters page addresses only when click recording is on.
 * Clean both, and the X-Client-Url header, before anything is uploaded. The
 * SDK sends gzip where the browser supports it, and plain JSON on page exit.
 */
const scrubReplayUpload = async (
  request: GuardedRequest & { body: string | Uint8Array },
): Promise<GuardedRequest> => {
  const headers = new Headers(request.headers);
  const page = headers.get('X-Client-Url');
  if (page) headers.set('X-Client-Url', page.replace(/[?#].*$/, ''));
  const scrub = (json: string) => json.replace(REPLAY_URL_QUERY, '$1').replace(REPLAY_LABEL, '$1***');
  if (typeof request.body === 'string') return { ...request, headers, body: scrub(request.body) };
  const json = await throughStream(new Uint8Array(request.body), new DecompressionStream('gzip')).text();
  const body = await throughStream(scrub(json), new CompressionStream('gzip')).arrayBuffer();
  return { ...request, headers, body };
};

export interface ManagedPlugin {
  name?: string;
  teardown?: () => Promise<void>;
}

interface ProductSlot {
  added: boolean;
  instance: ManagedPlugin | null;
  controller: AbortController | null;
}

/** Plugin slots owned by amplitude.ts (its teardown clears them on revoke). */
export interface AmplitudeProductSlots {
  replay: ProductSlot;
  experiment: ProductSlot;
  engagement: ProductSlot;
}

/**
 * Adds Session Replay and Experiment in Unified's initAll order. Each stage imports its own SDK chunk and re-checks `revoked()` after
 * every await, so a revoke mid-setup never adds a recorder/plugin afterward.
 * Returns false as soon as consent was revoked (the caller stops there).
 */
export const addAmplitudeProducts = async (
  amplitude: typeof import('@amplitude/analytics-browser'),
  slots: AmplitudeProductSlots,
  isBlocked: () => boolean,
  revoked: () => Promise<boolean>,
): Promise<boolean> => {
  if (!slots.replay.added) {
    const { sessionReplayPlugin } = await import('@amplitude/plugin-session-replay-browser');
    if (await revoked()) return false;
    const controller = new AbortController();
    slots.replay.controller = controller;
    const guardedFetch = consentGuardedFetch(isBlocked, controller);
    const plugin = sessionReplayPlugin({
      sampleRate: 1,
      storeType: "memory",
      captureDocumentTitle: false,
      interactionConfig: { enabled: false, batch: false },
      privacyConfig: {
        defaultMaskLevel: "conservative",
        blockSelector: privateAreas,
        maskSelector: ["*"],
        maskAttributes: ["title", "aria-label", "alt", "value", "placeholder", "aria-description"],
      },
      handleSendEvents: async (request) => guardedFetch(await scrubReplayUpload({ ...request, signal: undefined })),
      handleFetchConfig: (request) =>
        guardedFetch({ url: request.url, method: request.method, headers: request.headers, signal: request.signal }),
    });
    slots.replay.instance = plugin;
    await amplitude.add(plugin).promise;
    // Teardown may have cleared the slot while setup was in flight. Restore it
    // so the post-await revoke check can remove this exact plugin.
    slots.replay.instance = plugin;
    slots.replay.added = true;
  }
  if (await revoked()) return false;

  if (!slots.experiment.added) {
    const { experimentPlugin } = await import('@amplitude/plugin-experiment-browser');
    if (await revoked()) return false;
    const plugin = experimentPlugin();
    slots.experiment.instance = plugin;
    await amplitude.add(plugin).promise;
    slots.experiment.instance = plugin;
    slots.experiment.added = true;
  }
  return !(await revoked());
};

/**
 * Adds Guides & Surveys. Kept apart from addAmplitudeProducts because its
 * script is a 500 ms task on a throttled phone; the caller starts it after the
 * visitor's first taps. Same revoke handling as the products above.
 */
export const addAmplitudeEngagement = async (
  amplitude: typeof import('@amplitude/analytics-browser'),
  slots: AmplitudeProductSlots,
  isBlocked: () => boolean,
  revoked: () => Promise<boolean>,
  isCurrent: () => boolean,
): Promise<boolean> => {
  if (!slots.engagement.added) {
    const { plugin: engagementPlugin } = await import('@amplitude/engagement-browser');
    if (await revoked()) return false;
    const controller = new AbortController();
    slots.engagement.controller = controller;
    const plugin = engagementPlugin({
      // Keep the SDK in the consent-controlled local chunk instead of starting
      // uncancellable remote split-script downloads.
      options: { splitting: false },
      transport: { handleHttpRequest: consentGuardedFetch(isBlocked, controller) },
    });
    slots.engagement.instance = plugin;
    await amplitude.add(plugin).promise;
    // A revoke that landed while add() was pending has already cleared the slot.
    // This plugin must not be written back: remove it, so the next grant finds the
    // slot clean. The check and the writes below have no await between them, so a
    // revoke cannot slip in. The caller runs one setup at a time, so this removal
    // cannot hit a newer grant's plugin of the same name.
    if (!isCurrent()) {
      controller.abort();
      await removeAmplitudePlugins(amplitude, [plugin]);
      return false;
    }
    slots.engagement.instance = plugin;
    slots.engagement.added = true;
  }
  return !(await revoked());
};

/**
 * Revoke teardown: removes each added product plugin through the host client,
 * falling back to the plugin's own teardown if the removal raced its setup.
 */
export const removeAmplitudePlugins = (
  client: typeof import('@amplitude/analytics-browser') | null,
  plugins: (ManagedPlugin | null)[],
): Promise<void[]> =>
  Promise.all(
    plugins.map(async (plugin) => {
      if (!plugin) return;
      if (plugin.name && client) {
        try {
          await client.remove(plugin.name).promise;
          return;
        } catch {
          // Fall through to direct teardown if the host removal raced setup.
        }
      }
      await plugin.teardown?.().catch(() => undefined);
    }),
  );
