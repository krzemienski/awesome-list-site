import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import compression from "compression";
import { registerRoutes, runBackgroundInitialization } from "./routes";
import { enrichmentService } from "./ai/enrichmentService";
import { serveStatic } from "./vite";
import { handleSSR, prewarmSSRRenderer } from "./ssr";
import { errorHandler } from "./middleware/errorHandler";
import { runMigrations } from "./migrate";
import { initializeLinkHealthScheduler } from "./jobs/linkHealthScheduler";
import { initializeDigestScheduler } from "./jobs/digestScheduler";
import { initializeContactRetentionScheduler } from "./jobs/contactRetentionScheduler";
import { initializeBackupScheduler } from "./jobs/backupScheduler";
import { initializeTrafficFlush } from "./ops/trafficFlush";
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import {
  clientClass,
  documentTemplate,
  endpointGroup,
  recordDocumentRequest,
  recordEndpointLatency,
} from "./ops/operationalTelemetry";
import { markMigrationsNotRequired } from "./ops/bootState";
import { operationalRequestContext } from "./ops/requestContext";
import { requestHoldHandler } from "./ops/requestHold";
import { clerkMiddleware } from "@clerk/express";
import { parsePublishableKey, publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middleware/clerkProxyMiddleware";
import {
  clerkUserContext,
  hasAdminBypass,
  hasValidAuthReturnAuditKey,
} from "./clerkAuth";
import { API_ERROR_CACHE_CONTROL, HASHED_ASSET_CACHE_CONTROL, SESSION_CACHE_CONTROL, UNCACHED_CATALOG_CACHE_CONTROL } from "./http-cache-policy";
import { mountVersionRoute } from "./version-route";
import { asyncHandler } from "./middleware/asyncHandler";
import { createLogger, logHttpRequest } from "./lib/logger";
import { drainOnShutdown, installProcessHandlers } from "./ops/processHandlers";
import { publicApiCors } from "./middleware/publicApiCors";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const logger = createLogger("startup");
installProcessHandlers();

/**
 * A development publishable key names its Frontend API host. Allow only that
 * parsed, configured origin for local/dev-instance Clerk loading; production
 * uses the same-origin FAPI proxy/custom-domain path and needs no broad Clerk
 * tenant allowlist. The key itself is never emitted or logged.
 */
function configuredClerkDevelopmentOrigin(): string | null {
  const parsed = parsePublishableKey(process.env.VITE_CLERK_PUBLISHABLE_KEY);
  if (!parsed || parsed.instanceType !== "development") return null;
  try {
    const api = parsed.frontendApi;
    const url = new URL(api.includes("://") ? api : `https://${api}`);
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

const clerkDevelopmentOrigin = configuredClerkDevelopmentOrigin();
const clerkDevelopmentCspSource = clerkDevelopmentOrigin
  ? ` ${clerkDevelopmentOrigin}`
  : "";
// Clerk's SDK sends telemetry to clerk-telemetry.com only for development
// instances (@clerk/shared TelemetryCollector.isEnabled), so allow it in
// connect-src only when a development key is configured; production CSP is
// unchanged.
const clerkDevelopmentConnectSources = clerkDevelopmentOrigin
  ? `${clerkDevelopmentCspSource} https://clerk-telemetry.com`
  : "";

const buildContentSecurityPolicy = (nonce: string): string =>
  [
    "default-src 'self'",
    // BUG-014: nonce-based scripts — no 'unsafe-inline'.
    // July 2026 audit BUG-003: Replit's deployment platform injects
    // <script src="https://replit-cdn.com/feedback-widget/widget.global.js">
    // into the served HTML (it is NOT in our source, so we cannot nonce or
    // remove it) — allowlist the origin so the widget loads cleanly.
    // Task #232: cdn.mxpnl.com — mixpanel-browser is bundled from npm, but
    // the SDK can lazy-load auxiliary scripts from its CDN.
    // PostHog: posthog-js is bundled from npm but lazy-loads extra bundles
    // (session recorder, surveys, toolbar) from its assets CDN.
    // Aug 2026 prod sign-in outage: Clerk uses Cloudflare Turnstile for bot
    // protection on sign-up and OAuth-transfer sign-in flows. Its loader
    // (challenges.cloudflare.com/turnstile/v0/api.js) was blocked by this
    // CSP, so Clerk's FAPI rejected those flows with "Error loading
    // CAPTCHA" — allowlist it in script-src, connect-src, and frame-src
    // (per the Clerk skill's canonical directive list).
    // The platform also injects its Umami tracker (i.replit.com/script.js,
    // which beacons to i.replit.com/api/send) into uncompressed HTML.
    `script-src 'self' 'nonce-${nonce}' https://www.googletagmanager.com https://cdn.mxpnl.com https://us-assets.i.posthog.com https://cdn.amplitude.com https://replit.com https://replit-cdn.com https://i.replit.com https://challenges.cloudflare.com${clerkDevelopmentCspSource}`,
    // Run3 audit R3-18/R3-19: style-src dropped the nonce in favor of
    // 'unsafe-inline'. Browsers IGNORE 'unsafe-inline' whenever a nonce is
    // present in the same directive, so there is no "nonce + fallback"
    // option — and the platform-injected Replit feedback widget (plus other
    // third-party snippets we don't render) sets inline style="" attributes
    // that can never carry our nonce, producing a CSP violation on every
    // page load and an unstyled widget. Inline STYLE injection is a far
    // weaker vector than script injection; script-src keeps its strict
    // nonce policy.
    // Task #238 prod verification: PostHog's session recorder and
    // Amplitude's replay plugin spawn compression Web Workers from blob:
    // URLs. Without an explicit worker-src, workers fall back to
    // script-src (which rightly has no blob:) and every page load logs
    // "Creating a worker from 'blob:…' violates CSP" — replay then runs
    // on its slower non-worker fallback. blob: workers only execute code
    // the page itself constructed, so this does not weaken script-src.
    `worker-src 'self' blob:`,
    `style-src 'self' 'unsafe-inline'`,
    "font-src 'self'",
    // MERGE NOTE (July 10, 2026): BUG-014 proposed an img-src allowlist, but
    // ResourceCard renders arbitrary external metadata.ogImage URLs via <img>,
    // so a fixed allowlist would break resource preview images in production.
    // Keeping the blanket https: for img-src (it covers the allowlist hosts too).
    "img-src 'self' data: https:",
    // M1 audit fix: allow www.google.com in connect-src (prod console CSP report).
    // BUG-003: replit.com + replit-cdn.com so the platform feedback widget
    // can phone home without spawning new CSP violations once its script loads.
    // Task #232: api-js.mixpanel.com is mixpanel-browser's default ingest
    // host; api.mixpanel.com covers config fallbacks.
    // PostHog ingest + assets (feature flags, replay, surveys).
    // GA4 also posts to the bare analytics.google.com, which the wildcard does not match.
    `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://analytics.google.com https://www.googletagmanager.com https://www.google.com https://api-js.mixpanel.com https://api.mixpanel.com https://us.i.posthog.com https://us-assets.i.posthog.com https://*.amplitude.com https://replit.com https://replit-cdn.com https://i.replit.com https://challenges.cloudflare.com${clerkDevelopmentConnectSources}`,
    // Turnstile renders inside an iframe from challenges.cloudflare.com;
    // without an explicit frame-src it falls back to default-src 'self'
    // and the widget is blocked silently (Turnstile error 300030).
    `frame-src 'self' https://challenges.cloudflare.com${clerkDevelopmentCspSource}`,
    "frame-ancestors 'none'",
    // BUG-014: add the missing hardening directives.
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");

// Replit terminates TLS at the edge; trust the first proxy hop so req.protocol
// and secure-cookie handling are correct (previously set inside setupAuth).
app.set("trust proxy", 1);

// Must run before sessions, rate limits, and routes so any caught transient DB
// error can still be translated to the same bounded, redacted 503 response.
app.use(operationalRequestContext);
app.use(requestHoldHandler);

// Clerk Frontend API proxy (Task #307). Must be mounted before compression and
// body parsers — it streams raw bytes to Clerk's FAPI in production.
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

// Negative results never stick in a cache: every /api response with status
// >= 400 is no-store, whichever handler (route, limiter, 404/405 fallback,
// error handler) produced it. Patched at writeHead so it overrides a
// Cache-Control set earlier with setHeader/res.set AND one passed in the
// writeHead(status, headers) argument (object or flat [name, value, ...]
// array). The caller's headers are copied, never mutated: a shared constant
// reused for a 200 and a 404 must stay cacheable for the 200. See
// server/http-cache-policy.ts.
function withNoStoreCacheControl(headers: object): object {
  if (Array.isArray(headers)) {
    const copy = headers.slice();
    for (let i = 0; i + 1 < copy.length; i += 2) {
      if (String(copy[i]).toLowerCase() === "cache-control") copy[i + 1] = API_ERROR_CACHE_CONTROL;
    }
    return copy;
  }
  const copy: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(headers)) {
    copy[name] = name.toLowerCase() === "cache-control" ? API_ERROR_CACHE_CONTROL : value;
  }
  return copy;
}

app.use("/api", (_req, res, next) => {
  const writeHead = res.writeHead;
  res.writeHead = function (this: Response, status: number, ...rest: any[]) {
    if (status >= 400) {
      res.setHeader("Cache-Control", API_ERROR_CACHE_CONTROL);
      const at = rest.findIndex((arg) => arg !== null && typeof arg === "object");
      if (at !== -1) rest[at] = withNoStoreCacheControl(rest[at]);
    }
    return (writeHead as any).call(this, status, ...rest);
  } as typeof res.writeHead;
  next();
});

// BUG-020: don't advertise the Express server via the X-Powered-By header.
app.disable("x-powered-by");

// Browser clients of the developer API (Swagger "Try it out" etc.) are
// cross-origin; answer their CORS before auth and rate limits run.
app.use(publicApiCors);

// BUG-006 (run13): gzip/brotli-negotiated response compression. The
// awesome-list JSON is ~3 MB uncompressed; without this every page load pays
// the full transfer. Skip event-stream responses (compression buffering
// breaks SSE-style streaming if ever added). HTML documents are left
// uncompressed: Replit's edge injects its consent-free analytics tracker only
// into uncompressed HTML. JSON, JS and CSS (the bulk of the bytes) stay
// compressed here.
app.use(
  compression({
    filter: (req, res) => {
      const type = String(res.getHeader("Content-Type") || "");
      if (type.includes("text/event-stream")) return false;
      if (type.includes("text/html")) return false;
      return compression.filter(req, res);
    },
  }),
);

// BUG-019 / BUG-014: baseline security headers. The always-on set is safe in
// every environment; the stricter frame/CSP policy is production-only so it
// never interferes with the Replit dev iframe / Vite HMR.
//
// BUG-014: the CSP no longer relies on 'unsafe-inline'. A fresh per-request
// nonce is minted here and exposed on res.locals.cspNonce. The og-middleware
// stamps that nonce onto every inline <script>/<style> it flushes (both the
// static client/index.html boot scripts and the SSR shell <style>), so inline
// code executes under 'nonce-<value>' instead of the blanket 'unsafe-inline'.
app.use((_req, res, next) => {
  const nonce = crypto.randomBytes(16).toString("base64");
  res.locals.cspNonce = nonce;
  res.setHeader("X-Content-Type-Options", "nosniff");
  // strict-origin: same-origin subresources must not carry the page's path or
  // query in their Referer (the edge WAF 403s a Referer containing <script>).
  res.setHeader("Referrer-Policy", "strict-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  // Audit 2 BUG-054: cross-origin isolation headers, always-on (both are
  // no-ops inside the Replit dev preview iframe — COOP only applies to
  // top-level documents, and same-origin subresource loads satisfy CORP).
  // COOP uses same-origin-allow-popups rather than the stricter same-origin:
  // the app itself never relies on window.opener (OIDC login is a full-page
  // redirect, ResourceCard opens links with noopener), but production HTML
  // gets the platform-injected Replit feedback widget (see the CSP notes
  // below) whose popup behavior cannot be regression-tested from the
  // workspace. allow-popups still blocks the attack that matters here: a
  // cross-origin page keeping a scriptable handle on awesome.video after
  // opening it. CORP same-origin stops cross-site hotlinking of our
  // responses; the OG images are deliberately re-opened to cross-origin
  // consumers in server/routes.ts. COEP is deliberately NOT set — it would
  // demand CORP/CORS opt-ins from every external ogImage host ResourceCard
  // embeds, breaking resource preview images.
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  // BUG-014: per-request CSP nonce, applied to script-src and style-src. Always
  // generated (even in dev) so downstream middleware can read it unconditionally;
  // the CSP header itself stays production-only per the BUG-019 rationale above.
  if (process.env.NODE_ENV === "production") {
    res.setHeader("X-Frame-Options", "DENY");
    // Run16 BUG-094 set an app-level HSTS header, but Replit's edge already
    // sends its own Strict-Transport-Security — the two copies arrived as
    // duplicate headers with conflicting directives (Run17 BUG-051). The edge
    // owns TLS termination, so it owns HSTS; the app copy is dropped.
    res.setHeader(
      "Content-Security-Policy",
      buildContentSecurityPolicy(nonce),
    );
  }
  next();
});

// R4-061: URLs with an explicit default port ("https://awesome.video:443/...")
// serve the same document as the canonical host, creating a duplicate-host
// variant whose on-page canonical disagrees with the address bar. 301 GET/HEAD
// requests to the portless host. Only the DEFAULT port for the scheme is
// stripped — a genuinely nonstandard port (e.g. dev :5000) never matches.
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const host = req.headers.host || "";
  let apexHost = "awesome.video";
  try {
    apexHost = new URL(process.env.PUBLIC_SITE_URL || "https://awesome.video")
      .host;
  } catch {
    // malformed PUBLIC_SITE_URL — keep the default apex
  }
  if (host === `www.${apexHost}`) {
    return res.redirect(301, `https://${apexHost}${req.originalUrl}`);
  }
  next();
});

// July 2026 audit BUG-003 (run8): the SPA HTML document carries a per-request
// CSP nonce, but static sendFile stamps a template-based ETag that never
// changes. A browser revalidation then gets 304 → it keeps the CACHED body
// (old nonce) while adopting the fresh CSP header (new nonce), so every
// inline script is blocked ("Executing inline script violates ...", 4× on
// /admin). Nonce'd HTML must never be served via 304: drop the conditional
// request headers for document navigations so sendFile always answers 200
// with a body whose stamped nonce matches its own CSP header. API routes and
// hashed /assets/* (extension'd paths) keep normal conditional caching.
app.use((req, _res, next) => {
  if (
    (req.method === "GET" || req.method === "HEAD") &&
    !req.path.startsWith("/api") &&
    (!path.extname(req.path) || req.path.endsWith(".html"))
  ) {
    delete req.headers["if-none-match"];
    delete req.headers["if-modified-since"];
  }
  next();
});

app.use((_req, res, next) => {
  const nonce = String(res.locals.cspNonce || "");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("X-Frame-Options", "DENY");
    // Run16 BUG-094 set an app-level HSTS header, but Replit's edge already
    // sends its own Strict-Transport-Security — the two copies arrived as
    // duplicate headers with conflicting directives (Run17 BUG-051). The edge
    // owns TLS termination, so it owns HSTS; the app copy is dropped.
    res.setHeader(
      "Content-Security-Policy",
      buildContentSecurityPolicy(nonce),
    );
  }
  next();
});

// R4-061: URLs with an explicit default port ("https://awesome.video:443/...")
// serve the same document as the canonical host, creating a duplicate-host
// variant whose on-page canonical disagrees with the address bar. 301 GET/HEAD
// requests to the portless host. Only the DEFAULT port for the scheme is
// stripped — a genuinely nonstandard port (e.g. dev :5000) never matches.
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const host = req.headers.host || "";
  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol;
  const isDefaultPort =
    (proto === "https" && host.endsWith(":443")) ||
    (proto === "http" && host.endsWith(":80"));
  if (isDefaultPort) {
    const bareHost = host.replace(/:(443|80)$/, "");
    return res.redirect(301, `${proto}://${bareHost}${req.originalUrl}`);
  }
  next();
});

