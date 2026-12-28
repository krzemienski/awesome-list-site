import { useAuthAction } from "@/hooks/useAuthAction";
import { useRef } from "react";
import { useLocation } from "wouter";
import { createElement, type ReactElement } from "react";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest, ApiError } from "@/lib/queryClient";
import { humanizeApiError } from "@/lib/apiError";
import { signInHrefForCurrentLocation } from "@/lib/returnUrl";
import { notifyCrossTabSync } from "@/lib/crossTabSync";
import { followRestoredControl } from "@/hooks/focus-handoff";
import { useToast, type ToastOptions } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import {
  addGuestBookmark,
  isGuestBookmarked,
  isGuestStorePersistent,
  removeGuestBookmark,
} from "@/lib/guestBookmarks";
import { restoreRemovedBookmark, type RemovedBookmark } from "@/lib/bookmarkRestore";
import {
  trackAuthPromptShown,
  trackGuestBookmarkAdded,
  trackGuestBookmarkRemoved,
  trackResourceSaveToggle,
} from "@/lib/analytics";

// Shared favorite/bookmark toggle logic (Task: consolidate ResourceDetail's
// inline copies with FavoriteButton/BookmarkButton so behavior fixes land on
// every surface at once).
//
// This hook is the single home for:
// - NB-024/NB-059 (run24) latest-wins rapid-click handling: a click landing
//   while a request is in flight flips the UI optimistically and records the
//   DESIRED final state; onSettled fires at most ONE follow-up request to
//   converge — one request per final state, never a queue per click. The
//   baseline for the desired state is what the IN-FLIGHT request will make
//   true (!vars.remove), never a possibly-stale surface state.
// - R2-L09 / BUG-044/026 (run14) anonymous auth gate: signed-out clicks get a
//   toast with a working "Sign in" action preserving the page via ?next=.
// - R4-056 error surfacing: 401 → re-sign-in prompt; anything else → a
//   humanized destructive toast. BUG-038 (run24): 401s are expected, so they
//   are not console.error'd.
// - NB-024 (run18) toast hygiene: the previous toggle toast is dismissed
//   before a new one fires, so rapid toggles never leave a stale toast
//   contradicting the final state.
// - Cache invalidation + R4-081 cross-tab sync after every server-confirmed
//   change.
//
// - MB-04: the bookmark-removed toast and its Undo, for members and guests,
//   so every surface shows one copy and restores the note and collections.
//
// Surface-specific concerns (visuals, add/edit toasts, analytics, optimistic
// state storage — local useState vs. query cache) stay in the calling
// component via the callbacks below.

export interface ToggleVars {
  remove: boolean;
  notes?: string;
}

type ShowToast = (opts: ToastOptions) => void;

interface ResourceToggleOptions {
  resourceId: string | number;
  /** Current UI state as the surface renders it. */
  isActive: boolean;
  /** Flip the surface's optimistic state (local state or query cache). */
  onOptimistic: (next: boolean, vars?: ToggleVars) => void;
  /** Surface-specific success handling: toasts, Undo, analytics, counts. */
  onSuccess?: (data: any, vars: ToggleVars, showToast: ShowToast) => void;
  /** Revert the surface's optimistic state after a failed request. */
  onErrorRevert?: (vars: ToggleVars) => void;
}

interface ToggleConfig {
  listKey: string; // '/api/favorites' | '/api/bookmarks'
  serverField: "isFavorited" | "isBookmarked";
  buildRequest: (
    resourceId: string | number,
    vars: ToggleVars,
  ) => Promise<any>;
  signInTitle: string;
  signInDescription: string;
  expiredDescription: string;
  errorTitle: string;
  errorFallback: string;
  logLabel: string;
  /** Task #329: signed-out clicks save to the on-device guest store instead
   * of dead-ending in a sign-in toast (bookmarks only — favorites stay
   * account-gated). */
  supportsGuestSave?: boolean;
}

