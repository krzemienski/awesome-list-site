import "./lib/older-browser-builtins";
import "./lib/translator-dom-guard";
import "./lib/zod-jitless";
import { startTransition, type ComponentType } from "react";
import { hydrateRoot, createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { queryClient } from "./lib/queryClient";
import { AppProviders } from "./app-providers";
import { initGA } from "./lib/analytics";
import { initMixpanel } from "./lib/mixpanel";
import { initPosthog } from "./lib/posthog";
import { initAmplitude } from "./lib/amplitude";
import { syncInternalTrafficFlag, syncReplitPageviewOptOut } from "./lib/analytics-suppression";
import { seedResourceBoot } from "./lib/resource-boot";
import { stylesheetFailed } from "./lib/reload-failed-stylesheets";

function afterFirstPaint(callback: () => void): void {
  const scheduleIdle = () => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(callback, { timeout: 1500 });
    } else {
      globalThis.setTimeout(callback, 0);
    }
  };

  // rAF callbacks can run before the browser produces an actual paint
  // (notably in headless/background contexts). Use the buffered Paint Timing
  // signal so persisted-consent SDKs cannot race ahead of first content.
  if (performance.getEntriesByName("first-contentful-paint").length > 0) {
    scheduleIdle();
    return;
  }
  const fallback = () => {
    requestAnimationFrame(() => requestAnimationFrame(scheduleIdle));
  };
  if (
    typeof PerformanceObserver !== "undefined" &&
    PerformanceObserver.supportedEntryTypes?.includes("paint")
  ) {
    const observer = new PerformanceObserver((list) => {
      if (!list.getEntries().some((entry) => entry.name === "first-contentful-paint")) return;
      observer.disconnect();
      scheduleIdle();
    });
    try {
      observer.observe({ type: "paint", buffered: true });
      return;
    } catch {
      observer.disconnect();
    }
  }

  // Older browsers without Paint Timing retain the best available handoff.
  fallback();
}

// The inline pre-paint boot has already resolved saved-theme precedence and
// product-profile defaults, and every family a design system or the font
// picker names is self-hosted (client/public/fonts), so no font work happens
// here.

// Admin sessions and QA paths: quiet Replit's injected page-view tracker
// before it records this document's first page view (it sends at load).
syncReplitPageviewOptOut();
syncInternalTrafficFlag();

// Analytics SDKs are all consent-gated and deferred until the first painted
// frame. The consent banner invokes these immediately after an explicit grant.
afterFirstPaint(() => {
  initGA();
  initMixpanel();
  initPosthog();
  initAmplitude();
});

// Force dark theme immediately
document.documentElement.classList.add('dark');
// CC-12 / GAP-9 — lucide icons default to 1.5 stroke per DS spec via CSS
// (`.lucide { stroke-width: 1.5 }` lives in design-system.css). Per-instance
// audit of explicit strokeWidth overrides is deferred to WP-6.

const rootElement = document.getElementById("root")!;
const homeSsr = rootElement.dataset.homeSsr === "true" ? window.__HOME_SSR__ : undefined;

// Start the first route's code request as soon as the entry module evaluates,
// before the SSR hold handoff and provider tree do any work.  The route remains
// code-split (and auth guards remain unchanged); this only overlaps chunk
// transfer with bootstrap on deep links instead of waiting for React.lazy to
// render the route branch.
// App.tsx owns the matching React.lazy declarations; both resolve to the same
// module, so the lazy import reuses the request started here.
const ROUTE_CHUNKS: [RegExp, () => Promise<unknown>][] = [
  [/^\/category\/[^/]+$/, () => import("./pages/Category")],
  [/^\/subcategory\/[^/]+$/, () => import("./pages/Subcategory")],
  [/^\/sub-subcategory\/[^/]+$/, () => import("./pages/SubSubcategory")],
  [/^\/resource\/[^/]+$/, () => import("./pages/ResourceDetail")],
  [/^\/journeys\/?$/, () => import("./pages/Journeys")],
  [/^\/advanced\/?$/, () => import("./pages/Advanced")],
  [/^\/submit\/?$/, () => import("./pages/SubmitResource")],
  [/^\/terms\/?$/, () => import("./pages/Terms")],
  [/^\/privacy\/?$/, () => import("./pages/Privacy")],
  [/^\/code-of-conduct\/?$/, () => import("./pages/CodeOfConduct")],
  [/^\/about\/?$/, () => import("./pages/About")],
];

