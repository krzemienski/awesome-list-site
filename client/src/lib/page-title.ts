/**
 * Page views carry the page's title, but on a move inside the site the route
 * changes before the new page has loaded and set it. SEOHead announces a
 * settled title here, and the page view waits for it.
 */

/** A page that never announces a title (or repeats the last one) still counts. */
const TITLE_WAIT_MS = 5000;

let settledPath: string | null = null;
let waiting: (() => void) | null = null;

export function announcePageTitle(): void {
  settledPath = window.location.pathname;
  waiting?.();
}

/** True while this page's view is still to come, so nobody else sends one too. */
export const isPageViewWaiting = (): boolean => waiting !== null;

/** Runs `send` once the current path's title is set. Returns a cancel function. */
export function whenPageTitleSettles(send: () => void): () => void {
  const path = window.location.pathname;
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
