import { useEffect, useRef } from "react";
import { focusElement } from "@/hooks/focus-handoff";
import { currentScrollKey, isTextEntry, navigationIsPop, awaitingScroll, setNavigationIsPop, takeQueryPop } from "./nav-state";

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

// Called on every popstate, pushState and replaceState (registered in nav-history).
export function captureOutgoingPage(): void {
  if (window.location.pathname === lastPathname) return;
  lastPathname = window.location.pathname;
  const el = visibleHeading();
  outgoingHeading = el ? { el, text: el.textContent } : null;
  const active = document.activeElement;
  outgoingField = isTextEntry(active) && document.getElementById("main")?.contains(active) ? active : null;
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

function isTabInMain(element: Element | null): boolean {
  return (
    element instanceof HTMLElement &&
    element.isConnected &&
    element.getAttribute("role") === "tab" &&
    document.getElementById("main")?.contains(element) === true
  );
}

// The link in <main> each history entry was left by, so Back returns focus to it
// and Tab goes on from there, not from the page heading or the top menu. A mouse
// choice counts too: the ring only shows after a key press.
const LEFT_BY_KEY_PREFIX = "leftby:";

function linksWithHref(main: HTMLElement | null, href: string): HTMLAnchorElement[] {
  return Array.from(main?.querySelectorAll("a") ?? []).filter((link) => link.getAttribute("href") === href);
}

/** The in-app link a click follows: the link itself, or for a click on the body of a card the card's own. */
function followedLink(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  const control = target.closest<HTMLElement>("a[href], button, input, select, label, [role=button]");
  const link = control ?? target.closest(".resource-card")?.querySelector<HTMLElement>('a[href^="/resource/"]');
  return link instanceof HTMLAnchorElement && link.origin === window.location.origin ? link : null;
}

// The clicked link is held until the page is really left (a push that changes
// the URL, or pagehide), so a link that stays put, like the current page
// number, does not replace the one already remembered. A null value forgets it.
let pendingLink: { key: string; value: string | null } | null = null;

export function commitClickedLink(): void {
  if (!pendingLink) return;
  const { key, value } = pendingLink;
  pendingLink = null;
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Storage full/unavailable: Back falls back to the first control.
  }
}

export function dropClickedLink(): void {
  pendingLink = null;
}

export function rememberClickedLink(event: MouseEvent): void {
  // A new tab does not leave this page.
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  pendingLink = null;
  const key = currentScrollKey();
  const main = document.getElementById("main");
  const link = followedLink(event.target);
  if (!key || !link || link.target === "_blank") return;
  // A card links to its resource more than once, so the position counts too.
  const href = link.getAttribute("href") ?? "";
  pendingLink = {
    key: LEFT_BY_KEY_PREFIX + key,
    value: main?.contains(link) ? JSON.stringify([href, linksWithHref(main, href).indexOf(link)]) : null,
  };
}

function linkLeftBy(main: HTMLElement | null): HTMLElement | null {
  const key = currentScrollKey();
  if (!key) return null;
  try {
    const raw = sessionStorage.getItem(LEFT_BY_KEY_PREFIX + key);
    if (!raw) return null;
    const [href, index] = JSON.parse(raw) as [string, number];
    const link = linksWithHref(main, href)[index];
    return link && inViewport(link) ? link : null;
  } catch {
    return null;
  }
}

// Input types that take no typing, so focusing one opens no phone keyboard.
const NO_KEYBOARD_INPUTS = new Set(["button", "checkbox", "color", "file", "image", "radio", "range", "reset", "submit"]);

function opensKeyboard(el: HTMLElement): boolean {
  if (el instanceof HTMLInputElement) return !NO_KEYBOARD_INPUTS.has(el.type);
  return el instanceof HTMLTextAreaElement || el.isContentEditable;
}

function canTakeFocus(el: HTMLElement, touch: boolean): boolean {
  if (el.matches(':disabled, input[type="hidden"]') || el.closest('[aria-hidden="true"], [inert]')) return false;
  if (touch && opensKeyboard(el)) return false;
  return typeof el.checkVisibility !== "function" || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
}

// After Back or Forward with nothing else to return to: the first control on
// screen and not covered, so the next Tab stays there instead of starting at
// the top.
function firstControlOnScreen(main: HTMLElement | null): HTMLElement | null {
  const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const controls = main?.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex="0"]');
  return Array.from(controls ?? []).find((el) => {
    const { top, bottom, left, width, height } = el.getBoundingClientRect();
    if (!width || !height || top < Math.max(0, header) || bottom > window.innerHeight) return false;
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return el.contains(hit) && canTakeFocus(el, touch);
  }) ?? null;
}

// Back or Forward that only changes the query (page, filter, tag) stays on the
// same route, so the hand-off below does not run. The list is replaced a moment
// later and may move focus itself; focus is given back until it has settled.
const QUERY_POP_SETTLE_MS = 1200;

