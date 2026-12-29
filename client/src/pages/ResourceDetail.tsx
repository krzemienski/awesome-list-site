import StatePanel, { RetryButton } from "@/components/layout/StatePanel";
import { useParams, Link, useLocation } from "wouter";
import { useHistoryState } from "wouter/use-browser-location";
import { hasInAppHistory, readJourneyStepOrigin } from "@/lib/nav-history";
import { signInHrefForCurrentLocation } from "@/lib/returnUrl";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState, useEffect, useMemo, useRef, Fragment, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import SEOHead from "@/components/layout/SEOHead";
import { resourceSeoDescription } from "@shared/seo-templates";
import { parseRouteId } from "@shared/route-id";
import NotFound, { type RemovedResource } from "@/pages/not-found";
import { categoryGlyph } from "@/lib/category-glyph";
import {
  ArrowLeft,
  ExternalLink,
  Calendar,
  FolderTree,
  Bookmark,
  Heart,
  Share2,
  Edit,
  Tag,
  Image as ImageIcon,
  Link2,
  Clock,
  ChevronRight,
  TrendingUp,
  NotebookPen
} from "lucide-react";
import BookmarkNotesDialog from "@/components/resource/BookmarkNotesDialog";
import { labeledToggleName } from "@/lib/a11y-labels";
import ReportLinkAction from "@/components/resource/ReportLinkAction";
import ResourceOnwardPaths from "@/components/resource/ResourceOnwardPaths";
import ResourceTopNextSteps, { TOP_SURFACE } from "@/components/resource/ResourceTopNextSteps";
import { resourceAlternatives, LOWER_RELATED_LIMIT, type RelatedResponse } from "@/lib/resource-alternatives";
import { useAuth } from "@/hooks/useAuth";
import { hasClerkSessionHint } from "@/lib/clerk-bridge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, ApiError } from "@/lib/queryClient";
import { useFavoriteToggle, useBookmarkToggle } from "@/hooks/useResourceToggle";
import {
  trackSelectContent,
  trackShare,
  trackResourceFavorite,
  trackResourceClick,
  type ResourceLinkPlacement,
  trackRelatedResourceOpened,
  trackResourceNextStepClicked,
  type NextStepPlacement,
} from "@/lib/analytics";
import { flushAmplitude } from "@/lib/amplitude";
import { trackCollectionMembershipResults } from "@/lib/analytics-collections";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { formatAdminDate } from "@/lib/utils";
import { fetchAwesomeListNav } from "@/lib/static-data";
import { Blurhash } from "react-blurhash";
import type { Resource } from "@shared/schema";
import OfflinePageState from "@/components/layout/OfflinePageState";
import { queryUnavailableReason } from "@/lib/query-availability";
import type { BookmarkCollection } from "@/types/bookmarks";
import { useGuestBookmarkIds } from "@/lib/guestBookmarks";
import type { RemovedBookmark } from "@/lib/bookmarkRestore";
import { resourceFactsSummary } from "@shared/seo-content-templates";
import { resourceDecision } from "@shared/resourceDecision";
import {
  RESOURCE_FORMAT_LABELS,
  RESOURCE_PROVIDER_LABELS,
  RESOURCE_SKILL_LEVEL_LABELS,
  type ResourceFormat,
  type ResourceProvider,
  type ResourceSkillLevel,
} from "@shared/resourceFacets-core";
import { tagDisplayName, tagLandingPath, uniqueTags } from "@shared/tagNormalize";
import { RESOURCE_KIND_LABELS, type ResourceKind } from "@shared/resourceKinds-core";
import { findCachedResource } from "@/lib/cached-resource";
import "@/styles/pages/resource.css";

// Match resource cards: fetch the editor and form dependencies only on demand.
const SuggestEditDialog = lazy(() =>
  import("@/components/ui/suggest-edit-dialog").then(({ SuggestEditDialog }) => ({
    default: SuggestEditDialog,
  })),
);

const VariantResourceAction = import.meta.env.VITE_CONTACT_VARIANT === "d"
  ? lazy(() => import("@/components/contact/contact-resource-action").then((module) => ({ default: module.ContactResourceAction })))
  : null;


function ContactResourceAction(props: { onSuggestEdit: () => void; fallback: ReactNode }) {
  return VariantResourceAction ? (
    <Suspense fallback={props.fallback}><VariantResourceAction {...props} /></Suspense>
  ) : <>{props.fallback}</>;
}

// Runs `task` exactly once, after the frame the tap produced, so vendor SDK
// work never sits between a tap and its paint. The Visit CTA opens a new tab,
// which hides this one and stops requestAnimationFrame; iOS Safari also
// suspends timers. The first hide or pagehide runs the task if it is still
// pending and always flushes the Amplitude queue, even when the task already
// ran while the page was visible. The listeners expire after ten seconds.
const LEAVE_WATCH_MS = 10000;

function runAfterPaint(task: () => void) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    task();
  };
  const stopWatching = () => {
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", onLeave);
    clearTimeout(expiry);
  };
  const onLeave = () => {
    stopWatching();
    run();
    flushAmplitude();
  };
  const onHide = () => {
    if (document.visibilityState === "hidden") onLeave();
  };
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onLeave);
  const expiry = setTimeout(stopWatching, LEAVE_WATCH_MS);
  requestAnimationFrame(() => setTimeout(run, 0));
  setTimeout(run, 250);
}

// The 410 body of an archived resource; anything else is a plain missing page.
function parseRemovedResource(body: string): RemovedResource | undefined {
  try {
    const data: unknown = JSON.parse(body);
    if (!data || typeof data !== "object") return undefined;
    const { status, title, category, subcategory, related } = data as Record<string, unknown>;
    if (status !== "archived" || typeof title !== "string") return undefined;
    return {
      title,
      category: (category ?? null) as RemovedResource["category"],
      subcategory: (subcategory ?? null) as RemovedResource["subcategory"],
      related: Array.isArray(related) ? (related as RemovedResource["related"]) : [],
    };
  } catch {
    return undefined;
  }
}

