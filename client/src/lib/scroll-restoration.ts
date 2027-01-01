import { useEffect, useRef } from "react";
import { currentScrollKey, pendingPop, restoringScroll, setPendingPop, setRestoringScroll } from "./nav-state";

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

// Re-applies a saved offset once the page is tall enough for it, holding saves
// meanwhile. Returns the function that abandons it.
function restoreScroll(saved: number): () => void {
  setRestoringScroll(true);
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
      setRestoringScroll(false);
    } else if (Date.now() < deadline) {
      requestAnimationFrame(tryRestore);
    } else {
      // Content never grew that tall (e.g. list shrank) — best effort.
      window.scrollTo({ top: Math.max(0, maxScroll), behavior: "instant" });
      setRestoringScroll(false);
    }
  };
  requestAnimationFrame(tryRestore);
  return () => {
    cancelled = true;
    setRestoringScroll(false);
  };
}

// The restore a same-URL traversal started; the next navigation abandons it.
let cancelSameUrlRestore: (() => void) | null = null;

export function abandonSameUrlRestore(): void {
  cancelSameUrlRestore?.();
  cancelSameUrlRestore = null;
}

export function restoreSameUrl(saved: number): void {
  cancelSameUrlRestore = restoreScroll(saved);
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
