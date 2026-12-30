import { useEffect, useRef } from "react";
import { focusElement } from "@/hooks/focus-handoff";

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

function navigationApi() {
  return (window as { navigation?: { canGoBack?: boolean; currentEntry?: { key?: string } | null } }).navigation;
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

// Run17 BUG-052: browser-native scroll restoration can't work in this SPA —
// on Back the route content re-renders (often async) at near-zero height, so
// the browser's restore attempt clamps to the top. We take over: positions
// are saved continuously per pathname+search in sessionStorage, and on a
// popstate navigation we re-apply the saved offset once the page has grown
// tall enough (retrying each frame, ~4s budget). Forward (pushState)
// navigations scroll to the top as before.
const SCROLL_KEY_PREFIX = "scrollpos:";

// Auth pages carry one-time tokens in their query string; a storage key must
// never hold one, so these paths keep no scroll position at all.
const NO_SCROLL_KEY_PATHS = /^\/(sign-in|sign-up|forgot-password|reset-password|verify)/;

// LG-051: two history entries can share one URL (/category/x -> /resource/1 ->
// /category/x), so a URL-only key restores the second visit's offset on Back to
// the first. The Navigation API gives each history entry a browser-generated
// key that is kept across reloads and replaceState; nothing is written to
// history.state. Without the API the key stays the URL alone. Read only in
// handlers and effects, never during render or at module load.
function currentEntryKey(): string {
  if (typeof window === "undefined") return "";
  const key = navigationApi()?.currentEntry?.key;
  return key ? key + ":" : "";
}

function currentScrollKey(): string | null {
  const { pathname, search } = window.location;
  if (NO_SCROLL_KEY_PATHS.test(pathname)) return null;
  return SCROLL_KEY_PREFIX + currentEntryKey() + pathname + search;
}

// null: nothing saved for this entry (or no key), as distinct from a saved 0.
function savedScroll(): number | null {
  try {
    const key = currentScrollKey();
    const raw = key ? sessionStorage.getItem(key) : null;
    if (raw === null) return null;
    const offset = Number(raw);
    return Number.isFinite(offset) ? offset : null;
  } catch {
    return null;
  }
}

function saveScroll(): void {
  const key = currentScrollKey();
  if (!key) return;
  try {
    sessionStorage.setItem(key, String(window.scrollY));
  } catch {
    // Storage full/unavailable — restoration silently degrades to top.
  }
}

// The pop flag MUST be set before React re-renders for the new location.
// wouter subscribes to popstate during mount, so a listener registered in a
// useEffect lands AFTER wouter's in the dispatch order — React 18 then
// flushes the location render (and this hook's effect) synchronously inside
// wouter's handler, and the effect reads a stale `false`. Registering at
// module load guarantees this listener runs first.
let lastPathSearch =
  typeof window !== "undefined" ? window.location.pathname + window.location.search : "";
let pendingPop =
  typeof performance !== "undefined" &&
  (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)
    ?.type === "back_forward";

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    const pathSearch = window.location.pathname + window.location.search;
    if (pathSearch === lastPathSearch) {
      // Hash-only (or same-URL) traversal: the route does not change, so the
      // restore effect never runs and must not be left owed to the next
      // path navigation. Re-apply this entry's offset here (0 included), and
      // leave the position only when nothing was saved for it.
      const saved = savedScroll();
      if (saved !== null) window.scrollTo({ top: saved, behavior: "instant" });
      return;
    }
    lastPathSearch = pathSearch;
    pendingPop = true;
    pendingQueryPop = window.location.pathname === lastPathname;
    // Read before React renders the entry and may unmount the link.
    if (returnedLink?.link !== document.activeElement) returnedLink = null;
  });
}

