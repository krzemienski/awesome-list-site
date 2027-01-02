import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import {
  getAnalyticsConsent,
  trackError,
  trackPageView,
  trackPageEngagement,
  trackPerformance,
} from '../lib/analytics';
import {
  isCancelledRequestError,
  isForeignScriptError,
  syncReplitPageviewOptOut,
} from '../lib/analytics-suppression';
import { whenPageTitleSettles } from '../lib/page-title';
import { performancePageType } from '@shared/doc-template';

// Web vitals describe the document they measured, and CLS and INP are
// reported only when the page is hidden, often after SPA navigations. So the
// page type comes from the metric's own navigationURL (web-vitals README: use
// it "rather than assuming the current URL is the page URL"), falling back to
// the landing path read when this module first evaluated.
const LANDING_PATH = typeof window === 'undefined' ? '/' : window.location.pathname;
const pageTypeOf = (metric: { navigationURL?: string }) => {
  if (metric.navigationURL) {
    try {
      return performancePageType(new URL(metric.navigationURL, window.location.origin).pathname);
    } catch {
      // Fall through to the landing path.
    }
  }
  return performancePageType(LANDING_PATH);
};

// Single source of GA4 page views + page-engagement duration.
// gtag is configured with send_page_view:false, so page_view is fired here on
// initial mount AND on every route change — one per page that was shown.
export const useAnalytics = () => {
  const [location] = useLocation();
  const prevLocationRef = useRef<string | null>(null);
  const enterTimeRef = useRef<number>(Date.now());
  const vitalsStartedRef = useRef(false);

  useEffect(() => {
    if (prevLocationRef.current === location) return;

    const now = Date.now();

    // Emit engagement for the page we're leaving (skipped on initial mount).
    if (prevLocationRef.current !== null) {
      trackPageEngagement(prevLocationRef.current, now - enterTimeRef.current);
    }

    // Before the page view: Replit's tracker records soft navigations ~300 ms
    // after the URL changes, so a QA path must opt out of it right away.
    syncReplitPageviewOptOut();
    const isInitial = prevLocationRef.current === null;
    prevLocationRef.current = location;
    enterTimeRef.current = now;
    // Initial mount and every subsequent change fire one page_view. The server
    // sent the first page's title; a later page is counted once it has set its
    // own, so a page left before that is not a view.
    if (isInitial) {
      trackPageView(location);
      return;
    }
    return whenPageTitleSettles(() => trackPageView(location));
  }, [location]);

  // Replit's tracker learns about SPA navigations only through its
  // pushState/replaceState wrappers and has no popstate listener, so after
  // Back/Forward it recorded no page view. A same-URL, same-state replaceState
  // hands it the current URL; without the tracker the call changes nothing.
  // Custom events do not rely on this: replitTrack stamps each one with the
  // URL it fired on.
  useEffect(() => {
    const announceTraversal = () => {
      syncReplitPageviewOptOut();
      window.history.replaceState(window.history.state, '', window.location.href);
    };
    window.addEventListener('popstate', announceTraversal);
    return () => window.removeEventListener('popstate', announceTraversal);
  }, []);

  // Flush engagement for the active page when the tab is hidden or closed.
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === 'hidden' && prevLocationRef.current !== null) {
        const now = Date.now();
        trackPageEngagement(prevLocationRef.current, now - enterTimeRef.current);
        enterTimeRef.current = now; // avoid double-counting if the tab returns
      }
    };
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  // Web vitals and error capture start unless the visitor declined: they
  // reach Replit Analytics (cookie-free; errors as their type only) before a
  // choice and GA4 only after a grant. The web-vitals callbacks do not expose an
  // unsubscribe API, so their observers are started once per page; track()
  // still checks the current consent if a visitor declines later.
  useEffect(() => {
    let errorsAttached = false;

    const messageShapeOf = (message: unknown): string => {
      const text = typeof message === 'string' ? message.trim() : '';
      if (!text) return 'empty';
      const length = text.length <= 40 ? 'short' : text.length <= 160 ? 'medium' : 'long';
      const source = /https?:\/\//i.test(text) ? 'url' : 'text';
      const query = /[?&][^\s=]+=/i.test(text) ? '-query' : '';
      return `${length}-${source}${query}`;
    };

    const startCapture = () => {
      const consent = getAnalyticsConsent();
      if (consent === 'denied') return;

      if (!vitalsStartedRef.current) {
        vitalsStartedRef.current = true;
        // Fetched now, outside the first load. The observers read what the
        // browser kept from before the library arrives, with limits listed in
        // docs/ANALYTICS.md (`performance`). Without the file this visit sends
        // no vitals and nothing else changes.
        void import('web-vitals').then(
          ({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
            onLCP((metric) => trackPerformance('lcp', metric.value, pageTypeOf(metric)));
            onCLS((metric) => trackPerformance('cls', metric.value, pageTypeOf(metric)));
            onINP((metric) => trackPerformance('inp', metric.value, pageTypeOf(metric)));
            onFCP((metric) => trackPerformance('fcp', metric.value, pageTypeOf(metric)));
            onTTFB((metric) => trackPerformance('ttfb', metric.value, pageTypeOf(metric)));
          },
          () => {},
        );
      }

      if (!errorsAttached) {
        window.addEventListener('error', handleError);
        window.addEventListener('unhandledrejection', handleUnhandledRejection);
        errorsAttached = true;
      }
    };

    // Only send a safe message shape: raw browser messages can include copied
    // text, route/query values, or third-party URLs.
    const handleError = (event: ErrorEvent) => {
      if (isForeignScriptError(event)) return;
      trackError(
        'javascript_error',
        messageShapeOf(event.message),
        { kind: 'error', error: event.error, filename: event.filename, lineno: event.lineno, colno: event.colno },
      );
    };
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isCancelledRequestError(event.reason)) return;
      trackError(
        'unhandled_promise_rejection',
        messageShapeOf(event.reason instanceof Error ? event.reason.message : event.reason),
        { kind: 'error', error: event.reason },
      );
    };

    const handleConsentChange = () => {
      startCapture();
      if (getAnalyticsConsent() === 'denied' && errorsAttached) {
        window.removeEventListener('error', handleError);
        window.removeEventListener('unhandledrejection', handleUnhandledRejection);
        errorsAttached = false;
      }
    };

    startCapture();
    window.addEventListener('analytics-consent-changed', handleConsentChange);
    return () => {
      window.removeEventListener('analytics-consent-changed', handleConsentChange);
      if (errorsAttached) {
        window.removeEventListener('error', handleError);
        window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      }
    };
  }, []);
};
