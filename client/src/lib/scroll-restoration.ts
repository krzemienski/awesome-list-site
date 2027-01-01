import { useEffect, useRef } from "react";
import { currentScrollKey, isTextEntry, pendingPop, restoringScroll, setAwaitingScroll, setPendingPop, setRestoringScroll } from "./nav-state";

// Run17 BUG-052: browser-native scroll restoration can't work in this SPA —
// on Back the route content re-renders (often async) at near-zero height, so
// the browser's restore attempt clamps to the top. We take over: positions
// are saved continuously per pathname+search in sessionStorage, and on a
// popstate navigation we re-apply the saved offset once the page has grown
// tall enough (retrying each frame, ~4s budget). Forward (pushState)
// navigations scroll to the top as before.
// null: nothing saved for this entry (or no key), as distinct from a saved 0.
export function savedScroll(): number | null {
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

export function saveScroll(): void {
  const key = currentScrollKey();
  if (!key) return;
  try {
    sessionStorage.setItem(key, String(window.scrollY));
  } catch {
    // Storage full/unavailable — restoration silently degrades to top.
  }
}

// The one restore in progress, route or same-URL. Only it may scroll or clear
// restoringScroll.
let activeRestore: AbortController | null = null;

/** Abandons the restore in progress; saving resumes at once. */
export function cancelRestore(): void {
  if (!activeRestore) return;
  activeRestore.abort();
  activeRestore = null;
  setRestoringScroll(false);
  setAwaitingScroll(false);
}

// Re-applies a saved offset as soon as the page is tall enough for it, then
// holds it there while <main> is still loading: content that arrives late, and
// the browser's scroll anchoring, would move it. Saves are held for as long as
// that lasts; focus only waits for the first scroll. Cancels any other restore.
// Returns the function that abandons it.
export function restoreScroll(saved: number): () => void {
  cancelRestore();
  const restore = new AbortController();
  activeRestore = restore;
  setRestoringScroll(true);
  setAwaitingScroll(true);
  const deadline = Date.now() + 4000;
  // A click or key press may move focus or act on the page: stop correcting,
  // but keep the saved offset safe until the page has loaded.
  let correcting = true;
  let placedHeight: number | null = null;
  let settledFrames = 0;
  const leaveAlone = () => {
    if (placedHeight !== null) correcting = false;
  };
  // A press on the page's own scrollbar (beyond the client area) is the visitor
  // scrolling, and a press on a field is the visitor about to use it: both win
  // at once, before the offset is placed too, so the page never jumps away.
  const onPointerDown = (event: PointerEvent) => {
    const root = document.documentElement;
    if (event.target === root && (event.clientX >= root.clientWidth || event.clientY >= root.clientHeight)) return cancelRestore();
    if (event.target instanceof Element && isTextEntry(event.target)) return cancelRestore();
    leaveAlone();
  };
  // Tab into a field: the key is released on the field it reached.
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === "Tab" && isTextEntry(document.activeElement)) cancelRestore();
  };
  const listen = { capture: true, signal: restore.signal };
  window.addEventListener("keydown", leaveAlone, listen);
  window.addEventListener("pointerdown", onPointerDown, listen);
  window.addEventListener("keyup", onKeyUp, listen);
  let justPlaced = false;
  const tick = () => {
    if (restore.signal.aborted) return;
    const height = document.documentElement.scrollHeight;
    const maxScroll = height - window.innerHeight;
    const expired = Date.now() >= deadline;
    if (placedHeight === null && maxScroll < saved && !expired) {
      requestAnimationFrame(tick);
      return;
    }
    // If the content never grew that tall (the list shrank), best effort.
    const top = Math.max(0, Math.min(saved, maxScroll));
    const drifted = Math.abs(window.scrollY - top) > 1;
    if (correcting && (placedHeight === null || drifted)) {
      // The page moved although nothing changed size: that is the visitor
      // (a scrollbar drag, autoscroll), and it wins.
      if (placedHeight === height && !justPlaced) return cancelRestore();
      // "instant": under CSS scroll-behavior: smooth a plain scrollTo animates,
      // and focus would be chosen against the starting offset.
      window.scrollTo({ top, behavior: "instant" });
    }
    justPlaced = placedHeight === null;
    placedHeight = height;
    setAwaitingScroll(false);
    const loading = document.querySelector('#main [aria-busy="true"]') !== null;
    settledFrames = loading ? 0 : settledFrames + 1;
    if (settledFrames > 2 || expired) return cancelRestore();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => {
    if (activeRestore === restore) cancelRestore();
  };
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
    setPendingPop(false);

    const saved = savedScroll();
    if (!saved || saved < 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    return restoreScroll(saved);
  }, [location, search]);
}
