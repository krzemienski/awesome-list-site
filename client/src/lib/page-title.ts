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

/** Runs `send` once the current path's title is set. Returns a cancel function. */
export function whenPageTitleSettles(send: () => void): () => void {
  const path = window.location.pathname;
  if (settledPath === path) {
    send();
    return () => undefined;
  }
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