// Whether the current navigation is a Back/Forward (or a reload), and whether
// its saved scroll offset is still being re-applied. useRouteFocus reads both:
// after a pop the scroll position is the user's, so a #fragment target only
// gets focus if the restore left it in view.
let navigationIsPop = pendingPop;
let restoringScroll = false;
// A Back/Forward that changed only the query: see startLinkReturn.
let pendingQueryPop = false;
let returnedLink: { link: HTMLElement; from: HTMLElement | null } | null = null;

/** Whether the page was reached by Back or Forward (or as a browser history load). */
export function arrivedByHistory(): boolean {
  return navigationIsPop;
}

// `location` is wouter's path; `search` its query. Positions are keyed by
// both, so a Back/Forward that only changes the query (?page=2 → ?page=3)
// must re-run the restore too. Forward query-only changes (filters, typing,
// the paginator's own smooth scroll) keep the current offset; only a path
// change starts at the top.
export function useScrollRestoration(location: string, search: string): void {
  const lastPath = useRef(location);
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    let rafPending = false;
    const onScroll = () => {
      if (rafPending) return;
      const entry = currentScrollKey();
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        if (!pendingPop && !restoringScroll && currentScrollKey() === entry) saveScroll();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const pathChanged = lastPath.current !== location;
    lastPath.current = location;
    if (!pendingPop) {
      // "instant": under html scroll-behavior: smooth a plain scrollTo
      // animates, and saveScroll below would record a mid-animation offset.
      if (pathChanged) window.scrollTo({ top: 0, behavior: "instant" });
      // A new entry whose scroll lands where it already was (the paginator
      // scrolling to a list top that is already at the top) fires no scroll
      // event, so without this Forward would find nothing saved for it.
      saveScroll();
      return;
    }
    pendingPop = false;

    const saved = savedScroll();
    if (!saved || saved < 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    restoringScroll = true;
    let cancelled = false;
    const deadline = Date.now() + 4000;
    const tryRestore = () => {
      if (cancelled) return;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll >= saved) {
        // "instant": under CSS scroll-behavior: smooth a plain scrollTo
        // animates, and focus would be chosen against the starting offset.
        window.scrollTo({ top: saved, behavior: "instant" });
        restoringScroll = false;
      } else if (Date.now() < deadline) {
        requestAnimationFrame(tryRestore);
      } else {
        // Content never grew that tall (e.g. list shrank) — best effort.
        window.scrollTo({ top: Math.max(0, maxScroll), behavior: "instant" });
        restoringScroll = false;
      }
    };
    requestAnimationFrame(tryRestore);
    return () => {
      cancelled = true;
      restoringScroll = false;
    };
  }, [location, search]);
}

// A path change moves focus to the new page's <h1>, or to the element a
// #fragment names, so a screen reader names the page and Tab continues from
// there, as after a full page load. Query-only changes (filters, paging) keep
// the page's own focus handling. The hand-off retries each frame while the
// page renders: a loading heading that is replaced, a fragment target that
// renders after the heading, or a dialog that restores focus to its opener,
// gets focus moved to the current target. The budget runs on while <main>
// shows a loading state, so a slow lazy route still gets its heading; if focus
// is still outside <main> when it runs out (no h1 rendered), <main> takes it.
// It ends early when the page focuses something in <main> itself, or on any
// key or pointer input (so the skip link keeps working).
const ROUTE_FOCUS_BUDGET_MS = 4000;
const ROUTE_FOCUS_BUSY_LIMIT_MS = 20000;
// Marks focus this hook placed, so only that focus drops the ring
// (app-bridge.css). Keyboard hand-offs to the same heading keep their ring.
const ROUTE_FOCUS_ATTR = "data-route-focus";

// A suspended route keeps the previous page's h1 in the DOM, hidden
// (display: none), so only a rendered h1 counts.
function visibleHeading(): HTMLElement | undefined {
  const main = document.getElementById("main");
  return Array.from(main?.querySelectorAll<HTMLElement>("h1") ?? []).find(
    (h1) => h1.getClientRects().length > 0,
  );
}

