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
// key that is kept across reloads and replaceState; nothing is written to
// history.state. Without the API the key stays the URL alone. Read only in
// handlers and effects, never during render or at module load.
function currentEntryKey(): string {
  if (typeof window === "undefined") return "";
  const key = navigationApi()?.currentEntry?.key;
  return key ? key + ":" : "";
}

export function currentScrollKey(): string | null {
  const { pathname, search } = window.location;
  if (NO_SCROLL_KEY_PATHS.test(pathname)) return null;
  return SCROLL_KEY_PREFIX + currentEntryKey() + pathname + search;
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
