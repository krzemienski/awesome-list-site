import { duplicateFrom, DuplicateLink } from "@/components/resource/DuplicateUrl";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { apiRequest, ApiError } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Database,
  Filter,
  X,
  Save,
  CheckCircle2
} from "lucide-react";
import type { Resource, Category, Subcategory, SubSubcategory } from "@shared/schema";
// Task 275: same fast numbered + jump pagination as the public listings.
import { Paginator } from "@/components/ui/paginator";
import { useSearch } from "wouter";
import {
  parseResourceListQuery,
  updateResourceListQuery,
  type ResourceListQuery,
  type ResourceSort,
} from "@/lib/admin-resource-list-query";
import { scrollBehavior } from "@/lib/scroll-behavior";
// BUG-049: client-side validation mirrors the server's shared schemas so the
// dialog flags bad input inline instead of only failing server-side.
import { resourceTitleSchema, optionalResourceDescriptionSchema, webUrlSchema, httpsUrlSchema } from "@shared/validation";
import { describeWriteError, NOTHING_CHANGED_OUTCOME, extractFieldErrors } from "@/lib/apiError";
import { focusElement, focusPageHeading, handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import { TableScrollHint } from "@/components/admin/AdminOpsPrimitives";
import { useHorizontalScrollCue } from "@/hooks/use-horizontal-scroll-cue";
import {
  RESOURCE_FORMAT_LABELS,
  RESOURCE_FORMAT_VALUES,
  RESOURCE_PROVIDER_LABELS,
  RESOURCE_PROVIDER_VALUES,
  RESOURCE_SKILL_LEVEL_LABELS,
  RESOURCE_SKILL_LEVEL_VALUES,
  type ResourceFormat,
  type ResourceProvider,
  type ResourceSkillLevel,
} from "@shared/resourceFacets-core";
import { resourceKindSchema } from "@shared/resourceKinds";
import {
  RESOURCE_KIND_VALUES,
  type ResourceKind,
  RESOURCE_KIND_LABELS,
} from "@shared/resourceKinds-core";
import { classifyResourceKind } from "@shared/resourceKindClassifier";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { queryUnavailableReason } from "@/lib/query-availability";
import { ChipButton } from "@/components/ui/chip-button";
import "@/styles/pages/admin-catalog-resources.css";
import { apiFetch } from "@/lib/api-fetch";
import { editSnapshot, type EditSnapshot } from "@/components/admin/editSnapshot";

const resourceKindLabel = (kind: ResourceKind) => RESOURCE_KIND_LABELS[kind];
type ResourceMetadata = Record<string, unknown> & { featured?: boolean };
type AdminResourceWire = Omit<Resource, "kind" | "metadata"> & {
  kind: ResourceKind | null;
  metadata: ResourceMetadata | null;
};
type AdminResource = Omit<AdminResourceWire, "metadata"> & {
  metadata: ResourceMetadata | null;
  resolvedKind: ResourceKind;
  /** What "Automatic" stores: the shared classifier's answer for this row. */
  inferredKind: ResourceKind;
};
type ResourcePatchResponse = AdminResourceWire;

const safeResourceMetadata = (metadata: unknown): ResourceMetadata | null => {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  return metadata as ResourceMetadata;
};

const safeResourceMetadataTags = (
  metadata: ResourceMetadata | null,
): readonly unknown[] | undefined => {
  const tags = metadata?.tags;
  return Array.isArray(tags) ? tags : undefined;
};

const normalizeAdminResource = (resource: AdminResourceWire): AdminResource => {
  const metadata = safeResourceMetadata(resource.metadata);
  const parsedKind = resourceKindSchema.safeParse(resource.kind);
  const kind = parsedKind.success ? parsedKind.data : null;
  // Same deterministic classifier the server stores on create/import/backfill
  // (shared/resourceKindClassifier.ts), so "Automatic" here = what is stored.
  const inferredKind = classifyResourceKind({
    title: resource.title,
    description: resource.description,
    url: resource.url,
    category: resource.category,
    subcategory: resource.subcategory,
    subSubcategory: resource.subSubcategory,
    tags: safeResourceMetadataTags(metadata),
  }).kind;
  return { ...resource, kind, metadata, resolvedKind: kind ?? inferredKind, inferredKind };
};

/**
 * The edit select's value: "" (Automatic) when the stored kind is what the
 * classifier would store anyway, otherwise the admin's override.
 */
const kindSelectValue = (resource: Pick<AdminResource, "kind" | "inferredKind">): ResourceKind | "" =>
  resource.kind && resource.kind !== resource.inferredKind ? resource.kind : "";
const featuredValue = (resource: AdminResource) => resource.metadata?.featured === true;

type ResourceFormField =
  | "title"
  | "url"
  | "description"
  | "category"
  | "rejectionReason"
  | "subcategory"
  | "subSubcategory";
type ResourceFieldErrors = Partial<Record<ResourceFormField, string>>;

/** The dialogs' validated fields in visual order. */
const RESOURCE_FORM_FIELDS: readonly ResourceFormField[] = [
  "title",
  "url",
  "description",
  "category",
  "rejectionReason",
  "subcategory",
  "subSubcategory",
];

const isResourceFormField = (field: string): field is ResourceFormField =>
  (RESOURCE_FORM_FIELDS as readonly string[]).includes(field);

const resourceFieldId = (mode: "edit" | "create", field: ResourceFormField) =>
  field === "rejectionReason" ? "edit-rejection-reason" : `${mode}-${field.toLowerCase()}`;

/**
 * A failed submit left focus on the submit button, or on the dialog once a
 * pending save disabled it. Land on the first invalid field after it renders
 * its aria-describedby error, which screen readers then read with the field.
 * Returns whether any field was invalid.
 */
const focusFirstInvalidField = (mode: "edit" | "create", errors: ResourceFieldErrors): boolean => {
  const firstInvalid = RESOURCE_FORM_FIELDS.find((field) => errors[field]);
  if (!firstInvalid) return false;
  requestAnimationFrame(() => document.getElementById(resourceFieldId(mode, firstInvalid))?.focus());
  return true;
};


/** Bulk endpoints answer 200 (all ok) or 207 (partial) with per-item failures. */
interface BulkResourceResult {
  succeeded?: number;
  failed?: number;
  failures?: { id: number; reason: string }[];
}

const bulkOutcomeToast = (verb: string, title: string, result: BulkResourceResult, requested: number) => {
  const succeeded = result?.succeeded ?? requested;
  const failed = result?.failed ?? 0;
  if (failed === 0) {
    return { title, description: `Successfully ${verb} ${succeeded} resource(s).` };
  }
  const first = result.failures?.[0];
  return {
    title: `Bulk action completed with failures`,
    description: `${succeeded} ${verb}, ${failed} failed${first ? ` (#${first.id}: ${first.reason})` : ""}.`,
    variant: "destructive" as const,
  };
};

const formatResourceUpdatedAt = (updatedAt: Date | string | null | undefined) => {
  if (!updatedAt) return "—";
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

interface ResourcesResponse {
  resources: AdminResource[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface AdminResourcesWireResponse {
  resources: AdminResourceWire[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const normalizeAdminResourcesResponse = (
  response: AdminResourcesWireResponse,
): ResourcesResponse => ({
  ...response,
  resources: response.resources.map(normalizeAdminResource),
});

/* WP-6 a11y: black ink on mid-tone badges — white on -500 tones is 2.3–3.8:1 (fails AA). */
/**
 * Status badge colors use the global DS status constants rather than raw
 * Tailwind palette classes.
 */
const STATUS_OPTIONS = [
  { value: "approved", label: "Approved", color: "bg-[var(--status-ok)] text-black" }, // DS-OK: status ok
  { value: "pending", label: "Pending", color: "bg-[var(--status-warn)] text-black" }, // DS-OK: status warn
  { value: "rejected", label: "Rejected", color: "bg-[var(--status-bad)] text-black" } // DS-OK: status bad
];
// Withdrawn is set only by the contributor, so admins can filter and see it
// but the edit/create status pickers keep STATUS_OPTIONS.
const FILTER_STATUS_OPTIONS = [
  ...STATUS_OPTIONS,
  { value: "withdrawn", label: "Withdrawn", color: "bg-[var(--surface-3)] text-[var(--text)]" },
];
const FILTER_STATUS_VALUES = FILTER_STATUS_OPTIONS.map((option) => option.value);

export default function ResourceManager({ createRequest = 0 }: { createRequest?: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // AC-06: the URL is the only owner of the list state (search, category,
  // status, sort, featured, page, size), so reload, share and the
  // dashboard's ?status=rejected deep link all land on the same table. List
  // changes use replaceState, so Back leaves the list instead of stepping
  // through earlier filters or pages.
  const searchString = useSearch();
  const { search, category: categoryFilter, status: statusFilter, sort, featured: featuredOnly, page, limit } =
    useMemo(() => parseResourceListQuery(searchString, FILTER_STATUS_VALUES), [searchString]);
  const updateListQuery = (patch: Partial<ResourceListQuery>) =>
    updateResourceListQuery(patch, FILTER_STATUS_VALUES);
  // A deep-linked filter hidden inside the closed panel must be visible, so
  // the panel starts open for anything but the default view.
  const [catalogToolsOpen, setCatalogToolsOpen] = useState(
    () => statusFilter !== "approved" || featuredOnly || !!categoryFilter || sort !== "newest",
  );
  // Audit2 BUG-003: debounce the search text into the query key. Every
  // keystroke used to swap the queryKey immediately; the fresh key had no
  // cached data, `isLoading` went true, and the whole component fell into the
  // skeleton branch — unmounting the search input mid-typing (text truncated
  // to the first character, focus lost, one request per remount, and rapid
  // typing could hang the page). Debounce + keepPreviousData keep the form
  // mounted and send ONE request for the full string.
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<AdminResource | null>(null);
  const [selectedResourceIds, setSelectedResourceIds] = useState<number[]>([]);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  // R2-H04 companion: bulk hard-delete needs an explicit confirmation dialog.
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  // R4-054: Bulk Approve was the only batch action firing instantly — it now
  // confirms first (stating the exact count), matching bulk reject/delete.
  const [bulkApproveDialogOpen, setBulkApproveDialogOpen] = useState(false);

  // BUG-049: per-field inline errors + a dialog-level banner for server 400s.
  const [fieldErrors, setFieldErrors] = useState<ResourceFieldErrors>({});
  const [duplicateId, setDuplicateId] = useState<number | null>(null);
  // Moving a resource into Rejected from the editor needs the same 10+
  // character reason as the moderation queue; the contributor sees it.
  const [rejectionReason, setRejectionReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  // Catalog controls use narrow PATCH endpoints. Keep failures next to the
  // control that initiated them so an error never closes/remounts the dialog.
  const [resourceActionErrors, setResourceActionErrors] = useState<Record<string, string>>({});

  const [editForm, setEditForm] = useState({
    title: "",
    url: "",
    description: "",
    category: "",
    subcategory: "",
    subSubcategory: "",
    resourceFormat: "unknown" as ResourceFormat,
    provider: "unknown" as ResourceProvider,
    skillLevel: "unknown" as ResourceSkillLevel,
    kind: "" as ResourceKind | "",
    featured: false,
    status: "approved"
  });

  const { data: categoriesData } = useQuery<Category[]>({
    queryKey: ['/api/categories']
  });

  const { data: subcategoriesData } = useQuery<Subcategory[]>({
    queryKey: ['/api/subcategories']
  });

  const { data: subSubcategoriesData } = useQuery<SubSubcategory[]>({
    queryKey: ['/api/sub-subcategories']
  });

  const categoryNames = useMemo(() => {
    return categoriesData?.map(c => c.name) || [];
  }, [categoriesData]);

  const filteredSubcategories = useMemo(() => {
    if (!editForm.category || !subcategoriesData || !categoriesData) return [];
    const selectedCat = categoriesData.find(c => c.name === editForm.category);
    if (!selectedCat) return [];
    return subcategoriesData.filter(s => s.categoryId === selectedCat.id);
  }, [editForm.category, subcategoriesData, categoriesData]);

  const filteredSubSubcategories = useMemo(() => {
    if (!editForm.subcategory || !subSubcategoriesData || !subcategoriesData) return [];
    const selectedSub = subcategoriesData.find(s => s.name === editForm.subcategory);
    if (!selectedSub) return [];
    return subSubcategoriesData.filter(ss => ss.subcategoryId === selectedSub.id);
  }, [editForm.subcategory, subSubcategoriesData, subcategoriesData]);

  const { data: queryData, isLoading, isPending, isError, error: resourcesError, isFetching: resourcesFetching, isPaused, isPlaceholderData, dataUpdatedAt, refetch } = useQuery<ResourcesResponse>({
    queryKey: ['/api/admin/resources', page, limit, debouncedSearch, categoryFilter, statusFilter, sort, featuredOnly],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('limit', limit.toString());
      // C9-V5A-06: a search without an explicit sort is relevance-ordered server-side,
      // so always send the chosen sort when searching.
      if (sort !== 'newest' || debouncedSearch) params.set('sort', sort);
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (categoryFilter) params.set('category', categoryFilter);
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
      if (featuredOnly) params.set('featured', 'true');
      const response = await apiFetch(`/api/admin/resources?${params.toString()}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new ApiError(response.status, 'Failed to fetch resources');
      return normalizeAdminResourcesResponse(
        (await response.json()) as AdminResourcesWireResponse,
      );
    },
    // Audit2 BUG-003: hold the previous page while a new key fetches so the
    // table (and the search input above it) never unmounts between requests.
    placeholderData: keepPreviousData,
    refetchInterval: 30000,
    // R5-037: refresh admin data when the operator returns to the tab.
    staleTime: 30_000,
    refetchOnWindowFocus: true
  });

  // React Query v5 drops placeholderData as soon as the new key errors, so a
  // failed page/filter/search change used to wipe the rows and print "0 of 0".
  // Retain the last successful response instead; every count below then
  // describes the rows that are actually on screen.
  const lastLoadedRef = useRef<ResourcesResponse | null>(null);
  // The status filter that response was fetched for: while the previous rows
  // stay up (placeholder data, or a failed fetch), the label names their
  // status, not the one just selected.
  const lastLoadedStatusRef = useRef(statusFilter);
  // A 401/403 is not recoverable by waiting: the session no longer allows this
  // list, so its rows must not stay on screen. The mask is sticky: it holds
  // across filter/key changes (pending, paused or non-auth failing requests
  // keep the previous rows as placeholder data) until a real response arrives.
  const rejectedStatus = resourcesError instanceof ApiError ? resourcesError.status : null;
  const authRejectedNow = isError && (rejectedStatus === 401 || rejectedStatus === 403);
  const [authMaskedAt, setAuthMaskedAt] = useState<number | null>(null);
  // Only a response newer than the rejection clears the mask: a cached entry
  // from another filter reads as fresh but predates the 401/403.
  const hasFreshResponse =
    !isError && !isPlaceholderData && Boolean(queryData) &&
    authMaskedAt !== null && dataUpdatedAt > authMaskedAt;
  const masked = authRejectedNow || (authMaskedAt !== null && !hasFreshResponse);
  useEffect(() => {
    if (authRejectedNow) {
      lastLoadedRef.current = null;
      setAuthMaskedAt(Date.now());
      setSelectedResourceIds([]);
      // Drop pre-rejection pages that no observer is showing; the active
      // query stays so this does not refetch in a loop.
      queryClient.removeQueries({
        queryKey: ['/api/admin/resources'],
        predicate: (query) => query.getObserversCount() === 0,
      });
    } else if (hasFreshResponse) {
      setAuthMaskedAt(null);
    }
  }, [authRejectedNow, hasFreshResponse, queryClient]);
  useEffect(() => {
    if (!queryData || masked) return;
    lastLoadedRef.current = queryData;
    if (!isPlaceholderData) lastLoadedStatusRef.current = statusFilter;
  }, [queryData, isPlaceholderData, statusFilter, masked]);
  const data = masked ? undefined : (queryData ?? lastLoadedRef.current ?? undefined);

  // C3-V5A-08: placeholderData keeps the previous page on screen while the
  // next one loads (or, offline, while its fetch is paused). The footer and
  // pager describe the rows actually shown, not the page that was requested.
  const shownPage = data?.page ?? page;
  const shownLimit = data?.limit ?? limit;
  // C4-V5A-01: "Stay on page N" unmounts itself; land focus on the rows it
  // kept instead of dropping it to <body>.
  const tableRegionRef = useRef<HTMLDivElement | null>(null);
  const tableScrollCue = useHorizontalScrollCue();
  const setTableScroller = tableScrollCue.ref;
  const tableRegionCallbackRef = useCallback((el: HTMLDivElement | null) => {
    tableRegionRef.current = el;
    setTableScroller(el);
  }, [setTableScroller]);
  // C5-V5A-01: a confirmed bulk action clears the selection (unmounting the
  // bar that opened its dialog) and a row delete removes its row, so the
  // dialog's return-focus target is gone. Land on the table instead.
  const focusTableOnCloseRef = useRef(false);
  const restoreFocusToTable = (event: Event) => {
    if (!focusTableOnCloseRef.current) return;
    focusTableOnCloseRef.current = false;
    event.preventDefault();
    tableRegionRef.current?.focus();
  };

  // AC-11: the paginator sits under up to 100 rows. Paging brings the panel's
  // top back into view at once and, once the new rows replace the
  // placeholder page, moves focus to the count heading (as on the public
  // listings) so keyboard and screen-reader users land on the new results.
  const shellRef = useRef<HTMLElement | null>(null);
  const resultsHeadingRef = useRef<HTMLDivElement | null>(null);
  const pendingResultsFocusRef = useRef(false);
  const goToPage = (nextPage: number) => {
    updateListQuery({ page: nextPage });
    pendingResultsFocusRef.current = true;
    shellRef.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  };
  useEffect(() => {
    if (!pendingResultsFocusRef.current || !data || isPlaceholderData) return;
    pendingResultsFocusRef.current = false;
    resultsHeadingRef.current?.focus({ preventScroll: true });
  }, [data, isPlaceholderData]);
  // A page request that fails keeps the placeholder rows; the pending move
  // must not survive to steal focus from a later refetch. Unmount drops it too.
  useEffect(() => {
    if (isError) pendingResultsFocusRef.current = false;
  }, [isError]);
  useEffect(() => () => { pendingResultsFocusRef.current = false; }, []);

  // Task 275: clamp an out-of-range page (stale ?page= link, shrunk result
  // set) back to the last real page instead of showing an empty table.
  const totalPages = data?.totalPages || 1;
  useEffect(() => {
    if (data && page > totalPages) updateResourceListQuery({ page: totalPages }, FILTER_STATUS_VALUES);
  }, [data, page, totalPages]);

  // Run17 BUG-028: unfiltered grand total so the header never claims
  // "Manage all 0 resources" while a filter is active.
  const { data: grandTotalData } = useQuery<ResourcesResponse>({
    queryKey: ['/api/admin/resources', 'grand-total'],
    queryFn: async () => {
      const response = await apiFetch('/api/admin/resources?page=1&limit=1', {
        credentials: 'include'
      });
      if (!response.ok) throw new ApiError(response.status, 'Failed to fetch resource total');
      return normalizeAdminResourcesResponse(
        (await response.json()) as AdminResourcesWireResponse,
      );
    },
    staleTime: 60000
  });

  // Live home-page picks: approved + featured is exactly what /api/home shows.
  const { data: featuredCountData } = useQuery<ResourcesResponse>({
    queryKey: ['/api/admin/resources', 'featured-count'],
    queryFn: async () => {
      const response = await apiFetch('/api/admin/resources?page=1&limit=1&status=approved&featured=true', {
        credentials: 'include'
      });
      if (!response.ok) throw new ApiError(response.status, 'Failed to fetch featured count');
      return normalizeAdminResourcesResponse(
        (await response.json()) as AdminResourcesWireResponse,
      );
    },
    staleTime: 30_000
  });
  const featuredCount = featuredCountData?.total;

  // C3-V5A-02: a server 400 carries per-field messages; mark those fields
  // inline and keep the banner for anything that has no field in the dialog.
  const showServerFormError = (mode: "edit" | "create", error: Error, fallback: string) => {
    const conflict = duplicateFrom(error);
    setDuplicateId(conflict?.conflictingResourceId ?? null);
    const duplicateUrl = conflict?.message;
    if (duplicateUrl) {
      setFieldErrors({ url: duplicateUrl });
      setFormError(null);
      focusFirstInvalidField(mode, { url: duplicateUrl });
      return;
    }
    const serverFieldErrors = extractFieldErrors(error);
    if (!serverFieldErrors) {
      setFormError(describeWriteError(error, { fallback, outcome: NOTHING_CHANGED_OUTCOME }));
      return;
    }
    const inline: ResourceFieldErrors = {};
    const other: string[] = [];
    for (const [field, message] of Object.entries(serverFieldErrors)) {
      if (isResourceFormField(field)) inline[field] = message;
      else other.push(`${field}: ${message}`);
    }
    setFieldErrors(inline);
    setFormError(other.length > 0 ? other.join(" ") : "Please fix the highlighted fields.");
    focusFirstInvalidField(mode, inline);
  };

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<AdminResource> & { rejectionReason?: string; expected?: EditSnapshot } }) => {
      return await apiRequest(`/api/admin/resources/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
    },
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-data"] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-nav"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setEditDialogOpen(false);
      setSelectedResource(null);
      const savedTitle = variables.data.title || "The resource";
      toast({
        title: "Resource updated",
        description: variables.data.rejectionReason
          ? `"${savedTitle}" was rejected. The contributor will see your reason.`
          : `Changes to "${savedTitle}" were saved.`,
      });
    },
    onError: (error: Error) => {
      // BUG-049: keep the dialog open and surface the server's message inline
      // so the operator can correct the field, not just see a vanishing toast.
      showServerFormError("edit", error, "Failed to update resource");
      // A refused save means the table row is behind: refetch so reopening
      // the editor starts from the current values.
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
    }
  });

  const invalidateResourceCaches = (resourceId?: number) => {
    void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
    void queryClient.invalidateQueries({ queryKey: ['/api/admin/audit-logs'] });
    void queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
    void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
    void queryClient.invalidateQueries({ queryKey: ['/api/resources/kinds/counts'] });
    void queryClient.invalidateQueries({ queryKey: ["awesome-list-data"] });
    void queryClient.invalidateQueries({ queryKey: ["awesome-list-nav"] });
    if (resourceId !== undefined) {
      // ResourceDetail uses the split key while older resource controls use
      // the exact URL key; invalidate both rather than relying on a prefix.
      void queryClient.invalidateQueries({ queryKey: ["/api/resources", String(resourceId)] });
      void queryClient.invalidateQueries({ queryKey: [`/api/resources/${resourceId}`] });
    }
  };

  const patchAdminResourceCaches = (id: number, patch: Partial<AdminResource>) => {
    const snapshots = queryClient.getQueriesData<ResourcesResponse>({
      queryKey: ['/api/admin/resources'],
    });
    snapshots.forEach(([queryKey, snapshot]) => {
      if (!snapshot?.resources) return;
      queryClient.setQueryData<ResourcesResponse>(queryKey, {
        ...snapshot,
        resources: snapshot.resources.map((resource) =>
          resource.id === id ? { ...resource, ...patch } : resource,
        ),
      });
    });
    return snapshots;
  };

  const clearResourceActionError = (key: string) => {
    setResourceActionErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const reconcilePatchedResource = (
    id: number,
    updated: ResourcePatchResponse,
    field: "kind" | "featured",
  ) => {
    const normalized = normalizeAdminResource(updated);
    patchAdminResourceCaches(id, {
      ...normalized,
    });

    setSelectedResource((resource) => {
      if (resource?.id !== id) return resource;
      return normalized;
    });

    if (field === "kind") {
      setEditForm((form) => ({ ...form, kind: kindSelectValue(normalized) }));
    } else {
      setEditForm((form) => ({
        ...form,
        featured: featuredValue(normalized),
      }));
    }
  };

  const kindMutation = useMutation({
    mutationFn: async ({ id, kind }: { id: number; kind: ResourceKind | null }) => {
      const updated = (await apiRequest(`/api/admin/resources/${id}/kind`, {
        method: 'PATCH',
        body: JSON.stringify({ kind }),
      })) as ResourcePatchResponse;
      return updated;
    },
    onMutate: async ({ id, kind }) => {
      await queryClient.cancelQueries({ queryKey: ['/api/admin/resources'] });
      clearResourceActionError(`kind:${id}`);
      const current = data?.resources.find((resource) => resource.id === id) ?? selectedResource;
      const previousResource = current ? { ...current } : undefined;
      const snapshots = patchAdminResourceCaches(id, {
        kind,
        // The list stays responsive while the PATCH is in flight. "Automatic"
        // (null) stores the classifier's answer; the server response below
        // reconciles the stored value.
        resolvedKind: kind ?? current?.inferredKind ?? "other",
      });
      setSelectedResource((resource) =>
        resource?.id === id
          ? { ...resource, kind, resolvedKind: kind ?? resource.inferredKind }
          : resource,
      );
      return { snapshots, previousResource };
    },
    onSuccess: (updated, { id }) => {
      reconcilePatchedResource(id, updated, "kind");
      clearResourceActionError(`kind:${id}`);
    },
    onError: (error, { id }, context) => {
      context?.snapshots?.forEach(([queryKey, snapshot]) => {
        queryClient.setQueryData<ResourcesResponse>(queryKey, snapshot);
      });
      const previous = context?.previousResource;
      if (previous) {
        setSelectedResource((resource) => resource?.id === id ? previous : resource);
        setEditForm((form) => ({ ...form, kind: kindSelectValue(previous) }));
      }
      setResourceActionErrors((previousErrors) => ({
        ...previousErrors,
        [`kind:${id}`]: describeWriteError(error, { fallback: "Failed to update resource kind", outcome: NOTHING_CHANGED_OUTCOME }),
      }));
    },
    onSettled: (_updated, _error, { id }) => {
      invalidateResourceCaches(id);
    },
  });

  const featuredMutation = useMutation({
    mutationFn: async ({ id, featured }: { id: number; featured: boolean }) => {
      const updated = (await apiRequest(`/api/admin/resources/${id}/featured`, {
        method: 'PATCH',
        body: JSON.stringify({ featured }),
      })) as ResourcePatchResponse;
      return updated;
    },
    onMutate: async ({ id, featured }) => {
      await queryClient.cancelQueries({ queryKey: ['/api/admin/resources'] });
      clearResourceActionError(`featured:${id}`);
      const current = data?.resources.find((resource) => resource.id === id) ?? selectedResource;
      const previousFeatured = current ? featuredValue(current) : false;
      const snapshots = patchAdminResourceCaches(id, {
        metadata: { ...(current?.metadata ?? {}), featured },
      });
      setSelectedResource((resource) =>
        resource?.id === id
          ? { ...resource, metadata: { ...(resource.metadata ?? {}), featured } }
          : resource,
      );
      return { snapshots, previousFeatured };
    },
    onSuccess: (updated, { id }) => {
      reconcilePatchedResource(id, updated, "featured");
      clearResourceActionError(`featured:${id}`);
    },
    onError: (error, { id }, context) => {
      context?.snapshots?.forEach(([queryKey, snapshot]) => {
        queryClient.setQueryData<ResourcesResponse>(queryKey, snapshot);
      });
      const previousFeatured = context?.previousFeatured ?? false;
      setSelectedResource((resource) =>
        resource?.id === id
          ? { ...resource, metadata: { ...(resource.metadata ?? {}), featured: previousFeatured } }
          : resource,
      );
      setEditForm((form) => ({ ...form, featured: previousFeatured }));
      setResourceActionErrors((previousErrors) => ({
        ...previousErrors,
        [`featured:${id}`]: describeWriteError(error, { fallback: "Failed to update featured status", outcome: NOTHING_CHANGED_OUTCOME }),
      }));
    },
    onSettled: (_updated, _error, { id }) => {
      invalidateResourceCaches(id);
    },
  });

  // PATCH mutations share cache snapshots, so serialize them rather than
  // allowing a second optimistic edit to roll back the first one.
  const resourcePatchPending = kindMutation.isPending || featuredMutation.isPending;
  const editControlsPending = resourcePatchPending || updateMutation.isPending;

  const createMutation = useMutation({
    mutationFn: async (data: Partial<AdminResource>) => {
      return await apiRequest('/api/admin/resources', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    onSuccess: (createdResource: AdminResource) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-data"] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-nav"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      // The catalog opens on approved resources, while admin-created entries
      // normally enter the pending workflow. Move the table to the response's
      // actual status and clear stale filters so the new row is immediately
      // visible instead of reporting an unexplained exact-search miss.
      const createdStatus = STATUS_OPTIONS.find((option) => option.value === createdResource?.status)?.value
        ?? editForm.status
        ?? "pending";
      setDebouncedSearch("");
      updateListQuery({ search: "", category: "", status: createdStatus });
      setSelectedResourceIds([]);
      setCreateDialogOpen(false);
      resetEditForm();
      toast({
        title: "Resource Created",
        description: createdStatus === "approved"
          ? "The new resource is approved and now visible in the public catalog."
          : `The new resource was saved as ${createdStatus} and is not public yet.`,
      });
    },
    onError: (error: Error) => {
      // BUG-049: surface server-side rejection inline in the open dialog.
      showServerFormError("create", error, "Failed to create resource");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/admin/resources/${id}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-data"] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-nav"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setDeleteDialogOpen(false);
      setSelectedResource(null);
      toast({
        title: "Resource Deleted",
        description: "The resource has been permanently deleted.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Deletion Failed",
        description: describeWriteError(error, { fallback: "Failed to delete resource", outcome: "It may not have been deleted. Refresh the list to check before trying again." }),
        variant: "destructive"
      });
    }
  });

  const bulkApproveMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      return await apiRequest('/api/admin/resources/bulk/approve', {
        method: 'POST',
        body: JSON.stringify({ ids })
      });
    },
    onSuccess: (result: BulkResourceResult, ids: number[]) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-data"] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-nav"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setSelectedResourceIds([]);
      toast(bulkOutcomeToast("approved", "Resources Approved", result, ids.length));
    },
    onError: (error: any) => {
      toast({
        title: "Bulk Approve Failed",
        description: describeWriteError(error, { fallback: "Failed to approve resources", outcome: "Some selected resources may already have changed. Refresh the list, then try again." }),
        variant: "destructive"
      });
    }
  });

  const bulkRejectMutation = useMutation({
    mutationFn: async ({ ids, reason }: { ids: number[], reason: string }) => {
      return await apiRequest('/api/admin/resources/bulk/reject', {
        method: 'POST',
        body: JSON.stringify({ ids, reason })
      });
    },
    onSuccess: (result: BulkResourceResult, variables: { ids: number[]; reason: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-data"] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-nav"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setSelectedResourceIds([]);
      focusTableOnCloseRef.current = true;
      setRejectDialogOpen(false);
      toast(bulkOutcomeToast("rejected", "Resources Rejected", result, variables.ids.length));
    },
    onError: (error: any) => {
      toast({
        title: "Bulk Reject Failed",
        description: describeWriteError(error, { fallback: "Failed to reject resources", outcome: "Some selected resources may already have changed. Refresh the list, then try again." }),
        variant: "destructive"
      });
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      return await apiRequest('/api/admin/resources/bulk/delete', {
        method: 'POST',
        body: JSON.stringify({ ids })
      });
    },
    onSuccess: (result: BulkResourceResult, ids: number[]) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-data"] });
      void queryClient.invalidateQueries({ queryKey: ["awesome-list-nav"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setSelectedResourceIds([]);
      toast(bulkOutcomeToast("deleted", "Resources Deleted", result, ids.length));
    },
    onError: (error: any) => {
      toast({
        title: "Bulk Delete Failed",
        description: describeWriteError(error, { fallback: "Failed to delete resources", outcome: "Some selected resources may already have changed. Refresh the list, then try again." }),
        variant: "destructive"
      });
    }
  });

  const resetEditForm = () => {
    // BUG-049: stale errors must not carry over into a fresh dialog.
    setDuplicateId(null);
    setFieldErrors({});
    setFormError(null);
    setResourceActionErrors({});
    setEditForm({
      title: "",
      url: "",
      description: "",
      category: "",
      subcategory: "",
      subSubcategory: "",
      resourceFormat: "unknown",
      provider: "unknown",
      skillLevel: "unknown",
      kind: "",
      featured: false,
      status: "approved"
    });
  };

  // P1-06: remember the control that opened the (shared) edit dialog so focus
  // returns there on close (Radix onCloseAutoFocus) instead of falling to
  // <body> — keyboard/AT users keep their place in the table row.
  const editTriggerRef = useRef<HTMLElement | null>(null);
  // Same for the row delete confirmation and the create dialog: their opener
  // is remembered so Cancel/Escape return focus to it instead of <body>.
  const deleteTriggerRef = useRef<HTMLElement | null>(null);
  const createTriggerRef = useRef<HTMLElement | null>(null);

  // Kept apart from selectedResource, which a Kind or Featured change replaces
  // with the latest row while the form still holds the opening values.
  const openedValuesRef = useRef<EditSnapshot>({});

  const openEditDialog = (resource: AdminResource) => {
    openedValuesRef.current = editSnapshot(resource);
    // Capture the triggering row button (falls back to null for the
    // deep-link path, where there is no in-page trigger to restore to).
    const active = document.activeElement;
    editTriggerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
    setSelectedResource(resource);
    // BUG-049: fresh dialog, fresh error state.
    setDuplicateId(null);
    setFieldErrors({});
    setRejectionReason("");
    setFormError(null);
    setResourceActionErrors((previous) => {
      const next = { ...previous };
      delete next[`kind:${resource.id}`];
      delete next[`featured:${resource.id}`];
      return next;
    });
    setEditForm({
      title: resource.title || "",
      url: resource.url || "",
      description: resource.description || "",
      category: resource.category || "",
      subcategory: resource.subcategory || "",
      subSubcategory: resource.subSubcategory || "",
      resourceFormat: resource.resourceFormat || "unknown",
      provider: resource.provider || "unknown",
      skillLevel: resource.skillLevel || "unknown",
      kind: kindSelectValue(resource),
      featured: featuredValue(resource),
      status: resource.status || "approved"
    });
    setEditDialogOpen(true);
  };

  const openCreateDialog = () => {
    const active = document.activeElement;
    createTriggerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
    resetEditForm();
    // Run16 BUG-031: new resources follow the approval workflow by default —
    // the admin can still explicitly pick "approved" in the dialog.
    setEditForm(prev => ({ ...prev, status: "pending" }));
    setCreateDialogOpen(true);
  };

  // Canonical masthead deep-link: open the existing create workflow, then strip
  // the one-shot flag so refresh and Back do not reopen the modal. Re-runs on
  // each createRequest so New entry also works while this tab is already open.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") !== "1") return;
    openCreateDialog();
    const url = new URL(window.location.href);
    url.searchParams.delete("create");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createRequest]);

  // NEW-013: /admin/resources?resourceId=N (ResourceDetail's "Edit in Admin"
  // deep-link) opens that resource's edit dialog directly instead of dumping
  // the admin on an unfiltered table. The param is stripped afterwards so a
  // refresh or tab switch doesn't reopen the dialog.
  const deepLinkHandled = useRef(false);
  useEffect(() => {
    if (deepLinkHandled.current) return;
    deepLinkHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    // P1-04: ?status=rejected|pending|approved is seeded into `statusFilter`'s
    // initial state (above) and kept in the URL by the sync effect, so the
    // filtered view round-trips on reload/share/bookmark. Nothing to strip here.
    const rid = parseInt(params.get("resourceId") || "", 10);
    if (!rid || Number.isNaN(rid)) return;
    const stripParam = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("resourceId");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    };
    apiFetch(`/api/admin/resources/${rid}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((resource: AdminResourceWire) => openEditDialog(normalizeAdminResource(resource)))
      .catch(() => {
        toast({
          title: "Resource not found",
          description: `Resource #${rid} could not be loaded for editing.`,
          variant: "destructive",
        });
      })
      .finally(stripParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDeleteDialog = (resource: AdminResource) => {
    const active = document.activeElement;
    deleteTriggerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
    setSelectedResource(resource);
    setDeleteDialogOpen(true);
  };

  // Run16 BUG-012 → BUG-049: both dialogs validate with the SAME shared
  // schemas the server enforces (shared/validation.ts) and render the failures
  // inline next to each field instead of toast-only. Edit accepts legacy
  // http:// URLs (server PUT uses webUrlSchema); Create requires https
  // (server POST uses httpsUrlSchema).
  const needsRejectionReason = Boolean(
    selectedResource && editForm.status === "rejected" && selectedResource.status !== "rejected",
  );

  const validateEditForm = (mode: 'edit' | 'create'): boolean => {
    const errors: ResourceFieldErrors = {};
    const titleParsed = resourceTitleSchema.safeParse(editForm.title.trim());
    if (!titleParsed.success) {
      errors.title = titleParsed.error.issues[0]?.message || "Invalid title";
    }
    const urlSchema = mode === 'create' ? httpsUrlSchema : webUrlSchema;
    const urlParsed = urlSchema.safeParse(editForm.url.trim());
    if (!urlParsed.success) {
      errors.url = urlParsed.error.issues[0]?.message || "Invalid URL";
    }
    const descParsed = optionalResourceDescriptionSchema.safeParse(editForm.description);
    if (!descParsed.success) {
      errors.description = descParsed.error.issues[0]?.message || "Invalid description";
    }
    // C9-V5A-02: Create requires a category; flag the field, not just a banner.
    if (mode === 'create' && !editForm.category) {
      errors.category = "Category is required";
    }
    if (mode === 'edit' && needsRejectionReason && rejectionReason.trim().length < 10) {
      errors.rejectionReason = "Rejection reason is required (minimum 10 characters)";
    }
    setFieldErrors(errors);
    setFormError(null);
    return !focusFirstInvalidField(mode, errors);
  };

  const clearFieldError = (field: ResourceFormField) => {
    if (field === "url") setDuplicateId(null);
    setFieldErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  // A new parent choice resets the levels under it, so their errors go too.
  const clearCategoryPathErrors = (...fields: ResourceFormField[]) => fields.forEach(clearFieldError);

  const selectErrorProps = (mode: 'edit' | 'create', field: ResourceFormField) => ({
    'aria-invalid': !!fieldErrors[field],
    'aria-describedby': fieldErrors[field] ? `${resourceFieldId(mode, field)}-error` : undefined,
  });

  const selectError = (mode: 'edit' | 'create', field: ResourceFormField) =>
    fieldErrors[field] && (
      <p id={`${resourceFieldId(mode, field)}-error`} className="text-sm text-destructive" data-testid={`error-${resourceFieldId(mode, field)}`}>
        {fieldErrors[field]}
      </p>
    );

  const handleSaveEdit = () => {
    if (!selectedResource) return;
    if (!validateEditForm('edit')) return;
    // Kind and featured are immediate PATCH-owned controls. The general PUT
    // must never replay either value (or its metadata envelope) on Save.
    const fields = { ...editForm };
    delete (fields as Partial<typeof editForm>).kind;
    delete (fields as Partial<typeof editForm>).featured;
    updateMutation.mutate({
      id: selectedResource.id,
      data: {
        ...(fields as Partial<AdminResource>),
        expected: openedValuesRef.current,
        ...(needsRejectionReason ? { rejectionReason: rejectionReason.trim() } : {}),
      },
    });
  };

  // C5-V5A-02: the Kind select and Feature switch stay focusable while a PATCH
  // runs (aria-disabled, not disabled — a disabled control drops focus out of
  // the open dialog to <body>), so the handlers ignore input until it settles.
  const handleKindChange = (value: string) => {
    if (editControlsPending) return;
    const kind = value === "" ? null : (value as ResourceKind);
    setEditForm((form) => ({ ...form, kind: kind ?? "" }));
    if (selectedResource) {
      kindMutation.mutate({ id: selectedResource.id, kind });
    }
  };

  const handleFeaturedChange = (featured: boolean) => {
    if (editControlsPending) return;
    setEditForm((form) => ({ ...form, featured }));
    if (selectedResource) {
      featuredMutation.mutate({ id: selectedResource.id, featured });
    }
  };

  const handleCreate = () => {
    if (!validateEditForm('create')) return;
    // Run16 BUG-031 / C9-V5A-02: validateEditForm('create') requires a
    // category so new resources never land as "Uncategorized".
    const { featured, kind, ...fields } = editForm;
    createMutation.mutate({
      ...fields,
      kind: kind || null,
      metadata: { featured },
    } as Partial<AdminResource>);
  };

  const handleDelete = () => {
    if (!selectedResource) return;
    // The confirm button closes the dialog at once; the row it opened from is
    // about to go, so return focus to the table.
    focusTableOnCloseRef.current = true;
    deleteMutation.mutate(selectedResource.id);
  };

  const handleBulkApprove = () => {
    if (selectedResourceIds.length === 0) return;
    setBulkApproveDialogOpen(true);
  };

  const confirmBulkApprove = () => {
    focusTableOnCloseRef.current = true;
    setBulkApproveDialogOpen(false);
    bulkApproveMutation.mutate(selectedResourceIds);
  };

  const handleBulkReject = () => {
    if (selectedResourceIds.length === 0) return;
    setRejectReason("");
    setRejectDialogOpen(true);
  };

  const confirmBulkReject = () => {
    if (rejectReason.trim().length < 10) {
      toast({
        title: "Validation Error",
        description: "Rejection reason must be at least 10 characters",
        variant: "destructive"
      });
      return;
    }
    bulkRejectMutation.mutate({ ids: selectedResourceIds, reason: rejectReason });
  };

  const bulkDeleteTitles = selectedResourceIds.map((id) => {
    const row = data?.resources.find((r) => r.id === id);
    return row ? row.title || `Resource #${id}` : `Resource #${id}`;
  });

  const handleBulkDelete = () => {
    if (selectedResourceIds.length === 0) return;
    setBulkDeleteDialogOpen(true);
  };

  const confirmBulkDelete = () => {
    focusTableOnCloseRef.current = true;
    setBulkDeleteDialogOpen(false);
    bulkDeleteMutation.mutate(selectedResourceIds);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Explicit submit skips the debounce window (Audit2 BUG-003).
    setDebouncedSearch(search);
    updateListQuery({});
    setSelectedResourceIds([]);
  };

  const clearFilters = () => {
    setDebouncedSearch("");
    updateListQuery({ search: "", category: "", status: "approved", featured: false, sort: "newest" });
    setSelectedResourceIds([]);
  };

  const getStatusBadge = (status: string) => {
    const statusInfo = FILTER_STATUS_OPTIONS.find(s => s.value === status);
    return (
      <Badge className={`${statusInfo?.color || 'bg-[var(--surface-3)] text-white'}`}>
        {statusInfo?.label || status}
      </Badge>
    );
  };

  const toggleResourceSelection = (id: number) => {
    if (selectedResourceIds.includes(id)) {
      setSelectedResourceIds(selectedResourceIds.filter(resId => resId !== id));
    } else {
      setSelectedResourceIds([...selectedResourceIds, id]);
    }
  };

  const toggleSelectAll = () => {
    if (!data?.resources) return;
    const currentPageIds = data.resources.map(r => r.id);
    const allSelected = currentPageIds.every(id => selectedResourceIds.includes(id));

    if (allSelected) {
      setSelectedResourceIds(selectedResourceIds.filter(id => !currentPageIds.includes(id)));
    } else {
      const newIds = [...selectedResourceIds];
      currentPageIds.forEach(id => {
        if (!newIds.includes(id)) {
          newIds.push(id);
        }
      });
      setSelectedResourceIds(newIds);
    }
  };

  const isAllSelected = useMemo(() => {
    if (!data?.resources || data.resources.length === 0) return false;
    return data.resources.every(r => selectedResourceIds.includes(r.id));
  }, [data?.resources, selectedResourceIds]);

  const isSomeSelected = useMemo(() => {
    if (!data?.resources || data.resources.length === 0) return false;
    return data.resources.some(r => selectedResourceIds.includes(r.id)) && !isAllSelected;
  }, [data?.resources, selectedResourceIds, isAllSelected]);

  // "approved" is the default status, not a filter the admin chose.
  const hasActiveFilters = Boolean(search || categoryFilter || featuredOnly || statusFilter !== "approved");

  // The list is scoped to one status even when it is the default, so the
  // header and the empty state always say which one is shown.
  const shownStatus = isPlaceholderData || isError ? lastLoadedStatusRef.current : statusFilter;
  const shownStatusLabel = shownStatus === "all"
    ? "All statuses"
    : FILTER_STATUS_OPTIONS.find((option) => option.value === shownStatus)?.label ?? shownStatus;

  // The empty state names exactly these filters, so "nothing found" explains
  // which search/category/status/featured choices produced it.
  const activeFilterSummary = [
    search.trim() ? `"${search.trim()}"` : null,
    categoryFilter || null,
    `status ${shownStatusLabel}`,
    featuredOnly ? "Featured only" : null,
  ].filter(Boolean).join(" · ");

  // Audit2 BUG-003: only the true first load may show the skeleton. With
  // keepPreviousData above, later key changes (typing, paging, filters) keep
  // `data` populated, so this branch can never unmount the search input
  // mid-typing again.
  // A first load paused offline has no data and no error either; say so
  // instead of leaving a skeleton up with no explanation (RM-02).
  if (!data && queryUnavailableReason({ isPending, isPaused, isError }) === "offline") {
    return (
      <Card>
        <CardContent className="pt-6">
          <AdminLoadError
            subject="resources"
            error={resourcesError}
            offline
            testId="banner-resources-offline"
          />
        </CardContent>
      </Card>
    );
  }

  if ((isLoading || isPaused) && !data) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`admin-catalog-resources space-y-4${catalogToolsOpen ? " admin-catalog-resources--tools-open" : ""}`}>
      <Card ref={shellRef} className="admin-catalog-resources__shell">
        <CardHeader className="admin-catalog-resources__header">
          <div>
            <CardTitle
              ref={resultsHeadingRef}
              role="heading"
              aria-level={2}
              tabIndex={-1}
              className="admin-catalog-resources__title flex items-center gap-2 outline-none"
              data-testid="text-resources-heading"
            >
              <Database className="h-5 w-5" />
              Resources ({data?.resources.length ?? 0} of {(data?.total ?? 0).toLocaleString()})
            </CardTitle>
            <CardDescription className="admin-catalog-resources__subtitle">
              Manage every entry in the index
              {featuredCount !== undefined ? (
                <span data-testid="text-featured-count">
                  {` · ★ ${featuredCount.toLocaleString()} featured on the home page`}
                </span>
              ) : null}
              {` · Status: ${shownStatusLabel}`}
              {hasActiveFilters ? " · Filters applied" : ""}
            </CardDescription>
          </div>
          {/* A plain form (no search landmark): it also holds the tools toggle
              and Add. Enter submits it, which skips the search debounce. */}
          <form onSubmit={handleSearch} className="admin-catalog-resources__header-actions">
            <Input
              placeholder="Search…"
              aria-label="Search by title or URL"
              value={search}
              /* R4-018: the query key includes `search`, so each keystroke
                 refetches live — reset to page 1 too, or a deep page index
                 survives into a smaller result set ("Page 101 of 11"). */
              onChange={(event) => updateListQuery({ search: event.target.value })}
              data-testid="input-search-resources-header"
            />
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCatalogToolsOpen((open) => !open)}
              aria-label={catalogToolsOpen ? "Hide filters and tools" : "Show filters and tools"}
              aria-expanded={catalogToolsOpen}
              aria-controls="resource-filters"
              data-testid="button-resource-tools"
            >
              <Filter className="admin-catalog-resources__tools-icon" aria-hidden="true" />
              <span className="admin-catalog-resources__tools-label">
                {catalogToolsOpen ? "Hide filters and tools" : "Show filters and tools"}
              </span>
            </Button>
            <button type="button" className="btn" onClick={openCreateDialog} data-testid="button-add-resource">
              <Plus className="h-3 w-3" />
              Add
            </button>
          </form>
        </CardHeader>
        <CardContent className="admin-catalog-resources__content space-y-4">
          <div
            id="resource-filters"
            role="region"
            aria-label="Resource filters and tools"
            className="admin-catalog-resources__filters flex flex-col sm:flex-row sm:flex-wrap gap-3"
          >
            {/* Run16 BUG-009: the "All ..." items carry value="all" (Radix forbids
                value=""), but the API treats a literal status/category of "all"
                as a real filter value and matches nothing. Map "all" back to ""
                (= param omitted) so resetting a filter actually resets it. */}
            <Select value={categoryFilter} onValueChange={(v) => { updateListQuery({ category: v === "all" ? "" : v }); setSelectedResourceIds([]); }}>
              <SelectTrigger className="w-full sm:w-48 shrink-0" aria-label="Filter by category" data-testid="select-category-filter">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categoryNames.map((cat: string) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => { updateListQuery({ status: v }); setSelectedResourceIds([]); }}>
              <SelectTrigger className="w-full sm:w-36 shrink-0" aria-label="Filter by status" data-testid="select-status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {FILTER_STATUS_OPTIONS.map(status => (
                  <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* Run16 BUG-035: user-selectable sort order (server-side, whitelisted). */}
            <Select value={sort} onValueChange={(v) => updateListQuery({ sort: v as ResourceSort })}>
              <SelectTrigger className="w-full sm:w-40 shrink-0" aria-label="Sort resources" data-testid="select-sort">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="name-asc">Title A–Z</SelectItem>
                <SelectItem value="name-desc">Title Z–A</SelectItem>
              </SelectContent>
            </Select>
            <ChipButton
              aria-pressed={featuredOnly}
              onClick={() => { updateListQuery({ featured: !featuredOnly }); setSelectedResourceIds([]); }}
              data-testid="button-featured-only"
            >
              ★ Featured only
            </ChipButton>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                onClick={(event) => {
                  // The button hides once nothing is filtered; keep focus with the results.
                  handoffFocusOnUnmount(event.currentTarget, () => tableRegionRef.current);
                  clearFilters();
                }}
                aria-label="Clear filters"
                data-testid="button-clear-filters"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {selectedResourceIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-[var(--surface-2)] border border-[var(--accent)]/30 rounded-lg">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-[var(--text)]">
                  {selectedResourceIds.length} {selectedResourceIds.length === 1 ? 'item' : 'items'} selected
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className={"bg-[var(--status-ok)]/10 hover:bg-[var(--status-ok)]/20 border-[var(--status-ok)]/30 text-[var(--status-ok)]" /* DS-OK: status ok */}
                    onClick={handleBulkApprove}
                    disabled={bulkApproveMutation.isPending}
                    data-testid="button-bulk-approve"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    {bulkApproveMutation.isPending ? "Approving..." : "Approve"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className={"bg-[var(--status-warn)]/10 hover:bg-[var(--status-warn)]/20 border-[var(--status-warn)]/30 text-[var(--status-warn)]" /* DS-OK: status warn */}
                    onClick={handleBulkReject}
                    disabled={bulkRejectMutation.isPending}
                    data-testid="button-bulk-reject"
                  >
                    <X className="h-4 w-4 mr-1" />
                    {bulkRejectMutation.isPending ? "Rejecting..." : "Reject"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className={"bg-[var(--status-bad)]/10 hover:bg-[var(--status-bad)]/20 border-[var(--status-bad)]/30 text-[var(--status-bad)]" /* DS-OK: status bad */}
                    onClick={handleBulkDelete}
                    disabled={bulkDeleteMutation.isPending}
                    data-testid="button-bulk-delete"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    {bulkDeleteMutation.isPending ? "Deleting..." : "Delete"}
                  </Button>
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={(event) => {
                  // C6-V5A-04: the bar unmounts with its focused button.
                  handoffFocusOnUnmount(event.currentTarget, () => tableRegionRef.current);
                  setSelectedResourceIds([]);
                }}
                className="text-[var(--text-2)] hover:text-[var(--text)]"
                data-testid="button-clear-selection"
              >
                Clear Selection
              </Button>
            </div>
          )}

          {/* Bulk Reject Reason Dialog */}
          <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
            <DialogContent onCloseAutoFocus={restoreFocusToTable}>
              <DialogHeader>
                <DialogTitle>{selectedResourceIds.length === 1 ? "Reject Selected Resource" : "Reject Selected Resources"}</DialogTitle>
                <DialogDescription>
                  You are about to reject {selectedResourceIds.length} {selectedResourceIds.length === 1 ? "resource" : "resources"}.
                  Please provide a reason (minimum 10 characters).
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="reject-reason">Rejection Reason</Label>
                  <Textarea
                    id="reject-reason"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder={selectedResourceIds.length === 1 ? "Explain why this resource is being rejected..." : "Explain why these resources are being rejected..."}
                    rows={4}
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    {rejectReason.trim().length}/10 characters minimum
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={confirmBulkReject}
                  disabled={rejectReason.trim().length < 10}
                  className={"bg-[var(--status-warn)] text-black hover:bg-[var(--status-warn)]/90" /* DS-OK: status warn */}
                >
                  Confirm Rejection
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* R4-054: Bulk Approve Confirmation — states the exact count so a
              batch publish can't fire on a single misclick. */}
          <AlertDialog open={bulkApproveDialogOpen} onOpenChange={setBulkApproveDialogOpen}>
            <AlertDialogContent data-testid="dialog-bulk-approve" onCloseAutoFocus={restoreFocusToTable}>
              <AlertDialogHeader>
                <AlertDialogTitle>Approve {selectedResourceIds.length} resource{selectedResourceIds.length === 1 ? '' : 's'}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This publishes the selected resource{selectedResourceIds.length === 1 ? '' : 's'} to the
                  live catalog immediately. You can still edit or remove {selectedResourceIds.length === 1 ? 'it' : 'them'} afterwards.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-bulk-approve-cancel">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={confirmBulkApprove}
                  className={"bg-[var(--status-ok)] text-black hover:bg-[var(--status-ok)]/90" /* DS-OK: status ok */}
                  data-testid="button-bulk-approve-confirm"
                >
                  Approve {selectedResourceIds.length}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Bulk Delete Confirmation */}
          <AlertDialog open={bulkDeleteDialogOpen} onOpenChange={setBulkDeleteDialogOpen}>
            <AlertDialogContent data-testid="dialog-bulk-delete" onCloseAutoFocus={restoreFocusToTable}>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {selectedResourceIds.length} resource{selectedResourceIds.length === 1 ? '' : 's'}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes the selected resource{selectedResourceIds.length === 1 ? '' : 's'} from
                  the catalog, including any bookmarks, favorites, and journey references
                  pointing at {selectedResourceIds.length === 1 ? 'it' : 'them'}. This cannot be undone.
                </AlertDialogDescription>
                {/* C6-V5A-05: name the rows the permanent delete will remove. */}
                {bulkDeleteTitles.length > 0 && (
                  <ul className="list-disc pl-5 text-sm text-[var(--text-2)]" data-testid="list-bulk-delete-titles">
                    {bulkDeleteTitles.slice(0, 5).map((title, index) => (
                      <li key={index} className="break-words">{title}</li>
                    ))}
                    {selectedResourceIds.length > 5 && <li>and {selectedResourceIds.length - 5} more</li>}
                  </ul>
                )}
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-bulk-delete-cancel">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={confirmBulkDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  data-testid="button-bulk-delete-confirm"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Run16 BUG-011: Radix ScrollArea's viewport renders content at
              display:table/min-width:100%, so the table's own overflow-auto
              wrapper grows to full table width and never scrolls horizontally —
              Actions were physically unreachable at 375/768px. A native
              overflow-auto div scrolls BOTH axes. */}
          {/* F016: a failed fetch used to leave a silent empty table — surface
              the error and offer a retry (stale rows stay visible if we have
              them via placeholderData). */}
          {isError && (
            <AdminLoadError
              subject="resources"
              error={resourcesError}
              note={data ? "Showing the last loaded results." : undefined}
              onRetry={(event) => {
                handoffFocusOnUnmount(event.currentTarget, () => tableRegionRef.current);
                void refetch();
              }}
              retrying={resourcesFetching}
              testId="banner-resources-error"
              retryTestId="button-resources-retry"
            />
          )}
          {/* C3-V5A-08: offline the fetch pauses instead of failing, so the
              error banner never fires; say so instead of relabelling stale rows. */}
          {isPaused && !isError && (
            <div
              role="status"
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
              data-testid="banner-resources-offline"
            >
              <p className="text-sm text-[var(--text)]">
                {!data
                  ? "You're offline. Resources will load when your connection returns."
                  : shownPage !== page
                    ? `You're offline. Page ${page.toLocaleString()} will load when your connection returns — still showing page ${shownPage.toLocaleString()}.`
                    : "You're offline — showing the last loaded results."}
              </p>
              <div className="flex flex-wrap gap-2">
                {data && shownPage !== page && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      updateListQuery({ page: shownPage });
                      tableRegionRef.current?.focus();
                    }}
                    data-testid="button-resources-offline-stay"
                  >
                    Stay on page {shownPage.toLocaleString()}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(event) => {
                    handoffFocusOnUnmount(event.currentTarget, () => tableRegionRef.current);
                    void refetch();
                  }}
                  data-testid="button-resources-offline-retry"
                >
                  Retry
                </Button>
              </div>
            </div>
          )}
          <TableScrollHint overflows={tableScrollCue.overflows} className="admin-catalog-resources__scroll-hint" data-testid="hint-swipe-resources-table">
            Swipe the table sideways to see category, tags, featured, and actions.
          </TableScrollHint>
          <div className="relative">
          {tableScrollCue.showCue && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent z-10"
              data-testid="gradient-scroll-cue-resources"
            />
          )}
          <div
            ref={tableRegionCallbackRef}
            tabIndex={0}
            role="region"
            aria-label="Resources table, scrollable"
            onKeyDown={tableScrollCue.onKeyDown}
            className="admin-catalog-resources__table-scroll overflow-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <table className="table admin-catalog-resources__table">
              <thead>
                <tr>
                  <th className="admin-catalog-resources__id-cell admin-catalog-resources__id-head">
                    <span>ID</span>
                    <Checkbox
                      checked={isAllSelected ? true : isSomeSelected ? "indeterminate" : false}
                      onCheckedChange={toggleSelectAll}
                      disabled={!data?.resources.length}
                      aria-label="Select all resources on this page"
                      className="admin-catalog-resources__row-select h-8 w-8 max-lg:h-11 max-lg:w-11"
                      data-testid="checkbox-select-all-resources"
                    />
                  </th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Tags</th>
                  <th>Featured</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {data?.resources.map((resource) => (
                  <tr
                    key={resource.id}
                    data-testid={`row-resource-${resource.id}`}
                    data-state={selectedResourceIds.includes(resource.id) ? "selected" : undefined}
                  >
                    <td className="admin-catalog-resources__id-cell">
                      <span>{resource.id}</span>
                      <Checkbox
                        checked={selectedResourceIds.includes(resource.id)}
                        onCheckedChange={() => toggleResourceSelection(resource.id)}
                        aria-label={`Select ${resource.title || `resource #${resource.id}`}`}
                        className="admin-catalog-resources__row-select h-8 w-8 max-lg:h-11 max-lg:w-11"
                      />
                    </td>
                    <td>
                        <div className="admin-catalog-resources__resource-title" title={resource.title || ''}>
                          {resource.title || 'Untitled'}
                        </div>
                    </td>
                    <td className="admin-catalog-resources__category-cell">
                      {resource.category || "Uncategorized"}
                    </td>
                    {/* Rows must show their own status: with status=all the
                        table mixed approved/pending/rejected with no way to
                        tell them apart. getStatusBadge already existed. */}
                    <td>{getStatusBadge(resource.status ?? "unknown")}</td>
                    <td>
                      <div className="admin-catalog-resources__tags">
                        {(() => {
                          const labels = (safeResourceMetadataTags(resource.metadata) || []).map((tag) =>
                            typeof tag === "object" && tag && "name" in tag ? String(tag.name) : String(tag),
                          );
                          return (
                            <>
                              {labels.slice(0, 2).map((label, index) => (
                                <Badge key={index} variant="chip" title={label}>
                                  {label}
                                </Badge>
                              ))}
                              {/* Truncating silently hid real tags; the +N names
                                  the rest for pointer and assistive-tech users. */}
                              {labels.length > 2 && (
                                <Badge
                                  variant="chip"
                                  title={labels.slice(2).join(", ")}
                                  aria-label={`${labels.length - 2} more tags: ${labels.slice(2).join(", ")}`}
                                >
                                  +{labels.length - 2}
                                </Badge>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-catalog-resources__featured-toggle"
                        aria-pressed={featuredValue(resource)}
                        aria-label={`${featuredValue(resource) ? "Remove from" : "Feature on"} the home page: ${resource.title || `resource #${resource.id}`}`}
                        title={featuredValue(resource) ? "Featured on the home page — click to remove" : "Feature on the home page"}
                        disabled={editControlsPending}
                        onClick={() => featuredMutation.mutate({ id: resource.id, featured: !featuredValue(resource) })}
                        data-testid={`button-toggle-featured-${resource.id}`}
                      >
                        {featuredValue(resource) ? <Badge variant="accent">★</Badge> : <span className="admin-catalog-resources__muted">—</span>}
                      </button>
                      {resourceActionErrors[`featured:${resource.id}`] && !editDialogOpen ? (
                        <p role="alert" className="admin-catalog-resources__featured-error">
                          {resourceActionErrors[`featured:${resource.id}`]}
                        </p>
                      ) : null}
                    </td>
                    <td className="admin-catalog-resources__actions-cell text-right">
                      <div className="admin-catalog-resources__row-actions">
                        <Button variant="ghost" size="sm" asChild>
                          <a href={`/resource/${resource.id}`} aria-label={`View ${resource.title || `resource #${resource.id}`}`}>View</a>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(resource)}
                          aria-label={`Edit ${resource.title || `resource #${resource.id}`}`}
                          data-testid={`button-edit-${resource.id}`}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="admin-catalog-resources__delete-action"
                          onClick={() => openDeleteDialog(resource)}
                          aria-label={`Delete ${resource.title || `resource #${resource.id}`}`}
                          data-testid={`button-delete-${resource.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
          {/* Run16 BUG-080: explicit empty state instead of a blank table.
              Rendered OUTSIDE the horizontally scrolling table: a colSpan cell
              centred on a 1052px table was clipped to "No resources match th…"
              on a phone, with Clear filters unreachable. */}
          {!isLoading && !isError && !isPaused && (data?.resources.length || 0) === 0 && (
            <div className="py-12 text-center text-sm text-[var(--text-2)]" data-testid="row-empty-state">
              {hasActiveFilters ? (
                <>
                  No resources match {activeFilterSummary}.{' '}
                  {/* C5-V5A-02: this message unmounts once results return;
                      hand focus to the table that shows them. */}
                  <button
                    type="button"
                    className="inline-flex min-h-6 max-lg:min-h-11 items-center text-primary underline"
                    onClick={() => {
                      clearFilters();
                      tableRegionRef.current?.focus();
                    }}
                    data-testid="button-empty-clear-filters"
                  >
                    Clear filters
                  </button>
                </>
              ) : (
                <>
                  No {shownStatusLabel.toLowerCase()} resources yet. Only {shownStatusLabel.toLowerCase()} resources are listed; choose another status above to see the rest.
                </>
              )}
            </div>
          )}

          {/* Run16 BUG-035: page-size selector + first/last jump buttons. */}
          <div className="admin-catalog-resources__pagination-summary flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
            <div className="flex items-center gap-3">
              <div className="text-sm text-[var(--text-2)]">
                {/* P1-01: thousands separators everywhere (matches the header
                    and stats card). P1-05: count-aware noun — "1 resource". */}
                {(data?.total || 0) === 0
                  ? "0 resources"
                  : `Showing ${(((shownPage - 1) * shownLimit) + 1).toLocaleString()} - ${Math.min(shownPage * shownLimit, data?.total || 0).toLocaleString()} of ${(data?.total || 0).toLocaleString()} ${(data?.total || 0) === 1 ? 'resource' : 'resources'}`}
              </div>
              <Select value={String(limit)} onValueChange={(v) => updateListQuery({ limit: parseInt(v, 10) })}>
                {/* Run17 BUG-034: shrink-0 — flexbox squeezed the trigger below w-28
                    at 375px and ellipsis-clipped "25 / page" to "25 /…". */}
                <SelectTrigger className="w-28 h-8 shrink-0" aria-label="Rows per page" data-testid="select-page-size">
                  <SelectValue />
                </SelectTrigger>
                {/* NB-019 (run18): popper positioning is collision-aware and
                    caps the listbox to --radix-select-content-available-height,
                    so at the table footer it flips up instead of opening below
                    the viewport (or forcing a scroll-lock). */}
                <SelectContent position="popper">
                  <SelectItem value="25">25 / page</SelectItem>
                  <SelectItem value="50">50 / page</SelectItem>
                  <SelectItem value="100">100 / page</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {/* Task 275: shared numbered paginator (same component as the
              public listings) — any of the 100+ pages is reachable in ≤2
              interactions via the number links or the jump input. */}
          <Paginator
            currentPage={shownPage}
            totalPages={totalPages}
            makeHref={(p) => {
              const url = new URL(window.location.href);
              if (p > 1) url.searchParams.set("page", String(p));
              else url.searchParams.delete("page");
              return url.pathname + url.search + url.hash;
            }}
            onNavigate={goToPage}
            className="admin-catalog-resources__paginator pt-4"
          />
        </CardContent>
      </Card>

      <Dialog
        open={editDialogOpen}
        onOpenChange={(open) => {
          if (!open && editControlsPending) return;
          setEditDialogOpen(open);
        }}
      >
        {/* NB-005 (run18): cap height to the small-viewport unit (svh accounts
            for mobile URL bars). F893: only the field list scrolls; header and
            Save/Cancel footer stay pinned so the footer is never half-clipped
            (a click on its hidden half hit the overlay and closed unsaved). */}
        {/* P1-06: restore focus to the row's edit button on close. Radix's
            default drops focus to <body> because this one Dialog is shared
            across rows rather than nested under a per-row trigger. */}
        <DialogContent
          className="flex max-w-2xl max-h-[90svh] flex-col overflow-hidden bg-[var(--bg-2)] border-[var(--border)]"
          onCloseAutoFocus={(e) => {
            const trigger = editTriggerRef.current;
            editTriggerRef.current = null;
            e.preventDefault();
            if (trigger && document.contains(trigger)) {
              trigger.focus();
              return;
            }
            // Deep-link / owner-shortcut path: the opener was on another
            // route, so land on the resources table instead of <body>.
            if (!focusElement(tableRegionRef.current)) focusPageHeading();
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5" />
              Edit Resource #{selectedResource?.id}
            </DialogTitle>
            <DialogDescription>
              Make changes to the resource below. Click save when done.
            </DialogDescription>
          </DialogHeader>
          <div className="-mx-1 grid min-h-0 flex-1 gap-4 overflow-y-auto px-1 py-4">
            {/* BUG-049: dialog-level banner for server-side rejections. */}
            {formError && (
              <div
                role="alert"
                className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                data-testid="error-edit-form"
              >
                {formError}
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="edit-title">Title *</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => { clearFieldError('title'); setEditForm(f => ({ ...f, title: e.target.value })); }}
                aria-invalid={!!fieldErrors.title}
                aria-describedby={fieldErrors.title ? "edit-title-error" : undefined}
                data-testid="input-edit-title"
              />
              {fieldErrors.title && (
                <p id="edit-title-error" className="text-sm text-destructive" data-testid="error-edit-title">
                  {fieldErrors.title}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-url">URL *</Label>
              <Input
                id="edit-url"
                value={editForm.url}
                onChange={(e) => { clearFieldError('url'); setEditForm(f => ({ ...f, url: e.target.value })); }}
                aria-invalid={!!fieldErrors.url}
                aria-describedby={fieldErrors.url ? "edit-url-error" : undefined}
                data-testid="input-edit-url"
              />
              {fieldErrors.url && (
                <p id="edit-url-error" className="text-sm text-destructive" data-testid="error-edit-url">
                  {fieldErrors.url}
                  <DuplicateLink admin id={duplicateId} />
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) => { clearFieldError('description'); setEditForm(f => ({ ...f, description: e.target.value })); }}
                rows={3}
                aria-invalid={!!fieldErrors.description}
                aria-describedby={fieldErrors.description ? "edit-description-error" : undefined}
                data-testid="input-edit-description"
              />
              {fieldErrors.description && (
                <p id="edit-description-error" className="text-sm text-destructive" data-testid="error-edit-description">
                  {fieldErrors.description}
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid content-start gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select 
                  value={editForm.category} 
                  onValueChange={(v) => { clearCategoryPathErrors('category', 'subcategory', 'subSubcategory'); setEditForm(f => ({ ...f, category: v, subcategory: "", subSubcategory: "" })); }}
                >
                  <SelectTrigger id="edit-category" {...selectErrorProps('edit', 'category')} data-testid="select-edit-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryNames.map((cat: string) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectError('edit', 'category')}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select 
                  value={editForm.status} 
                  onValueChange={(v) => { clearFieldError('rejectionReason'); setEditForm(f => ({ ...f, status: v })); }}
                >
                  <SelectTrigger id="edit-status" data-testid="select-edit-status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map(status => (
                      <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {needsRejectionReason && (
              <div className="grid gap-2">
                <Label htmlFor="edit-rejection-reason">Rejection reason * <span className="text-muted-foreground font-normal">(shown to the contributor)</span></Label>
                <Textarea
                  id="edit-rejection-reason"
                  value={rejectionReason}
                  onChange={(e) => { clearFieldError('rejectionReason'); setRejectionReason(e.target.value); }}
                  rows={3}
                  placeholder="Explain why this resource is being rejected (at least 10 characters)..."
                  aria-invalid={!!fieldErrors.rejectionReason}
                  aria-describedby={fieldErrors.rejectionReason ? "edit-rejection-reason-error" : undefined}
                  data-testid="input-edit-rejection-reason"
                />
                {fieldErrors.rejectionReason && (
                  <p id="edit-rejection-reason-error" className="text-sm text-destructive" data-testid="error-edit-rejection-reason">
                    {fieldErrors.rejectionReason}
                  </p>
                )}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid content-start gap-2">
                <Label htmlFor="edit-subcategory">Subcategory</Label>
                <Select 
                  value={editForm.subcategory} 
                  onValueChange={(v) => { clearCategoryPathErrors('subcategory', 'subSubcategory'); setEditForm(f => ({ ...f, subcategory: v, subSubcategory: "" })); }}
                  disabled={!fieldErrors.subcategory && (!editForm.category || filteredSubcategories.length === 0)}
                >
                  <SelectTrigger id="edit-subcategory" {...selectErrorProps('edit', 'subcategory')} data-testid="select-edit-subcategory">
                    <SelectValue placeholder={filteredSubcategories.length ? "Select subcategory" : "Select category first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSubcategories.map((sub: Subcategory) => (
                      <SelectItem key={sub.id} value={sub.name}>{sub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectError('edit', 'subcategory')}
              </div>
              <div className="grid content-start gap-2">
                <Label htmlFor="edit-subsubcategory">Sub-subcategory</Label>
                <Select 
                  value={editForm.subSubcategory} 
                  onValueChange={(v) => { clearFieldError('subSubcategory'); setEditForm(f => ({ ...f, subSubcategory: v })); }}
                  disabled={!fieldErrors.subSubcategory && (!editForm.subcategory || filteredSubSubcategories.length === 0)}
                >
                  <SelectTrigger id="edit-subsubcategory" {...selectErrorProps('edit', 'subSubcategory')} data-testid="select-edit-subsubcategory">
                    <SelectValue placeholder={filteredSubSubcategories.length ? "Select sub-subcategory" : "Select subcategory first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSubSubcategories.map((subSub: SubSubcategory) => (
                      <SelectItem key={subSub.id} value={subSub.name}>{subSub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectError('edit', 'subSubcategory')}
              </div>
            </div>
            <p className="text-xs text-[var(--text-2)]">Kind and featured: Changes save immediately.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-kind">Kind override</Label>
                <div className="admin-catalog-resources__legacy-control" data-testid="select-edit-kind">
                  <select
                    id="edit-kind"
                    className="select admin-catalog-resources__native-select"
                    value={editForm.kind}
                    onChange={(event) => handleKindChange(event.target.value)}
                    aria-disabled={editControlsPending}
                    aria-busy={kindMutation.isPending}
                    aria-describedby="edit-kind-hint"
                    data-testid="admin-resource-kind-select"
                  >
                    {/* C3-V5A-06: the classifier's kind, not the stored override. */}
                    <option value="">
                      Automatic — {resourceKindLabel(selectedResource?.inferredKind ?? "other")}
                    </option>
                    {RESOURCE_KIND_VALUES.map((kind) => (
                      <option key={kind} value={kind}>{resourceKindLabel(kind)}</option>
                    ))}
                  </select>
                </div>
                <p id="edit-kind-hint" className="text-xs text-[var(--text-2)]" data-testid="text-kind-storage-state">
                  {editForm.kind
                    ? `Stored override: ${resourceKindLabel(editForm.kind)}`
                    : `Automatic: ${resourceKindLabel(selectedResource?.inferredKind ?? "other")} (decided from category, link and title)`}
                </p>
                {selectedResource && resourceActionErrors[`kind:${selectedResource.id}`] && (
                  <p role="alert" className="admin-catalog-resources__action-error" data-testid="error-resource-kind">
                    {resourceActionErrors[`kind:${selectedResource.id}`]}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-featured">Curated placement</Label>
                <div className="admin-catalog-resources__switch-field" data-testid="checkbox-edit-featured">
                  <Switch
                    id="edit-featured"
                    checked={editForm.featured}
                    onCheckedChange={handleFeaturedChange}
                    aria-disabled={editControlsPending}
                    aria-busy={featuredMutation.isPending}
                    aria-label="Feature this resource"
                    data-testid="admin-resource-featured-toggle"
                  />
                  <span className="text-sm">Feature this resource</span>
                </div>
                <p className="text-xs text-[var(--text-2)]">Drives Curated cards and the Index rail.</p>
                {selectedResource && resourceActionErrors[`featured:${selectedResource.id}`] && (
                  <p role="alert" className="admin-catalog-resources__action-error" data-testid="error-resource-featured">
                    {resourceActionErrors[`featured:${selectedResource.id}`]}
                  </p>
                )}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="edit-resource-format">Format</Label>
                <Select
                  value={editForm.resourceFormat}
                  onValueChange={(v) => setEditForm(f => ({ ...f, resourceFormat: v as ResourceFormat }))}
                >
                  <SelectTrigger id="edit-resource-format" className="min-h-11" data-testid="select-edit-resource-format">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_FORMAT_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>{RESOURCE_FORMAT_LABELS[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-provider">Provider</Label>
                <Select
                  value={editForm.provider}
                  onValueChange={(v) => setEditForm(f => ({ ...f, provider: v as ResourceProvider }))}
                >
                  <SelectTrigger id="edit-provider" className="min-h-11" data-testid="select-edit-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_PROVIDER_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>{RESOURCE_PROVIDER_LABELS[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-skill-level">Skill level</Label>
                <Select
                  value={editForm.skillLevel}
                  onValueChange={(v) => setEditForm(f => ({ ...f, skillLevel: v as ResourceSkillLevel }))}
                >
                  <SelectTrigger id="edit-skill-level" className="min-h-11" data-testid="select-edit-skill-level">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_SKILL_LEVEL_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>{RESOURCE_SKILL_LEVEL_LABELS[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={editControlsPending}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveEdit}
              disabled={editControlsPending}
             
              data-testid="button-save-edit"
            >
              {updateMutation.isPending ? (
                <>Saving...</>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        {/* NB-005 (run18) + F893: same svh cap and pinned footer as the edit dialog. */}
        <DialogContent
          className="flex max-w-2xl max-h-[90svh] flex-col overflow-hidden bg-[var(--bg-2)] border-[var(--border)]"
          onCloseAutoFocus={(event) => {
            const trigger = createTriggerRef.current;
            createTriggerRef.current = null;
            event.preventDefault();
            // Deep link (?create=1) has no in-page opener: use the Add button.
            const target = trigger?.isConnected
              ? trigger
              : document.querySelector<HTMLElement>('[data-testid="button-add-resource"]');
            if (!focusElement(target)) focusPageHeading();
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add New Resource
            </DialogTitle>
            <DialogDescription>
              Create a new resource entry. Required fields are marked with *.
            </DialogDescription>
          </DialogHeader>
          <div className="-mx-1 grid min-h-0 flex-1 gap-4 overflow-y-auto px-1 py-4">
            {/* BUG-049: dialog-level banner for server-side rejections. */}
            {formError && (
              <div
                role="alert"
                className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                data-testid="error-create-form"
              >
                {formError}
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="create-title">Title *</Label>
              <Input
                id="create-title"
                value={editForm.title}
                onChange={(e) => { clearFieldError('title'); setEditForm(f => ({ ...f, title: e.target.value })); }}
                placeholder="e.g., Video.js Player"
                aria-invalid={!!fieldErrors.title}
                aria-describedby={fieldErrors.title ? "create-title-error" : undefined}
                data-testid="input-create-title"
              />
              {fieldErrors.title && (
                <p id="create-title-error" className="text-sm text-destructive" data-testid="error-create-title">
                  {fieldErrors.title}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create-url">URL *</Label>
              <Input
                id="create-url"
                value={editForm.url}
                onChange={(e) => { clearFieldError('url'); setEditForm(f => ({ ...f, url: e.target.value })); }}
                placeholder="https://github.com/..."
                aria-invalid={!!fieldErrors.url}
                aria-describedby={fieldErrors.url ? "create-url-error" : undefined}
                data-testid="input-create-url"
              />
              {fieldErrors.url && (
                <p id="create-url-error" className="text-sm text-destructive" data-testid="error-create-url">
                  {fieldErrors.url}
                  <DuplicateLink admin id={duplicateId} />
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create-description">Description</Label>
              <Textarea
                id="create-description"
                value={editForm.description}
                onChange={(e) => { clearFieldError('description'); setEditForm(f => ({ ...f, description: e.target.value })); }}
                rows={3}
                placeholder="Brief description of the resource..."
                aria-invalid={!!fieldErrors.description}
                aria-describedby={fieldErrors.description ? "create-description-error" : undefined}
                data-testid="input-create-description"
              />
              {fieldErrors.description && (
                <p id="create-description-error" className="text-sm text-destructive" data-testid="error-create-description">
                  {fieldErrors.description}
                </p>
              )}
            </div>
            {/* C10-V5A-01: content-start keeps the Status column from stretching
                when the Category error adds a row beside it. */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid content-start gap-2">
                <Label htmlFor="create-category">Category *</Label>
                <Select 
                  value={editForm.category} 
                  onValueChange={(v) => { clearCategoryPathErrors('category', 'subcategory', 'subSubcategory'); setEditForm(f => ({ ...f, category: v, subcategory: "", subSubcategory: "" })); }}
                >
                  <SelectTrigger
                    id="create-category"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.category}
                    aria-describedby={fieldErrors.category ? "create-category-error" : undefined}
                    data-testid="select-create-category"
                  >
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryNames.map((cat: string) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.category && (
                  <p id="create-category-error" className="text-sm text-destructive" data-testid="error-create-category">
                    {fieldErrors.category}
                  </p>
                )}
              </div>
              <div className="grid content-start gap-2">
                <Label htmlFor="create-status">Status</Label>
                <Select 
                  value={editForm.status} 
                  onValueChange={(v) => setEditForm(f => ({ ...f, status: v }))}
                >
                  <SelectTrigger id="create-status" data-testid="select-create-status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.filter(status => status.value !== "rejected").map(status => (
                      <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid content-start gap-2">
                <Label htmlFor="create-subcategory">Subcategory</Label>
                <Select 
                  value={editForm.subcategory} 
                  onValueChange={(v) => { clearCategoryPathErrors('subcategory', 'subSubcategory'); setEditForm(f => ({ ...f, subcategory: v, subSubcategory: "" })); }}
                  disabled={!fieldErrors.subcategory && (!editForm.category || filteredSubcategories.length === 0)}
                >
                  <SelectTrigger id="create-subcategory" {...selectErrorProps('create', 'subcategory')} data-testid="select-create-subcategory">
                    <SelectValue placeholder={filteredSubcategories.length ? "Select subcategory" : "Select category first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSubcategories.map((sub: Subcategory) => (
                      <SelectItem key={sub.id} value={sub.name}>{sub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectError('create', 'subcategory')}
              </div>
              <div className="grid content-start gap-2">
                <Label htmlFor="create-subsubcategory">Sub-subcategory</Label>
                <Select 
                  value={editForm.subSubcategory} 
                  onValueChange={(v) => { clearFieldError('subSubcategory'); setEditForm(f => ({ ...f, subSubcategory: v })); }}
                  disabled={!fieldErrors.subSubcategory && (!editForm.subcategory || filteredSubSubcategories.length === 0)}
                >
                  <SelectTrigger id="create-subsubcategory" {...selectErrorProps('create', 'subSubcategory')} data-testid="select-create-subsubcategory">
                    <SelectValue placeholder={filteredSubSubcategories.length ? "Select sub-subcategory" : "Select subcategory first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSubSubcategories.map((subSub: SubSubcategory) => (
                      <SelectItem key={subSub.id} value={subSub.name}>{subSub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectError('create', 'subSubcategory')}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="create-kind">Kind override</Label>
                <Select value={editForm.kind || "inferred"} onValueChange={(value) => setEditForm((form) => ({ ...form, kind: value === "inferred" ? "" : value as ResourceKind }))}>
                  <SelectTrigger id="create-kind" className="min-h-11" data-testid="select-create-kind"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="inferred">Automatic (classified on save)</SelectItem>{RESOURCE_KIND_VALUES.map((kind) => <SelectItem key={kind} value={kind}>{resourceKindLabel(kind)}</SelectItem>)}</SelectContent>
                </Select>
                <p className="text-xs text-[var(--text-2)]" data-testid="text-create-kind-storage-state">{editForm.kind ? `Stored override: ${resourceKindLabel(editForm.kind)}` : "Kind is decided from category, link and title when the resource is saved"}</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-featured">Curated placement</Label>
                <label htmlFor="create-featured" className="flex min-h-11 cursor-pointer items-center gap-3 border border-[var(--border)] px-3 focus-within:ring-2 focus-within:ring-[var(--accent)]">
                  <Checkbox id="create-featured" checked={editForm.featured} onCheckedChange={(checked) => setEditForm((form) => ({ ...form, featured: checked === true }))} data-testid="checkbox-create-featured" />
                  <span className="text-sm">Feature this resource</span>
                </label>
                <p className="text-xs text-[var(--text-2)]">Persists as metadata.featured.</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="create-resource-format">Format</Label>
                <Select
                  value={editForm.resourceFormat}
                  onValueChange={(v) => setEditForm(f => ({ ...f, resourceFormat: v as ResourceFormat }))}
                >
                  <SelectTrigger id="create-resource-format" className="min-h-11" data-testid="select-create-resource-format">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_FORMAT_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>{RESOURCE_FORMAT_LABELS[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-provider">Provider</Label>
                <Select
                  value={editForm.provider}
                  onValueChange={(v) => setEditForm(f => ({ ...f, provider: v as ResourceProvider }))}
                >
                  <SelectTrigger id="create-provider" className="min-h-11" data-testid="select-create-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_PROVIDER_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>{RESOURCE_PROVIDER_LABELS[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-skill-level">Skill level</Label>
                <Select
                  value={editForm.skillLevel}
                  onValueChange={(v) => setEditForm(f => ({ ...f, skillLevel: v as ResourceSkillLevel }))}
                >
                  <SelectTrigger id="create-skill-level" className="min-h-11" data-testid="select-create-skill-level">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_SKILL_LEVEL_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>{RESOURCE_SKILL_LEVEL_LABELS[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreate}
              disabled={createMutation.isPending}
             
              data-testid="button-create-resource"
            >
              {createMutation.isPending ? (
                <>Creating...</>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Create Resource
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent
          className="bg-[var(--bg-2)] border-[var(--border)]"
          onCloseAutoFocus={(event) => {
            const trigger = deleteTriggerRef.current;
            deleteTriggerRef.current = null;
            // A confirmed delete removes the row (and its button): land on the table.
            if (focusTableOnCloseRef.current) return restoreFocusToTable(event);
            if (trigger?.isConnected) {
              event.preventDefault();
              trigger.focus();
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className={"text-[var(--status-bad)]" /* DS-OK: status bad */}>Delete Resource</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong className="text-white">"{selectedResource?.title}"</strong>? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className={"bg-[var(--status-bad)] text-black hover:bg-[var(--status-bad)]/90" /* DS-OK: status bad */}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
