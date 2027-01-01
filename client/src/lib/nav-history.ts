import { cancelRestore, restoreScroll, saveScroll, savedScroll } from "./scroll-restoration";
import { captureOutgoingPage, commitClickedLink, dropClickedLink, rememberClickedLink } from "./route-focus";
import {
  countPop,
  currentEntryKey,
  isTextEntry,
  keyCurrentEntry,
  entryHandlers,
  navigationApi,
  navigationIsPop,
  pendingPop,
  popCount,
  restoringScroll,
  setNavigationIsPop,
  setPendingPop,
  setQueryPop,
  withEntryKey,
} from "./nav-state";

export { useScrollRestoration } from "./scroll-restoration";
export { useRouteFocus, useScrollToHash } from "./route-focus";
export { currentEntryKey, currentScrollKey, onEntryChange } from "./nav-state";

// Navigation history, in four files. nav-state.ts holds the shared state,
// scroll-restoration.ts the saved offsets, route-focus.ts the focus hand-off.
// This one wraps history and registers every listener, in one order.

// App reports each wouter location here. It records the in-app path the visitor
// came from, so telemetry can name the page whose link led somewhere (document.referrer
// only describes how the first document was loaded).
let currentPath: string | null = null;
let previousPath: string | null = null;

export function noteLocationChange(path: string): void {
  if (path !== currentPath) {
    previousPath = currentPath;
    currentPath = path;
  }
}

/**
 * The in-app page that was showing before `path`: undefined when `path` is the
 * first route of this document, null when it was reached by Back/Forward.
 * Child effects run before the router's, so the recorded current path may not
 * be `path` yet.
 */
export function previousInAppPath(path: string): string | null | undefined {
  // A Back/Forward lands on a page the previous one did not link to. The pop
  // flag stays set until the next pushState, so it is still true when a 404
  // that renders after data loads reads it.
  if (navigationIsPop) return null;
  return (currentPath === path ? previousPath : currentPath) ?? undefined;
}

/** The journey step a resource was opened from, carried in history state. */
export interface JourneyStepOrigin {
  journeyStep: { journeyId: number; journeyTitle: string; stepNumber: number };
}

/** History state is untyped and survives reloads, so check it before use. */
export function readJourneyStepOrigin(state: unknown): JourneyStepOrigin["journeyStep"] | null {
  const step = (state as Partial<JourneyStepOrigin> | null)?.journeyStep;
  return step && Number.isInteger(step.journeyId) && Number.isInteger(step.stepNumber) && typeof step.journeyTitle === "string"
    ? step
    : null;
}

// Without the Navigation API, the pushState/replaceState wrappers below keep
// this mark on every entry that has a page of this site before it.
const IN_APP_BEFORE = "inAppBefore";

function hasInAppMark(): boolean {
  return (window.history.state as Record<string, unknown> | null)?.[IN_APP_BEFORE] === true;
}

function withInAppMark(state: unknown): unknown {
  if (navigationApi() || (typeof state !== "object" && state !== undefined)) return state;
  return { ...state, [IN_APP_BEFORE]: true };
}

/**
 * Whether history.back() stays on this site. history.length cannot tell (BUG-013:
 * it counts about:blank and other sites), and counting location changes counts
 * Back too. The browser's own answer covers only this site's entries, so it
 * holds after Back, Forward, reload, replaced entries and a cached restore.
 */
export function hasInAppHistory(): boolean {
  return navigationApi()?.canGoBack ?? hasInAppMark();
}

/** How many times Back or Forward has moved (page, query or #tab) since this document loaded. */
export function historyMoves(): number {
  return popCount;
}

/** Whether the page was reached by Back or Forward (or as a browser history load). */
export function arrivedByHistory(): boolean {
  return navigationIsPop;
}

// A finger that moved less than this has not started to scroll.
const TOUCH_SLOP_PX = 10;
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

function changesUrl(url: string | URL | null | undefined): boolean {
  return url !== null && url !== undefined && new URL(url, window.location.href).href !== window.location.href;
}

function changesRoute(url: string | URL | null | undefined): boolean {
  if (url === null || url === undefined) return false;
  const next = new URL(url, window.location.href);
  return next.pathname + next.search !== window.location.pathname + window.location.search;
}

// The pop flag MUST be set before React re-renders for the new location.
// wouter subscribes to popstate during mount, so a listener registered in a
// useEffect lands AFTER wouter's in the dispatch order — React 18 then
// flushes the location render (and this hook's effect) synchronously inside
// wouter's handler, and the effect reads a stale `false`. Registering at
// module load guarantees this listener runs first.
let lastPathSearch =
  typeof window !== "undefined" ? window.location.pathname + window.location.search : "";

