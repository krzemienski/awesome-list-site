// Leaf module of the navigation code: the state scroll restoration and route
// focus share. It imports neither of them, and they never import each other
// through nav-history, so no import cycle can read a flag before it exists.

export function navigationApi() {
  return (window as { navigation?: { canGoBack?: boolean; currentEntry?: { key?: string } | null } }).navigation;
}

const SCROLL_KEY_PREFIX = "scrollpos:";

// Auth pages carry one-time tokens in their query string; a storage key must
// never hold one, so these paths keep no scroll position at all.
const NO_SCROLL_KEY_PATHS = /^\/(sign-in|sign-up|forgot-password|reset-password|verify)/;

// LG-051: two history entries can share one URL (/category/x -> /resource/1 ->
// /category/x), so a URL-only key restores the second visit's offset on Back to
// the first. The Navigation API gives each history entry a browser-generated
// key that is kept across reloads and replaceState. Without the API a random key
// is kept in history.state: nav-history's wrappers write it. Read only in
// handlers and effects, never during render.
const ENTRY_KEY = "navKey";

function apiEntryKey(): string | undefined {
  return navigationApi()?.currentEntry?.key;
}

export function currentEntryKey(): string {
  if (typeof window === "undefined") return "";
  const state = window.history.state as Record<string, unknown> | null;
  const own = state?.[ENTRY_KEY];
  return apiEntryKey() ?? (typeof own === "string" ? own : "");
}

/** `state` with an entry key added, for browsers without the Navigation API. */
export function withEntryKey(state: unknown, key = ""): unknown {
  if (apiEntryKey() || (typeof state !== "object" && state !== undefined)) return state;
  return { ...state, [ENTRY_KEY]: key === "" ? Math.random().toString(36).slice(2, 10) : key };
}

// Entries the wrappers never saw: the landing entry and native #hash links.
// The prototype's method announces nothing: the URL does not change.
export function keyCurrentEntry(): void {
  if (currentEntryKey()) return;
  History.prototype.replaceState.call(window.history, withEntryKey(window.history.state), "");
}

export function currentScrollKey(): string | null {
  const { pathname, search } = window.location;
  if (NO_SCROLL_KEY_PATHS.test(pathname)) return null;
  const entry = currentEntryKey();
  return SCROLL_KEY_PREFIX + (entry ? entry + ":" : "") + pathname + search;
}

// Whether the current navigation is a Back/Forward (or a reload), and whether
// its saved scroll offset is still being re-applied. useRouteFocus reads both:
// after a pop the scroll position is the user's, so a #fragment target only
// gets focus if the restore left it in view.
export let pendingPop =
  typeof performance !== "undefined" &&
  (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)
    ?.type === "back_forward";
export let navigationIsPop = pendingPop;
export let restoringScroll = false;
// The part of a restore that focus waits for: the offset not yet applied.
export let awaitingScroll = false;
export let popCount = 0;

export function setPendingPop(value: boolean): void {
  pendingPop = value;
}
export function setNavigationIsPop(value: boolean): void {
  navigationIsPop = value;
}
export function setRestoringScroll(value: boolean): void {
  restoringScroll = value;
}
export function setAwaitingScroll(value: boolean): void {
  awaitingScroll = value;
}
export function countPop(): void {
  popCount += 1;
}

export function isTextEntry(element: Element | null): boolean {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement ||
    (element instanceof HTMLElement && element.isContentEditable)
  );
}

// Set by a Back/Forward that changed only the query, and consumed by the focus
// effect that follows it. Any other navigation clears it. (popCount cannot tell:
// a #tab Back raises it without running that effect.)
let queryPop = false;

export function setQueryPop(value: boolean): void {
  queryPop = value;
}
export function takeQueryPop(): boolean {
  const value = queryPop;
  queryPop = false;
  return value;
}

// What a mounted component does when the route moves under it: `leave` runs
// just before a push, while the entry being left is still current (what it
// returns runs once the new entry is current), and `arrive`
// after a Back/Forward, once its entry is current. A native #fragment link also
// arrives, with `newEntry` set: the entry has no state of its own yet.
export interface EntryHandler {
  leave: (pathChanges: boolean) => (() => void) | undefined;
  arrive: (newEntry: boolean) => void;
}
export const entryHandlers = new Set<EntryHandler>();

export function onEntryChange(handler: EntryHandler): () => void {
  entryHandlers.add(handler);
  return () => {
    entryHandlers.delete(handler);
  };
}
