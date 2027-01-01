// Which sessions and pages must never reach an analytics tool (tracking plan:
// docs/ANALYTICS.md → "Admin sessions and QA paths").
//
// - Admin sessions. A localStorage marker is set when /api/auth/user reports
//   role "admin" (any sign-in path) or the owner password sign-in succeeds,
//   and cleared on every sign-out path and when a non-admin account signs in
//   on the device. It is read synchronously, so a signed-in admin's next load
//   is suppressed before Clerk or the auth check has answered.
// - Automated browsers. `navigator.webdriver === true` (WebDriver, CDP-driven
//   Chrome, agent-browser, chrome-devtools MCP, Playwright) is a synchronous
//   property, so the very first page view is already covered.
// - Non-production hosts. Only the canonical site host (baked at build from
//   PUBLIC_SITE_URL, vite.config.ts) sends to a vendor, so localhost and
//   *.replit.dev dev sessions never reach production analytics.
// - QA paths: `/qa-*`, the all-nines sentinel resource ids test runs use, and
//   the owner sign-in page `/sign-in?admin`.
//
// The shared sender (`track()` / the dispatcher) and every vendor SDK init
// check `isAnalyticsSuppressed()`. Replit's own page views come from the
// platform-injected Umami tracker, which skips every send while
// `localStorage['umami.disabled']` is set; `syncReplitPageviewOptOut` sets it
// while suppressed or while the visitor has declined analytics, and removes it
// again only if this module set it. This module is the only writer of the key.

const ADMIN_SESSION_KEY = 'analytics-admin-session';
const UMAMI_DISABLED_KEY = 'umami.disabled';
const UMAMI_SET_BY_APP_KEY = 'analytics-umami-disabled-by-app';
const CONSENT_KEY = 'analytics-consent';
const INTERNAL_TRAFFIC_KEY = 'analytics-internal';
const INTERNAL_TRAFFIC_PARAM = 'analytics_internal';

const SENTINEL_RESOURCE_PATH = /^\/resource\/9{8,}\/?$/;

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage unavailable: the in-page checks still read the same answer.
  }
};

export const isAdminAnalyticsSession = (): boolean => read(ADMIN_SESSION_KEY) === '1';

/**
 * The owner password session lives in an HttpOnly cookie scripts cannot see;
 * the server sets this script-readable twin (no secret) beside it.
 */
export const hasOwnerSessionHint = (): boolean =>
  typeof document !== 'undefined' && /(?:^|;\s*)av_admin_hint=1(?:;|$)/.test(document.cookie);

export const isSuppressedAnalyticsPath = (pathname: string, search = ''): boolean =>
  pathname.startsWith('/qa-') ||
  SENTINEL_RESOURCE_PATH.test(pathname) ||
  (/^\/sign-in(\/|$)/.test(pathname) && new URLSearchParams(search).has('admin'));

// Dev servers launch with the real public vendor keys (verify skill), so any
// host other than the production site must send nothing to a vendor.
const PRODUCTION_HOSTNAME = (() => {
  try {
    return new URL(import.meta.env.VITE_SITE_URL || 'https://awesome.video').hostname;
  } catch {
    return 'awesome.video';
  }
})();

export const isNonProductionHost = (hostname: string): boolean => hostname !== PRODUCTION_HOSTNAME;

export const isAutomatedBrowser = (): boolean =>
  typeof navigator !== 'undefined' && navigator.webdriver === true;

/**
 * Internal traffic is tagged, not dropped, so QA can still see its events
 * arrive. `?analytics_internal=1` stores the marker on this browser,
 * `?analytics_internal=0` clears it; a HeadlessChrome user agent always counts.
 * Runs at startup, while the page URL still carries the parameter.
 */
export const syncInternalTrafficFlag = (): void => {
  if (typeof window === 'undefined') return;
  const value = new URLSearchParams(window.location.search).get(INTERNAL_TRAFFIC_PARAM);
  if (value === '1') write(INTERNAL_TRAFFIC_KEY, '1');
  else if (value === '0') write(INTERNAL_TRAFFIC_KEY, null);
};

export const isInternalTraffic = (): boolean => {
  if (typeof navigator !== 'undefined' && navigator.userAgent.includes('HeadlessChrome')) return true;
  syncInternalTrafficFlag();
  return read(INTERNAL_TRAFFIC_KEY) === '1';
};

