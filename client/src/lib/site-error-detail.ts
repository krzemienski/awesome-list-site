import type { FailedRead } from './failed-read';
// The `detail` of a site_error event (docs/ANALYTICS.md). This module is
// imported only by analytics-dispatch.ts, so it loads with the first event and
// never ships in the entry bundle. It is built only from
// allowlisted parts — a known error name, the file, line and column of the first
// frame in this site's own bundle, a failed chunk's file name, or an API route
// template with its HTTP status — so it can never carry copied text, URLs,
// query values or ids. Anything outside the allowlist becomes "unrecognized".

const MAX_DETAIL_LENGTH = 200;
export const UNRECOGNIZED_DETAIL = 'unrecognized';

const KNOWN_ERROR_NAMES = new Set([
  'Error',
  'TypeError',
  'ReferenceError',
  'RangeError',
  'SyntaxError',
  'URIError',
  'EvalError',
  'AggregateError',
  'AbortError',
  'NotFoundError',
  'SecurityError',
  'NetworkError',
  'QuotaExceededError',
  'InvalidStateError',
  'HierarchyRequestError',
  'NotAllowedError',
  'ChunkLoadError',
]);

// Vite's content-hashed bundle files ("index-B3x9_kQa.js", "Home-C1d2e3f4.css").
const HASHED_ASSET = /^[A-Za-z0-9_.-]{1,60}-[A-Za-z0-9_-]{8}\.(?:m?js|css)$/;

// Static path words of the API routes the client calls. Any other segment is a
// value (an id, slug, tag or typed text) and is replaced by a placeholder.
const API_PATH_WORDS = new Set(
  (
    'admin admin-login ai api-keys apply approve audit-logs auth awesome-list nav bookmarks brief ' +
    'broken-links bulk bulk-delete categories check-email check-links check-url collections config ' +
    'consent contact contact-submissions continue-learning contributions counts database-backups ' +
    'dead-link deletion-request digests discoveries edits enrichment events export export-csv ' +
    'export-json export-opml favorites featured feedback github health history home ignore ' +
    'import-github interactions items jobs journeys kind kinds link-health link-report link-reports ' +
    'listing notification-preferences notifications operations pending-resources picker platforms ' +
    'preferences preview profile progress public publish read read-all recent recommendations reject ' +
    'related remediation reorder researcher resource-edits resources role search seed-database start ' +
    'state stats status steps sub-subcategories subcategories sync-history sync-status tags telemetry ' +
    'user users validate validation-status withdraw your-entities'
  ).split(' '),
);

const clamp = (detail: string) => detail.slice(0, MAX_DETAIL_LENGTH);

const sameOriginUrl = (raw: string): URL | null => {
  try {
    const url = new URL(raw, window.location.origin);
    return url.origin === window.location.origin ? url : null;
  } catch {
    return null;
  }
};

/** The file name of one of this site's hashed bundle files, or null. */
const bundleFileName = (raw: string): string | null => {
  const url = sameOriginUrl(raw);
  if (!url?.pathname.startsWith('/assets/')) return null;
  const name = url.pathname.slice('/assets/'.length);
  return HASHED_ASSET.test(name) ? name : null;
};

const errorName = (error: unknown): string => {
  const name = error instanceof Error || error instanceof DOMException ? error.name : '';
  return KNOWN_ERROR_NAMES.has(name) ? name : UNRECOGNIZED_DETAIL;
};

// "at fn (https://site/assets/index-AbCdEf12.js:3:4512)" (V8) or
// "fn@https://site/assets/index-AbCdEf12.js:3:4512" (Firefox, Safari).
const FRAME_LOCATION = /(https?:\/\/[^\s()@]+?):(\d+):(\d+)/g;

// V8 stacks open with "Name: message" (message text can hold a URL), then
// "    at ..." frame lines; Firefox and Safari stacks are frame lines only.
const frameLines = (stack: string): string => {
  const lines = stack.slice(0, 4000).split('\n');
  const v8Frames = lines.filter((line) => /^\s+at\s/.test(line));
  return (v8Frames.length > 0 ? v8Frames : lines).join('\n');
};

