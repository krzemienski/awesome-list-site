import { useEffect, useRef } from "react";
import type { Resource } from "@shared/schema";
import { getAnalyticsConsent, trackSelectContent } from "@/lib/analytics";

const sendView = (resource: Resource, replit?: boolean) =>
  trackSelectContent(
    "resource",
    resource.id,
    { content_name: resource.title, content_category: resource.category },
    replit,
  );

/**
 * Counts one view per resource visit, for analytics and for the signed-in
 * `view` interaction. Pass `loaded` only once the server has answered: a
 * placeholder taken from a list is not a view, as the read may still fail.
 */
export function useResourceViews(
  routeId: number,
  loaded: Resource | undefined,
  userId: string | undefined,
  recordView: (resourceId: number) => void,
) {
  const tracked = useRef<number>();
  const recorded = useRef<{ resourceId: number; userId: string }>();
  // A view sent without a grant, which the consented tools have not seen.
  const awaitingGrant = useRef<{ resourceId: number; replit: boolean | undefined }>();

  // Another address is another visit, except the move from a combined
  // duplicate to the entry that was just counted.
  useEffect(() => {
    if (tracked.current !== routeId) tracked.current = undefined;
    if (recorded.current?.resourceId !== routeId) recorded.current = undefined;
  }, [routeId]);

  useEffect(() => {
    if (!loaded || !userId) return;
    if (recorded.current?.resourceId === loaded.id && recorded.current.userId === userId) return;
    recorded.current = { resourceId: loaded.id, userId };
    recordView(loaded.id);
    // The caller's recordView is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded?.id, userId]);

  useEffect(() => {
    if (!loaded || tracked.current === loaded.id) return;
    tracked.current = loaded.id;
    const consent = getAnalyticsConsent();
    // Without a choice this view reaches Replit Analytics only; after a
    // decline it reaches nobody.
    awaitingGrant.current =
      consent === "granted"
        ? undefined
        : { resourceId: loaded.id, replit: consent === "denied" ? undefined : false };
    sendView(loaded);
    // One event per visit, not per refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded?.id]);

  // Accepting analytics while the page is open counts the view that is on
  // screen, as it does for the page view.
  useEffect(() => {
    if (!loaded) return;
    const replay = () => {
      const pending = awaitingGrant.current;
      if (pending?.resourceId !== loaded.id || getAnalyticsConsent() !== "granted") return;
      awaitingGrant.current = undefined;
      // After the click that granted has also started the tools.
      queueMicrotask(() => sendView(loaded, pending.replit));
    };
    window.addEventListener("analytics-consent-changed", replay);
    return () => window.removeEventListener("analytics-consent-changed", replay);
  }, [loaded]);
}
