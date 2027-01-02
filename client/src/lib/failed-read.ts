import { isCancelledRequestError } from "./analytics-suppression";

/** A query that failed for good, as `QueryCache.onError` saw it. */
export interface FailedRead {
  error: unknown;
  queryKey: readonly unknown[];
  meta?: Record<string, unknown>;
}

/** The API path a query key stands for: `['/api/resources', '7', 'related']` reads `/api/resources/7/related`. */
function readPath([first, ...rest]: readonly unknown[]): string {
  let path = first === "awesome-list-nav" ? "/api/awesome-list/nav" : String(first).split(/[?#]/)[0];
  // Only ids and "related" are route parts; other key entries can be typed text.
  for (const part of rest) {
    if (!/^(\d+|related)$/.test(String(part))) break;
    path += `/${String(part)}`;
  }
  return path;
}

/**
 * What to report for a failed read, or null when it is no fault of the site: a
 * 401, 404 or 410, a cancelled or offline read. Listing reads (their keys are
 * not API paths, and `meta.errorPage` marks the filtered one, unless the API
 * refused a filter with 400) show ErrorPage, which reports `page_load_failed`.
 */
export function failedRead({ error, queryKey, meta }: FailedRead) {
  const url = readPath(queryKey);
  const status = (error as { status?: number }).status;
  if (
    !url.startsWith("/api/") || status === 401 || status === 404 || status === 410 ||
    (meta?.errorPage && status !== 400) ||
    isCancelledRequestError(error) || navigator.onLine === false
  ) return null;
  return { url, status, message: `${url}: ${error instanceof Error ? error.message : "Unknown error"}` };
}