function useResourceToggle(
  opts: ResourceToggleOptions,
  config: ToggleConfig,
) {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  // NB-024 (run18): dismiss the previous toggle toast before firing a new one.
  const lastToastRef = useRef<{ dismiss: () => void } | null>(null);
  const showToast: ShowToast = (toastOpts) => {
    lastToastRef.current?.dismiss();
    lastToastRef.current = toast(toastOpts);
  };

  // NB-024/NB-059 (run24): latest-wins desired final state.
  const desiredRef = useRef<boolean | null>(null);

  // Synchronous in-flight tracking: `mutation.isPending` is React state and
  // lags until the next render, so two clicks landing in the same tick both
  // saw pending=false and fired duplicate requests. This ref flips
  // immediately in onMutate, closing that window on every surface.
  const inFlightRef = useRef<ToggleVars | null>(null);

  const signInAction = (onClick: () => void): ReactElement =>
    createElement(ToastAction, { altText: "Sign in", onClick }, "Sign in");

  const goSignIn = () => setLocation(signInHrefForCurrentLocation());

  // Task #329: guest bookmark toggle — same one-click save/undo UX, stored on
  // this device. Guests get plain saves (the notes dialog via
  // interceptActivate stays authed-only); the save toast is the contextual
  // auth prompt, naming exactly what will be kept after sign-in.
  const guestToggle = () => {
    if (isGuestBookmarked(opts.resourceId)) {
      const { removed, count } = removeGuestBookmark(opts.resourceId);
      opts.onOptimistic(false);
      trackGuestBookmarkRemoved(opts.resourceId, count);
      showToast({
        description: "Removed from this device's saves",
        action: createElement(
          ToastAction,
          {
            altText: "Undo removal",
            onClick: () => {
              const restored = addGuestBookmark(opts.resourceId, removed ?? undefined);
              if (restored.ok) {
                opts.onOptimistic(true);
                trackGuestBookmarkAdded(opts.resourceId, restored.count);
                showToast({ description: "Bookmark restored", duration: 2000 });
              }
            },
          },
          "Undo",
        ),
      });
      return;
    }

    const result = addGuestBookmark(opts.resourceId);
    if (!result.ok) {
      if (result.reason === "cap") {
        trackAuthPromptShown("guest_save_cap", result.count);
        showToast({
          title: "This device's saves are full",
          description: `You've saved ${result.count} resources on this device. Sign in and they'll all move to your account, which has no limit.`,
          action: signInAction(goSignIn),
        });
      } else {
        showToast({
          title: config.errorTitle,
          description: config.errorFallback,
          variant: "destructive",
        });
      }
      return;
    }

    opts.onOptimistic(true);
    trackGuestBookmarkAdded(opts.resourceId, result.count);
    trackAuthPromptShown("guest_save_toast", result.count);
    showToast({
      title: "Saved on this device",
      description:
        (result.count === 1
          ? "Your saved resource will move to your account when you sign in."
          : `Your ${result.count} saved resources will move to your account when you sign in.`) +
        (isGuestStorePersistent()
          ? ""
          : " Heads up: browser storage is unavailable, so this save lasts only for this visit."),
      action: signInAction(goSignIn),
    });
  };

  const mutation = useMutation({
    // `vars.remove` is captured at click time so the POST/DELETE decision
    // never depends on the optimistic state flip in onMutate (reading the
    // mutable surface state inside mutationFn caused removals to re-add).
    mutationFn: async (vars: ToggleVars) =>
      config.buildRequest(opts.resourceId, vars),
    onMutate: (vars: ToggleVars) => {
      inFlightRef.current = vars;
      opts.onOptimistic(!vars.remove, vars);
    },
    onSuccess: (data, vars) => {
      void queryClient.invalidateQueries({ queryKey: [config.listKey] });
      // Both key shapes are in use across surfaces — invalidate each.
      void queryClient.invalidateQueries({
        queryKey: [`/api/resources/${opts.resourceId}`],
      });
      void queryClient.invalidateQueries({
        queryKey: ["/api/resources", String(opts.resourceId)],
      });
      // The profile's learning streak counts saves.
      void queryClient.invalidateQueries({ queryKey: ["/api/user/progress"] });
      // R4-081: mirror the change into other open tabs.
      notifyCrossTabSync();
      // Task #232: catalog save/unsave events — tracked HERE (the single
      // toggle choke point) so every surface (buttons, detail page, lists)
      // reports without per-surface wiring. GA equivalents stay in the
      // calling components' onSuccess (legacy naming continuity).
      trackResourceSaveToggle(
        config.serverField === "isBookmarked" ? "bookmark" : "favorite",
        !vars.remove,
        opts.resourceId,
      );
      opts.onSuccess?.(data, vars, showToast);
    },
    onError: (error, vars) => {
      opts.onErrorRevert?.(vars);

      // R4-056: never roll back silently.
      const status = error instanceof ApiError ? error.status : 0;
      if (status === 401) {
        showToast({
          title: config.signInTitle,
          description: config.expiredDescription,
          action: signInAction(goSignIn),
        });
      } else {
        showToast({
          title: config.errorTitle,
          description: humanizeApiError(error, config.errorFallback),
          variant: "destructive",
        });
      }
      // BUG-038 (run24): 401 is an expected signed-out/expired outcome.
      if (status !== 401) {
        console.error(`${config.logLabel} mutation error:`, error);
      }
    },
    onSettled: (data, error, vars) => {
      inFlightRef.current = null;
      // NB-024/NB-059 (run24): converge on the latest desired state with at
      // most one follow-up request.
      const desired = desiredRef.current;
      desiredRef.current = null;
      if (desired === null) return;
      const finalState = error
        ? vars.remove
        : ((data as any)?.[config.serverField] ?? !vars.remove);
      if (desired !== finalState) {
        mutation.mutate({ remove: !desired });
      }
    },
  });

  /**
   * Handle a toggle click. Covers the auth gate and in-flight latest-wins
   * handling; when a fresh request should start, `interceptActivate` (if
   * provided) may claim an activation (e.g. to open a notes dialog) by
   * returning true.
   */
  const toggle = (options?: { interceptActivate?: () => boolean }) => {
    // NB-059/NB-022 (run18): guard in-flight clicks here instead of the
    // native `disabled` attribute — a disabled flip while focused drops
    // focus to body.
    if (inFlightRef.current !== null) {
      if (isAuthenticated) {
        // Baseline is what the IN-FLIGHT request will make true (its
        // target), not the surface state — cached/derived state can be
        // stale until invalidation, making a 2nd rapid click compute the
        // same target as the 1st instead of the inverse.
        const inFlightTarget = !inFlightRef.current.remove;
        const desired =
          desiredRef.current === null ? !inFlightTarget : !desiredRef.current;
        desiredRef.current = desired;
        opts.onOptimistic(desired);
      }
      return;
    }

    // R2-L09: anonymous users get a clear sign-in prompt instead of a
    // confusing failed request — except bookmark saves, which now work for
    // guests via the on-device store (Task #329).
    if (!isAuthenticated) {
      if (config.supportsGuestSave) {
        guestToggle();
        return;
      }
      toast({
        title: config.signInTitle,
        description: config.signInDescription,
        action: signInAction(goSignIn),
      });
      return;
    }

    if (!opts.isActive && options?.interceptActivate?.()) {
      return;
    }

    mutation.mutate({ remove: opts.isActive });
  };

  return {
    toggle: useAuthAction(toggle),
    mutate: mutation.mutate,
    isPending: mutation.isPending,
    showToast,
  };
}