// Run23 NB-047: the iOS/tvOS sub-subcategory slug was minted as "iostvos"
// while all metadata (display-name maps, client hierarchy) references
// "ios-tvos" — the referenced URL 404'd. The slug row is renamed to
// "ios-tvos" via the data-fix pass; this 301 keeps the old URL (and any
// external links to it) alive. Query strings are preserved.
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const m = req.path.match(/^\/(sub-subcategory|subsubcategory)\/iostvos\/?$/);
  if (m) {
    const qs = req.originalUrl.includes("?")
      ? req.originalUrl.slice(req.originalUrl.indexOf("?"))
      : "";
    return res.redirect(301, `/sub-subcategory/ios-tvos${qs}`);
  }
  next();
});

// BUG-v3-L02 (run12): unsupported/WebDAV-style HTTP methods (PROPFIND, TRACE,
// etc.) previously fell through to the SPA catch-all and answered 200 + HTML.
// Answer 405 with an Allow header instead — no route in the app serves them.
const SUPPORTED_METHODS = new Set([
  "GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS",
]);
app.use((req, res, next) => {
  if (!SUPPORTED_METHODS.has(req.method)) {
    return res
      .status(405)
      .set("Allow", "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS")
      .json({ message: "Method not allowed" });
  }
  next();
});

