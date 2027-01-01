/**
 * Page views carry the page's title, but on a move inside the site the route
 * changes before the new page has loaded and set it. SEOHead announces a
 * settled title here, and the page view waits for it.
 */

/** A page that never announces a title (or repeats the last one) still counts. */
const TITLE_WAIT_MS = 5000;

let settledPath: string | null = null;
let waiting: (() => void) | null = null;
let countedPath: string | null = null;
/** Numbers each visit to a page, so A, B, A is three. Never sent to a vendor. */
let visit = 0;
/** The last visit each vendor was handed a view of. */
const sentVisit = new Map<string, number>();

/** True once per visit to a page; the next navigation (below) allows it again. */
export function claimPageView(path: string): boolean {
  if (countedPath === path) return false;
  countedPath = path;
  return true;
}

/**
 * A refusal drops what is still queued, so the next grant may claim this page
 * again; vendors that already have its view are skipped.
 */
export function releasePageView(): void {
  countedPath = null;
}

/** The visit a page view belongs to; read it when the view is tracked. */
export const currentPageVisit = (): number => visit;

/**
 * Wraps the hand-over to a vendor SDK (never the queueing for one): a vendor
 * gets one view per visit. `pageVisit` is undefined for every other event.
 */
export function sendOncePerVisit(vendor: string, pageVisit: number | undefined, send: () => void): void {
  if (pageVisit !== undefined && sentVisit.get(vendor) === pageVisit) return;
  send();
  if (pageVisit !== undefined) sentVisit.set(vendor, pageVisit);
}

export function announcePageTitle(): void {
  settledPath = window.location.pathname;
  waiting?.();
}

/** True while this page's view is still to come, so nobody else sends one too. */
export const isPageViewWaiting = (): boolean => waiting !== null;

/** Runs `send` once the current path's title is set. Returns a cancel function. */
export function whenPageTitleSettles(send: () => void): () => void {
  const path = window.location.pathname;
  // Called once per navigation: this is a new visit.
  countedPath = null;
  visit++;
  if (settledPath === path) {
    send();
    return () => undefined;
  }
  // The page we left no longer owns the title: coming back must wait again.
  settledPath = null;
  const cancel = () => {
    window.clearTimeout(timer);
    if (waiting === onAnnounce) waiting = null;
  };
  const onAnnounce = () => {
    if (settledPath !== path) return;
    cancel();
    send();
  };
  const timer = window.setTimeout(() => {
    cancel();
    send();
  }, TITLE_WAIT_MS);
  waiting = onAnnounce;
  return cancel;
}