// The outgoing page's heading, captured when the path changes and before
// React renders the next route (registered at module load for the same
// ordering reason as the pop flag above). While <main> is still loading, a
// page showing this exact heading, same node and same text, has not rendered
// the new route yet. Once settled, the heading is the new route's even when
// it reads the same (one "You're offline" state replacing another).
type OutgoingHeading = { el: HTMLElement; text: string | null } | null;
let outgoingHeading: OutgoingHeading = null;
// The page's own field that had focus when it was left (Enter in the sign-in
// form). It can still hold focus when the route effect runs.
let outgoingField: Element | null = null;
let lastPathname = typeof window !== "undefined" ? window.location.pathname : "";

// The scroll listener saves one animation frame after a scroll, so a push made
// in the same task as (or just after) a scroll would otherwise leave the
// outgoing entry with an older offset, and Back would restore that. Save the
// live offset under the outgoing entry's key before the URL changes; the
// listener below runs after it and can only key the new entry.
if (typeof window !== "undefined") {
  const push = window.history.pushState.bind(window.history);
  window.history.pushState = (state: unknown, unused: string, url?: string | URL | null) => {
    if (!pendingPop && !restoringScroll) saveScroll();
    saveLeftBy();
    return push(withInAppMark(state), unused, url);
  };
  const replace = window.history.replaceState.bind(window.history);
  window.history.replaceState = (state: unknown, unused: string, url?: string | URL | null) =>
    replace(hasInAppMark() ? withInAppMark(state) : state, unused, url);
}

if (typeof window !== "undefined") {
  for (const type of ["popstate", "pushState", "replaceState"]) {
    window.addEventListener(type, () => {
      if (type !== "replaceState") navigationIsPop = type === "popstate";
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
      if (window.location.pathname === lastPathname) return;
      lastPathname = window.location.pathname;
      const el = visibleHeading();
      outgoingHeading = el ? { el, text: el.textContent } : null;
      const active = document.activeElement;
      outgoingField = isTextEntry(active) && document.getElementById("main")?.contains(active) ? active : null;
    });
  }
  // A native #fragment link creates its entry without going through wouter.
  // A traversal that is still owed a restore must keep the saved offset.
  window.addEventListener("hashchange", () => {
    if (!pendingPop && !restoringScroll) saveScroll();
  });
}

function fragmentId(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

function focusForRoute(el: HTMLElement): boolean {
  // focusElement makes a non-focusable target programmatically focusable; the
  // tabindex it adds must not outlive the focus, or a fragment section stays
  // a focus stop for later scripts and a11y tooling.
  const addedTabindex = !el.hasAttribute("tabindex");
  el.setAttribute(ROUTE_FOCUS_ATTR, "");
  if (!focusElement(el, { preventScroll: true })) {
    el.removeAttribute(ROUTE_FOCUS_ATTR);
    if (addedTabindex && el.getAttribute("tabindex") === "-1") el.removeAttribute("tabindex");
    return false;
  }
  el.addEventListener("blur", () => {
    el.removeAttribute(ROUTE_FOCUS_ATTR);
    if (addedTabindex && el.getAttribute("tabindex") === "-1") el.removeAttribute("tabindex");
  }, { once: true });
  return true;
}

function inViewport(el: HTMLElement): boolean {
  const { top, bottom } = el.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}

function isTextEntry(element: Element | null): boolean {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement ||
    (element instanceof HTMLElement && element.isContentEditable)
  );
}

function isTabInMain(element: Element | null): boolean {
  return (
    element instanceof HTMLElement &&
    element.isConnected &&
    element.getAttribute("role") === "tab" &&
    document.getElementById("main")?.contains(element) === true
  );
}

// The link in <main> a keyboard (or screen reader) user left each history entry
// by, so Back returns focus to it and Tab goes on from their place, not from the
// page heading. Mouse clicks clear it: they have a detail count, keys have none.
const LEFT_BY_KEY_PREFIX = "leftby:";