export function useFavoriteToggle(opts: ResourceToggleOptions) {
  return useResourceToggle(opts, {
    listKey: "/api/favorites",
    serverField: "isFavorited",
    buildRequest: (resourceId, vars) =>
      apiRequest(`/api/favorites/${resourceId}`, {
        method: vars.remove ? "DELETE" : "POST",
        credentials: "include",
      }),
    signInTitle: "Sign in to favorite",
    signInDescription:
      "Create an account or sign in to save your favorite resources.",
    expiredDescription:
      "Your session has expired. Please sign in again to save favorites.",
    errorTitle: "Couldn't update favorite",
    errorFallback: "Failed to update favorite status. Please try again.",
    logLabel: "Favorite",
  });
}

export function useBookmarkToggle(opts: ResourceToggleOptions) {
  // The saved row as it was when the removal started: Undo puts back its
  // note, collections and queue state, not just the bookmark. Read before the
  // surface's optimistic flip, which may drop the row from the cache.
  const removedRef = useRef<RemovedBookmark | undefined>(undefined);
  // When the bookmarks list isn't cached the row is read from the server, and
  // the DELETE waits for that read so it can't remove the row first.
  const snapshotRef = useRef<Promise<void> | undefined>(undefined);
  const snapshotLostRef = useRef(false);

  const undoRemoval = async (removed: RemovedBookmark | undefined, showToast: ShowToast) => {
    // Only /bookmarks drops the card, so only it has one to return to.
    const followCard = followRestoredControl(`#bookmark-${opts.resourceId} [data-testid="button-bookmark"]`);
    try {
      const lost = removed === undefined && snapshotLostRef.current;
      const { partial } = await restoreRemovedBookmark(opts.resourceId, removed);
      opts.onOptimistic(true);
      followCard();
      showToast(
        partial || lost
          ? {
              title: "Bookmark restored",
              description: lost
                ? "Its note and collections couldn't be restored."
                : "Some collections or queue settings couldn't be restored.",
              variant: "destructive",
            }
          : { description: "Bookmark restored", duration: 2000 },
      );
    } catch {
      showToast({
        title: "Error",
        description: "Couldn't restore the bookmark. Please try again.",
        variant: "destructive",
      });
    }
  };

  const { isAuthenticated } = useAuth();

  return useResourceToggle({
    ...opts,
    onOptimistic: (next, vars) => {
      // Guests have no server list (it answers 401); guestToggle keeps its own
      // Undo snapshot from the device store.
      if (!next && isAuthenticated) {
        const sameRow = (entry: { id: number | string }) => String(entry.id) === String(opts.resourceId);
        const cached = queryClient.getQueryData<(RemovedBookmark & { id: number | string })[]>(["/api/bookmarks"]);
        removedRef.current = cached?.find(sameRow);
        snapshotLostRef.current = false;
        snapshotRef.current = undefined;
        if (!cached) {
          snapshotRef.current = apiRequest("/api/bookmarks", { credentials: "include" })
            .then((rows: (RemovedBookmark & { id: number | string })[]) => {
              removedRef.current = rows.find(sameRow);
            })
            .catch(() => {
              snapshotLostRef.current = true;
            });
        }
      }
      opts.onOptimistic(next, vars);
    },
    onSuccess: (data, vars, showToast) => {
      if (vars.remove) {
        // Run17 BUG-013: removal is one click, so the toast carries Undo.
        const removed = removedRef.current;
        void queryClient.invalidateQueries({ queryKey: ["/api/collections?includeArchived=true"] });
        showToast({
          description: "Removed from bookmarks",
          action: createElement(
            ToastAction,
            {
              altText: "Undo bookmark removal",
              onClick: () => void undoRemoval(removed, showToast),
              // Spread: ToastAction's prop type has no data-* attributes.
              ...{ "data-testid": "button-undo-bookmark-removal" },
            },
            "Undo",
          ),
        });
      }
      opts.onSuccess?.(data, vars, showToast);
    },
  }, {
    listKey: "/api/bookmarks",
    serverField: "isBookmarked",
    buildRequest: async (resourceId, vars) => {
      if (vars.remove) {
        await snapshotRef.current;
        return apiRequest(`/api/bookmarks/${resourceId}`, {
          method: "DELETE",
          credentials: "include",
        });
      }
      return apiRequest(`/api/bookmarks/${resourceId}`, {
        method: "POST",
        body: JSON.stringify(
          vars.notes !== undefined ? { notes: vars.notes } : {},
        ),
        credentials: "include",
      });
    },
    signInTitle: "Sign in to bookmark",
    signInDescription:
      "Create an account or sign in to save resources to your bookmarks.",
    expiredDescription:
      "Your session has expired. Please sign in again to save resources.",
    errorTitle: "Couldn't update bookmark",
    errorFallback: "Failed to update bookmark. Please try again.",
    logLabel: "Bookmark",
    supportsGuestSave: true,
  });
}