// Set when this tab's choice could not be saved: it stays refused until another
// tab's grant is proven newer (adoptSavedGrant).
let refusedInMemory = false;

/** The mirror cookie: written on every choice, shared by all tabs, so it names the latest one. */
const cookieChoice = (): string | null =>
  typeof document === 'undefined'
    ? null
    : /(?:^|;\s*)analytics-consent=(granted|denied)(?:;|$)/.exec(document.cookie)?.[1] ?? null;

export const saveConsentChoice = (value: 'granted' | 'denied'): void => {
  // A tiny, non-identifying mirror so the server-rendered Home shell paints the
  // same consent state before hydration; also written when storage fails,
  // and written first so another tab's storage event already finds it.
  if (typeof document !== 'undefined') {
    document.cookie = `${CONSENT_KEY}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }
  try {
    localStorage.setItem(CONSENT_KEY, value);
    refusedInMemory = false;
  } catch {
    // Fail closed: never turn on vendors without a persisted grant, and do not
    // leave an older grant behind for the next load to find.
    refusedInMemory = true;
    if (value === 'denied') write(CONSENT_KEY, null);
  }
};

/**
 * Another tab wrote a choice. Lift this tab's unsaved refusal only for a grant
 * that is also what storage and the latest-choice cookie say now; a queued,
 * older grant event fails one of the two.
 */
export const adoptSavedGrant = (newValue: string | null): void => {
  if (newValue === 'granted' && read(CONSENT_KEY) === 'granted' && cookieChoice() === 'granted') {
    refusedInMemory = false;
  }
};

/**
 * True once the visitor chose Decline: an unsaved refusal in this tab, a stored
 * one, or the cookie, which wins over a stored grant left by a failed save.
 * Kept here, not in analytics.ts, so the sync below needs no circular import.
 */
export const hasDeclinedAnalytics = (): boolean =>
  refusedInMemory || read(CONSENT_KEY) === 'denied' || cookieChoice() === 'denied';

export const isAnalyticsSuppressed = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    isNonProductionHost(window.location.hostname) ||
    isAutomatedBrowser() ||
    isAdminAnalyticsSession() ||
    isSuppressedAnalyticsPath(window.location.pathname, window.location.search)
  );
};

/**
 * Keeps the platform Umami tracker quiet while suppressed or declined. A value
 * the owner set by hand (no app flag beside it) is never changed or removed.
 */
export const syncReplitPageviewOptOut = () => {
  if (typeof window === 'undefined') return;
  const setByApp = read(UMAMI_SET_BY_APP_KEY) === '1';
  if (isAnalyticsSuppressed() || hasDeclinedAnalytics()) {
    if (read(UMAMI_DISABLED_KEY) === null) {
      // Marker first: a flag without its marker could never be removed again.
      write(UMAMI_SET_BY_APP_KEY, '1');
      write(UMAMI_DISABLED_KEY, '1');
    }
  } else if (setByApp) {
    write(UMAMI_DISABLED_KEY, null);
    write(UMAMI_SET_BY_APP_KEY, null);
  }
};

/**
 * Records whether this device is in an admin session. Returns true when the
 * value changed, so the caller can stop vendor SDKs that already started.
 */
export const setAdminAnalyticsSession = (isAdmin: boolean): boolean => {
  const changed = isAdminAnalyticsSession() !== isAdmin;
  if (changed) write(ADMIN_SESSION_KEY, isAdmin ? '1' : null);
  syncReplitPageviewOptOut();
  return changed;
};

const BENIGN_BROWSER_MESSAGE = /^ResizeObserver loop (completed with undelivered notifications|limit exceeded)/;

/**
 * Window `error` events that are not a fault in this site: browser-internal
 * ResizeObserver notices, errors from scripts served by another origin
 * (browser extensions, injected translate/ad tools, third-party tags) and the
 * opaque "Script error." the browser substitutes for those. Counting them made
 * the site-error series report visitors' extensions as site bugs.
 */
export const isForeignScriptError = (event: { message?: string; filename?: string }): boolean => {
  if (BENIGN_BROWSER_MESSAGE.test(event.message ?? '')) return true;
  if (!event.filename) return event.message === 'Script error.';
  try {
    return new URL(event.filename, window.location.href).origin !== window.location.origin;
  } catch {
    return true;
  }
};

/** A request the page itself cancelled (navigation, unmount) is not an API failure. */
export const isCancelledRequestError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';