function linksWithHref(main: HTMLElement | null, href: string): HTMLAnchorElement[] {
  return Array.from(main?.querySelectorAll("a") ?? []).filter((link) => link.getAttribute("href") === href);
}

// The last click in the current entry. Only a push that follows makes it the
// way the entry was left: a pressed bookmark must not forget the link.
let lastClick: { key: string; leftBy: string | null } | null = null;

if (typeof window !== "undefined") {
  document.addEventListener("click", (event) => {
    const key = currentScrollKey();
    const main = document.getElementById("main");
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!key) return;
    lastClick = { key, leftBy: null };
    if (!(link instanceof HTMLAnchorElement) || link.origin !== window.location.origin || event.detail !== 0 || !main?.contains(link)) return;
    // A card links to its resource more than once, so the position counts too.
    const href = link.getAttribute("href") ?? "";
    const same = linksWithHref(main, href);
    lastClick.leftBy = JSON.stringify([href, same.indexOf(link), same.length]);
  }, true);
}

function saveLeftBy(): void {
  const key = currentScrollKey();
  if (!key) return;
  const leftBy = lastClick?.key === key ? lastClick.leftBy : null;
  lastClick = null;
  try {
    if (leftBy) sessionStorage.setItem(LEFT_BY_KEY_PREFIX + key, leftBy);
    else sessionStorage.removeItem(LEFT_BY_KEY_PREFIX + key);
  } catch {
    // Storage full/unavailable: Back falls back to the heading.
  }
}

function wasLeftByLink(): boolean {
  const key = currentScrollKey();
  try {
    return key !== null && sessionStorage.getItem(LEFT_BY_KEY_PREFIX + key) !== null;
  } catch {
    return false;
  }
}

// sameCount: a tag revealed by "+N more tags" is gone after Back, and its
// position would then name another card's tag.
function linkLeftBy(main: HTMLElement | null, sameCount = false): HTMLElement | null {
  const key = currentScrollKey();
  if (!key) return null;
  try {
    const raw = sessionStorage.getItem(LEFT_BY_KEY_PREFIX + key);
    if (!raw) return null;
    const [href, index, count] = JSON.parse(raw) as [string, number, number];
    const links = linksWithHref(main, href);
    const link = links[index];
    return link && inViewport(link) && (!sameCount || links.length === count) ? link : null;
  } catch {
    return null;
  }
}

// Where a visitor who had left the headings goes on: below the fixed header.
function firstLinkInView(main: HTMLElement | null): HTMLElement | undefined {
  const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  return Array.from(main?.querySelectorAll<HTMLElement>("a[href]") ?? []).find(
    (link) => link.tabIndex >= 0 && link.getBoundingClientRect().top >= headerBottom && inViewport(link),
  );
}

// Focus nobody chose: on nothing, or where a page's own script put it (its
// headings and regions have tabindex="-1").
function focusIsUnclaimed(main: HTMLElement | null): boolean {
  const active = document.activeElement;
  if (!active || active === document.body) return true;
  return active instanceof HTMLElement && active.tabIndex < 0 && !isTextEntry(active) && main?.contains(active) === true;
}