const firstBundleFrame = (stack: unknown): string | null => {
  if (typeof stack !== 'string') return null;
  for (const match of frameLines(stack).matchAll(FRAME_LOCATION)) {
    const file = bundleFileName(match[1]);
    if (file) return `${file}:${match[2]}:${match[3]}`;
  }
  return null;
};

// Says that a failure came from outside this site's code, without naming the
// extension or the script: an extension that broke on every request once looked
// like thousands of unexplained errors here.
const outsideSource = (stack: unknown): string | null => {
  if (typeof stack !== 'string') return null;
  const frames = frameLines(stack);
  if (/\b(?:chrome|moz|safari-web)-extension:\/\//.test(frames)) return 'browser extension';
  const origins = Array.from(frames.matchAll(FRAME_LOCATION), (match) => new URL(match[1]).origin);
  return origins.length > 0 && !origins.includes(window.location.origin) ? 'third-party script' : null;
};

/**
 * "TypeError at index-AbCdEf12.js:3:4512" for an error thrown in this site's
 * code. The bundle is minified, so a line alone covers a large part of it; the
 * column makes the place traceable to source. `location` is the ErrorEvent's own
 * position, used when the error object carries no usable stack (some browsers,
 * or a thrown non-Error value).
 */
function errorDetail(error: unknown, location?: { filename?: string; lineno?: number; colno?: number }): string {
  const name = errorName(error);
  const frame =
    firstBundleFrame((error as { stack?: unknown } | null)?.stack) ??
    (location?.filename && Number.isInteger(location.lineno)
      ? (() => {
          const file = bundleFileName(location.filename);
          return file ? `${file}:${location.lineno}${Number.isInteger(location.colno) ? `:${location.colno}` : ''}` : null;
        })()
      : null);
  if (frame) return clamp(`${name} at ${frame}`);
  const outside = outsideSource((error as { stack?: unknown } | null)?.stack);
  return clamp(outside ? `${name} in ${outside}` : name);
}

/** "chunk Category-AbCdEf12.js": the hashed file a lazy import failed to load. */
function chunkDetail(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  for (const match of message.slice(0, 2000).matchAll(/https?:\/\/[^\s'"]+|\/assets\/[^\s'"]+/g)) {
    const file = bundleFileName(match[0]);
    if (file) return clamp(`chunk ${file}`);
  }
  return `chunk ${UNRECOGNIZED_DETAIL}`;
}

/**
 * "/api/resources/:id/related 503" — the route template and HTTP status of a
 * failed API read; "network" when no response arrived.
 */
function apiDetail(rawUrl: string, status?: number): string {
  const url = sameOriginUrl(rawUrl);
  const segments = url ? url.pathname.split('/').filter(Boolean) : [];
  if (segments[0] !== 'api') return UNRECOGNIZED_DETAIL;
  const template = segments
    .slice(1)
    .map((segment) => (/^\d+$/.test(segment) ? ':id' : API_PATH_WORDS.has(segment) ? segment : ':param'))
    .join('/');
  const code = status !== undefined && Number.isInteger(status) && status >= 100 && status <= 599 ? status : 'network';
  return clamp(`/api/${template} ${code}`);
}

/** What a site_error call site knows; turned into `detail` only in the dispatch chunk. */
export type DetailSource =
  | { kind: 'error'; error: unknown; filename?: string; lineno?: number; colno?: number }
  | { kind: 'chunk'; error: unknown }
  | { kind: 'api'; url: string; status?: number }
  | { kind: 'page'; error: unknown; status?: number; network: boolean };

/** A `read` is resolved to `api`, or dropped, before the detail is built. */
export type SiteErrorSource = DetailSource | ({ kind: 'read' } & FailedRead);

// Reading an error can itself throw (a revoked Proxy, a throwing `stack` or
// `name` getter), and this runs inside the app's crash handlers: never let it.
export function siteErrorDetail(source: DetailSource): string {
  try {
    switch (source.kind) {
      case 'error':
        return errorDetail(source.error, { filename: source.filename, lineno: source.lineno, colno: source.colno });
      case 'chunk':
        return chunkDetail(source.error);
      case 'api':
        return apiDetail(source.url, source.status);
      case 'page':
        return source.status !== undefined ? `api ${source.status}` : source.network ? 'network' : errorDetail(source.error);
    }
  } catch {
    return UNRECOGNIZED_DETAIL;
  }
}