// Run17 BUG-054 + Audit 2 BUG-048: CSRF hardening for cookie-authed mutations.
// Sensitive auth/admin mutations REQUIRE a valid Origin. Other mutations keep
// supporting server-to-server clients without an Origin, but reject any
// explicitly cross-site Origin/Sec-Fetch-Site value.
// `Origin: null` (sandboxed iframes, cross-origin redirect chains) is also
// rejected — it is a known CSRF vector and never legitimate for this app.
// Defense-in-depth alongside SameSite=Lax session cookies.
app.use((req, res, next) => {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }
  // RFC 8058 one-click unsubscribe is POSTed by mail clients from their own
  // origin. The 256-bit token in the path is the only credential (no session
  // is read), so there is nothing for a forged cross-site request to borrow.
  if (/^\/unsubscribe\/digest\/[^/]+$/.test(req.path)) return next();
  const fetchSite = req.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") {
    return res.status(403).json({ message: "Cross-origin request rejected" });
  }
  const origin = req.headers.origin;
  // Clerk's session cookie is `__session` (with optional per-instance
  // suffixes like `__session_abc123`), replacing the old connect.sid. The
  // owner password cookie (av_admin_session) carries admin rights too.
  const hasSessionCookie = /(?:^|;\s*)(?:__session[^=;]*|av_admin_session)=/.test(
    req.headers.cookie ?? "",
  );
  const requiresOrigin =
    /^\/api\/(?:auth|admin)(?:\/|$)/.test(req.path) || hasSessionCookie;
  if (!origin) {
    return requiresOrigin
      ? res.status(403).json({ message: "A same-origin request is required" })
      : next();
  }
  // Compare complete origins (scheme + host + effective port), not just hosts:
  // http://example.com must never be accepted for an https://example.com
  // request. URL.origin normalizes only the default port for its own scheme,
  // so https://example.com:443 equals https://example.com while :8443 does not.
  const normalizeOrigin = (value: string): string => {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Unsupported origin scheme");
    }
    return parsed.origin;
  };
  try {
    const requestProtocol =
      req.headers["x-forwarded-proto"]
        ?.toString()
        .split(",")[0]
        .trim()
        .toLowerCase() || req.protocol;
    const requestHost = req.get("host");
    if (!requestHost) throw new Error("Missing request host");
    const suppliedOrigin = normalizeOrigin(origin);
    const requestOrigin = normalizeOrigin(`${requestProtocol}://${requestHost}`);
    if (suppliedOrigin === requestOrigin) return next();
    // Fallback allowlist: PUBLIC_SITE_URL is the server's canonical site var
    // (same one og-middleware uses; defaults to https://awesome.video).
    const siteUrl = process.env.PUBLIC_SITE_URL || "https://awesome.video";
    if (suppliedOrigin === normalizeOrigin(siteUrl)) return next();
  } catch {
    // fall through to rejection (malformed Origin)
  }
  return res.status(403).json({ message: "Cross-origin request rejected" });
});

