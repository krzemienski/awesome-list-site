import { useEffect, useRef } from "react";
import type { Resource } from "@shared/schema";
import { trackSelectContent } from "@/lib/analytics";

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
    trackSelectContent("resource", loaded.id, {
      content_name: loaded.title,
      content_category: loaded.category,
    });
    // One event per visit, not per refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded?.id]);
}