// Back/Forward within one page (filters, paging) restores the scroll, while
// focus stays on the results heading above it, and the next Tab would jump
// there. Back to an entry left by a link returns focus to that link, once.
// Forward from there gives it back. Focus the visitor chose (a
// filter button, an open sheet) is never moved.
function startLinkReturn(): () => void {
  let frame = 0;
  const startedAt = Date.now();
  function stop() {
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", stop, true);
    window.removeEventListener("pointerdown", stop, true);
  }
  function tick() {
    const main = document.getElementById("main");
    const active = document.activeElement;
    const onReturned = returnedLink !== null && active === returnedLink.link;
    if (!onReturned && !focusIsUnclaimed(main)) return stop();
    const busy = restoringScroll || document.querySelector('#main [aria-busy="true"]') !== null;
    const link = busy ? null : linkLeftBy(main, true);
    if (link) {
      stop();
      const from = onReturned ? returnedLink?.from : active;
      link.focus({ preventScroll: true });
      returnedLink = { link, from: from instanceof HTMLElement && from !== document.body ? from : null };
      return;
    }
    if (!busy && !wasLeftByLink()) {
      stop();
      if (returnedLink?.from?.isConnected) returnedLink.from.focus({ preventScroll: true });
      else if (onReturned) firstLinkInView(main)?.focus({ preventScroll: true });
      returnedLink = null;
      return;
    }
    if (Date.now() - startedAt < (busy ? ROUTE_FOCUS_BUSY_LIMIT_MS : ROUTE_FOCUS_BUDGET_MS)) frame = requestAnimationFrame(tick);
    else stop();
  }
  window.addEventListener("keydown", stop, true);
  window.addEventListener("pointerdown", stop, true);
  frame = requestAnimationFrame(tick);
  return stop;
}

interface Handoff {
  outgoing: OutgoingHeading;
  fragment: string;
  isPop: boolean;
}

// Moves focus to the route's target (see the comment above) and returns the
// function that ends the hand-off.
function startHandoff({ outgoing, fragment, isPop }: Handoff): () => void {
  let placed: HTMLElement | null = null;
  let frame = 0;
  const startedAt = Date.now();
  function stop() {
    cancelAnimationFrame(frame);
    document.removeEventListener("focusin", onFocusIn);
    window.removeEventListener("keydown", stop, true);
    window.removeEventListener("pointerdown", stop, true);
  }
  // Focus this hook places carries ROUTE_FOCUS_ATTR; any other focus inside
  // <main> is the page's own and ends the hand-off.
  function onFocusIn(event: FocusEvent) {
    const target = event.target as Element;
    const main = document.getElementById("main");
    if (!target.hasAttribute?.(ROUTE_FOCUS_ATTR) && main?.contains(target)) stop();
  }
  function routeTarget(main: HTMLElement | null, loading: boolean): HTMLElement | null {
    const heading = visibleHeading();
    if (loading && heading && heading === outgoing?.el && heading.textContent === outgoing.text) return null;
    const section = fragment ? document.getElementById(fragment) : null;
    // Back/Forward keeps the restored scroll: the fragment target takes
    // focus only if it is on screen, else the heading does, without scrolling.
    const fragmentTarget = section && main?.contains(section) && (!isPop || inViewport(section)) ? section : null;
    if (fragmentTarget) return fragmentTarget;
    return heading && (!isPop || inViewport(heading)) ? heading : null;
  }
  function tick() {
    // The page that was left is still on screen: wait for it to go.
    if (outgoingField && document.activeElement === outgoingField && outgoingField.getClientRects().length > 0) {
      if (Date.now() - startedAt < ROUTE_FOCUS_BUDGET_MS) frame = requestAnimationFrame(tick);
      else stop();
      return;
    }
    const main = document.getElementById("main");
    const loading = document.querySelector('#main [aria-busy="true"]') !== null;
    const busy = loading || restoringScroll;
    // A pop's saved scroll is still being re-applied: choose the target
    // against the final scroll position, not the one on the way there.
    const next = restoringScroll ? null : routeTarget(main, loading);
    const active = document.activeElement;
    const leftBy = isPop && !busy ? linkLeftBy(main) : null;
    if (leftBy) {
      // Unmarked focus, so its ring shows; onFocusIn ends the hand-off.
      leftBy.focus({ preventScroll: true });
      if (document.activeElement === leftBy) return;
    }
    if (next && next !== active && (!placed || active === placed || !main?.contains(active)) && focusForRoute(next)) {
      // A fragment link or first load scrolls to its target, which may only
      // exist once async data has rendered; scroll and focus must agree.
      if (!isPop && fragment && next.id === fragment) next.scrollIntoView({ block: "start" });
      placed = next;
    }
    const elapsed = Date.now() - startedAt;
    if (elapsed < ROUTE_FOCUS_BUDGET_MS || (busy && elapsed < ROUTE_FOCUS_BUSY_LIMIT_MS)) {
      frame = requestAnimationFrame(tick);
      return;
    }
    stop();
    if (main && !main.contains(document.activeElement) && (!isPop || inViewport(main))) focusForRoute(main);
  }
  document.addEventListener("focusin", onFocusIn);
  window.addEventListener("keydown", stop, true);
  window.addEventListener("pointerdown", stop, true);
  frame = requestAnimationFrame(tick);
  return stop;
}