function preloadInitialRouteChunk() {
  const pathname = window.location.pathname;
  // A speculative preload must never create an unhandled rejection.  The
  // route's React.lazy import still observes the same module-cache failure and
  // renders its existing error/retry surface if the chunk is unavailable.
  ROUTE_CHUNKS.find(([pattern]) => pattern.test(pathname))?.[1]().catch(() => undefined);
  // The home SSR hydration below needs the Home module itself.
  return pathname === "/" ? import("./pages/Home") : undefined;
}

const initialRouteChunk = preloadInitialRouteChunk();

// Preserve crawler-injected content until React Query has supplied the page's
// real data. This is event-driven: no DOM MutationObserver or 100ms polling is
// left running during boot.
// og-middleware injects real SEO content (#ssr-seo-content + its scoped
// <style>) into #root. createRoot().render() wipes #root, so on throttled
// loads users saw content appear (~0.7s), vanish at React mount (~1.5s), and
// reappear as cards (~1.8s). Fix: BEFORE React mounts, move the injected
// nodes into a fixed full-viewport overlay so the pixels never disappear;
// React mounts underneath, and the overlay is removed only once the app has
// real content to show. We still never hydrate this markup (see
// docs/notes/spa-crawler-prerender.md).
// Before the hold below evaluates readiness: a seeded resource page renders
// finished on its first commit.
if (!homeSsr) seedResourceBoot(queryClient);