if (typeof window !== "undefined") {
  keyCurrentEntry();
  window.addEventListener("popstate", () => {
    // A native #fragment link fires popstate before hashchange: key its entry
    // before any offset is read.
    keyCurrentEntry();
    const pathSearch = window.location.pathname + window.location.search;
    cancelRestore();
    dropClickedLink();
    countPop();
    setQueryPop(pathSearch !== lastPathSearch && lastPathSearch.split("?")[0] === window.location.pathname);
    if (pathSearch === lastPathSearch) {
      // Hash-only (or same-URL) traversal: the route does not change, so the
      // restore effect never runs and must not be left owed to the next
      // path navigation. Re-apply this entry's offset here (0 included), and
      // leave the position only when nothing was saved for it. The view can
      // still change (admin #tabs), so wait for it: scrolling now would stop
      // at the bottom of the shorter view being left.
      // Nothing saved means a native #fragment link has just made this entry.
      const saved = savedScroll();
      entryHandlers.forEach((handler) => handler.arrive(saved === null));
      if (saved !== null) restoreScroll(saved);
      return;
    }
    lastPathSearch = pathSearch;
    setPendingPop(true);
    entryHandlers.forEach((handler) => handler.arrive(false));
  });
}

// The scroll listener saves one animation frame after a scroll, so a push made
// in the same task as (or just after) a scroll would otherwise leave the
// outgoing entry with an older offset, and Back would restore that. Save the
// live offset under the outgoing entry's key before the URL changes; the
// listener below runs after it and can only key the new entry.
if (typeof window !== "undefined") {
  const push = window.history.pushState.bind(window.history);
  window.history.pushState = (state: unknown, unused: string, url?: string | URL | null) => {
    // Read before cancelling: a page left half-way through its restore must
    // keep the offset already saved for it.
    const held = pendingPop || restoringScroll;
    cancelRestore();
    if (!held) saveScroll();
    setQueryPop(false);
    const pathChanges = url != null && new URL(url, window.location.href).pathname !== window.location.pathname;
    const entered = Array.from(entryHandlers, (handler) => handler.leave(pathChanges));
    if (changesUrl(url)) commitClickedLink();
    push(withEntryKey(withInAppMark(state)), unused, url);
    entered.forEach((run) => run?.());
  };
  const replace = window.history.replaceState.bind(window.history);
  window.history.replaceState = (state: unknown, unused: string, url?: string | URL | null) => {
    // A same-URL replace follows every Back (useAnalytics), so only a new path
    // or query abandons the restore.
    if (changesRoute(url)) {
      cancelRestore();
      setQueryPop(false);
    }
    const marked = hasInAppMark() ? withInAppMark(state) : state;
    return replace(withEntryKey(marked, currentEntryKey()), unused, url);
  };
  // The visitor's own scroll wins over a restore still waiting for content.
  const passive = { capture: true, passive: true };
  window.addEventListener("wheel", (event) => {
    // A sideways swipe (trackpad Back) does not scroll the page.
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) cancelRestore();
  }, passive);
  // Same rule for touch: a sideways swipe (Back) is not a scroll. Listen on the
  // touched node, which still gets the moves after a new page removes it.
  window.addEventListener("touchstart", (event) => {
    const { target } = event;
    // The fingers this event put down, each measured from where it landed, so
    // a second or third finger that scrolls counts like the first.
    const starts = new Map(Array.from(event.changedTouches, (touch) => [touch.identifier, touch]));
    const held = new AbortController();
    const onMove = (move: Event) => {
      const scrolled = Array.from((move as TouchEvent).changedTouches).some((touch) => {
        const start = starts.get(touch.identifier);
        if (!start) return false;
        const down = Math.abs(touch.clientY - start.clientY);
        return down >= TOUCH_SLOP_PX && down > Math.abs(touch.clientX - start.clientX);
      });
      if (scrolled) cancelRestore();
    };
    const release = (end: Event) => {
      for (const touch of Array.from((end as TouchEvent).changedTouches)) starts.delete(touch.identifier);
      if (starts.size === 0) held.abort();
    };
    target?.addEventListener("touchmove", onMove, { passive: true, signal: held.signal });
    target?.addEventListener("touchend", release, { signal: held.signal });
    target?.addEventListener("touchcancel", release, { signal: held.signal });
  }, passive);
  window.addEventListener("keydown", (event) => {
    if (SCROLL_KEYS.has(event.key) && !isTextEntry(document.activeElement)) cancelRestore();
  }, true);
}

if (typeof window !== "undefined") {
  for (const type of ["popstate", "pushState", "replaceState"]) {
    window.addEventListener(type, () => {
      if (type !== "replaceState") setNavigationIsPop(type === "popstate");
      if (type !== "popstate") {
        const pathSearch = window.location.pathname + window.location.search;
        // A hash-only push is a new history entry (new storage key) but no
        // route change, so no route effect saves an offset for it: record it
        // here, once the URL has changed. A path or query change is saved by
        // the route effect after it has scrolled to the top. Not while a pop
        // restore is owed or waiting for content: useAnalytics replaces the
        // same URL on every popstate, and that must not save the current
        // position over the destination entry's offset.
        if (pathSearch === lastPathSearch && !pendingPop && !restoringScroll) saveScroll();
        lastPathSearch = pathSearch;
      }
      captureOutgoingPage();
    });
  }
  // A native #fragment link creates its entry without going through wouter.
  // A traversal that is still owed a restore must keep the saved offset.
  window.addEventListener("hashchange", () => {
    if (!pendingPop && !restoringScroll) saveScroll();
  });
  // The link each entry was left by, read before the click navigates.
  document.addEventListener("click", rememberClickedLink, true);
  // A field changed by keyboard is a new action: an earlier click that stayed
  // on the page is not how it gets left.
  document.addEventListener("change", dropClickedLink, true);
  window.addEventListener("pagehide", commitClickedLink);
}
