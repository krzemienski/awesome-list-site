import ReviewInbox from "@/components/admin/ReviewInbox";
import { useState, useEffect } from "react";
import { signInHrefForCurrentLocation } from "@/lib/returnUrl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Activity, Sparkles, Zap, List, ArrowRight, Database, Folder, Users, LayoutGrid, Plus, Settings, ChevronLeft, ChevronRight } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";
import { Link as WLink, useRoute } from "wouter";
import AdminStats from "@/components/admin/AdminStats";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import AdminOverview from "@/components/admin/AdminOverview";
import OfflinePageState from "@/components/layout/OfflinePageState";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import "@/components/admin/admin-canonical.css";
import "@/styles/pages/admin-shell.css";
import SEOHead from "@/components/layout/SEOHead";
import ExportTab from "@/components/admin/ExportTab";
import DatabaseTab from "@/components/admin/DatabaseTab";
import UsersTab from "@/components/admin/UsersTab";
import AuditTab from "@/components/admin/AuditTab";
import PendingResources from "@/components/admin/PendingResources";
import PendingEdits from "@/components/admin/PendingEdits";
import BatchEnrichmentPanel from "@/components/admin/BatchEnrichmentPanel";
import "@/components/admin/queues-agent-enrichment.css";
import GitHubSyncPanel from "@/components/admin/GitHubSyncPanel";
import LinkHealthDashboard from "@/components/admin/LinkHealthDashboard";
import ResourceManager from "@/components/admin/ResourceManager";
import CategoryManager from "@/components/admin/CategoryManager";
import SubcategoryManager from "@/components/admin/SubcategoryManager";
import SubSubcategoryManager from "@/components/admin/SubSubcategoryManager";
import ResearcherTab from "@/components/admin/ResearcherTab";
import JourneyStepsManager from "@/components/admin/JourneyStepsManager";
import ContactSubmissions from "@/components/admin/ContactSubmissions";
import { ResearchWorkspace } from "@/components/admin/ResearchWorkspace";
import DigestQueueHealth from "@/components/admin/DigestQueueHealth";
import ErrorBoundary from "@/components/ErrorBoundary";
import NotFound from "@/pages/not-found";
import { ApiError } from "@/lib/queryClient";
import { scrollBehavior } from "@/lib/scroll-behavior";
import { focusElement, handoffFocusOnUnmount } from "@/hooks/focus-handoff";
// Run3 audit R3-02 / Run16 BUG-034/074/085: valid tab ids and aliases live in
// one shared module so the SSR middleware accepts exactly the same
// /admin/:section deep-links (unknown sections fall back to the default tab).
import { ADMIN_TAB_LABELS, adminPageTitle, normalizeAdminTab as normalizeTab, type AdminTabId } from "@shared/admin-tabs";
const CANONICAL_TABS = ([
  ["overview", LayoutGrid], ["approvals", Shield], ["edits", List], ["enrichment", Sparkles],
  ["researcher", Zap], ["export", ArrowRight], ["database", Database], ["resources", Folder],
  ["categories", List], ["subcategories", List], ["users", Users], ["github", Settings],
  ["linkhealth", Activity], ["audit", List], ["research", Sparkles],
] as const).map(([id, Icon]) => [id, ADMIN_TAB_LABELS[id], Icon] as const);
const SETTINGS_MENU_SECTIONS: ReadonlySet<AdminTabId> = new Set(["journeys", "digests", "contact", "subsubcategories"]);

function tabFromWindow(): string | null {
  if (typeof window === "undefined") return null;
  const fromHash = normalizeTab(window.location.hash);
  if (fromHash) return fromHash;
  // BUG-074: /admin?tab=export style deep links.
  const fromQuery = normalizeTab(new URLSearchParams(window.location.search).get("tab"));
  return fromQuery;
}

// Nearest-edge reveal of a tab trigger inside the strip's own scroller (never
// the window), inset by the strip's scroll-padding so the trigger never lands
// under the overlaid scroll-arrow buttons. 1px tolerance so a sub-pixel
// overhang never nudges the strip.
function revealTabTrigger(scroller: HTMLElement, trigger: HTMLElement) {
  // A transient zero-width layout (e.g. a 1×1 capture viewport) is not a
  // position to reveal against; measuring it would scroll to the far end.
  if (scroller.clientWidth === 0) return;
  if (scroller.scrollWidth <= scroller.clientWidth) return;
  const style = getComputedStyle(scroller);
  const insetStart = parseFloat(style.scrollPaddingInlineStart) || 0;
  const insetEnd = parseFloat(style.scrollPaddingInlineEnd) || 0;
  const triggerRect = trigger.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  const overflowRight = triggerRect.right - (scrollerRect.right - insetEnd);
  const overflowLeft = scrollerRect.left + insetStart - triggerRect.left;
  if (overflowRight <= 1 && overflowLeft <= 1) return;
  const delta = overflowRight > 1 ? overflowRight : -overflowLeft;
  scroller.scrollLeft = Math.max(0, Math.min(scroller.scrollLeft + delta, scroller.scrollWidth - scroller.clientWidth));
}

