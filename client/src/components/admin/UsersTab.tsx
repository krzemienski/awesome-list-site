import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { apiRequest, ApiError } from "@/lib/queryClient";
import { describeWriteError } from "@/lib/apiError";
import { exportFileName, triggerBlobDownload } from "@/lib/download";
import { maskEmail } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, Trash2, Search, Eye, EyeOff, Download, ArrowUpDown, ArrowUp, ArrowDown, Plus, X } from "lucide-react";
import type { User } from "@shared/schema";
import { AdminOpsTable as Table, StatusChip, TableShell } from "@/components/admin/AdminOpsPrimitives";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import "@/styles/pages/admin-ops-users-audit.css";
import { apiFetch } from "@/lib/api-fetch";

interface UsersResponse {
  users: User[];
  total: number;
}

export default function UsersTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [page, setPage] = useState(1);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  // Run16 BUG-037: role changes are privilege changes — confirm before applying.
  const [pendingRoleChange, setPendingRoleChange] = useState<{ user: User; role: string } | null>(null);
  // R2-M17: server-side user search (email / first / last name).
  const [searchInput, setSearchInput] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  // R2-H05: ids whose emails are currently revealed.
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  // Masked emails can look alike, so confirmations name the person as well.
  const describeUser = (user: User) => {
    const name = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
    const contact = user.email ? (revealedIds.has(user.id) ? user.email : maskEmail(user.email)) : user.id;
    return name ? `${name} (${contact})` : contact;
  };
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  // The role menu replaces the row's Edit button, so the menu's own focus
  // return targets an unmounted trigger; hand focus back to Edit instead
  // (after the confirm dialog, when a change was staged).
  const editButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const refocusEditIdRef = useRef<string | null>(null);
  const closeRoleEditor = (userId: string) => {
    refocusEditIdRef.current = userId;
    setEditingRoleId(null);
  };
  const [userToolsOpen, setUserToolsOpen] = useState(false);
  const exportUsers = useMutation({
    mutationFn: async () => {
      const response = await apiFetch("/api/admin/users/export", { credentials: "include" });
      if (!response.ok) throw new ApiError(response.status, await response.text());
      triggerBlobDownload(await response.blob(), exportFileName(response, "users-export.csv"));
    },
    onError: (error) => {
      toast({ title: "Export Failed", description: describeWriteError(error, { fallback: "Failed to export the users.", outcome: "No file was downloaded. Try again in a moment." }), variant: "destructive" });
    },
  });
  // Run16 BUG-087: server-side column sorting.
  const [sortBy, setSortBy] = useState<"name" | "email" | "role" | "createdAt">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const limit = 20;

  const toggleSort = (col: "name" | "email" | "role" | "createdAt") => {
    if (sortBy === col) {
      setSortDir(d => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir(col === "createdAt" ? "desc" : "asc");
    }
    setPage(1);
  };

  // Debounce the search box → query param, resetting to page 1 on change.
  useEffect(() => {
    const nextQuery = searchInput.trim();
    if (nextQuery === searchQuery) return;
    const t = setTimeout(() => {
      setSearchQuery(nextQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, searchQuery]);

  useEffect(() => {
    if (editingRoleId !== null || pendingRoleChange || !refocusEditIdRef.current) return;
    editButtonRefs.current.get(refocusEditIdRef.current)?.focus();
    refocusEditIdRef.current = null;
  }, [editingRoleId, pendingRoleChange]);

  // The pressed pager button disables itself at either end, which dropped
  // focus to <body>; hand focus to its sibling once the new page renders.
  const prevPageRef = useRef<HTMLButtonElement>(null);
  const nextPageRef = useRef<HTMLButtonElement>(null);
  const pagerRefocusRef = useRef<"prev" | "next" | null>(null);
  useEffect(() => {
    const target = pagerRefocusRef.current;
    pagerRefocusRef.current = null;
    if (target === "prev") prevPageRef.current?.focus();
    if (target === "next") nextPageRef.current?.focus();
  }, [page]);

  const { data, isLoading, isError, error, isFetching, isPaused, isPlaceholderData, refetch } = useQuery<UsersResponse>({
    queryKey: ['/api/admin/users', page, limit, searchQuery, sortBy, sortDir],
    // R5-037: refresh admin data when the operator returns to the tab.
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
      if (searchQuery) params.set('q', searchQuery);
      params.set('sortBy', sortBy);
      params.set('sortDir', sortDir);
      const response = await apiFetch(`/api/admin/users?${params}`, { credentials: 'include' });
      if (!response.ok) throw new ApiError(response.status, 'Failed to fetch users');
      return response.json();
    },
    // Retain pagination while requests change; placeholder rows must not be
    // presented as results for the new search, page or sort.
    placeholderData: keepPreviousData,
  });

  // The loading row is shorter than a page of users, so the focused pager
  // button leaves the window; bring it back once the new page has rendered.
  useEffect(() => {
    if (isPlaceholderData) return;
    const active = document.activeElement;
    if (active && (active === prevPageRef.current || active === nextPageRef.current)) {
      void active.scrollIntoView({ block: "nearest" });
    }
  }, [page, isPlaceholderData]);

  // Deleting the only row of the last page leaves a page that no longer
  // exists: an empty table with the pager hidden. Go to the new last page.
  useEffect(() => {
    if (!data || isPlaceholderData) return;
    const lastPage = Math.max(1, Math.ceil(data.total / limit));
    if (page > lastPage) setPage(lastPage);
  }, [data, isPlaceholderData, page]);

  const resultsChanging = searchInput.trim() !== searchQuery || isPlaceholderData;
  const retryUsers = (event: MouseEvent<HTMLButtonElement>) => {
    handoffFocusOnUnmount(event.currentTarget, () => searchInputRef.current);
    if (searchInput.trim() !== searchQuery) {
      setSearchQuery(searchInput.trim());
      setPage(1);
    } else {
      void refetch();
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // Toasts name the account the way the table does: its name, else the
  // masked email (raw emails stay out of the DOM).
  const userLabel = (userId: string) => {
    const user = data?.users.find((u) => u.id === userId);
    const name = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();
    if (name) return name;
    return user?.email ? maskEmail(user.email) : "The account";
  };

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      return await apiRequest(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      });
    },
    onSuccess: (_data, { userId, role }) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({ title: "Role updated", description: `${userLabel(userId)} is now ${role === "admin" ? "an admin" : `a ${role}`}.` });
    },
    onError: (error: Error) => {
      toast({ title: "Update Failed", description: describeWriteError(error, { outcome: "The role may not have changed. Refresh the user list to check before trying again." }), variant: "destructive" });
    },
  });

  // NEW-004: admin user deletion (QA/test account cleanup). The server blocks
  // self-deletion, detaches the user's catalog resources instead of deleting
  // them, and cascades personal data away.
  // C6-SWEEP-13: a successful delete removes the row whose button opened the
  // dialog; Radix would return focus to that vanished trigger, so hand it to
  // the user search box instead. A failed delete keeps the row: default return.
  const deletedUserRef = useRef(false);
  // The Delete button that opened the confirmation, so Cancel can hand focus back to it.
  const deleteOpenerRef = useRef<HTMLElement | null>(null);
  const [focusReturnId, setFocusReturnId] = useState<string | null>(null);
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      return await apiRequest(`/api/admin/users/${userId}`, { method: 'DELETE' });
    },
    onSuccess: (_data, userId) => {
      void queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({ title: "User deleted", description: `${userLabel(userId)} and its sign-in identity were removed.` });
      deletedUserRef.current = true;
      setUserToDelete(null);
      // The Action button closes the dialog on click, so Radix usually
      // returns focus to the row's Delete trigger before this resolves; that
      // trigger unmounts with the row on refetch, dropping focus to <body>.
      searchInputRef.current?.focus();
    },
    onError: (error: Error) => {
      toast({ title: "Delete Failed", description: describeWriteError(error, { outcome: "The account may be partly removed. Refresh the user list, then try again." }), variant: "destructive" });
      setUserToDelete(null);
    },
  });

  const totalPages = data ? Math.ceil(data.total / limit) : 0;

  const formatDate = (date: Date | string | null | undefined) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  };

  return (
    <TableShell
      title={data && !resultsChanging && !isError && !isPaused ? `Users (${data.total})` : "Users"}
      description="Admins and contributors"
      className={`admin-ops-users-shell${userToolsOpen ? " admin-ops-users-shell--tools-open" : ""}`}
      actions={
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setUserToolsOpen((open) => !open)}
            aria-expanded={userToolsOpen}
            data-testid="button-user-tools"
          >
            {userToolsOpen ? "Hide row actions" : "Row actions"}
          </Button>
          <div className="admin-users-extra-action admin-ops-search relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              // C3-V5B-05: the field is a fixed 12.5rem in the card header, so
              // keep the hint short and reserve the clear-button gutter only
              // while the button is shown; the aria-label carries the full name.
              placeholder="Email or name…"
              aria-label="Search users by email or name"
              className={searchInput ? "admin-users-search-input pl-8 pr-8" : "pl-8"}
              data-testid="input-user-search"
            />
            {searchInput && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSearchInput("");
                  searchInputRef.current?.focus();
                }}
                className="admin-users-search-clear absolute right-1 top-1/2 h-8 w-8 min-h-8 min-w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear user search"
                data-testid="button-clear-user-search"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" className="admin-users-extra-action sm:ml-auto" onClick={() => exportUsers.mutate()} disabled={exportUsers.isPending} data-testid="button-export-users">
            <Download className="h-4 w-4 mr-2" />
            {exportUsers.isPending ? "Exporting…" : "Export CSV"}
          </Button>
          <button
            type="button"
            className="btn ghost"
            disabled
            title="Invitations are not supported by the admin API."
            data-testid="button-invite-user"
          >
            <Plus className="h-3 w-3" />
            Invite unavailable
          </button>
        </>
      }
    >
        {/* A failed load is never shown as "No users found". The search box
            above stays mounted so the query can be corrected or retried. */}
        {isError && (
          <AdminLoadError
            subject="users"
            error={error}
            note={data && !resultsChanging && data.users.length > 0 ? "Showing the last loaded results; they may be out of date." : undefined}
            onRetry={retryUsers}
            retrying={isFetching}
            className="mb-4"
            testId="alert-users-error"
            retryTestId="button-retry-users"
          />
        )}
        {isPaused && !isError && (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
            data-testid="alert-users-offline"
          >
            <p className="text-sm text-[var(--text)]">
              You&apos;re offline. Current user results will load when your connection returns.
              {data && !resultsChanging && data.users.length > 0
                ? " Showing the last loaded results; they may be out of date."
                : " No current results are available yet."}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryUsers}
              data-testid="button-retry-users-offline"
            >
              Retry
            </Button>
          </div>
        )}
        <div className="admin-ops-table-wrap relative">
          <Table
            className="admin-ops-table admin-ops-users-table"
            scrollLabel="Users table, scrollable"
            scrollHint="Swipe the table sideways to see role, join date, and actions."
          >
            <TableHeader>
            <TableRow>
              {/* Run16 BUG-087: sortable column headers (server-side sort). */}
              {([
                { key: "name", label: "Name" },
                { key: "email", label: "Email" },
                { key: "role", label: "Role" },
                { key: "createdAt", label: "Joined" },
              ] as const).map(col => (
                <TableHead
                  key={col.key}
                  aria-sort={sortBy === col.key ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                >
                  {/* Keep the canonical label in intrinsic layout while its
                      retained 44px sort target remains centred out of flow. */}
                  <span aria-hidden="true" className="invisible">{col.label}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => toggleSort(col.key)}
                    className="admin-ops-sort-button"
                    aria-label={`Sort by ${col.label}`}
                    data-testid={`button-sort-${col.key}`}
                  >
                    {col.label}
                    {sortBy === col.key
                      ? (sortDir === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)
                      : <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />}
                  </Button>
                </TableHead>
              ))}
              <TableHead aria-label="Actions" />
            </TableRow>
            </TableHeader>
            <TableBody>
            {!resultsChanging && !isLoading && data?.users?.length ? (
              data.users.map((user) => (
                <TableRow key={user.id} className="admin-ops-row">
                  {/* BUG-012 (run18): cap the name cell + truncate so a legal
                      101-char display name can't stretch the table (it was
                      unwrapping to ~2,369px); full value stays in the title. */}
                  <TableCell className="admin-ops-cell-name max-w-[240px]">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* A nameless account is identified by its masked email (or
                          id), set in the same ink and weight as a real name — the
                          frozen AdminUsers name cell has one style for every row.
                          The reveal toggle governs the Email column only. */}
                      {user.firstName || user.lastName ? (
                        <span
                          className="font-medium truncate"
                          title={`${user.firstName || ''} ${user.lastName || ''}`.trim()}
                          data-testid={`text-name-${user.id}`}
                        >
                          {`${user.firstName || ''} ${user.lastName || ''}`.trim()}
                        </span>
                      ) : (
                        <span
                          className="font-medium truncate"
                          title={user.email ? maskEmail(user.email) : user.id}
                          data-testid={`text-name-${user.id}`}
                        >
                          {user.email ? maskEmail(user.email) : user.id}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="admin-ops-cell-email max-w-[280px] text-muted-foreground">
                    {user.email ? (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className="min-w-0 truncate"
                          title={revealedIds.has(user.id) ? user.email : maskEmail(user.email)}
                          data-testid={`text-email-${user.id}`}
                        >
                          {revealedIds.has(user.id) ? user.email : maskEmail(user.email)}
                        </span>
                        {/* R4-041: aria-label includes a row identifier so repeated controls
                            have unique accessible names (masked email keeps PII out of the DOM). */}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleReveal(user.id)}
                          className="shrink-0 text-muted-foreground/70 hover:bg-transparent hover:text-foreground transition-colors"
                          aria-label={`${revealedIds.has(user.id) ? "Mask" : "Reveal"} email for ${
                            `${user.firstName || ''} ${user.lastName || ''}`.trim() || maskEmail(user.email)
                          }`}
                          data-testid={`button-toggle-email-${user.id}`}
                        >
                          {revealedIds.has(user.id) ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </Button>
                      </span>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="admin-ops-cell-role">
                    <StatusChip status={user.role ?? "user"} />
                  </TableCell>
                  <TableCell className="admin-ops-cell-joined text-muted-foreground">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell className="admin-ops-cell-actions">
                    <div className="flex items-center gap-2">
                      {/* Run16 BUG-014: an admin must not be able to demote
                          themselves — like Delete, Edit is absent on the own
                          row (matching the server-side self-demote guard). The
                          role menu opens on Edit; closing it without a pick
                          cancels the edit. */}
                      {user.id === currentUser?.id ? null : editingRoleId === user.id ? <Select
                        value={user.role || 'user'}
                        defaultOpen
                        onOpenChange={(open) => { if (!open) closeRoleEditor(user.id); }}
                        /* Run16 BUG-037: stage the change and confirm first. */
                        onValueChange={(role) => {
                          closeRoleEditor(user.id);
                          if (role !== (user.role || 'user')) setPendingRoleChange({ user, role });
                        }}
                      >
                        <SelectTrigger
                          className="h-8 w-auto shrink-0 gap-1 text-xs"
                          aria-label={
                            /* R4-041: include a row identifier so the 20 role
                               selects don't share one accessible name (masked
                               email keeps PII out of the DOM, matching the
                               Reveal/Delete buttons). */
                            `Change role for ${
                              `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
                              (user.email ? maskEmail(user.email) : user.id)
                            }`
                          }
                        >
                          {/* The actions column is too narrow for the role
                              name; the open menu checks the current role. */}
                          Role
                        </SelectTrigger>
                        <SelectContent
                          onKeyDown={(e) => {
                            // Radix commits the pick on Enter keydown but keeps the
                            // key's default action, so its follow-up activation
                            // clicked whatever had focus next: the re-mounted Edit
                            // (re-opening this menu behind the confirm) or the
                            // confirm's Cancel. Runs after the item has selected.
                            if (e.key === "Enter") e.preventDefault();
                          }}
                        >
                          <SelectItem value="user">User</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select> : (
                        <Button
                          ref={(el) => {
                            if (el) editButtonRefs.current.set(user.id, el);
                            else editButtonRefs.current.delete(user.id);
                          }}
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingRoleId(user.id)}
                          aria-label={`Edit role for ${
                            `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
                            (user.email ? maskEmail(user.email) : user.id)
                          }`}
                          data-testid={`button-edit-user-${user.id}`}
                        >
                          Edit
                        </Button>
                      )}
                      {user.id !== currentUser?.id && editingRoleId !== user.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 max-lg:h-11 max-lg:w-11 p-0 text-destructive hover:text-destructive"
                          onClick={(event) => {
                            deletedUserRef.current = false;
                            deleteOpenerRef.current = event.currentTarget;
                            setFocusReturnId(user.id);
                            setUserToDelete(user);
                          }}
                          data-return-focus={focusReturnId === user.id || undefined}
                          aria-label={`Delete user ${
                            /* R4-H05: keep the raw email out of the DOM unless revealed.
                               R5-012: masked emails can collide (j***@gmail.com), so the
                               label always carries the unique user id too. */
                            user.email
                              ? `${revealedIds.has(user.id) ? user.email : maskEmail(user.email)} (${user.id})`
                              : user.id
                          }`}
                          data-testid={`button-delete-user-${user.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : null}
            </TableBody>
          </Table>
        </div>
        {/* Outside the horizontally scrolling table: a cell spanning its full
            width put the message and Clear search off screen on a phone. */}
        {isLoading || resultsChanging ? (
          <div role="status" className="space-y-4 px-4 py-8 text-center text-sm text-muted-foreground">
            <p>{isPaused ? "Waiting for a connection to load current users." : "Loading users…"}</p>
            {!isPaused && <Skeleton className="h-12 w-full" />}
          </div>
        ) : data && !data.users?.length && !isError && !isPaused ? (
          <div className="flex flex-col items-center gap-3 px-4 py-8 text-center text-sm text-muted-foreground [overflow-wrap:anywhere]">
            <p>{searchQuery ? `No users match "${searchQuery}"` : "No users found"}</p>
            {searchQuery ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px] sm:min-h-9"
                onClick={() => {
                  setSearchInput("");
                  setSearchQuery("");
                  setPage(1);
                  searchInputRef.current?.focus();
                }}
              >
                Clear search
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px] sm:min-h-9"
                onClick={() => { if (!isFetching) void refetch(); }}
                aria-disabled={isFetching}
              >
                Refresh
              </Button>
            )}
          </div>
        ) : null}

        {totalPages > 1 && (
          <div className="admin-ops-users-pagination">
            <span className="admin-ops-users-pagination__label">
              {resultsChanging ? (isPaused ? "Waiting for a connection…" : "Updating users…") : `Page ${page} of ${totalPages}`}
            </span>
            <div className="admin-ops-users-pagination__controls">
              {/* BUG-057 (run25): icon-only pager buttons need accessible names. */}
              <Button
                ref={prevPageRef}
                variant="outline"
                size="sm"
                onClick={(event) => {
                  if (resultsChanging) return;
                  handoffFocusOnUnmount(event.currentTarget, () => searchInputRef.current);
                  if (page - 1 <= 1) pagerRefocusRef.current = "next";
                  setPage(Math.max(1, page - 1));
                }}
                disabled={page <= 1}
                aria-disabled={resultsChanging || undefined}
                aria-busy={(resultsChanging && !isPaused) || undefined}
                aria-label="Previous page"
                data-testid="button-users-prev-page"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                ref={nextPageRef}
                variant="outline"
                size="sm"
                onClick={(event) => {
                  if (resultsChanging) return;
                  handoffFocusOnUnmount(event.currentTarget, () => searchInputRef.current);
                  if (page + 1 >= totalPages) pagerRefocusRef.current = "prev";
                  setPage(Math.min(totalPages, page + 1));
                }}
                disabled={page >= totalPages}
                aria-disabled={resultsChanging || undefined}
                aria-busy={(resultsChanging && !isPaused) || undefined}
                aria-label="Next page"
                data-testid="button-users-next-page"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
        {/* Run16 BUG-037: explicit confirmation before applying a role change. */}
        <AlertDialog open={!!pendingRoleChange} onOpenChange={(open) => { if (!open) setPendingRoleChange(null); }}>
          {/* The refocus effect has already put focus on the row's Edit; the
              dialog's own return target (the unmounted role menu) would drop it
              to <body>. */}
          <AlertDialogContent onCloseAutoFocus={(e) => e.preventDefault()}>
            <AlertDialogHeader>
              <AlertDialogTitle>Change user role?</AlertDialogTitle>
              <AlertDialogDescription>
                This will change{" "}
                <span className="font-medium text-foreground">
                  {pendingRoleChange && describeUser(pendingRoleChange.user)}
                </span>{" "}
                from <span className="font-medium text-foreground">{pendingRoleChange?.user.role || "user"}</span>{" "}
                to <span className="font-medium text-foreground">{pendingRoleChange?.role}</span>.
                {pendingRoleChange?.role === "admin" && " Admins have full access to this panel, including user management."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-role-change">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (pendingRoleChange) {
                    updateRoleMutation.mutate({ userId: pendingRoleChange.user.id, role: pendingRoleChange.role });
                  }
                  setPendingRoleChange(null);
                }}
                disabled={updateRoleMutation.isPending}
                data-testid="button-confirm-role-change"
              >
                Change Role
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={!!userToDelete} onOpenChange={(open) => { if (!open) setUserToDelete(null); }}>
          <AlertDialogContent
            onCloseAutoFocus={(event) => {
              if (!deletedUserRef.current) {
                // Cancelled: the controlled dialog has no trigger, so Radix would
                // drop focus; return it to the Delete button that opened it.
                const opener = deleteOpenerRef.current;
                deleteOpenerRef.current = null;
                if (opener?.isConnected) {
                  event.preventDefault();
                  opener.focus();
                }
                setFocusReturnId(null);
                return;
              }
              deletedUserRef.current = false;
              setFocusReturnId(null);
              event.preventDefault();
              searchInputRef.current?.focus();
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this user?</AlertDialogTitle>
              <AlertDialogDescription>
                {/* BUG-046 (run25): don't undo the R2-H05 mask here — the
                    confirmation shows the masked email unless the operator
                    already revealed that row in the table. */}
                This permanently deletes{" "}
                <span className="font-medium text-foreground">
                  {userToDelete && describeUser(userToDelete)}
                </span>{" "}
                along with their sign-in identity, bookmarks, favorites, progress,
                and API keys. They are signed out everywhere and the account
                cannot be re-created from an old session. Any resources they
                submitted stay in the catalog (attribution is removed). This
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => userToDelete && deleteUserMutation.mutate(userToDelete.id)}
                disabled={deleteUserMutation.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                data-testid="button-confirm-delete-user"
              >
                {deleteUserMutation.isPending ? "Deleting…" : "Delete User"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </TableShell>
  );
}
