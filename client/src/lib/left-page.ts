// Leaving a page rejects its pending reads with the same TypeError as a dead
// connection. Firefox and WebKit do so after `beforeunload`, while the page is
// still up; Chromium does so as the page goes, when no later task runs. So a
// report of "no response" waits one task and is dropped if the page was leaving.
// Safari on iOS never fires `beforeunload` and fires `pagehide` too late, so
// there a left page is still reported.
// Imported only by analytics-dispatch.ts, so it loads with the first event.

/** How long a leave signal counts; a cancelled leave must not silence the page. */
const LEAVING_MS = 10_000;
let leftAt = -Infinity;

const leaving = () => {
  leftAt = performance.now();
};
window.addEventListener("beforeunload", leaving);
window.addEventListener("pagehide", leaving);
window.addEventListener("pageshow", () => {
  leftAt = -Infinity;
});

/** Runs `report` after one task, unless the page is being left. */
export function unlessLeaving(report: () => void) {
  setTimeout(() => {
    if (performance.now() - leftAt >= LEAVING_MS) report();
  }, 0);
}