// One explicit transport ceiling applies before every API contract guard.
// Structural/depth/string limits are enforced by the contract layer after
// parsing; body-parser rejects raw oversized JSON/form payloads at 413.
export const REQUEST_BODY_LIMIT = "256kb";
app.use(express.json({ limit: REQUEST_BODY_LIMIT }));
app.use(express.urlencoded({ extended: false, limit: REQUEST_BODY_LIMIT }));

// Public release correlation endpoint, mounted ahead of Clerk.
mountVersionRoute(app);

// Clerk session verification (Task #307). Resolve the publishable key from the
// incoming request host so the same server can serve multiple Clerk custom
// domains; getClerkProxyHost is shared with clerkProxyMiddleware so both
// halves of the auth setup agree on which hostname is canonical.
const clerkSessionMiddleware = clerkMiddleware((req) => ({
  publishableKey: publishableKeyFromHost(
    getClerkProxyHost(req) ?? "",
    process.env.CLERK_PUBLISHABLE_KEY,
  ),
}));
// Server-side auth is only ever read on /api routes (req.dbUser via
// clerkUserContext + requireAuth). Document/SPA navigations must NOT pass
// through clerkMiddleware: on dev instances it 307-redirects anonymous HTML
// requests to Clerk's cross-origin dev-browser handshake
// (__clerk_hs_reason=dev-browser-missing) BEFORE index.html — and its
// pre-boot param scrubber — can run. Headless audit browsers then get stuck
// on clerk.accounts.dev (Cloudflare 403s the handshake), which broke the
// url-params-audit scrub checks (Task #313). The Clerk client SDK obtains
// its own dev-browser JWT, so the server-side handshake is unnecessary for
// this SPA. `/api/__clerk` (FAPI proxy) is already mounted earlier and never
// reaches this middleware stack's Clerk verification.
//
// Exception: the protected PAGE routes below (server-side guard further down
// redirects them to /sign-in when req.dbUser is absent) still need Clerk to
// run on their document requests, or signed-in users hard-loading /profile
// would always bounce to /sign-in. Anonymous dev loads of THESE paths still
// take Clerk's handshake redirect — acceptable: they'd be redirected to
// /sign-in anyway, and audit scripts reach them with the audit-key bypass.
// Every client route that renders only inside AuthGuard/AdminGuard (no
// signed-out state of its own) belongs here, so anonymous loads get the same
// 302 instead of an SSR 200 shell that only redirects after hydration.
// /bookmarks and /submit are deliberately absent: both render for guests.
export const PROTECTED_PAGE_PATTERNS = [
  /^\/admin(\/|$)/,
  /^\/profile(\/|$)/,
  /^\/onboarding\/?$/,
  /^\/contributions\/?$/,
  /^\/notifications\/?$/,
];
const needsClerkAuth = (req: express.Request) =>
  req.path.startsWith("/api") ||
  PROTECTED_PAGE_PATTERNS.some((pattern) => pattern.test(req.path));