export default function ResourceDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated, isAuthPending } = useAuth();
  // A returning member gets the short labels from the first paint, so the
  // buttons do not shrink and slide away from an early click.
  const showGuestNotes = !isAuthenticated && !(isAuthPending && hasClerkSessionHint());
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const journeyStep = readJourneyStepOrigin(useHistoryState<unknown>());
  const [suggestEditOpen, setSuggestEditOpen] = useState(false);
  // Keyed by src: the page stays mounted across /resource/:id navigations.
  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  const [failedImage, setFailedImage] = useState<string | null>(null);

  // A malformed id ("abc", "0", "1.5", past int4) names no resource: render
  // the not-found page without asking the API, which would answer 400.
  const validId = parseRouteId(id) !== null;
  const resourceQuery = useQuery<Resource & { resolvedKind?: ResourceKind; featured?: boolean }>({
    queryKey: ['/api/resources', id],
    queryFn: () => apiRequest(`/api/resources/${id}`, { method: "GET" }),
    enabled: validId,
    // In-app visits render from the list the link was in while the detail
    // request runs (direct visits arrive seeded from the server document).
    placeholderData: () =>
      validId
        ? (findCachedResource(queryClient, Number(id), ['/api/resources', id]) as
            | (Resource & { resolvedKind?: ResourceKind; featured?: boolean })
            | undefined)
        : undefined,
  });
  const { data: resource, isLoading, error } = resourceQuery;
  const resourceGone = error instanceof ApiError && error.status === 410;
  const resourceMissing = !validId || (error instanceof ApiError && error.status === 404) || resourceGone;

  // An in-app link to a combined duplicate loads the kept entry: show its address
  // too, as the server's 301 does for direct visits.
  const loadedId = resource?.id;
  useEffect(() => {
    if (loadedId && validId && loadedId !== Number(id)) setLocation(`/resource/${loadedId}`, { replace: true });
  }, [loadedId, id, validId, setLocation]);

  const { data: favorites } = useQuery<Resource[]>({
    queryKey: ['/api/favorites'],
    enabled: isAuthenticated
  });

  // BUG-021 (run25): /api/bookmarks items carry the user's saved notes.
  const { data: bookmarks } = useQuery<
    (Resource & RemovedBookmark)[]
  >({
    queryKey: ['/api/bookmarks'],
    enabled: isAuthenticated
  });

  // Category-path links resolve from the cached taxonomy tree (shared with
  // the sidebar) because DB slugs are NOT always slugify(name) —
  // de-duplicated sub-subcategories carry "-sc<id>" suffixes. If a name is
  // absent from that authoritative tree, keep its chip as text rather than
  // guessing a route.
  const { data: awesomeListTree, isLoading: navTreeLoading } = useQuery<{
    categories?: {
      name: string;
      slug?: string;
      subcategories?: {
        name: string;
        slug?: string;
        subSubcategories?: { name: string; slug?: string }[];
      }[];
    }[];
  }>({
    // R4-033 (run21): same cache entry as App.tsx — no second download.
    // Run22 BUG-008: slug resolution only needs names+slugs, so this now
    // rides the ~few-KB nav tree instead of the 2.7MB corpus.
    queryKey: ["awesome-list-nav"],
    queryFn: fetchAwesomeListNav,
    staleTime: 1000 * 60 * 60,
  });

  const taxonomySlugs = useMemo(() => {
    const out: { category?: string; subcategory?: string; subSubcategory?: string } = {};
    if (!awesomeListTree?.categories || !resource) return out;
    for (const cat of awesomeListTree.categories) {
      if (cat.name !== resource.category) continue;
      out.category = cat.slug;
      for (const sub of cat.subcategories || []) {
        if (sub.name !== resource.subcategory) continue;
        out.subcategory = sub.slug;
        if (resource.subSubcategory) {
          const ss = (sub.subSubcategories || []).find(
            (s) => s.name === resource.subSubcategory,
          );
          out.subSubcategory = ss?.slug;
        }
        return out;
      }
    }
    return out;
  }, [awesomeListTree, resource]);

  const relatedQuery = useQuery<RelatedResponse>({
    queryKey: ['/api/resources', id, 'related'],
    queryFn: () => apiRequest(`/api/resources/${id}/related`, { method: "GET" }),
    // The resource is usually here at once (seeded by the server document, or
    // from the list the link was in); a missing or removed one asks nothing.
    enabled: validId && resource !== undefined
  });
  const relatedResources = relatedQuery.data;

  // Task #329: signed-out visitors derive saved state from the on-device
  // guest store (the authed /api/bookmarks query above is disabled for them).
  const guestBookmarkIds = useGuestBookmarkIds();
  const numericId = parseInt(id || '0');
  const isFavorite = favorites?.some(f => f.id === numericId) ?? false;
  const bookmarkedEntry = bookmarks?.find(b => b.id === numericId);
  const isBookmarked = isAuthenticated
    ? !!bookmarkedEntry
    : guestBookmarkIds.has(numericId);
  const bookmarkNotes = bookmarkedEntry?.notes ?? "";

  // BUG-061 (run25): the detail page used to instant-toggle bookmarks while
  // cards opened a notes dialog — both entry points now share
  // BookmarkNotesDialog (add on bookmark, pen-edit on existing notes).
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [notesDialogMode, setNotesDialogMode] = useState<"add" | "edit">("add");
  const [tempNotes, setTempNotes] = useState("");
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<number[]>([]);
  const originalCollectionIdsRef = useRef<number[]>([]);
  const desiredCollectionIdsRef = useRef<number[]>([]);
  const saveModeRef = useRef<"add" | "edit">("add");
  const bookmarkButtonRef = useRef<HTMLButtonElement>(null);
  const emptiedNoteRef = useRef(false);
  const { data: collections = [], isLoading: collectionsLoading } =
    useQuery<BookmarkCollection[]>({
      queryKey: ["/api/collections?includeArchived=true"],
      enabled: isAuthenticated && notesDialogOpen,
      staleTime: 60_000,
    });

  // Optimistic state lives in the query cache lists here (not local state):
  // flip the cached list membership so isFavorite/isBookmarked re-derive.
  const flipCachedList = (listKey: string, next: boolean) => {
    if (!resource) return;
    queryClient.setQueryData<Resource[]>([listKey], (old) => {
      const list = old ?? [];
      return next
        ? (list.some(r => r.id === numericId) ? list : [...list, resource])
        : list.filter(r => r.id !== numericId);
    });
  };

  // NB-024/NB-059 (run24): latest-wins rapid-click handling, auth gate,
  // error surfacing, invalidation and cross-tab sync all live in the shared
  // useFavoriteToggle/useBookmarkToggle hooks (same behavior as
  // FavoriteButton/BookmarkButton) — only toasts, Undo and analytics are
  // page-specific here.
  const favorite = useFavoriteToggle({
    resourceId: id || '',
    isActive: isFavorite,
    onOptimistic: (next) => flipCachedList('/api/favorites', next),
    onSuccess: (_data, vars, showToast) => {
      if (resource) {
        trackResourceFavorite(resource.title, resource.category ?? 'uncategorized', vars.remove ? 'remove' : 'add');
      }
      showToast({
        title: vars.remove ? "Removed from favorites" : "Added to favorites",
        description: vars.remove ? "Resource removed from your favorites" : "Resource saved to your favorites"
      });
    },
    onErrorRevert: () => {
      // Cache truth is server-side — refetch the list instead of guessing.
      void queryClient.invalidateQueries({ queryKey: ['/api/favorites'] });
    },
  });

  const bookmark = useBookmarkToggle({
    resourceId: id || '',
    isActive: isBookmarked,
    onOptimistic: (next) => {
      // Guests: saved state re-derives from the guest store — don't seed the
      // disabled authed list cache with guest flips.
      if (isAuthenticated) flipCachedList('/api/bookmarks', next);
    },
    onSuccess: (_data, vars, showToast) => {
      // The removed toast and its Undo come from useBookmarkToggle.
      if (!vars.remove) {
        showToast(
          saveModeRef.current === "edit"
            ? { title: "Notes saved", description: "Your bookmark notes were updated" }
            : { title: "Added to bookmarks", description: "Resource saved to your bookmarks" },
        );
        const original = new Set(originalCollectionIdsRef.current);
        const desired = new Set(desiredCollectionIdsRef.current);
        const additions = Array.from(desired).filter((collectionId) => !original.has(collectionId));
        const removals = Array.from(original).filter((collectionId) => !desired.has(collectionId));
        if (additions.length || removals.length) {
          // Read now: saveModeRef resets to "add" before the requests settle.
          const dialogMode = saveModeRef.current;
          void Promise.allSettled([
            ...additions.map((collectionId) =>
              apiRequest(`/api/collections/${collectionId}/items/${id}`, {
                method: "POST",
              }),
            ),
            ...removals.map((collectionId) =>
              apiRequest(`/api/collections/${collectionId}/items/${id}`, {
                method: "DELETE",
              }),
            ),
          ]).then((results) => {
            trackCollectionMembershipResults({
              resourceId: id,
              additions,
              removals,
              results,
              source: "resource_detail",
              dialogMode,
            });
            void queryClient.invalidateQueries({ queryKey: ["/api/bookmarks"] });
            void queryClient.invalidateQueries({
              queryKey: ["/api/collections?includeArchived=true"],
            });
            if (results.some((result) => result.status === "rejected")) {
              toast({
                title: "Bookmark saved",
                description:
                  "Some collection choices couldn't be updated. Open the bookmark again to retry.",
                variant: "destructive",
              });
            }
          });
        }
      }
      saveModeRef.current = "add";
      setNotesDialogOpen(false);
      setTempNotes("");
    },
    onErrorRevert: () => {
      void queryClient.invalidateQueries({ queryKey: ['/api/bookmarks'] });
    },
  });

  const handleSaveWithNotes = () => {
    saveModeRef.current = notesDialogMode;
    emptiedNoteRef.current = notesDialogMode === "edit" && !tempNotes.trim();
    desiredCollectionIdsRef.current = selectedCollectionIds;
    bookmark.mutate({ notes: tempNotes, remove: false });
  };

  const handleSaveWithoutNotes = () => {
    saveModeRef.current = notesDialogMode;
    desiredCollectionIdsRef.current = selectedCollectionIds;
    bookmark.mutate({ remove: false });
  };

  const handleEditNotesClick = () => {
    setNotesDialogMode("edit");
    emptiedNoteRef.current = false;
    setTempNotes(bookmarkNotes);
    const current = bookmarkedEntry?.collectionIds ?? [];
    originalCollectionIdsRef.current = current;
    setSelectedCollectionIds(current);
    setNotesDialogOpen(true);
  };

  // R2-L09: anonymous users get a clear sign-in prompt instead of a
  // confusing failed request. BUG-044/026 (run14): the toast now carries a
  // working "Sign in" action (was a dead end) that preserves the current page
  // via ?next= — the same gate pattern used across favorite/bookmark surfaces.
  const signInAction = (
    <ToastAction
      altText="Sign in"
      onClick={() => setLocation(signInHrefForCurrentLocation())}
    >
      Sign in
    </ToastAction>
  );

  const handleFavoriteClick = () => favorite.toggle();
  // BUG-061 (run25): bookmarking here opens the same notes dialog as the
  // cards (the hook still auth-gates and handles rapid re-clicks first).
  const handleBookmarkClick = () =>
    bookmark.toggle({
      interceptActivate: () => {
        setNotesDialogMode("add");
        setTempNotes("");
        originalCollectionIdsRef.current = [];
        setSelectedCollectionIds([]);
        setNotesDialogOpen(true);
        return true;
      },
    });

  // BUG-028 (run19): Suggest Edit used to open the dialog (which showed its own
  // sign-in wall) while Favorite/Bookmark toast — one auth-gate pattern now:
  // logged-out clicks get the same toast + Sign in action everywhere.
  const showSuggestEditSignInToast = () => {
    toast({
      title: "Sign in to suggest edits",
      description: "Create an account or sign in to propose changes to this resource.",
      action: signInAction,
    });
  };
  // A click before the auth check answers must not be judged on the
  // provisional "signed out" value: open the dialog (it shows a checking
  // state), then settle once auth resolves — form for members, toast for
  // visitors.
  const [suggestEditAwaitingAuth, setSuggestEditAwaitingAuth] = useState(false);
  const handleSuggestEditClick = () => {
    if (isAuthPending) {
      setSuggestEditAwaitingAuth(true);
      setSuggestEditOpen(true);
      return;
    }
    if (!isAuthenticated) {
      showSuggestEditSignInToast();
      return;
    }
    setSuggestEditOpen(true);
  };
  useEffect(() => {
    if (!suggestEditAwaitingAuth || isAuthPending) return;
    setSuggestEditAwaitingAuth(false);
    if (!isAuthenticated) {
      setSuggestEditOpen(false);
      showSuggestEditSignInToast();
    }
    // showSuggestEditSignInToast is recreated each render; the transition
    // out of the pending state is the only trigger that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestEditAwaitingAuth, isAuthPending, isAuthenticated]);
  const handleSuggestEditOpenChange = (open: boolean) => {
    if (!open) setSuggestEditAwaitingAuth(false);
    setSuggestEditOpen(open);
  };

  const trackInteraction = useMutation({
    mutationFn: async (variables: {
      resourceId: string;
      interactionType: string;
      interactionValue?: number;
      metadata?: any;
      // The Visit click is sent as the page hides; keepalive lets the request
      // outlive an unload. Other callers keep a plain fetch.
      keepalive?: boolean;
    }) => {
      const { keepalive, ...interaction } = variables;
      return apiRequest("/api/interactions", {
        method: "POST",
        keepalive,
        body: JSON.stringify({
          userId: user?.id,
          ...interaction
        }),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["/api/user/continue-learning"] });
    },
  });

  // Track page view when resource loads
  useEffect(() => {
    if (resource && user?.id) {
      trackInteraction.mutate({
        resourceId: resource.id.toString(),
        interactionType: "view",
        metadata: { timestamp: new Date().toISOString() }
      });
    }
    // One view per resource per user; refetches of the same resource and the
    // mutation object's per-render identity must not log extra views.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource?.id, user?.id]);

  // GA4 select_content — fires for all visitors when a resource detail loads.
  useEffect(() => {
    if (resource) {
      trackSelectContent('resource', resource.id, {
        content_name: resource.title,
        content_category: resource.category,
      });
    }
    // One select_content event per resource, not per refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource?.id]);

  const handleShare = async () => {
    const url = window.location.href;
    const canWebShare = typeof navigator.share === 'function';
    if (resource) {
      trackShare(canWebShare ? 'web_share' : 'clipboard', 'resource', resource.id);
    }
    if (canWebShare) {
      try {
        await navigator.share({
          title: resource?.title,
          text: resource?.description || `Check out ${resource?.title}`,
          url: url
        });
      } catch (err) {
        // Closing the share sheet is a choice, not a failure: change nothing.
        if ((err as Error).name === 'AbortError') return;
        // The share failed: fall back to the clipboard.
        try {
          await navigator.clipboard.writeText(url);
          toast({
            title: "Link copied",
            description: "Resource link copied to clipboard"
          });
        } catch {
          toast({
            title: "Unable to share",
            description: "Please copy the URL manually",
            variant: "destructive"
          });
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast({
          title: "Link copied",
          description: "Resource link copied to clipboard"
        });
      } catch {
        toast({
          title: "Unable to copy",
          description: "Please copy the URL manually from the address bar",
          variant: "destructive"
        });
      }
    }
  };

  // Run16 BUG-020: the Visit Resource CTAs are real anchors now (Button
  // asChild), so navigation is native and can never silently no-op;
  // middle-click/cmd-click also work. The click handler records the visit
  // and fires the toast.
  const handleVisitResource = (placement: ResourceLinkPlacement) => {
    // The toast renders the Toaster, and React flushes a discrete click's
    // updates synchronously, so it waits for runAfterPaint with the analytics
    // work. When the new tab hides this one, the toast mounts as the page
    // hides and is still on screen when the visitor switches back.
    runAfterPaint(() => {
      if (resource) {
        trackResourceClick(
          resource.title,
          resource.url,
          resource.category ?? "uncategorized",
          "resource_detail",
          placement,
        );
        // The analytics event above never reaches the user's interaction
        // history; record the visit there like the page view.
        if (user?.id) {
          trackInteraction.mutate({
            resourceId: resource.id.toString(),
            interactionType: "click",
            metadata: { source: "visit" },
            keepalive: true,
          });
        }
      }
      toast({
        title: "Opening resource",
        description: "Opening in a new tab"
      });
    });
  };

  // BUG-011 (run14): related cards are real anchors now. Plain left-clicks are
  // intercepted for SPA navigation (after tracking); modified clicks
  // (cmd/ctrl/shift/middle) fall through to native anchor behavior so
  // open-in-new-tab works.
  const followRelatedLink = (e: React.MouseEvent<HTMLAnchorElement>, relatedResourceId: number) => {
    // Interaction history is per member; guests would only collect a 401.
    if (user?.id) {
      trackInteraction.mutate({
        resourceId: relatedResourceId.toString(),
        interactionType: "click",
        metadata: { source: "related-resources", fromResourceId: id }
      });
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setLocation(`/resource/${relatedResourceId}`);
  };

  const handleRelatedResourceClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    relatedResource: { id: number; score?: number },
    position: number,
  ) => {
    trackRelatedResourceOpened(relatedResource.id, id, position, relatedResource.score);
    followRelatedLink(e, relatedResource.id);
  };

  const handleTopRelatedClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    relatedResource: { id: number },
    position: number,
    placement: NextStepPlacement,
  ) => {
    trackResourceNextStepClicked(TOP_SURFACE, id, { kind: "related", targetId: relatedResource.id, position }, placement);
    followRelatedLink(e, relatedResource.id);
  };

  const metadata = resource?.metadata as Record<string, any> | undefined;
  const ogImage = metadata?.ogImage && failedImage !== metadata.ogImage ? metadata.ogImage : null;
  // Imported rows store this state in metadata; feed projections may also
  // expose an additive top-level flag. Accept both public response shapes.
  const isFeatured =
    resource?.featured === true ||
    metadata?.featured === true ||
    metadata?.featured === "true";
  const scrapedTitle = metadata?.scrapedTitle || metadata?.ogTitle;
  const scrapedDescription = metadata?.scrapedDescription || metadata?.ogDescription;
  const urlScraped = metadata?.urlScraped;
  const tags = metadata?.tags as string[] | undefined;
  const shownTags = uniqueTags(tags);

  // P-07: only surface provider/format/skill rows that are actually classified.
  // When every dimension is "unknown" the metadata list collapses to a single
  // "Not yet classified" note instead of three identical filler rows.
  const classificationRows = [
    { label: "Provider", raw: resource?.provider, labels: RESOURCE_PROVIDER_LABELS },
    { label: "Format", raw: resource?.resourceFormat, labels: RESOURCE_FORMAT_LABELS },
    { label: "Skill level", raw: resource?.skillLevel, labels: RESOURCE_SKILL_LEVEL_LABELS },
  ]
    .filter((row) => row.raw && row.raw !== "unknown")
    .map((row) => ({
      label: row.label,
      value: (row.labels as Record<string, string>)[row.raw as string] ?? String(row.raw),
    }));
  const allUnclassified = classificationRows.length === 0;

  // The closest shelf to this resource: visitors who land here from search
  // want its neighbours first, the whole category second.
  const narrowestCollection = resource?.subSubcategory && taxonomySlugs.subSubcategory
    ? { name: resource.subSubcategory, href: `/sub-subcategory/${taxonomySlugs.subSubcategory}` }
    : resource?.subcategory && taxonomySlugs.subcategory
      ? { name: resource.subcategory, href: `/subcategory/${taxonomySlugs.subcategory}` }
      : null;

  const { top: topRelated, lower: lowerRelated } = resourceAlternatives(relatedResources);
  const pendingCollection = resource?.subSubcategory ?? resource?.subcategory ?? resource?.category;
  const topCollection = narrowestCollection
    ?? (resource?.category && taxonomySlugs.category
      ? { name: resource.category, href: `/category/${taxonomySlugs.category}` }
      : navTreeLoading && pendingCollection ? { name: pendingCollection } : null);

  // The shared not-found page owns the 404 head, h1 and dead-link telemetry.
  if (resourceMissing) {
    return (
      <NotFound
        suggestion={{ label: "Search resources", href: "/search" }}
        reason={resourceGone ? "resource_removed" : "resource_missing"}
        removedResource={error instanceof ApiError && resourceGone ? parseRemovedResource(error.body) : undefined}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto px-0 sm:px-4" aria-busy={true} aria-live="polite">
        {/* BUG-031 (run22): head must swap with the route, not lag behind the
            data fetch — otherwise a soft nav briefly shows the PREVIOUS page's
            title with no canonical. Neutral title now, real title on load. */}
        <SEOHead title="Loading resource" description="Loading resource details on Awesome Video." />
        <h1 className="sr-only">Loading resource…</h1>
        <Skeleton className="h-10 w-32" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (queryUnavailableReason(resourceQuery) === "offline") {
    return <OfflinePageState onRetry={() => void resourceQuery.refetch()} testId="resource-offline" />;
  }

  if (error || !resource) {
    return (
      <StatePanel tone="error" label="Error · unavailable" title="Resource temporarily unavailable" headingLevel={1}
        testId="resource-unavailable"
        actions={<RetryButton onRetry={() => void resourceQuery.refetch()} testId="button-retry-resource" />}>
        We couldn&apos;t load this resource. Please try again.
      </StatePanel>
    );
  }

  const decision = resourceDecision({
    title: resource.title, description: resource.description, url: resource.url,
    topic: resource.subSubcategory ?? resource.subcategory,
    format: classificationRows.find(row => row.label === "Format")?.value,
    level: classificationRows.find(row => row.label === "Skill level")?.value,
  });
  return (
    <div className="resource-detail">
      <SEOHead 
        title={`${resource.title}`}
        description={resourceSeoDescription(resource.title, resource.description)}
      />

      <div className="resource-detail-navigation">
        {/* BUG-011 (run13): "Back" now behaves like a real back button —
            history.back() when there is history; direct/deep-linked visits
            go up to the resource's category (home if it has none). */}
        <Button
          variant="ghost"
          size="sm"
          className="gap-2"
          data-testid="button-back"
          onClick={() => {
            // BUG-013 (run14): history.length lies on deep links (about:blank
            // and the new-tab page count toward it), sending fresh-tab
            // visitors to a blank page. Only go back when the app itself
            // recorded an in-app navigation.
            if (hasInAppHistory() && window.history.length > 1) {
              window.history.back();
            } else {
              setLocation(taxonomySlugs.category ? `/category/${taxonomySlugs.category}` : "/");
            }
          }}
        >
          <ArrowLeft className="h-3 w-3" />
          Back
        </Button>
        {journeyStep && (
          <Link
            href={`/journey/${journeyStep.journeyId}#step-${journeyStep.stepNumber}`}
            className="ml-3 inline-flex min-h-11 items-center text-sm font-medium underline [overflow-wrap:anywhere]"
            data-testid="link-return-to-journey-step"
          >
            Return to step {journeyStep.stepNumber} of {journeyStep.journeyTitle}
          </Link>
        )}
      </div>

      <div className="resource-detail-heading">
        <div className="eyebrow">RESOURCE · DETAIL</div>
        <h1 className="page-title" data-testid="text-resource-title">{resource.title}</h1>
        <div className="shimmer-line resource-detail-rule" aria-hidden="true" />
        <div className="resource-detail-actions resource-decision">
          <Button asChild className="max-w-full h-auto whitespace-normal [overflow-wrap:anywhere]">
            <a href={resource.url} target="_blank" rel="noopener noreferrer"
              onClick={() => handleVisitResource("header")} data-testid="button-visit">
              <span>{decision.label}</span> <ExternalLink size={14} aria-hidden="true" />
            </a>
          </Button>
          <div className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground [overflow-wrap:anywhere]">
            {decision.purpose && <p><strong className="text-foreground">Best for:</strong> <span>{decision.purpose}</span></p>}
            {!decision.label.toLowerCase().includes(decision.host) && <span>{decision.host}</span>}
          </div>
        </div>
        <ResourceTopNextSteps key={id} fromId={id} related={topRelated} loading={relatedQuery.isLoading}
          failed={relatedQuery.isError} collection={topCollection} onRelatedClick={handleTopRelatedClick} />
        <div className="resource-detail-chips">
          {resource.category && (
            <span className="resource-detail-chip-wrap">
              {taxonomySlugs.category
                ? (
                  <Link
                    href={`/category/${taxonomySlugs.category}`}
                    className="resource-detail-chip-link"
                    data-testid="badge-category"
                    onClick={() => trackResourceNextStepClicked(TOP_SURFACE, id, { kind: "category", categorySlug: taxonomySlugs.category! }, "top")}
                  >
                    <span className="chip">
                      <span aria-hidden="true">{categoryGlyph(taxonomySlugs.category || resource.category)}</span>
                      <span className="resource-detail-chip-label">{resource.category}</span>
                    </span>
                  </Link>
                )
                : (
                  <span className="chip" data-testid="badge-category">
                    <span aria-hidden="true">{categoryGlyph(taxonomySlugs.category || resource.category)}</span>
                    <span className="resource-detail-chip-label">{resource.category}</span>
                  </span>
                )}
            </span>
          )}
          {isFeatured && (
            <span className="resource-detail-chip-wrap">
              <span className="chip accent" data-testid="badge-featured">
                <span className="resource-detail-chip-label">★ FEATURED</span>
              </span>
            </span>
          )}
          {/* "other" with no stored kind is the resolver's nothing-matched
              default, not a classification — the details panel already says
              "Not yet classified", so don't contradict it with a chip. */}
          {resource.resolvedKind && !(resource.resolvedKind === "other" && !resource.kind) && (
            <span className="resource-detail-chip-wrap">
              <span className="chip" data-kind-source="resolvedKind" data-testid="badge-kind">
                <span className="resource-detail-chip-label">
                  {RESOURCE_KIND_LABELS[resource.resolvedKind] ?? resource.resolvedKind}
                </span>
              </span>
            </span>
          )}
          {resource.subcategory && (
            <span className="resource-detail-chip-wrap">
              {taxonomySlugs.subcategory
                ? (
                  <Link className="resource-detail-chip-link" href={`/subcategory/${taxonomySlugs.subcategory}`} data-testid="badge-subcategory">
                    <span className="chip">
                      <span className="resource-detail-chip-label">{resource.subcategory}</span>
                    </span>
                  </Link>
                )
                : (
                  <span className="chip" data-testid="badge-subcategory">
                    <span className="resource-detail-chip-label">{resource.subcategory}</span>
                  </span>
                )}
            </span>
          )}
          {resource.subSubcategory && (
            <span className="resource-detail-chip-wrap">
              {taxonomySlugs.subSubcategory
                ? (
                  <Link className="resource-detail-chip-link" href={`/sub-subcategory/${taxonomySlugs.subSubcategory}`} data-testid="badge-sub-subcategory">
                    <span className="chip">
                      <span className="resource-detail-chip-label">{resource.subSubcategory}</span>
                    </span>
                  </Link>
                )
                : (
                  <span className="chip" data-testid="badge-sub-subcategory">
                    <span className="resource-detail-chip-label">{resource.subSubcategory}</span>
                  </span>
                )}
            </span>
          )}
        </div>
      </div>

      <div className="resource-detail-actions" data-testid="resource-actions">
          {/* R2-L09: favorite/bookmark shown to anonymous users too — clicks
              prompt sign-in instead of hiding the affordance. */}
          {/* Pressed state is painted by the aria-pressed rule in resource.css
              (accent ink on an accent wash), so the variant stays outline. */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleFavoriteClick}
            aria-disabled={favorite.isPending}
            aria-busy={favorite.isPending}
            data-testid="button-favorite"
            className="min-h-[44px] px-4"
            aria-pressed={isFavorite}
            aria-label={labeledToggleName(
              `${isFavorite ? "Favorited" : "Favorite"}${showGuestNotes ? " · account" : ""}`,
              showGuestNotes ? "sign in required" : undefined,
            )}
          >
            {/* BUG-050 (run19): labels stay visible at every width — icon-only
                buttons at 375px were mystery meat for sighted mobile users. */}
            <Heart className={`h-4 w-4 mr-2 ${isFavorite ? 'fill-current' : ''}`} />
            <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
            {showGuestNotes && <span className="ml-1.5 text-xs font-normal opacity-70">· account</span>}
          </Button>
          <Button
            ref={bookmarkButtonRef}
            variant="outline"
            size="sm"
            onClick={handleBookmarkClick}
            aria-disabled={bookmark.isPending}
            aria-busy={bookmark.isPending}
            data-testid="button-bookmark"
            className="min-h-[44px] px-4"
            aria-pressed={isBookmarked}
            aria-label={labeledToggleName(
              `${isBookmarked ? "Bookmarked" : "Bookmark"}${showGuestNotes ? " · this device" : ""}`,
              showGuestNotes ? "no sign-in required" : undefined,
            )}
          >
            <Bookmark className={`h-4 w-4 mr-2 ${isBookmarked ? 'fill-current' : ''}`} />
            <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            {showGuestNotes && <span className="ml-1.5 text-xs font-normal opacity-70">· this device</span>}
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => void handleShare()} 
            data-testid="button-share"
            className="min-h-[44px] px-4"
            aria-label="Share this resource"
          >
            <Share2 className="h-4 w-4 mr-2" />
            <span>Share</span>
          </Button>
          <ContactResourceAction
            onSuggestEdit={handleSuggestEditClick}
            fallback={(
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSuggestEditClick} 
                data-testid="button-suggest-edit"
                className="min-h-[44px] px-4"
              >
                <Edit className="h-4 w-4 mr-2" />
                <span>Suggest Edit</span>
              </Button>
            )}
          />
          {/* The server takes reports on published resources only. */}
          {resource.status === "approved" && (
            <ReportLinkAction
              resourceId={resource.id}
              resourceTitle={resource.title}
              isAuthenticated={isAuthenticated}
              signInAction={signInAction}
            />
          )}
      </div>

      {/* BUG-021 (run25): saved bookmark notes render here too (parity with
          the /bookmarks cards), with a pen-edit into the shared dialog. */}
      {isBookmarked && bookmarkNotes && (
        <div className="flex items-start gap-2 mb-4 text-sm text-muted-foreground">
          <NotebookPen className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="min-w-0 italic" data-testid="text-bookmark-notes">
            {bookmarkNotes}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-auto px-2 py-0.5 text-xs shrink-0"
            onClick={handleEditNotesClick}
            aria-label="Edit bookmark notes"
            data-testid="button-edit-bookmark-notes"
          >
            Edit
          </Button>
        </div>
      )}

      <section className="resource-detail-description">
        <h2 className="eyebrow">DESCRIPTION</h2>
        <p data-testid="text-description">
          {resource.description || 'No description available for this resource.'}
        </p>
        {decision.host && (
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleVisitResource("after_description")}
            className="resource-detail-description-visit"
            data-testid="link-visit-after-description"
          >
            <span>{decision.label}</span> <span aria-hidden="true">↗</span>
          </a>
        )}
      </section>

      <BookmarkNotesDialog
        open={notesDialogOpen}
        onOpenChange={setNotesDialogOpen}
        // Emptying the note removes the pen that opened the dialog.
        onCloseAutoFocus={(event) => {
          if (!emptiedNoteRef.current) return;
          event.preventDefault();
          bookmarkButtonRef.current?.focus({ preventScroll: true });
        }}
        mode={notesDialogMode}
        notes={tempNotes}
        onNotesChange={setTempNotes}
        onSaveWithNotes={handleSaveWithNotes}
        onSaveWithoutNotes={handleSaveWithoutNotes}
        isPending={bookmark.isPending}
        collections={collections}
        selectedCollectionIds={selectedCollectionIds}
        onCollectionToggle={(collectionId, selected) =>
          setSelectedCollectionIds((current) =>
            selected
              ? current.includes(collectionId)
                ? current
                : [...current, collectionId]
              : current.filter((existingId) => existingId !== collectionId),
          )
        }
        collectionsLoading={collectionsLoading}
      />

      <ResourceOnwardPaths
        resourceId={resource.id}
        narrowestCollection={narrowestCollection}
        category={resource.category && taxonomySlugs.category
          ? { name: resource.category, href: `/category/${taxonomySlugs.category}` }
          : null}
        pendingCollectionRows={awesomeListTree ? 0 : Number(Boolean(resource.category)) + Number(Boolean(resource.subcategory))}
        tags={tags ?? []}
      />

      {/* Related resources sit directly under the actions: resource pages are
          the main search entry point, and when this list was below the details
          it started a full screen down, so most visitors never saw a next step.
          BUG-011: always render it — an explicit empty state when the related
          endpoint returns no matches, never a missing section. */}
      <section className="resource-detail-related" aria-labelledby="related-resources-heading">
        <Card>
          <CardHeader>
            <h2
              id="related-resources-heading"
              className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2"
            >
              <FolderTree className="h-4 w-4 text-[color:var(--text-3)]" />
              Related Resources
            </h2>
            <CardDescription>
              Resources you might find interesting
            </CardDescription>
          </CardHeader>
          <CardContent
            className="resource-detail-related-body space-y-2"
            style={{ "--related-rows": LOWER_RELATED_LIMIT } as CSSProperties}
          >
            {relatedQuery.isLoading && (
              <>
                <p role="status" className="sr-only">Loading related resources…</p>
                {/* Same markup and line boxes as a loaded row (title + match
                    badge, description, reasons) so the card is already at its
                    loaded height and nothing below it moves when the list lands.
                    */}
                {Array.from({ length: LOWER_RELATED_LIMIT }, (_, index) => (
                  <div
                    key={index}
                    aria-hidden="true"
                    className="resource-detail-related-item block p-3 border border-border min-h-[44px]"
                    data-testid="related-placeholder"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm line-clamp-1 flex-1 min-w-0">
                        <Skeleton className="inline-block w-2/3 max-w-full">{"\u00a0"}</Skeleton>
                      </span>
                      <Badge variant="secondary" className="text-xs flex-shrink-0 invisible hidden sm:inline-flex">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        00% match
                      </Badge>
                      <ChevronRight className="h-4 w-4 flex-shrink-0 invisible" />
                    </div>
                    <p className="text-xs line-clamp-1 mt-1">
                      <Skeleton className="inline-block w-5/6 max-w-full">{"\u00a0"}</Skeleton>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Skeleton className="resource-detail-related-reason inline-block text-xs px-2 py-0.5 w-24">{"\u00a0"}</Skeleton>
                    </div>
                  </div>
                ))}
              </>
            )}
            {relatedQuery.isError && (
              <div role="alert">
                <p>Related resources are temporarily unavailable.</p>
                <Button variant="outline" onClick={() => void relatedQuery.refetch()}>Retry related resources</Button>
              </div>
            )}
            {!relatedQuery.isLoading && !relatedQuery.isError && topRelated.length > 0 && lowerRelated.length === 0 && (
              <p className="text-sm text-muted-foreground" data-testid="related-all-above">
                All available alternatives are listed above.
              </p>
            )}
            {!relatedQuery.isLoading && !relatedQuery.isError && topRelated.length === 0 && lowerRelated.length === 0 && (
              <p
                className="text-sm text-muted-foreground"
                data-testid="related-empty-state"
              >
                No related resources yet. Try this resource&apos;s collection or tags under Keep exploring.
              </p>
            )}
            {lowerRelated.map((related, index) => (
              <a
                key={related.id}
                href={`/resource/${related.id}`}
                className="resource-detail-related-item block p-3 border border-border hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none cursor-pointer transition-colors group min-h-[44px]"
                onClick={(e) => handleRelatedResourceClick(e, related, index + 1)}
                data-testid={`related-resource-${related.id}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm line-clamp-2 sm:line-clamp-1 flex-1 min-w-0">
                    {related.title}
                  </span>
                  {related.score !== undefined && !related.categoryOnly && (
                    <Badge variant="secondary" className="text-xs flex-shrink-0 hidden sm:inline-flex">
                      <TrendingUp className="h-3 w-3 mr-1" aria-hidden="true" />
                      {related.score}% match
                    </Badge>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" aria-hidden="true" />
                </div>
                {related.description && (
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                    {related.description}
                  </p>
                )}
                {related.reasons && related.reasons.length > 0 && (
                  <div className="resource-detail-related-reasons mt-2 flex flex-nowrap gap-1 min-w-0">
                    <span className="sr-only">Why recommended:</span>
                    {related.reasons.slice(0, 2).map((reason, reasonIndex) => (
                      <span key={reasonIndex} title={reason} className="resource-detail-related-reason text-xs bg-muted text-muted-foreground px-2 py-0.5 min-w-0 truncate">
                        {reason}
                      </span>
                    ))}
                  </div>
                )}
              </a>
            ))}
          </CardContent>
        </Card>
      </section>

      <div className="resource-detail-body">
        <div>
          <Card className="resource-detail-content">
            {ogImage && (
              // Share pictures are about 1.91:1. The box reserves that shape before
              // the picture loads; other shapes fit inside it, uncropped.
              <div className="relative w-full aspect-[1.91/1] overflow-hidden bg-gradient-to-b from-primary/10 to-transparent">
                {metadata?.ogImageBlurhash && loadedImage !== ogImage && (
                  <div className="absolute inset-0">
                    <Blurhash
                      hash={metadata.ogImageBlurhash}
                      width="100%"
                      height="100%"
                      resolutionX={32}
                      resolutionY={32}
                      punch={1}
                    />
                  </div>
                )}
                <img
                  src={ogImage}
                  alt={resource.title}
                  className="w-full h-full object-contain relative z-10"
                  loading="lazy"
                  onLoad={(e) => setLoadedImage(e.currentTarget.getAttribute("src"))}
                  onError={(e) => setFailedImage(e.currentTarget.getAttribute("src"))}
                />
                <div className="resource-detail-image-shade absolute inset-0" />
              </div>
            )}
            
            <CardContent className="resource-detail-sections">
              <div data-seo-section="resource-details">
                <h2 className="eyebrow text-lg font-semibold mb-3 flex items-center gap-2">
                  <FolderTree className="h-4 w-4 text-[color:var(--text-3)]" />
                  Resource details
                </h2>
                <dl className="grid gap-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="font-medium text-muted-foreground">Category path</dt>
                  <dd className="flex flex-wrap items-center gap-1 min-w-0">
                    {[resource.category, resource.subcategory, resource.subSubcategory]
                      .filter(Boolean)
                      .map((part, index, parts) => (
                        <span key={part} className="inline-flex items-center gap-1 min-w-0">
                          <span className="break-words">{part}</span>
                          {index < parts.length - 1 && (
                            <>
                              <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
                              {" "}
                            </>
                          )}
                        </span>
                      ))}
                  </dd>
                  {classificationRows.length > 0 ? (
                    classificationRows.map((row) => (
                      <Fragment key={row.label}>
                        <dt className="font-medium text-muted-foreground">{row.label}</dt>
                        <dd>{row.value}</dd>
                      </Fragment>
                    ))
                  ) : (
                    <>
                      {/* P-07: provider/format/skill are all unclassified — show
                          the "Not yet classified" note ONCE instead of three
                          identical rows. */}
                      <dt className="font-medium text-muted-foreground">Classification</dt>
                      <dd>Not yet classified</dd>
                    </>
                  )}
                </dl>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {(() => {
                    const summary = resourceFactsSummary({
                      title: resource.title,
                      taxonomy: [
                        resource.category,
                        resource.subcategory,
                        resource.subSubcategory,
                      ].filter((value): value is string => Boolean(value)),
                      provider:
                        RESOURCE_PROVIDER_LABELS[
                          (resource.provider ?? "unknown") as ResourceProvider
                        ] ?? "Not yet classified",
                      format:
                        RESOURCE_FORMAT_LABELS[
                          (resource.resourceFormat ?? "unknown") as ResourceFormat
                        ] ?? "Not yet classified",
                      skillLevel:
                        RESOURCE_SKILL_LEVEL_LABELS[
                          (resource.skillLevel ?? "unknown") as ResourceSkillLevel
                        ] ?? "Not yet classified",
                      tags: shownTags,
                    });
                    // P-07: when every classification dimension is unclassified,
                    // drop the "Provider: … Format: … Skill level: …" filler
                    // sentence so the prose doesn't repeat "Not yet classified"
                    // three times. Curated resources keep the full sentence.
                    return allUnclassified
                      ? summary
                          .replace(
                            /\s*Provider: [^.]*\. Format: [^.]*\. Skill level: [^.]*\./,
                            "",
                          )
                          .trim()
                      : summary;
                  })()}
                </p>
              </div>

              {scrapedDescription && scrapedDescription !== resource.description && (
                <>
                  <Separator />
                  <div>
                    <h2 className="eyebrow mb-2 flex items-center gap-2">
                      <ImageIcon className="h-4 w-4" aria-hidden="true" />
                      Page Description
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {scrapedDescription}
                    </p>
                  </div>
                </>
              )}

              <Separator />

              <div>
                <h2 className="eyebrow text-lg font-semibold mb-2 flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-[color:var(--text-3)]" />
                  Canonical URL
                </h2>
                <a 
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleVisitResource("canonical_url")}
                  className="text-foreground underline underline-offset-4 hover:opacity-80 break-all flex items-center gap-2 text-sm md:text-base min-h-[32px]"
                  data-testid="link-url"
                >
                  {decision.label} · {resource.url} ↗
                </a>
              </div>

              {shownTags.length > 0 && (
                <>
                  <Separator />
                  <div data-seo-section="resource-tags">
                    <h2 className="eyebrow text-lg font-semibold mb-3 flex items-center gap-2">
                      <Tag className="h-4 w-4 text-[color:var(--text-3)]" />
                      Tags
                    </h2>
                    <div className="flex flex-wrap gap-x-2">
                      {shownTags.map((tag, index) => (
                        <span className="resource-detail-chip-wrap" key={index}>
                          <Link href={tagLandingPath(tag)} className="resource-detail-chip-link">
                            <span
                              className="chip mono"
                              data-testid={`tag-link-${index}`}
                            >
                              <span className="resource-detail-chip-label">#{tagDisplayName(tag)}</span>
                            </span>
                          </Link>
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <Separator />
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-sm text-muted-foreground">
                {resource.createdAt && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {/* BUG-027 (run19): one site-wide date style ("Jul 18, 2026")
                        shared with the admin tables via lib/utils. */}
                    <span>Added on {formatAdminDate(resource.createdAt)}</span>
                  </div>
                )}
                {urlScraped && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>Metadata fetched</span>
                  </div>
                )}
              </div>

              {user?.role === 'admin' && (
                <>
                  <Separator />
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    {/* NEW-013: deep-link straight to this resource's edit
                        dialog in the admin Resources tab, not the bare
                        dashboard (which lands on Approvals). */}
                    {/* Run17 BUG-058: asChild — one anchor, one tab stop (was a
                        button nested inside an anchor: invalid + double stop). */}
                    <Button asChild variant="outline" data-testid="button-edit-admin">
                      <Link href={`/admin/resources?resourceId=${resource.id}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit in Admin
                      </Link>
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Resource ID: {resource.id}
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {scrapedTitle && (
          <Card className="bg-[var(--surface-2)]">
            <CardHeader>
              <h2 className="text-sm font-semibold leading-none tracking-tight flex items-center gap-2 text-muted-foreground">
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                Page Metadata
              </h2>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {scrapedTitle && scrapedTitle !== resource.title && (
                <div>
                  <span className="text-muted-foreground">Title:</span>
                  <p className="text-foreground">{scrapedTitle}</p>
                </div>
              )}
              {metadata?.twitterCard && (
                <div>
                  <span className="text-muted-foreground">Twitter Card:</span>
                  <p className="text-foreground">{metadata.twitterCard}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {suggestEditOpen && (
        <Suspense fallback={<p role="status">Loading edit form…</p>}>
          <SuggestEditDialog
            resource={resource}
            open={suggestEditOpen}
            onOpenChange={handleSuggestEditOpenChange}
            entryPoint="resource_page"
          />
        </Suspense>
      )}
    </div>
  );
}