export default function AdminDashboard() {
  const { stats, isLoading, isPaused: statsPaused, error: statsError, isFetching: statsFetching, refetch: refetchStats } = useAdmin();
  const resourceCount = stats?.totalPublic ?? stats?.resources;
  // Only a first-load failure or an expired session replaces the dashboard;
  // a failed background poll keeps the last good stats on screen.
  const error =
    statsError && (!stats || (statsError instanceof ApiError && statsError.status === 401))
      ? statsError
      : null;
  const { isAuthenticated, user, isLoading: authLoading } = useAuth();
  const isAdmin = Boolean(user && (user as { role?: string }).role === "admin");

  // R3-02: /admin/:section deep-links (e.g. /admin/users) select that tab.
  // BUG-043 (run25): normalizeTab (not raw includes) so aliases like
  // /admin/link-health resolve, and a truly unknown section renders a 404
  // page below instead of silently falling back to the default tab.
  const [, sectionParams] = useRoute("/admin/:section");
  const sectionTab = normalizeTab(sectionParams?.section);
  const unknownSection = Boolean(sectionParams?.section) && !sectionTab;

  const [activeTab, setActiveTab] = useState(() => {
    if (sectionTab) return sectionTab;
    return tabFromWindow() ?? "overview";
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Settings-menu sections that extend a strip tab highlight it; Journeys and
  // Digests have no parent tab, so each renders its own panel with no strip
  // tab selected.
  const activeTabId = normalizeTab(activeTab);
  const visibleTab = ({ subsubcategories: "subcategories" } as Record<string, string>)[activeTab] ?? activeTab;
  // Journeys and Digests open from the Settings menu with no strip tab
  // selected, so the Settings trigger names the open section instead.
  // Sections reached only through the Settings menu: the trigger names the
  // open one, because no strip tab can (Sub-Subcats also keeps its parent
  // Subcategories tab highlighted).
  const settingsSection = activeTabId && SETTINGS_MENU_SECTIONS.has(activeTabId)
    ? ADMIN_TAB_LABELS[activeTabId]
    : undefined;

  // Keep the tab in sync if the user navigates between /admin/:section links,
  // and from one back to bare /admin (the route is shared, so the dashboard
  // stays mounted): no section means the #hash / ?tab tab, else the default.
  // A tab click lands here too, after its pushState, and finds the same tab.
  useEffect(() => {
    setActiveTab(sectionTab ?? tabFromWindow() ?? "overview");
  }, [sectionTab]);

  // Run16 BUG-034/086: keep the active tab in sync with manual hash edits
  // (hashchange) and Back/Forward (popstate). Tab clicks pushState below, so
  // Back walks the tab trail instead of exiting the dashboard.
  useEffect(() => {
    const syncFromUrl = () => {
      const tab = tabFromWindow();
      if (tab) {
        setActiveTab(tab);
      } else if (window.location.pathname === "/admin") {
        // BUG-008 (run18): Back/Forward that strips the #hash must return to
        // the default tab so the URL (/admin) and the visible tab stay in sync
        // instead of leaving a stale active tab (e.g. Resources) on bare /admin.
        setActiveTab("overview");
      }
    };
    window.addEventListener("hashchange", syncFromUrl);
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.removeEventListener("hashchange", syncFromUrl);
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, []);

  // The single-row strip overflows below ~1100px. Reveal the active trigger
  // in its own scroller (never the window) so a deep link such as
  // /admin#github shows which tab is open instead of the strip's first tabs;
  // a trigger that is already fully visible stays put. The strip keeps
  // settling after it first renders (its page stylesheet, fonts, the page
  // scrollbar appearing once the panel's data loads and narrowing the strip),
  // so re-reveal on every strip resize until the user scrolls the strip
  // themselves — from then on their own scroll position is left alone.
  // The strip only mounts once auth and stats have loaded, so a cold deep link
  // re-runs this when the loading gates open, not just when the tab changes.
  const tabStripMounted = !authLoading && !isLoading && !error;
  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>(".admin-dashboard__tabs");
    const host = scroller?.parentElement;
    if (!scroller || !host) return;
    let released = false;
    const reveal = () => {
      const trigger = scroller.querySelector<HTMLElement>(`[data-testid="tab-${visibleTab}"]`);
      if (!released && trigger) revealTabTrigger(scroller, trigger);
    };
    const observer = new ResizeObserver(reveal);
    const release = () => {
      released = true;
      observer.disconnect();
    };
    const userScrollEvents = ["pointerdown", "wheel", "touchstart"] as const;
    userScrollEvents.forEach((type) => host.addEventListener(type, release, { passive: true }));
    observer.observe(scroller);
    // A late display-face swap (e.g. a font-picker override) widens the tabs without
    // resizing the scroller itself, so also watch every tab trigger.
    scroller.querySelectorAll<HTMLElement>('[role="tab"]').forEach((tab) => observer.observe(tab));
    void document.fonts?.ready.then(reveal);
    return () => {
      release();
      userScrollEvents.forEach((type) => host.removeEventListener(type, release));
    };
  }, [visibleTab, tabStripMounted]);

  // The strip overflows at every width below its natural ~1600px and hides
  // its scrollbar, so show an edge fade + chevron wherever tabs are hidden.
  const [tabOverflow, setTabOverflow] = useState({ start: false, end: false });
  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>(".admin-dashboard__tabs");
    if (!scroller) return;
    const update = () => {
      const max = scroller.scrollWidth - scroller.clientWidth;
      const start = scroller.scrollLeft > 1;
      const end = scroller.scrollLeft < max - 1;
      setTabOverflow((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [tabStripMounted]);
  const scrollTabs = (direction: 1 | -1, arrow: HTMLElement) => {
    // An arrow unmounts once the strip reaches its edge; hand focus to the
    // opposite arrow (focusing a tab would scroll the strip back to it).
    handoffFocusOnUnmount(arrow, () =>
      document.querySelector<HTMLElement>(
        `.admin-tab-scroller__edge--${direction === 1 ? "start" : "end"}`,
      ),
    );
    const scroller = document.querySelector<HTMLElement>(".admin-dashboard__tabs");
    scroller?.scrollBy({ left: direction * scroller.clientWidth * 0.6, behavior: scrollBehavior() });
  };

  // Bumped on every New entry click so an already-mounted ResourceManager
  // re-reads the ?create=1 flag (its mount-time read only covers tab switches).
  const [createRequest, setCreateRequest] = useState(0);
  const handleNewEntry = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("create", "1");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    setCreateRequest((n) => n + 1);
    handleTabChange("resources");
  };

  const handleTabChange = (value: string) => {
    setSettingsOpen(false);
    setActiveTab(value);
    // Tab clicks always normalize back to /admin#tab (tabs stay on /admin);
    // the /admin/:section path form is only an inbound deep-link alias.
    // BUG-086: pushState (not replaceState) so Back returns to the prior tab.
    // BUG-007 (run18): preserve the current query string (e.g. the
    // ?status=rejected the "N rejected" stat deep-link sets) so ResourceManager
    // can still read it on mount — the previous /admin#tab pushState dropped it,
    // which is why the rejected stat opened Resources with "All Status".
    if (window.location.hash !== `#${value}`) {
      window.history.pushState(null, "", `/admin${window.location.search}#${value}`);
    }
  };

  // BUG-043 (run25): an unknown /admin/<section> is a 404, full stop — it
  // must never claim "you must be signed in" (misleading when you ARE signed
  // in) nor silently render the default tab as if the URL were valid.
  if (unknownSection) {
    return <NotFound />;
  }

  // BUG-008 (run19): distinguish "no session" from "session without the
  // admin role" — a signed-in non-admin used to be told to "sign in", a
  // contradictory demand while their avatar was visible in the header.
  if (!authLoading && (!isAuthenticated || !isAdmin)) {
    const signedInNonAdmin = isAuthenticated && !isAdmin;
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <SEOHead title="Admin Dashboard" noindex />
        <h1 className="page-title text-2xl sm:text-3xl text-[var(--text)] mb-4 flex items-center gap-2">
          <Shield className="h-6 w-6 text-[var(--accent-ink)]" />
          Admin Dashboard
        </h1>
        <div className="alert warn border border-[color-mix(in_srgb,var(--accent)_30%,transparent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] p-4 rounded-lg" role="alert">
          {signedInNonAdmin ? (
            <>
              <p className="text-sm text-[var(--text)] mb-3" data-testid="text-admin-forbidden">
                You don&apos;t have permission to view this page. It&apos;s restricted to
                administrators — your account is signed in, but doesn&apos;t have the
                admin role.
              </p>
              <WLink href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-ink)] underline" data-testid="link-admin-home">
                Back to home →
              </WLink>
            </>
          ) : (
            <>
              <p className="text-sm text-[var(--text)] mb-3">
                You must be signed in as an administrator to view this page.
              </p>
              <WLink href={signInHrefForCurrentLocation("/admin")} className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-ink)] underline" data-testid="link-admin-login">
                Sign in to continue →
              </WLink>
            </>
          )}
        </div>
      </div>
    );
  }

  // An initial offline query pauses without isLoading or an error. Do not
  // mount zero-valued stats or the overview's unstarted activity requests.
  if (!stats && statsPaused) {
    return (
      <OfflinePageState
        onRetry={() => { void refetchStats(); }}
        testId="admin-dashboard-offline"
      />
    );
  }

  // The loading and loaded layouts share their leading children (SEOHead, then
  // masthead): React matches children by position, so a different order would
  // unmount the loading masthead and reuse its sibling's node for the loaded one.
  const adminSeoHead = (
    <SEOHead
      title={activeTabId ? adminPageTitle(activeTabId) : "Admin"}
      description="Awesome Video admin panel."
      noindex
    />
  );

  const masthead = (
  <div className="admin-dashboard__masthead">
    <div className="admin-dashboard__intro">
    <div className="admin-dashboard__eyebrow-slot">
    <div className="eyebrow admin-dashboard__eyebrow">
      <span aria-hidden="true" className="live-dot" />
      <span>Admin console · {user?.name ?? "Administrator"}</span>
    </div>
    </div>
    <h1 className="page-title">
      Operations <em>dashboard</em>
    </h1>
    <p>
      Manage the{" "}
      <span className="admin-dashboard__count-slot" data-testid="text-admin-resource-count">
        {resourceCount === undefined ? <span aria-hidden="true" className="skeleton admin-dashboard__count-skeleton" /> : resourceCount.toLocaleString()}
      </span>
      {" "}resources, jobs, and contributors that keep the index alive.
    </p>
    </div>
    <div className="admin-dashboard__actions">
      <DropdownMenu open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={settingsSection ? "admin-dashboard__settings-trigger--active" : undefined}
            aria-current={settingsSection ? "page" : undefined}
            aria-label={settingsSection ? `Settings, ${settingsSection} section open` : undefined}
            data-testid="button-admin-settings"
          >
            <Settings className="h-4 w-4" /> Settings
            {settingsSection ? <span className="admin-dashboard__settings-current" aria-hidden="true">· {settingsSection}</span> : null}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="admin-dashboard__settings-menu" align="start" sideOffset={6} collisionPadding={12}>
          <DropdownMenuItem asChild><WLink href="/settings/theme">Theme settings</WLink></DropdownMenuItem>
          {(stats?.totalPending ?? stats?.pendingApprovals ?? 0) > 0 ? (
            <DropdownMenuItem data-testid="link-stat-pending" onSelect={() => handleTabChange("approvals")}>Pending approvals</DropdownMenuItem>
          ) : null}
          {(stats?.totalRejected ?? 0) > 0 ? (
            <DropdownMenuItem
              data-testid="link-stat-rejected"
              onSelect={() => {
                const url = new URL(window.location.href);
                url.searchParams.set("status", "rejected");
                window.history.replaceState({}, "", url.pathname + url.search + url.hash);
                handleTabChange("resources");
              }}
            >
              Rejected resources
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem data-testid="tab-subsubcategories" aria-current={activeTab === "subsubcategories" ? "page" : undefined} onSelect={() => handleTabChange("subsubcategories")}>Sub-Subcats{activeTab === "subsubcategories" ? <span className="admin-dashboard__settings-item-current"> (open)</span> : null}</DropdownMenuItem>
          <DropdownMenuItem data-testid="tab-journeys" aria-current={activeTab === "journeys" ? "page" : undefined} onSelect={() => handleTabChange("journeys")}>Journeys{activeTab === "journeys" ? <span className="admin-dashboard__settings-item-current"> (open)</span> : null}</DropdownMenuItem>
          <DropdownMenuItem data-testid="tab-contact" aria-current={activeTab === "contact" ? "page" : undefined} onSelect={() => handleTabChange("contact")}>Contact inbox{activeTab === "contact" ? <span className="admin-dashboard__settings-item-current"> (open)</span> : null}</DropdownMenuItem>
          <DropdownMenuItem data-testid="tab-digests" aria-current={activeTab === "digests" ? "page" : undefined} onSelect={() => handleTabChange("digests")}>Digests{activeTab === "digests" ? <span className="admin-dashboard__settings-item-current"> (open)</span> : null}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button className="btn primary" onClick={handleNewEntry} title="Add a new resource to the catalog" aria-label="New entry: add a resource" data-testid="button-admin-new-entry"><Plus className="h-4 w-4" /> New entry</Button>
    </div>
  </div>
  );

  if (isLoading) {
    return (
      <div className="admin-dashboard" aria-busy="true">
        {adminSeoHead}
        {masthead}
        <div className="flex items-center justify-center py-16" role="status">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--accent)] mx-auto mb-4"></div>
            <p className="text-[var(--text-2)]">Loading admin dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    // BUG-018 (run25): a 401 here means the session expired mid-use. The
    // global 401 handler flips the cached auth state (AdminGuard then takes
    // over with its sign-in prompt), but render an explicit re-login path
    // for the frame where this branch is still mounted — never a dead end.
    const sessionExpired = error instanceof ApiError && error.status === 401;
    return (
      <div className="min-h-full flex items-center justify-center bg-background">
        <div className="text-center max-w-md px-4">
          <Shield className="h-12 w-12 text-[var(--accent-ink)] mx-auto mb-4" />
          {sessionExpired ? (
            <>
              <p className="text-[var(--text)] mb-3" data-testid="text-session-expired">
                Your session has expired. Sign in again to continue.
              </p>
              <WLink
                href={signInHrefForCurrentLocation("/admin")}
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-ink)] underline"
                data-testid="link-session-expired-login"
              >
                Sign in to continue →
              </WLink>
            </>
          ) : (
            <AdminLoadError
              subject="the admin dashboard"
              error={error}
              onRetry={(event) => {
                // The whole error branch is swapped for the loading branch while
                // the retry runs, so look the new Retry up by test id: if it fails
                // again focus returns to it, otherwise to the dashboard h1.
                handoffFocusOnUnmount(event.currentTarget, () =>
                  document.querySelector<HTMLElement>('[data-testid="button-retry-admin-dashboard"]'),
                );
                void refetchStats();
              }}
              retrying={statsFetching}
              className="text-left"
              testId="alert-admin-dashboard-error"
              retryTestId="button-retry-admin-dashboard"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {adminSeoHead}
      {masthead}

      <p className="sr-only" role="status" data-testid="text-admin-hidden-section-status">
        {settingsSection ? `${settingsSection} section open` : ""}
      </p>

      {/* NB-020 (run18): `activeTab` is always one of the TabsTrigger values
          (normalizeTab yields a valid id or the "approvals" default), so Radix's
          roving tabindex always makes exactly the active trigger tabbable
          (tabindex=0) and arrow keys move focus between tabs — never all -1. */}
      {/* Journeys/Digests have no strip trigger. Radix's automatic activation
          would select the first trigger the moment Tab enters the strip and
          unmount the open panel, so those panels switch to manual activation
          (Enter/Space/click still change tabs). */}
      <Tabs
        value={visibleTab}
        onValueChange={handleTabChange}
        activationMode={CANONICAL_TABS.some(([id]) => id === visibleTab) ? "automatic" : "manual"}
      >
        {/* Canonical single-row strip. Radix keeps off-screen triggers
            keyboard reachable; extra tools live in the related tab panels. */}
        <div className="admin-tab-scroller">
          {tabOverflow.start && (
            <button
              type="button"
              className="admin-tab-scroller__edge admin-tab-scroller__edge--start"
              aria-label="Scroll tabs left"
              tabIndex={-1}
              onClick={(event) => scrollTabs(-1, event.currentTarget)}
            >
              <ChevronLeft aria-hidden="true" size={16} />
            </button>
          )}
          <TabsList className="admin-dashboard__tabs" aria-label="Admin sections">
            {CANONICAL_TABS.map(([id, label, Icon]) => (
              <TabsTrigger
                key={id}
                value={id}
                data-testid={`tab-${id}`}
                onClick={() => {
                  // Radix suppresses same-value changes. A folded subsection
                  // still needs to return to its already-selected parent.
                  if (visibleTab === id && activeTab !== id) handleTabChange(id);
                }}
                onFocus={(event) => {
                  const scroller = event.currentTarget.closest<HTMLElement>(".admin-dashboard__tabs");
                  if (scroller) revealTabTrigger(scroller, event.currentTarget);
                }}
                onKeyDown={(event) => {
                  if (visibleTab === id && activeTab !== id &&
                    (event.key === "Enter" || event.key === " ")) {
                    event.preventDefault();
                    handleTabChange(id);
                  }
                }}
              >
                <Icon aria-hidden="true" size={12} />{label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabOverflow.end && (
            <button
              type="button"
              className="admin-tab-scroller__edge admin-tab-scroller__edge--end"
              aria-label="Scroll tabs right"
              tabIndex={-1}
              onClick={(event) => scrollTabs(1, event.currentTarget)}
            >
              <ChevronRight aria-hidden="true" size={16} />
            </button>
          )}
        </div>

        {/* R2-L13: each tab body sits in its own ErrorBoundary so a render
            crash in one panel can't blank the entire admin dashboard. */}
        <TabsContent value="overview" data-testid="content-overview">
          <AdminStats
            stats={stats}
            isLoading={isLoading}
            statsError={statsError}
            statsRetrying={statsFetching}
            onRetryStats={() => { void refetchStats(); }}
            onNavigate={(tab) => {
            // C8-V5A-02: the tile unmounts with the Overview panel, so hand
            // keyboard focus to the newly selected tab trigger.
            handleTabChange(tab);
            window.setTimeout(() => {
              const trigger = document.querySelector<HTMLElement>(`[data-testid="tab-${tab}"]`);
              if (document.activeElement === document.body || !document.activeElement?.isConnected) {
                focusElement(trigger);
              }
            }, 0);
          }} />
          <ErrorBoundary label="Overview tab"><AdminOverview stats={stats} /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="approvals" data-testid="content-approvals">
          <ErrorBoundary label="Contribution reviews"><ReviewInbox /></ErrorBoundary>
          <ErrorBoundary label="Approvals tab"><PendingResources /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="edits" data-testid="content-edits">
          <ErrorBoundary label="Edits tab"><PendingEdits /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="enrichment" data-testid="content-enrichment">
          <ErrorBoundary label="Enrichment tab"><BatchEnrichmentPanel /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="researcher">
          <ErrorBoundary label="Researcher tab"><ResearcherTab /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="export">
          <ErrorBoundary label="Export tab"><ExportTab /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="database">
          <ErrorBoundary label="Database tab"><DatabaseTab stats={stats} /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="resources">
          <ErrorBoundary label="Resources tab"><ResourceManager createRequest={createRequest} /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="categories" data-testid="content-categories">
          <ErrorBoundary label="Categories tab"><CategoryManager /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="subcategories" data-testid="content-subcategories">
          {activeTab === "subsubcategories"
            ? <div data-testid="content-subsubcategories"><ErrorBoundary label="Sub-Subcategories tab"><SubSubcategoryManager /></ErrorBoundary></div>
            : <ErrorBoundary label="Subcategories tab"><SubcategoryManager /></ErrorBoundary>}
        </TabsContent>

        <TabsContent value="users">
          <ErrorBoundary label="Users tab"><UsersTab /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="github">
          <ErrorBoundary label="GitHub tab"><GitHubSyncPanel /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="digests" data-testid="content-digests" aria-label="Digests">
          <ErrorBoundary label="Digests tab"><DigestQueueHealth /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="linkhealth">
          <ErrorBoundary label="Link Health tab"><LinkHealthDashboard /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="audit">
          <ErrorBoundary label="Audit tab"><AuditTab /></ErrorBoundary>
        </TabsContent>
        <TabsContent value="contact" data-testid="content-contact" aria-label="Contact inbox">
          <ErrorBoundary label="Contact inbox"><ContactSubmissions /></ErrorBoundary>
        </TabsContent>
        <TabsContent value="journeys" data-testid="content-journeys" aria-label="Journeys">
          <ErrorBoundary label="Journeys tab"><JourneyStepsManager /></ErrorBoundary>
        </TabsContent>

        <TabsContent value="research" data-testid="content-research">
          <ErrorBoundary label="Research tab"><ResearchWorkspace /></ErrorBoundary>
        </TabsContent>
      </Tabs>
    </div>
  );
}