const isProtectedPage = (req: express.Request) =>
  PROTECTED_PAGE_PATTERNS.some((pattern) => pattern.test(req.path));
app.use((req, res, next) => {
  if (!needsClerkAuth(req)) return next();
  // The auth-return audit must remain anonymous so the protected-page guard
  // emits its real /sign-in redirect, but it also must not be diverted into
  // Clerk's cross-origin development handshake. This bypass applies only to
  // protected document routes; API requests still require a real session.
  if (isProtectedPage(req) && hasValidAuthReturnAuditKey(req)) return next();
  // Requests carrying a valid X-Admin-Audit-Key (pre-publish audit scripts)
  // skip Clerk verification entirely — clerkUserContext resolves the admin
  // row for them instead. Without this, clerkMiddleware 307-redirects
  // non-browser HTML requests to Clerk's dev-browser handshake, which breaks
  // fetch-based validation probes. Fail-closed: hasValidAuditKey is false
  // unless ADMIN_PASSWORD is set (>= 8 chars) and matches in constant time.
  // The owner password cookie (POST /api/auth/admin-login) is the browser
  // equivalent and skips Clerk the same way.
  if (hasAdminBypass(req)) return next();
  return clerkSessionMiddleware(req, res, next);
});
// Attach req.dbUser for signed-in visitors (JIT-provisions first-time Clerk
// users) — the Clerk-era replacement for Passport's deserializeUser. Gated to
// /api like clerkMiddleware above: getAuth() throws on requests the Clerk
// middleware never saw.
app.use((req, res, next) => {
  if (!needsClerkAuth(req)) return next();
  if (isProtectedPage(req) && hasValidAuthReturnAuditKey(req)) return next();
  return clerkUserContext(req, res, next);
});
// Session responses default to private, no-store; a handler that sets its own
// Cache-Control later overrides this. See server/http-cache-policy.ts.
app.use("/api", (req, res, next) => {
  if (req.dbUser) res.set("Cache-Control", SESSION_CACHE_CONTROL);
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      const group = endpointGroup(path);
      recordEndpointLatency(req.method, group, res.statusCode, duration);
      // One line per API request: method, scrubbed path (opaque tokens and
      // emails replaced, never the query string), status and duration.
      logHttpRequest({
        id: res.locals.requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: duration,
        group,
        databaseUnavailable: res.statusCode === 503 && res.locals.databaseUnavailable === true,
        // Who did it, for mutating calls (admin actions included): the
        // pseudonymous account id only.
        // The anonymous consent counter is logged without identity, so a signed-in
        // visitor's choice is never tied to their account.
        userId: req.method !== "GET" && req.method !== "HEAD" && path !== "/api/telemetry/consent" ? (req as { dbUser?: { id?: string } }).dbUser?.id : undefined,
      });
    } else if (!path.startsWith("/assets/") && !path.startsWith("/@")) {
      // B15: count page documents by template and client class (counts only).
      // Static files (anything with an extension) are not page views.
      if ((req.method === "GET" || req.method === "HEAD") && !/\.[a-z0-9]+$/i.test(path)) {
        recordDocumentRequest(documentTemplate(path), clientClass(req.get("user-agent"), req.get("x-audit-run")), res.statusCode);
      }
      // Page documents are logged only when they fail (404 / 5xx) or were shed
      // (a shed browser navigation is answered 200), so missing pages and
      // saturation are visible in the logs without logging every page view.
      if (res.statusCode >= 400 || res.locals.shed === true) {
        logHttpRequest({
          id: res.locals.requestId,
          method: req.method,
          path,
          status: res.statusCode,
          durationMs: duration,
          databaseUnavailable: res.statusCode === 503 && res.locals.databaseUnavailable === true,
          shed: res.locals.shed === true,
          clientClass: clientClass(req.get("user-agent"), req.get("x-audit-run")),
          shedReason: res.locals.shedReason as string | undefined,
        });
      }
    }
  });

  next();
});

