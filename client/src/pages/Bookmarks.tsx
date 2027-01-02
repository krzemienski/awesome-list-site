import StatePanel, { RetryButton } from "@/components/layout/StatePanel";
import { useEffect, useMemo, useRef, useState } from "react";
import { listedSaveCounts } from "@/lib/bookmark-counts";
import { focusElement, focusPageHeading, handoffFocusOnUnmount, handoffFocusToSiblingControl } from "@/hooks/focus-handoff";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Clipboard,
  Folder,
  FolderArchive,
  FolderPlus,
  Globe2,
  NotebookPen,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { BookmarkQueueStatus } from "@shared/bookmarkCollections";
import {
  BOOKMARK_QUEUE_LABELS,
  BOOKMARK_QUEUE_STATUSES,
} from "@shared/bookmarkCollections";
import type {
  BookmarkCollection,
  BookmarkedResource,
} from "@/types/bookmarks";
import { ResourceCardSkeleton, PageHeaderSkeleton } from "@/components/ui/skeletons";
import ResourceCard from "@/components/resource/ResourceCard";
import BookmarkNotesDialog from "@/components/resource/BookmarkNotesDialog";
import SEOHead from "@/components/layout/SEOHead";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "wouter";
import { queryUnavailableReason } from "@/lib/query-availability";
import { ApiError, apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { writeFilterParams, usePopstateParams } from "@/lib/url-filter-state";
import { scrollBehavior } from "@/lib/scroll-behavior";
import {
  trackCollectionArchiveChanged,
  trackCollectionCreated,
  trackCollectionDeleted,
  trackCollectionItemsMoved,
  trackCollectionPublishChanged,
  trackCollectionRenamed,
  trackCollectionShared,
  trackCollectionsReordered,
  trackLibraryExploreClicked,
} from "@/lib/analytics-collections";
import "@/styles/pages/account.css";

type StatusFilter = BookmarkQueueStatus | "all";
type ArchiveFilter = "active" | "archived";
type SortValue = "date-desc" | "date-asc" | "name-asc" | "name-desc" | "category";

const VALID_SORTS = new Set<SortValue>([
  "date-desc",
  "date-asc",
  "name-asc",
  "name-desc",
  "category",
]);

function readStatus(params: URLSearchParams): StatusFilter {
  const value = params.get("status");
  return BOOKMARK_QUEUE_STATUSES.includes(value as BookmarkQueueStatus)
    ? (value as BookmarkQueueStatus)
    : "all";
}

function readArchive(params: URLSearchParams): ArchiveFilter {
  return params.get("archived") === "archived" ? "archived" : "active";
}

function readSort(params: URLSearchParams): SortValue {
  const value = params.get("sort") as SortValue | null;
  return value && VALID_SORTS.has(value) ? value : "date-desc";
}

function readCollection(params: URLSearchParams): string {
  const value = params.get("collection");
  return value && /^\d+$/.test(value) ? value : "all";
}

type FocusTarget = "all-saved" | "copy-link" | "publish-link";
const FOCUS_AFTER_ACTION_TTL_MS = 5_000;

type ActionRequest = {
  url: string;
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  success: string | ((data: any) => string);
  after?: (data: any) => void;
  /** Runs on success while the pre-refresh list is still on screen. */
  beforeRefresh?: () => void;
  /** Analytics for the confirmed action; runs first in onSuccess, once. */
  analytics?: (data: ActionResponse | undefined) => void;
};

/** The response fields the analytics callbacks read (collection or bulk result). */
interface ActionResponse {
  id?: number;
  shareId?: string | null;
  succeeded?: number[];
  failed?: unknown[];
}

export default function Bookmarks() {
  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const [collectionFilter, setCollectionFilter] = useState(() => readCollection(initialParams));
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => readStatus(initialParams));
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>(() => readArchive(initialParams));
  const [sortBy, setSortBy] = useState<SortValue>(() => readSort(initialParams));
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<BookmarkCollection | null>(null);
  const [collectionName, setCollectionName] = useState("");
  const collectionNameRef = useRef<HTMLInputElement>(null);
  const [deleteCollection, setDeleteCollection] = useState<BookmarkCollection | null>(null);
  const [bulkStatus, setBulkStatus] = useState<BookmarkQueueStatus>("watch-next");
  const [bulkDestination, setBulkDestination] = useState("");
  const [bulkTag, setBulkTag] = useState("");
  const [noteTarget, setNoteTarget] = useState<BookmarkedResource | null>(null);
  const [noteText, setNoteText] = useState("");
  // C5-V4-03: Publish link, Unpublish, Delete and Go to All saved unmount the
  // button that ran them. Name the control that takes its place; the effect
  // below focuses it once it has rendered instead of leaving focus on <body>.
  const [focusAfterAction, setFocusAfterActionState] = useState<{ target: FocusTarget; at: number } | null>(null);
  const setFocusAfterAction = (target: FocusTarget) => setFocusAfterActionState({ target, at: Date.now() });
  const { toast } = useToast();

  const bookmarksQuery = useQuery<BookmarkedResource[]>({
    queryKey: ["/api/bookmarks"],
    staleTime: 30_000,
  });
  const collectionsQuery = useQuery<BookmarkCollection[]>({
    queryKey: ["/api/collections?includeArchived=true"],
    staleTime: 30_000,
  });
  const { data: bookmarks = [] } = bookmarksQuery;
  const { data: collections = [] } = collectionsQuery;
  const libraryUnavailable =
    queryUnavailableReason(bookmarksQuery) ??
    queryUnavailableReason(collectionsQuery);

  const refreshLibrary = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["/api/bookmarks"] }),
      queryClient.invalidateQueries({ queryKey: ["/api/collections?includeArchived=true"] }),
    ]);
  };

  const actionMutation = useMutation<any, Error, ActionRequest>({
    mutationFn: ({ url, method, body }) =>
      apiRequest(url, {
        method,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    onSuccess: async (data, request) => {
      request.analytics?.(data as ActionResponse | undefined);
      request.beforeRefresh?.();
      await refreshLibrary();
      request.after?.(data);
      toast({
        description:
          typeof request.success === "function"
            ? request.success(data)
            : request.success,
        duration: 3000,
      });
    },
    onError: (error) => {
      // A refused name or tag stays refused however often it is sent: say why.
      const refused = error instanceof ApiError && error.status === 400 ? error.message : null;
      toast({
        title: "Couldn't update your library",
        description: refused ? `Nothing was changed. ${refused}` : "Nothing was changed. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Runs after every render on purpose: the focus target can mount in a later
  // render without focusAfterAction changing, so a dependency list would miss it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!focusAfterAction) return;
    // A target that never renders (e.g. no public URL came back) must not
    // grab focus later during unrelated work, so a request expires.
    if (Date.now() - focusAfterAction.at > FOCUS_AFTER_ACTION_TTL_MS) {
      setFocusAfterActionState(null);
      return;
    }
    // The All saved entry is the sidebar button on lg and the Collection
    // select below it; focus whichever one is displayed.
    const target = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-focus-target="${focusAfterAction.target}"]`),
    ).find((element) => element.getClientRects().length > 0);
    if (!target) return;
    target.focus();
    setFocusAfterActionState(null);
  });

  usePopstateParams((params) => {
    setCollectionFilter(readCollection(params));
    setStatusFilter(readStatus(params));
    setArchiveFilter(readArchive(params));
    setSortBy(readSort(params));
  });

  useEffect(() => {
    setSelected(new Set());
  }, [collectionFilter, statusFilter, archiveFilter, sortBy]);

  const counts = useMemo(() => {
    const active = bookmarks.filter((bookmark) => !bookmark.archivedAt);
    return {
      active: active.length,
      archived: bookmarks.length - active.length,
      saved: active.filter((bookmark) => bookmark.queueStatus === "saved").length,
      "watch-next": active.filter((bookmark) => bookmark.queueStatus === "watch-next").length,
      "in-progress": active.filter((bookmark) => bookmark.queueStatus === "in-progress").length,
      done: active.filter((bookmark) => bookmark.queueStatus === "done").length,
    };
  }, [bookmarks]);

  const listed = listedSaveCounts(bookmarks, archiveFilter === "archived");

  const filteredBookmarks = useMemo(() => {
    const rows = bookmarks.filter((bookmark) => {
      const archiveMatches =
        archiveFilter === "archived" ? !!bookmark.archivedAt : !bookmark.archivedAt;
      const statusMatches =
        statusFilter === "all" || bookmark.queueStatus === statusFilter;
      const collectionMatches =
        collectionFilter === "all" ||
        bookmark.collectionIds.includes(Number(collectionFilter));
      return archiveMatches && statusMatches && collectionMatches;
    });

    return [...rows].sort((a, b) => {
      if (sortBy === "name-asc") return a.title.localeCompare(b.title);
      if (sortBy === "name-desc") return b.title.localeCompare(a.title);
      if (sortBy === "category") return (a.category || "").localeCompare(b.category || "");
      const left = a.bookmarkedAt ? new Date(a.bookmarkedAt).getTime() : 0;
      const right = b.bookmarkedAt ? new Date(b.bookmarkedAt).getTime() : 0;
      return sortBy === "date-asc" ? left - right : right - left;
    });
  }, [archiveFilter, bookmarks, collectionFilter, sortBy, statusFilter]);

  useEffect(() => {
    const match = window.location.hash.match(/^#bookmark-(\d+)$/);
    if (!match || filteredBookmarks.length === 0) return;
    const target = document.getElementById(`bookmark-${match[1]}`);
    if (!target) return;
    target.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
    target.focus({ preventScroll: true });
  }, [filteredBookmarks]);

  const selectedCollectionIndex =
    collectionFilter === "all"
      ? -1
      : collections.findIndex((collection) => collection.id === Number(collectionFilter));
  const selectedCollection = selectedCollectionIndex >= 0 ? collections[selectedCollectionIndex] : null;
  const selectedIds = Array.from(selected);
  const allShownSelected =
    filteredBookmarks.length > 0 &&
    filteredBookmarks.every((bookmark) => selected.has(bookmark.id));

  const chooseCollection = (value: string) => {
    setCollectionFilter(value);
    writeFilterParams({ collection: value === "all" ? null : value });
  };
  // Read when a save resolves, which can be after the filter has changed.
  const statusFilterRef = useRef(statusFilter);
  statusFilterRef.current = statusFilter;
  const chooseStatus = (value: StatusFilter) => {
    setStatusFilter(value);
    writeFilterParams({ status: value === "all" ? null : value });
  };
  const chooseArchive = (value: ArchiveFilter) => {
    setArchiveFilter(value);
    writeFilterParams({ archived: value === "active" ? null : "archived" });
  };
  const chooseSort = (value: SortValue) => {
    setSortBy(value);
    writeFilterParams({ sort: value === "date-desc" ? null : value });
  };

  const openCreateCollection = () => {
    setEditingCollection(null);
    setCollectionName("");
    setCollectionDialogOpen(true);
  };
  const openRenameCollection = (collection: BookmarkCollection) => {
    setEditingCollection(collection);
    setCollectionName(collection.name);
    setCollectionDialogOpen(true);
  };
  const submitCollection = () => {
    const name = collectionName.trim();
    if (!name) return;
    actionMutation.mutate({
      url: editingCollection
        ? `/api/collections/${editingCollection.id}`
        : "/api/collections",
      method: editingCollection ? "PATCH" : "POST",
      body: { name },
      success: editingCollection ? "Collection renamed" : "Collection created",
      analytics: (data) => {
        if (editingCollection) {
          trackCollectionRenamed({
            collectionId: editingCollection.id,
            itemCount: editingCollection.itemCount,
          });
        } else if (data?.id) {
          trackCollectionCreated(data.id, collections.length + 1);
        }
      },
      after: (data) => {
        setCollectionDialogOpen(false);
        setCollectionName("");
        setEditingCollection(null);
        if (!editingCollection && data?.id) chooseCollection(String(data.id));
      },
    });
  };

  const reorderCollection = (index: number, direction: -1 | 1) => {
    // The arrows stay enabled while a save is in flight (disabling the focused
    // one drops keyboard focus to <body>), so repeat presses are ignored here.
    if (actionMutation.isPending) return;
    const destination = index + direction;
    if (destination < 0 || destination >= collections.length) return;
    const movedId = collections[index].id;
    const ordered = collections.map((collection) => collection.id);
    [ordered[index], ordered[destination]] = [ordered[destination], ordered[index]];
    actionMutation.mutate({
      url: "/api/collections/reorder",
      method: "PUT",
      body: { orderedIds: ordered },
      success: "Collection order updated",
      analytics: () =>
        trackCollectionsReordered({
          collectionId: movedId,
          fromPosition: index + 1,
          toPosition: destination + 1,
          collectionCount: ordered.length,
        }),
      // Re-rendering in the new order can detach the pressed arrow (or disable
      // it at the list edge), so put focus back on the moved collection.
      after: () =>
        requestAnimationFrame(() => {
          // The sidebar and the narrow-screen panel both carry arrows; only one
          // pair is rendered at a given width.
          const [up, down] = Array.from(
            document.querySelectorAll<HTMLButtonElement>(
              `[data-reorder-collection="${movedId}"] button`,
            ),
          ).filter((button) => button.getClientRects().length > 0);
          const preferred = direction < 0 ? up : down;
          (preferred && !preferred.disabled ? preferred : direction < 0 ? down : up)?.focus();
        }),
    });
  };

  const runBulk = (
    action: unknown,
    message: string,
    analytics?: ActionRequest["analytics"],
  ) => {
    if (!selectedIds.length) return;
    actionMutation.mutate({
      url: "/api/bookmarks/bulk",
      method: "POST",
      body: { resourceIds: selectedIds, action },
      analytics,
      success: (data) =>
        data.failed?.length
          ? `${data.succeeded.length} updated; ${data.failed.length} couldn't be changed`
          : message,
      after: () => {
        // C6-V4-01: the bulk action row unmounts once the selection clears;
        // move focus to "Select all shown", which survives, unless the user
        // already moved it elsewhere.
        const active = document.activeElement;
        if (!active || active === document.body || active.closest('[aria-label="Bulk bookmark actions"]')) {
          // Archiving or restoring every visible bookmark empties the view, and
          // "Select all shown" unmounts with it; follow it to the heading.
          const selectAll = document.getElementById("bulk-select-all");
          if (focusElement(selectAll)) handoffFocusOnUnmount(selectAll);
          else focusPageHeading();
        }
        setSelected(new Set());
      },
    });
  };

  const saveNote = () => {
    if (!noteTarget) return;
    actionMutation.mutate({
      url: `/api/bookmarks/${noteTarget.id}`,
      method: "POST",
      body: { notes: noteText },
      success: "Bookmark note saved",
      after: () => {
        setNoteTarget(null);
        setNoteText("");
      },
    });
  };

  const copyShareLink = async (collection: BookmarkCollection, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      trackCollectionShared({
        collectionId: collection.id,
        itemCount: collection.itemCount,
        shareId: collection.shareId,
        method: "clipboard",
      });
      toast({ description: "Public collection link copied" });
    } catch {
      toast({
        title: "Couldn't copy the link",
        description: "Select and copy the public URL manually.",
        variant: "destructive",
      });
    }
  };

  if (bookmarksQuery.isLoading || collectionsQuery.isLoading) {
    return (
      <div className="account-page account-page--wide space-y-6" aria-busy="true" aria-live="polite">
        <SEOHead title="My Library - Loading" description="View your saved library" noindex loading />
        <PageHeaderSkeleton />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <ResourceCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (libraryUnavailable === "offline") {
    return (
      <div className="account-page account-page--wide space-y-6">
        <SEOHead title="My Library - Offline" description="View your saved library" noindex />
        <StatePanel tone="error" label="Offline" title="You’re offline" headingLevel={1} testId="library-offline"
          actions={<RetryButton onRetry={() => { void bookmarksQuery.refetch(); void collectionsQuery.refetch(); }} />}>
          Your saves are still safe. Your library will load when your
          connection is back.
        </StatePanel>
      </div>
    );
  }

  if (libraryUnavailable === "error") {
    return (
      <div className="account-page account-page--wide space-y-6">
        <SEOHead title="My Library - Error" description="View your saved library" noindex />
        <StatePanel tone="error" label="Error · unavailable" title="Your library couldn’t load" headingLevel={1} testId="library-error"
          actions={<RetryButton onRetry={() => { void bookmarksQuery.refetch(); void collectionsQuery.refetch(); }} />}>
          Your saves are still safe. Something went wrong while fetching your library.
        </StatePanel>
      </div>
    );
  }

  return (
    <div className="account-page account-page--wide space-y-6">
      <SEOHead
        title="My Learning Library"
        description="Organize saved video development resources into collections and a learning queue"
        noindex
      />

      <header className="space-y-2">
        <div className="eyebrow" aria-hidden>{"// Learning library"}</div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <Bookmark className="h-8 w-8 text-primary" aria-hidden="true" />
              <h1 className="page-title text-3xl sm:text-4xl">
                Saved, then <em className="not-italic text-primary">finished.</em>
              </h1>
            </div>
            <p className="mt-2 text-muted-foreground">
              Turn bookmarks into a queue you can actually work through.
            </p>
          </div>
          <Button onClick={openCreateCollection} className="min-h-11">
            <FolderPlus className="h-4 w-4 mr-2" aria-hidden="true" />
            New collection
          </Button>
        </div>
      </header>

      <section
        aria-label="Library summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
      >
        {([
          ["active", "Active", counts.active],
          ["saved", "Saved", counts.saved],
          ["watch-next", "Watch next", counts["watch-next"]],
          ["in-progress", "In progress", counts["in-progress"]],
          ["done", "Done", counts.done],
          ["archived", "Archived", counts.archived],
        ] as const).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            className="card hoverable account-list-item min-h-[72px] px-4 py-3 text-left"
            onClick={() => {
              if (key === "active" || key === "archived") {
                chooseArchive(key);
                chooseStatus("all");
              } else {
                chooseArchive("active");
                chooseStatus(key);
              }
            }}
          >
            <span className="block text-2xl font-semibold">{count}</span>
            <span className="text-sm text-muted-foreground">{label}</span>
          </button>
        ))}
      </section>

      <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-6">
        <aside className="hidden lg:block" aria-label="Bookmark collections">
          <div className="account-collection-panel sticky top-24 space-y-2 p-3">
            <button
              type="button"
              aria-pressed={collectionFilter === "all"}
              data-focus-target="all-saved"
              className={`account-collection-button flex min-h-11 w-full items-center justify-between px-3 text-left text-sm ${
                collectionFilter === "all" ? "account-collection-button--active" : ""
              }`}
              onClick={() => chooseCollection("all")}
            >
              <span className="flex items-center gap-2">
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                All saved
              </span>
              <span>{listed.all}</span>
            </button>
            {collections.map((collection, index) => (
              <div key={collection.id} className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={collectionFilter === String(collection.id)}
                  className={`account-collection-button min-h-11 min-w-0 flex-1 px-3 text-left text-sm ${
                    collectionFilter === String(collection.id)
                      ? "account-collection-button--active"
                      : ""
                  }`}
                  onClick={() => chooseCollection(String(collection.id))}
                  title={collection.name}
                >
                  {/* C4-V4-02: no line clamp. Beside the reorder arrows the name
                      column is narrow, and clamping cut names sharing a prefix
                      to identical text; wrap the full name instead. */}
                  <span className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                      {collection.archivedAt ? "Archived · " : ""}
                      {collection.name}
                    </span>
                    <span className="shrink-0">{listed.in(collection.id)}</span>
                  </span>
                </button>
                {collections.length > 1 && <div className="flex" role="group" aria-label={`Reorder ${collection.name}`} data-reorder-collection={collection.id}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Move ${collection.name} up`}
                    disabled={index === 0}
                    onClick={() => reorderCollection(index, -1)}
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Move ${collection.name} down`}
                    disabled={index === collections.length - 1}
                    onClick={() => reorderCollection(index, 1)}
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>}
              </div>
            ))}
          </div>
        </aside>

        {/* C4-V4-01: the app shell already renders the page's one <main>. */}
        <div className="min-w-0 space-y-5">
          <div className="lg:hidden">
            <Label htmlFor="mobile-collection-filter" className="mb-2 block">
              Collection
            </Label>
            <Select value={collectionFilter} onValueChange={chooseCollection}>
              <SelectTrigger id="mobile-collection-filter" data-focus-target="all-saved">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All saved ({listed.all})</SelectItem>
                {collections.map((collection) => (
                  <SelectItem key={collection.id} value={String(collection.id)}>
                    {collection.archivedAt ? "Archived · " : ""}
                    {collection.name} ({listed.in(collection.id)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedCollection && (
            <section className="account-bookmarks-panel p-4" aria-label="Selected collection controls">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Folder className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    {/* C4-V4-02: wrap, don't truncate; at phone width truncation
                        cut prefix-sharing names to the same visible text. */}
                    <h2 className="min-w-0 break-words text-lg font-semibold [overflow-wrap:anywhere]">
                      {selectedCollection.name}
                    </h2>
                    {selectedCollection.archivedAt && <Badge variant="secondary">Archived</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {listed.in(selectedCollection.id)} saved{" "}
                    {listed.in(selectedCollection.id) === 1 ? "resource" : "resources"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {collections.length > 1 && (
                    <div
                      className="flex gap-2 lg:hidden"
                      role="group"
                      aria-label={`Reorder ${selectedCollection.name}`}
                      data-reorder-collection={selectedCollection.id}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        aria-label={`Move ${selectedCollection.name} up`}
                        disabled={selectedCollectionIndex === 0}
                        onClick={() => reorderCollection(selectedCollectionIndex, -1)}
                      >
                        <ArrowUp className="h-4 w-4 mr-2" aria-hidden="true" />
                        Move up
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        aria-label={`Move ${selectedCollection.name} down`}
                        disabled={selectedCollectionIndex === collections.length - 1}
                        onClick={() => reorderCollection(selectedCollectionIndex, 1)}
                      >
                        <ArrowDown className="h-4 w-4 mr-2" aria-hidden="true" />
                        Move down
                      </Button>
                    </div>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => openRenameCollection(selectedCollection)}
                  >
                    <Pencil className="h-4 w-4 mr-2" aria-hidden="true" />
                    Rename
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() =>
                      actionMutation.mutate({
                        url: `/api/collections/${selectedCollection.id}`,
                        method: "PATCH",
                        body: { archived: !selectedCollection.archivedAt },
                        success: selectedCollection.archivedAt
                          ? "Collection restored"
                          : "Collection archived and sharing revoked",
                        analytics: () =>
                          trackCollectionArchiveChanged(
                            {
                              collectionId: selectedCollection.id,
                              itemCount: selectedCollection.itemCount,
                            },
                            !selectedCollection.archivedAt,
                          ),
                      })
                    }
                  >
                    {selectedCollection.archivedAt ? (
                      <RotateCcw className="h-4 w-4 mr-2" aria-hidden="true" />
                    ) : (
                      <FolderArchive className="h-4 w-4 mr-2" aria-hidden="true" />
                    )}
                    {selectedCollection.archivedAt ? "Restore" : "Archive"}
                  </Button>
                  {!selectedCollection.archivedAt && !selectedCollection.publishedAt && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      data-focus-target="publish-link"
                      onClick={() =>
                        actionMutation.mutate({
                          url: `/api/collections/${selectedCollection.id}/publish`,
                          method: "POST",
                          success: "Read-only sharing enabled",
                          analytics: (data) =>
                            trackCollectionPublishChanged(
                              {
                                collectionId: selectedCollection.id,
                                itemCount: selectedCollection.itemCount,
                                shareId: data?.shareId,
                              },
                              true,
                            ),
                          after: () => setFocusAfterAction("copy-link"),
                        })
                      }
                    >
                      <Globe2 className="h-4 w-4 mr-2" aria-hidden="true" />
                      Publish link
                    </Button>
                  )}
                  {selectedCollection.publishedAt && selectedCollection.publicUrl && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        data-focus-target="copy-link"
                        onClick={() => void copyShareLink(selectedCollection, selectedCollection.publicUrl!)}
                      >
                        <Clipboard className="h-4 w-4 mr-2" aria-hidden="true" />
                        Copy link
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        onClick={() =>
                          actionMutation.mutate({
                            url: `/api/collections/${selectedCollection.id}/publish`,
                            method: "DELETE",
                            success: "Public access revoked",
                            analytics: () =>
                              trackCollectionPublishChanged(
                                {
                                  collectionId: selectedCollection.id,
                                  itemCount: selectedCollection.itemCount,
                                  shareId: selectedCollection.shareId,
                                },
                                false,
                              ),
                            after: () => setFocusAfterAction("publish-link"),
                          })
                        }
                      >
                        Unpublish
                      </Button>
                    </>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 text-destructive hover:text-destructive"
                    onClick={() => setDeleteCollection(selectedCollection)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </div>
              {selectedCollection.publicUrl && selectedCollection.publishedAt && (
                <p className="mt-3 break-all text-xs text-muted-foreground">
                  Public read-only link: {selectedCollection.publicUrl}
                </p>
              )}
            </section>
          )}

          <section className="account-bookmarks-filters grid gap-3 p-4 sm:grid-cols-3" aria-label="Library filters">
            <div>
              <Label htmlFor="status-filter" className="mb-2 block">Queue status</Label>
              <Select value={statusFilter} onValueChange={(value) => chooseStatus(value as StatusFilter)}>
                <SelectTrigger id="status-filter"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {BOOKMARK_QUEUE_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>{BOOKMARK_QUEUE_LABELS[status]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="archive-filter" className="mb-2 block">Visibility</Label>
              <Select value={archiveFilter} onValueChange={(value) => chooseArchive(value as ArchiveFilter)}>
                <SelectTrigger id="archive-filter"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active bookmarks</SelectItem>
                  <SelectItem value="archived">Archived bookmarks</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="bookmark-sort" className="mb-2 block">Sort</Label>
              <Select value={sortBy} onValueChange={(value) => chooseSort(value as SortValue)}>
                <SelectTrigger id="bookmark-sort"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="date-desc">Newest saved</SelectItem>
                  <SelectItem value="date-asc">Oldest saved</SelectItem>
                  <SelectItem value="name-asc">Name: A–Z</SelectItem>
                  <SelectItem value="name-desc">Name: Z–A</SelectItem>
                  <SelectItem value="category">Category</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </section>

          {filteredBookmarks.length > 0 && (
            <section className="account-bookmarks-bulk space-y-3 p-4" aria-label="Bulk bookmark actions">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                  <Checkbox
                    checked={allShownSelected}
                    onCheckedChange={(checked) =>
                      setSelected(
                        checked
                          ? new Set(filteredBookmarks.map((bookmark) => bookmark.id))
                          : new Set(),
                      )
                    }
                    id="bulk-select-all"
                    aria-label="Select all visible bookmarks"
                    className="h-5 w-5"
                  />
                  Select all shown
                </label>
                <p className="text-sm font-medium" aria-live="polite">
                  {selected.size} {selected.size === 1 ? "bookmark" : "bookmarks"} selected
                </p>
              </div>

              {selected.size > 0 && (
                <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                  <div className="flex gap-2">
                    <Select value={bulkStatus} onValueChange={(value) => setBulkStatus(value as BookmarkQueueStatus)}>
                      <SelectTrigger id="bulk-queue-status" aria-label="Bulk queue status" aria-labelledby="bulk-queue-status bulk-queue-status-value" className="min-w-0 flex-1"><SelectValue id="bulk-queue-status-value" /></SelectTrigger>
                      <SelectContent>
                        {BOOKMARK_QUEUE_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>{BOOKMARK_QUEUE_LABELS[status]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      className="min-h-11"
                      disabled={actionMutation.isPending}
                      onClick={() => runBulk({ type: "status", status: bulkStatus }, "Queue status updated")}
                    >
                      Apply
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Select value={bulkDestination} onValueChange={setBulkDestination}>
                      <SelectTrigger id="bulk-collection" aria-label="Move to collection" aria-labelledby="bulk-collection bulk-collection-value" className="min-w-0 flex-1 [&>span]:break-all"><SelectValue id="bulk-collection-value" placeholder="Choose collection" /></SelectTrigger>
                      <SelectContent>
                        {collections.filter((collection) => !collection.archivedAt).map((collection) => (
                          <SelectItem key={collection.id} value={String(collection.id)}>{collection.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      className="min-h-11"
                      disabled={!bulkDestination || actionMutation.isPending}
                      onClick={() => {
                        const destinationId = Number(bulkDestination);
                        // The server accepts resources already in the destination
                        // (its insert skips them), so count only real membership
                        // changes, judged from the list as it was at click time.
                        const alreadyInDestination = new Set(
                          bookmarks
                            .filter((bookmark) => bookmark.collectionIds.includes(destinationId))
                            .map((bookmark) => bookmark.resourceId),
                        );
                        runBulk(
                          {
                            type: "move",
                            destinationCollectionId: destinationId,
                            sourceCollectionId:
                              collectionFilter === "all" ? null : Number(collectionFilter),
                          },
                          "Bookmarks moved",
                          (data) =>
                            trackCollectionItemsMoved({
                              destinationCollectionId: destinationId,
                              sourceCollectionId:
                                collectionFilter === "all" ? null : Number(collectionFilter),
                              movedCount: (data?.succeeded ?? []).filter(
                                (resourceId) => !alreadyInDestination.has(resourceId),
                              ).length,
                              failedCount: data?.failed?.length ?? 0,
                            }),
                        );
                      }}
                    >
                      Move
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={bulkTag}
                      onChange={(event) => setBulkTag(event.target.value)}
                      placeholder="Personal tag"
                      maxLength={40}
                      aria-label="Personal tag for selected bookmarks"
                      className="min-h-11 min-w-0 flex-1"
                    />
                    <Button
                      variant="outline"
                      className="min-h-11"
                      disabled={!bulkTag.trim() || actionMutation.isPending}
                      onClick={() => runBulk({ type: "tag", tag: bulkTag.trim(), mode: "add" }, "Tag added")}
                    >
                      Add
                    </Button>
                    <Button
                      variant="outline"
                      className="min-h-11"
                      disabled={!bulkTag.trim() || actionMutation.isPending}
                      onClick={() => runBulk({ type: "tag", tag: bulkTag.trim(), mode: "remove" }, "Tag removed")}
                    >
                      Remove
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    className="min-h-11"
                    disabled={actionMutation.isPending}
                    onClick={() =>
                      runBulk(
                        { type: "archive", archived: archiveFilter === "active" },
                        archiveFilter === "active" ? "Bookmarks archived" : "Bookmarks restored",
                      )
                    }
                  >
                    {archiveFilter === "active" ? (
                      <Archive className="h-4 w-4 mr-2" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="h-4 w-4 mr-2" aria-hidden="true" />
                    )}
                    {archiveFilter === "active" ? "Archive" : "Restore"}
                  </Button>
                </div>
              )}
            </section>
          )}

          {filteredBookmarks.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredBookmarks.map((resource) => (
                <article
                  key={resource.id}
                  id={`bookmark-${resource.id}`}
                  tabIndex={-1}
                  data-focus-card
                  className="account-bookmark-card scroll-mt-24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  data-testid={`bookmark-card-${resource.id}`}
                >
                  <div className="account-bookmark-toolbar flex flex-wrap items-center gap-2 p-3">
                    <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                      <Checkbox
                        checked={selected.has(resource.id)}
                        onCheckedChange={(checked) =>
                          setSelected((current) => {
                            const next = new Set(current);
                            if (checked) next.add(resource.id);
                            else next.delete(resource.id);
                            return next;
                          })
                        }
                        aria-label={`Select ${resource.title}`}
                        className="h-5 w-5"
                      />
                      <span className="sr-only">Select {resource.title}</span>
                    </label>
                    <Select
                      value={resource.queueStatus}
                      onValueChange={(value) =>
                        actionMutation.mutate({
                          url: `/api/bookmarks/${resource.id}/state`,
                          method: "PATCH",
                          body: { queueStatus: value },
                          success: "Queue status updated",
                          // A status the filter excludes drops the card from this view.
                          // Here, not on change: Radix has by now returned focus to the trigger.
                          beforeRefresh: () => {
                            const shown = statusFilterRef.current;
                            if (shown === "all" || shown === value) return;
                            const trigger = document.getElementById(`queue-status-${resource.id}`);
                            const card = trigger?.closest("article");
                            if (trigger && card) handoffFocusToSiblingControl(trigger, "[data-card-status]", card);
                          },
                        })
                      }
                    >
                      <SelectTrigger data-card-status id={`queue-status-${resource.id}`} className="w-[9.5rem]" aria-label={`Queue status for ${resource.title}`} aria-labelledby={`queue-status-${resource.id} queue-status-${resource.id}-value`}>
                        <SelectValue id={`queue-status-${resource.id}-value`} />
                      </SelectTrigger>
                      <SelectContent>
                        {BOOKMARK_QUEUE_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>{BOOKMARK_QUEUE_LABELS[status]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {/* No min-w-0: the chips' own width must push Note/Archive onto the next
                        toolbar line instead of letting a long tag overlap them. */}
                    <div className="flex max-w-full flex-1 flex-wrap gap-1">
                      {resource.personalTags.map((tag) => (
                        <Badge key={tag} variant="secondary">#{tag}</Badge>
                      ))}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11"
                      // C3-V4-02: name the resource so repeated card toolbars
                      // don't announce identical "Note" / "Archive" buttons.
                      aria-label={`Note: ${resource.title}`}
                      onClick={() => {
                        setNoteTarget(resource);
                        setNoteText(resource.notes ?? "");
                      }}
                    >
                      <NotebookPen className="h-4 w-4 mr-2" aria-hidden="true" />
                      Note
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11"
                      aria-label={`${resource.archivedAt ? "Restore" : "Archive"}: ${resource.title}`}
                      data-card-archive
                      onClick={(event) => {
                        // C6-V4-03: archiving can drop the card from this view.
                        handoffFocusToSiblingControl(event.currentTarget, "[data-card-archive]", event.currentTarget.closest("article") ?? undefined);
                        actionMutation.mutate({
                          url: `/api/bookmarks/${resource.id}/state`,
                          method: "PATCH",
                          body: { archived: !resource.archivedAt },
                          success: resource.archivedAt ? "Bookmark restored" : "Bookmark archived",
                        });
                      }}
                    >
                      {resource.archivedAt ? (
                        <RotateCcw className="h-4 w-4 mr-2" aria-hidden="true" />
                      ) : (
                        <Archive className="h-4 w-4 mr-2" aria-hidden="true" />
                      )}
                      {resource.archivedAt ? "Restore" : "Archive"}
                    </Button>
                  </div>
                  <ResourceCard
                    resource={{
                      id: String(resource.id),
                      name: resource.title,
                      url: resource.url,
                      description: resource.description,
                      category: resource.category,
                      tags: resource.personalTags,
                      isBookmarked: true,
                      bookmarkNotes: resource.notes,
                    }}
                    fullResource={resource}
                     className="account-resource-card"
                  />
                </article>
              ))}
            </div>
          ) : bookmarks.length === 0 ? (
            <StatePanel tone="empty" label="No saves" title="Your learning library is empty" inline
              actions={<Button asChild><Link href="/" onClick={trackLibraryExploreClicked}>Explore resources</Link></Button>}>
              Bookmark resources as you browse. They will land here ready to organize.
            </StatePanel>
          ) : selectedCollection &&
            !bookmarks.some((bookmark) => bookmark.collectionIds.includes(selectedCollection.id)) &&
            statusFilter === "all" &&
            archiveFilter === "active" ? (
            <StatePanel tone="empty" label="Empty collection" title="This collection is empty" inline
              actions={
                <Button
                  variant="outline"
                  onClick={() => {
                    chooseCollection("all");
                    setFocusAfterAction("all-saved");
                  }}
                >
                  Go to All saved
                </Button>
              }>
              To add bookmarks, open All saved, select the bookmarks you want, then pick
              this collection under Move to collection and choose Move.
            </StatePanel>
          ) : (
            <StatePanel tone="empty" label="No matches" title="Nothing matches this view" inline
              actions={
                <Button
                  variant="outline"
                  onClick={() => {
                    chooseCollection("all");
                    chooseStatus("all");
                    chooseArchive("active");
                    // C7-V4-02: this empty state unmounts; same hand-off as Go to All saved.
                    setFocusAfterAction("all-saved");
                  }}
                >
                  Clear filters
                </Button>
              }>
              Try another collection, status, or archive filter.
            </StatePanel>
          )}
        </div>
      </div>

      <Dialog open={collectionDialogOpen} onOpenChange={setCollectionDialogOpen}>
        <DialogContent
          // C4-V4-03: focus the name field here, not via autoFocus. autoFocus
          // ran before Radix's open-focus event, so DialogContent recorded the
          // input (gone after close) as the return target and focus fell to
          // <body> instead of going back to New collection / Rename.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            collectionNameRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{editingCollection ? "Rename collection" : "Create a collection"}</DialogTitle>
            <DialogDescription>
              Collections organize bookmarks without duplicating or moving your saved notes.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitCollection();
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="collection-name" className="mb-2 block">Name</Label>
              <Input
                ref={collectionNameRef}
                id="collection-name"
                value={collectionName}
                onChange={(event) => setCollectionName(event.target.value)}
                maxLength={80}
                placeholder="e.g. Streaming fundamentals"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCollectionDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!collectionName.trim() || actionMutation.isPending}>
                {editingCollection ? "Save name" : "Create collection"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteCollection} onOpenChange={(open) => !open && setDeleteCollection(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteCollection?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The collection and its public link will be removed. Your bookmarks and notes will stay saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!deleteCollection) return;
                actionMutation.mutate({
                  url: `/api/collections/${deleteCollection.id}`,
                  method: "DELETE",
                  success: "Collection deleted; bookmarks preserved",
                  analytics: () =>
                    trackCollectionDeleted({
                      collectionId: deleteCollection.id,
                      itemCount: deleteCollection.itemCount,
                      wasPublished: !!deleteCollection.publishedAt,
                    }),
                  after: () => {
                    chooseCollection("all");
                    setDeleteCollection(null);
                    setFocusAfterAction("all-saved");
                  },
                });
              }}
            >
              Delete collection
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BookmarkNotesDialog
        open={!!noteTarget}
        onOpenChange={(open) => {
          if (!open) setNoteTarget(null);
        }}
        mode="edit"
        notes={noteText}
        onNotesChange={setNoteText}
        onSaveWithNotes={saveNote}
        onSaveWithoutNotes={saveNote}
        isPending={actionMutation.isPending}
      />
    </div>
  );
}