(function holdSsrContent() {
  if (homeSsr) return;
  // The inline pre-boot script in index.html normally builds this overlay
  // before the first paint (see its comment: a later re-insertion would date
  // the route's LCP to the bundle instead of the document). Adopt it here and
  // only wire the removal; build it ourselves when that script did not run.
  const prebootHold = document.getElementById("ssr-seo-hold");
  const ssr = prebootHold
    ? prebootHold.querySelector("#ssr-seo-content")
    : rootElement.querySelector("#ssr-seo-content");
  if (!ssr) return;
  try {
    // This is the URL whose crawler markup is being held.  Do not evaluate
    // readiness against a later SPA location: that would let an unrelated
    // route's query settle the old overlay while its links remain on screen.
    const initialPathname = prebootHold?.getAttribute("data-pathname") || window.location.pathname;
    const overlay = prebootHold ?? document.createElement("div");
    // Both paths start from an overlay that is neither aria-hidden nor inert;
    // disposal restores that state.
    const previousAriaHidden: string | null = null;
    const previousInert = false;
    if (!prebootHold) {
      overlay.id = "ssr-seo-hold";
      overlay.setAttribute(
        "style",
        "position:fixed;inset:0;width:100vw;z-index:2147483000;background:var(--bg);overflow:auto;overflow-y:scroll;overscroll-behavior:contain",
      );
      // Move the scoped <style> siblings too, so the overlay keeps its styling.
      const nodes = Array.from(rootElement.childNodes);
      for (const n of nodes) overlay.appendChild(n);
    }
    // React mounts the live tree underneath this visual hold.  From here on
    // the crawler markup is visual-only while both trees coexist; exposing it
    // would create duplicate landmarks, headings, and interactive controls.
    // (The pre-boot overlay deliberately stays semantic until this point so a
    // bundle that never runs still leaves a usable page.)
    overlay.setAttribute("aria-hidden", "true");
    overlay.inert = true;
    // JavaScript clients only see this visual hold; crawlers retain the raw
    // semantic h1. Demote before React mounts so the live DOM never has two h1s.
    const ssrH1 = overlay.querySelector("h1");
    if (ssrH1) {
      const div = document.createElement("div");
      div.className = "ssr-h1";
      while (ssrH1.firstChild) div.appendChild(ssrH1.firstChild);
      ssrH1.replaceWith(div);
    }
    if (!prebootHold) document.body.appendChild(overlay);

    const remove = () => {
      if (!overlay.isConnected) return;
      unsubscribe();
      rootObserver.disconnect();
      window.clearTimeout(timeout);
      window.removeEventListener("popstate", remove);
      document.removeEventListener("load", handoff, true);
      document.removeEventListener("error", handoff, true);
      // Unwrap only our own wrapper. If another script (e.g. the async
      // Replit/Umami tracker) patched history after us, its wrapper calls ours;
      // reassigning the saved original here would silently erase its hook and
      // drop every SPA pageview after the landing page. Our wrapper then stays
      // in its chain as a pass-through (remove() is a no-op once disconnected).
      if (history.pushState === holdPushState) history.pushState = originalPushState;
      if (history.replaceState === holdReplaceState) history.replaceState = originalReplaceState;
      // Restore the attributes before disposal so cleanup is complete even
      // when a browser retains a detached node for inspection/extensions.
      if (previousAriaHidden === null) overlay.removeAttribute("aria-hidden");
      else overlay.setAttribute("aria-hidden", previousAriaHidden);
      overlay.inert = previousInert;
      // The page underneath fades in from transparent. Its text is already on
      // screen in this overlay, so finish the fade or the page blinks empty.
      for (const animation of document.getAnimations?.() ?? []) {
        if (animation instanceof CSSAnimation && animation.animationName === "fadeIn") animation.finish();
      }
      overlay.remove();
    };
    const isSettled = () => {
      // The nav can arrive before the route's chunk or data: uncovering then
      // showed an empty page that faded in. A loaded page has its own heading.
      const heading = rootElement.querySelector("#main h1");
      const rendered = heading !== null && heading.closest('[aria-busy="true"]') === null;
      const taxonomyMatch = /^\/(category|subcategory|sub-subcategory)\/([^/]+)$/.exec(
        initialPathname,
      );
      const routeQueries = queryClient.getQueryCache().findAll();
      if (taxonomyMatch) {
        const level = taxonomyMatch[1];
        let slug = taxonomyMatch[2];
        try {
          slug = decodeURIComponent(slug);
        } catch {
          // Keep the raw segment. A malformed URL must not strand the hold.
        }
        return routeQueries.some(
          (query) =>
            query.queryKey[0] === "awesome-list-listing" &&
            query.queryKey[1] === level &&
            query.queryKey[2] === slug &&
            query.state.status !== "pending",
        );
      }
      const resourceMatch = /^\/resource\/([^/]+)$/.exec(initialPathname);
      if (resourceMatch) {
        let id = resourceMatch[1];
        try {
          id = decodeURIComponent(id);
        } catch {
          // Keep the raw segment. A malformed URL must not strand the hold.
        }
        // Seeded data is settled before React (or the lazy route chunk) has
        // rendered anything, so also wait for the page to subscribe: that
        // happens only once its tree has committed. An id the page refuses
        // without asking the server has only its heading to go by.
        return rendered || routeQueries.some(
          (query) =>
            query.queryKey[0] === "/api/resources" &&
            query.queryKey[1] === id &&
            query.queryKey.length === 2 &&
            query.state.status !== "pending" &&
            query.getObserversCount() > 0,
        );
      }
      // /search has its heading while the results are still skeleton cards:
      // the server's results stay up until the API has answered.
      if (rootElement.querySelector('[data-testid="search-results-loading"]')) return false;
      return rendered && (
        queryClient.getQueryData(["awesome-list-nav"]) !== undefined ||
        queryClient.getQueryState(["awesome-list-nav"])?.status === "error"
      );
    };
    // Chrome drops a text paint whose node is detached before the frame is
    // presented. A fast bundle settles the page within a frame or two of the
    // first paint, so removing the overlay then left the hold's lead
    // paragraph unrecorded and React's later, smaller paragraph became the
    // route's LCP. Keep the overlay until it has been reported (or a short
    // cap), so the LCP is the first paint of the server markup.
    const PAINT_REPORT_CAP_MS = 500;
    let removing = false;
    const removeOncePainted = () => {
      if (removing) return;
      removing = true;
      // Browsers that never report LCP gain nothing from waiting.
      if (!PerformanceObserver?.supportedEntryTypes?.includes("largest-contentful-paint")) {
        remove();
        return;
      }
      let done = false;
      let observer: PerformanceObserver | undefined;
      const finish = () => {
        if (done) return;
        done = true;
        observer?.disconnect();
        window.clearTimeout(cap);
        remove();
      };
      const cap = window.setTimeout(finish, PAINT_REPORT_CAP_MS);
      try {
        observer = new PerformanceObserver((list) => {
          if (list.getEntries().some((entry) => overlay.contains((entry as PerformanceEntry & { element?: Node | null }).element ?? null))) finish();
        });
        observer.observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        finish();
      }
    };
    // Vite waits for a route's stylesheet only on its first import (the preload
    // above); React.lazy's import then renders at once, so the page can be
    // settled but still unstyled. These are the document's and that route's
    // sheets: later preloads (the palette) do not hold the page. A sheet that
    // errored will not arrive; one that never comes is bounded by the safety
    // net below.
    const sheets = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));
    const handoff = () => {
      if (isSettled() && sheets.every((link) => link.sheet !== null || stylesheetFailed(link))) {
        requestAnimationFrame(removeOncePainted);
      }
    };
    // Link load and error events do not bubble.
    document.addEventListener("load", handoff, true);
    document.addEventListener("error", handoff, true);
    const unsubscribe = queryClient.getQueryCache().subscribe(handoff);
    const rootObserver = new MutationObserver(handoff);
    rootObserver.observe(rootElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-busy"] });
    // Safety net for a page that never settles.  Never uncover an empty root
    // (a resource deep link renders only once its chunk is in): keep the
    // prerender up until React has committed something to show instead.
    const expire = () => {
      if (rootElement.childElementCount === 0) {
        timeout = window.setTimeout(expire, 250);
        return;
      }
      remove();
    };
    let timeout = window.setTimeout(expire, 3000);
    // Wouter's pushState navigations do not emit popstate. Remove the old
    // visual tree synchronously for both navigation forms, then restore the
    // native methods during normal handoff/timeout cleanup — but only while
    // our wrapper is still the installed method (see remove()).
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const originalPushState = history.pushState;
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const originalReplaceState = history.replaceState;
    // A page that only tidies its own address (?utm_source, a saved view,
    // another spelling of the same path) has not left it.
    const samePath = (path: string) => {
      try {
        return decodeURIComponent(path) === decodeURIComponent(initialPathname);
      } catch {
        return path === initialPathname;
      }
    };
    const removeIfLeft = () => {
      if (!samePath(window.location.pathname)) remove();
    };
    const holdPushState: History["pushState"] = function (data, unused, url) {
      const result = originalPushState.call(history, data, unused, url);
      removeIfLeft();
      return result;
    };
    const holdReplaceState: History["replaceState"] = function (data, unused, url) {
      const result = originalReplaceState.call(history, data, unused, url);
      removeIfLeft();
      return result;
    };
    history.pushState = holdPushState;
    history.replaceState = holdReplaceState;
    window.addEventListener("popstate", remove);
    handoff();
  } catch {
    // If anything goes wrong, fall back to the old behavior (React wipes #root).
  }
})();