void (async () => {
  const isProduction = process.env.NODE_ENV === 'production';

  // Run migrations before starting server in production
  if (isProduction) {
    try {
      await runMigrations();
    } catch (error) {
      logger.error('Migrations failed; the server cannot start', error);
      process.exit(1);
    }
  } else {
    markMigrationsNotRequired();
  }

  const server = await registerRoutes(app);

  // Audit 2 BUG-045: server-side guard for protected pages, BEFORE Vite/static
  // serves the SPA shell. Cookie-name presence is not authentication: Clerk's
  // middleware has already verified the session cryptographically, so empty,
  // expired, and tampered __session cookies all resolve to no dbUser here.
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    // Patterns hoisted to PROTECTED_PAGE_PATTERNS (above): needsClerkAuth
    // must keep Clerk running on these documents or req.dbUser is never set.
    if (
      PROTECTED_PAGE_PATTERNS.some((pattern) => pattern.test(req.path)) &&
      !req.dbUser
    ) {
      return res.redirect(
        302,
        `/sign-in?redirect_url=${encodeURIComponent(req.originalUrl)}`,
      );
    }
    return next();
  });

  // Centralized error handling middleware
  app.use(errorHandler);

  // BUG-026 (audit 2): non-GET/HEAD requests to page routes (/, /privacy,
  // /submit …) used to fall through to the SPA catch-all and return 200 with
  // the HTML shell — silently "accepting" writes (the no-JS submit trap,
  // BUG-008) and answering OPTIONS 204 as if writes were negotiable. Page
  // routes serve documents only: anything but GET/HEAD is an explicit 405
  // with an Allow header. Mounted AFTER registerRoutes, so every real
  // handler (API, auth callbacks, any method) already had its chance — this
  // only catches methods nothing claimed; /api is skipped anyway so unknown
  // API paths keep their JSON 404s instead of turning into 405s.
  app.use((req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD") return next();
    if (req.path.startsWith("/api")) return next();
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({
      message: "Method Not Allowed. This route only serves GET and HEAD requests.",
    });
  });

  // Per-route Open Graph / Twitter / SEO metadata injection.
  // Must run AFTER registerRoutes (so /api/* and /og-image.png are handled by
  // their real handlers, not intercepted) but BEFORE vite/static so the HTML
  // response is rewritten with route-specific tags for crawlers that don't
  // execute JavaScript (Twitter, Facebook, Slack, iMessage, LinkedIn, etc.).
  const { ogInjectionMiddleware, isEntityRoutePath } = await import("./og-middleware");
  app.use(asyncHandler(ogInjectionMiddleware()));

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    // Development-only import keeps Vite and its plugins out of the production
    // runtime dependency graph.
    const { setupVite } = await import("./vite-dev");
    await setupVite(app, server);
  } else {
    // In production, add SSR handler before serving static files
    app.use(asyncHandler(handleSSR));
    // Run16 BUG-016: Vite emits content-hashed filenames under /assets, so
    // they are safe to cache for a year as immutable. serveStatic
    // (server/vite.ts, unmodifiable) mounts express.static with the default
    // maxAge=0 — and send() overwrites any pre-set Cache-Control — so a
    // dedicated static handler for /assets must run FIRST.
    //
    // Task #327: the policy is pinned EXPLICITLY via setHeaders (send emits
    // its own header first, then the 'headers' hook overrides) instead of
    // trusting send's option-derived string. Prod diagnosis (Aug 19, 2026):
    // the "private, max-age=31536000, immutable" seen at the edge is NOT app
    // config — Replit's Google-Frontend edge injects a GAESA session-affinity
    // cookie on each cookie-less first response and downgrades that one
    // response to `private` (Set-Cookie rule); cookie-carrying requests get
    // this origin header verbatim. See server/http-cache-policy.ts.
    app.use(
      "/assets",
      express.static(path.resolve(import.meta.dirname, "public", "assets"), {
        immutable: true,
        maxAge: "1y",
        setHeaders: (res) => {
          res.setHeader("Cache-Control", HASHED_ASSET_CACHE_CONTROL);
        },
      }),
    );
    // C19 H3-06: self-hosted webfonts. The woff2 filenames carry a content
    // hash, so they cache like /assets; fonts.css and OFL.txt are not hashed
    // and keep revalidating so a changed @font-face set reaches visitors.
    app.use(
      "/fonts",
      express.static(path.resolve(import.meta.dirname, "public", "fonts"), {
        setHeaders: (res, filePath) => {
          res.setHeader(
            "Cache-Control",
            filePath.endsWith(".woff2") ? HASHED_ASSET_CACHE_CONTROL : UNCACHED_CATALOG_CACHE_CONTROL,
          );
        },
      }),
    );
    // NB-009 (run18): unknown FILE-LIKE paths (/.env, /backup.zip, dead hashed
    // /assets/*.js) used to fall through to the SPA fallback and answer 200 +
    // index.html (soft-404 that masks dead assets and "confirms" sensitive
    // filenames). If the last path segment contains a dot and no real file
    // exists under the static root, answer 404 before serveStatic's fallback.
    // Extension-less SPA routes are untouched, and so are id/slug routes whose
    // segment merely contains a dot (/journey/1.5): og-middleware marks those
    // 404 and the SPA renders its not-found page. Dev is exempt on purpose: the
    // Vite dev pipeline serves dotted module paths (/src/App.tsx, /@vite/…).
    const staticRoot = path.resolve(import.meta.dirname, "public");
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      const lastSegment = req.path.split("/").pop() ?? "";
      if (!lastSegment.includes(".") || isEntityRoutePath(req.path)) return next();
      try {
        const decoded = decodeURIComponent(req.path);
        const candidate = path.resolve(staticRoot, "." + decoded);
        // Path-traversal guard: the resolved file must stay inside the root.
        if (candidate.startsWith(staticRoot + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return next();
        }
      } catch {
        // malformed encoding → treat as not found
      }
      return res.status(404).set("Cache-Control", "no-store").type("text/plain").send("Not Found");
    });
    serveStatic(app);

    // The first anonymous Home document imports the compiled React SSR entry
    // through handleSSR. Prewarm that module before listening when available.
    // This imports code only: request-local Home data and all catalog/database
    // work remain inside the request path, and auth boundaries are unchanged.
    // If the artifact is temporarily unavailable, keep listening so handleSSR
    // can retain its existing SPA fallback and retry on a later request.
    try {
      await prewarmSSRRenderer();
    } catch (error) {
      logger.warn(
        "Home SSR renderer prewarm failed; continuing with the SPA fallback",
        error,
      );
    }
  }

  // Use PORT environment variable in production (Replit autoscale), fallback to 5000 in development
  // Production deployments set PORT automatically for health checks
  const port = process.env.PORT ? parseInt(process.env.PORT) : 5000;

  const platform = process.platform;
  const listenOptions: any = {
    port,
    host: "0.0.0.0",
  };

  // reusePort only supported on Linux
  if (platform === 'linux') {
    listenOptions.reusePort = true;
  }

  // Google's load balancer keeps idle connections for 600 s; Node closes them
  // after 5 s by default, and a request sent at that moment fails with the
  // host's own "Server Error" page. The server must be the last to hang up.
  server.keepAliveTimeout = 620_000;

  server.listen(listenOptions, () => {
    logger.info(`Serving on port ${port}`, { mode: isProduction ? 'production' : 'development' });
    drainOnShutdown(server);
    // A second deployment sharing the production database sets
    // DISABLE_BACKGROUND_JOBS=1 so only the primary runs the schedulers, the
    // startup watchdog and the takeover of interrupted enrichment runs.
    if (process.env.DISABLE_BACKGROUND_JOBS === '1') {
      logger.info('Background jobs disabled (DISABLE_BACKGROUND_JOBS=1)');
      return;
    }

    // Run background initialization AFTER server is listening
    // This ensures fast startup for production deployments
    runBackgroundInitialization().catch((error) => {
      logger.error('Background initialization failed (non-fatal)', error);
    });

    enrichmentService.startTakeovers();

    // Initialize link health monitoring cron job
    initializeLinkHealthScheduler();
    initializeDigestScheduler();
    initializeContactRetentionScheduler();
    initializeBackupScheduler();
    initializeTrafficFlush();
  }).on('error', (err) => {
    logger.error(`Server failed to start on port ${port}`, err);
    process.exit(1);
  });
})();