function returnFocusAfterQueryPop(): () => void {
  const startedAt = Date.now();
  let settledAt = 0;
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", stop, true);
    window.removeEventListener("pointerdown", stop, true);
  }
  function tick() {
    const main = document.getElementById("main");
    const active = document.activeElement;
    // An open filter sheet, a dialog and a search box keep focus.
    if (active?.closest('[role="dialog"]') || isTextEntry(active)) return stop();
    const now = Date.now();
    const busy = awaitingScroll || document.querySelector('#main [aria-busy="true"]') !== null;
    if (busy) settledAt = 0;
    else {
      settledAt ||= now;
      const link = linkLeftBy(main);
      if (link && link !== active) focusForRoute(link);
    }
    if (settledAt ? now - settledAt < QUERY_POP_SETTLE_MS : now - startedAt < ROUTE_FOCUS_BUSY_LIMIT_MS) {
      frame = requestAnimationFrame(tick);
      return;
    }
    stop();
    const current = document.activeElement;
    if (current instanceof HTMLElement && current !== document.body && inViewport(current)) return;
    const control = firstControlOnScreen(main);
    if (control) focusForRoute(control);
  }
  window.addEventListener("keydown", stop, true);
  window.addEventListener("pointerdown", stop, true);
  frame = requestAnimationFrame(tick);
  return stop;
}

// Back or Forward that loads the document anew (the page was not kept, as after
// leaving the site): once the page has rendered, focus returns to the link this
// entry was left by, if the restored offset shows it. Only links are remembered,
// so no phone keyboard opens. Any focus or input of the visitor's own wins.
function returnFocusAfterDocumentPop(): () => void {
  const startedAt = Date.now();
  const listening = new AbortController();
  const listen = { capture: true, signal: listening.signal };
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    listening.abort();
  }
  function tick() {
    if (document.activeElement && document.activeElement !== document.body) return stop();
    const busy = awaitingScroll || document.querySelector('#main [aria-busy="true"]') !== null;
    const link = busy ? null : linkLeftBy(document.getElementById("main"));
    link?.focus({ preventScroll: true });
    if (link && document.activeElement === link) return stop();
    if (Date.now() - startedAt >= (busy ? ROUTE_FOCUS_BUSY_LIMIT_MS : ROUTE_FOCUS_BUDGET_MS)) return stop();
    frame = requestAnimationFrame(tick);
  }
  for (const type of ["keydown", "pointerdown", "focusin"]) window.addEventListener(type, stop, listen);
  frame = requestAnimationFrame(tick);
  return stop;
}

function loadedByHistory(): boolean {
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return entry?.type === "back_forward";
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
    const busy = loading || awaitingScroll;
    // A pop's saved scroll is still being re-applied: choose the target
    // against the final scroll position, not the one on the way there.
    // Back/Forward tries the remembered link, then a fragment target or the
    // first control on screen, and only then the heading.
    let next = awaitingScroll ? null : routeTarget(main, loading);
    if (isPop && !(fragment && next?.id === fragment)) {
      next = busy ? null : (placed?.isConnected ? placed : firstControlOnScreen(main)) ?? next;
    }
    const active = document.activeElement;
    const leftBy = isPop && !busy ? linkLeftBy(main) : null;
    if (leftBy) {
      // Unmarked focus, so its ring shows after a key; onFocusIn ends the hand-off.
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
    if (!main || main.contains(document.activeElement)) return;
    const fallback = isPop ? firstControlOnScreen(main) ?? (inViewport(main) ? main : null) : main;
    if (fallback) focusForRoute(fallback);
  }
  document.addEventListener("focusin", onFocusIn);
  window.addEventListener("keydown", stop, true);
  window.addEventListener("pointerdown", stop, true);
  frame = requestAnimationFrame(tick);
  return stop;
}

export function useRouteFocus(location: string, search: string): void {
  const lastPath = useRef<string | null>(null);
  const lastRoute = useRef({ location, search });
  const stopHandoff = useRef<() => void>(() => {});
  useEffect(() => {
    const firstRun = lastPath.current === null;
    if (lastPath.current === location) return;
    lastPath.current = location;
    // A new path ends whatever the last one was still doing, such as the focus
    // loop of a query-only Back, even when this effect returns early below.
    stopHandoff.current();
    // A first load without a #fragment moves nothing, except back to the link a
    // history traversal left this entry by; with one, focus goes to its target,
    // or to the h1 when no element has that id.
    if (firstRun && !fragmentId()) {
      if (loadedByHistory()) stopHandoff.current = returnFocusAfterDocumentPop();
      return;
    }
    // A page that mounted in this same commit may already have focused its
    // search box (a clicked link is never a text field).
    if (isTextEntry(document.activeElement) && document.activeElement !== outgoingField) return;
    // A WAI-ARIA tab that changes the URL keeps focus: the user is still on the
    // tablist, and moving to the heading would drop them off it.
    if (isTabInMain(document.activeElement)) return;
    stopHandoff.current = startHandoff({
      outgoing: outgoingHeading,
      fragment: fragmentId(),
      isPop: navigationIsPop,
    });
  }, [location]);

  useEffect(() => {
    const last = lastRoute.current;
    lastRoute.current = { location, search };
    const traversed = takeQueryPop();
    if (last.location !== location || last.search === search || !traversed) return;
    stopHandoff.current();
    stopHandoff.current = returnFocusAfterQueryPop();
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
      setNavigationIsPop(false);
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