export function useRouteFocus(location: string, search: string): void {
  const lastPath = useRef<string | null>(null);
  const stopHandoff = useRef<() => void>(() => {});
  useEffect(() => {
    const firstRun = lastPath.current === null;
    if (lastPath.current === location) return;
    lastPath.current = location;
    // A first load without a #fragment moves nothing; with one, focus goes to
    // its target, or to the h1 when no element has that id.
    if (firstRun && !fragmentId()) return;
    // A page that mounted in this same commit may already have focused its
    // search box (a clicked link is never a text field).
    if (isTextEntry(document.activeElement) && document.activeElement !== outgoingField) return;
    // A WAI-ARIA tab that changes the URL keeps focus: the user is still on the
    // tablist, and moving to the heading would drop them off it.
    if (isTabInMain(document.activeElement)) return;
    stopHandoff.current();
    stopHandoff.current = startHandoff({
      outgoing: outgoingHeading,
      fragment: fragmentId(),
      isPop: navigationIsPop,
    });
  }, [location]);

  // An unfinished path hand-off keeps running: on a pop it finds the link itself.
  useEffect(() => {
    if (!pendingQueryPop) return;
    pendingQueryPop = false;
    return startLinkReturn();
  }, [location, search]);

  // A same-document fragment activation never changes the wouter path, so the
  // effect above does not run. Native clicks also mark the navigation non-pop:
  // otherwise a hashchange after Back/Forward inherits its stale pop flag.
  // Repeating an already-current #fragment emits no hashchange, so that click
  // starts the hand-off directly. Back/Forward still arrives via popstate and
  // hashchange alone, retaining the restored-scroll behavior.
  useEffect(() => {
    const startFragmentHandoff = (isPop: boolean) => {
      const target = document.getElementById(fragmentId());
      if (!target || !document.getElementById("main")?.contains(target)) return;
      stopHandoff.current();
      stopHandoff.current = startHandoff({
        outgoing: null,
        fragment: target.id,
        isPop,
      });
    };
    const onHashChange = () => startFragmentHandoff(navigationIsPop);
    const onFragmentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      if (anchor.origin !== window.location.origin || anchor.pathname !== window.location.pathname || anchor.search !== window.location.search || !anchor.hash) return;
      navigationIsPop = false;
      if (anchor.hash === window.location.hash) startFragmentHandoff(false);
    };
    document.addEventListener("click", onFragmentClick);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      document.removeEventListener("click", onFragmentClick);
      window.removeEventListener("hashchange", onHashChange);
      stopHandoff.current();
    };
  }, []);
}

// In-app links to a page section (/settings#notification-settings) arrive via
// pushState, which never jumps to a fragment, and the route-change effect above
// scrolls to the top anyway. Once the caller's content has loaded, bring the
// fragment's element into view (waiting a few frames for it to render).
export function useScrollToHash(ready: boolean): void {
  useEffect(() => {
    const id = fragmentId();
    if (!ready || !id) return;

    let cancelled = false;
    const deadline = Date.now() + 4000;
    const tryScroll = () => {
      if (cancelled) return;
      const section = document.getElementById(id);
      if (section) {
        section.scrollIntoView({ block: "start" });
      } else if (Date.now() < deadline) {
        requestAnimationFrame(tryScroll);
      }
    };
    requestAnimationFrame(tryScroll);
    return () => {
      cancelled = true;
    };
  }, [ready]);
}