// Only the server-marked Home tree is hydrated. Crawler-only route HTML keeps
// its established createRoot compatibility path.
if (homeSsr) {
  // The server rendered Home directly, rather than through App's lazy wrapper.
  // Resolve that same component before hydration so React sees the identical
  // tree instead of first suspending on LazyHomeRoute and remounting the SSR
  // boundary.
  void (initialRouteChunk ?? import("./pages/Home")).then(({ default: Home }) => {
    // As a transition, the first render yields between slices. Outside one it
    // is a single task (550 ms on a throttled phone) that a first tap waits for.
    startTransition(() => {
      hydrateRoot(
        rootElement,
        <AppProviders
          queryClient={queryClient}
          dehydratedState={homeSsr.dehydratedState}
          homeBoot={homeSsr.boot}
        >
          <App homeComponent={Home} />
        </AppProviders>,
      );
    });
  }).catch((error) => {
    // Let the normal route error boundary render its existing failure/retry
    // surface if the SSR hydration chunk cannot be loaded. Keep the error
    // explicit: the SSR document was not hydrated successfully.
    console.error("[app] Home SSR hydration import failed; rendering SPA fallback", error);
    createRoot(rootElement).render(
      <AppProviders queryClient={queryClient}>
        <App />
      </AppProviders>,
    );
  });
} else if (/^\/resource\/[^/]+$/.test(window.location.pathname)) {
  // Resource deep links (most search landings) render once their page chunk
  // is in, so the first commit is the page itself, not the route skeleton it
  // would replace. The prerender hold stays on screen meanwhile; a failed
  // chunk falls back to the lazy route and its error/retry surface.
  const render = (ResourceDetail?: ComponentType) =>
    startTransition(() => createRoot(rootElement).render(
      <AppProviders queryClient={queryClient}>
        <App resourceComponent={ResourceDetail} />
      </AppProviders>,
    ));
  import("./pages/ResourceDetail").then(
    ({ default: ResourceDetail }) => render(ResourceDetail),
    () => render(),
  );
} else {
  // Non-SSR routes retain App's lazy Home route and do not load Home here.
  startTransition(() => createRoot(rootElement).render(
    <AppProviders queryClient={queryClient}>
      <App />
    </AppProviders>,
  ));
}
