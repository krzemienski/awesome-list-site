import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Bookmark, Bell, History, Settings, User, LogOut, LogIn, Palette, Shield, UserPlus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useGuestBookmarkIds } from "@/lib/guestBookmarks";
import { SidebarTrigger } from "@/components/ui/sidebar";
import type { useAuth } from "@/hooks/useAuth";
import type { AwesomeListNavNode } from "@/lib/static-data";
import { isRealCategory } from "@shared/catalog-counts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { requestClerk } from "@/lib/clerk-bridge";
import { docsUrl, shellRepo } from "@/lib/docs-url";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import "@/styles/shell/header.css";

interface AppHeaderProps {
  onSearchOpen: () => void;
  user?: ReturnType<typeof useAuth>["user"];
  onLogout?: () => void;
  logoutError?: string | null;
  onRetryLogout?: () => void;
  isLoggingOut?: boolean;
  categories?: AwesomeListNavNode[];
  siteName?: string;
  repoUrl?: string;
  repoBranch?: string;
}

/**
 * The configured title is the source of truth, but the current deployment's
 * compact shell mark is deliberately branded AWESOME.VIDEO. Keep that exact
 * paint while allowing alternate configured sites to identify themselves.
 */
function shellBrand(siteName?: string): string {
  const trimmed = siteName?.trim();
  if (!trimmed || /^awesome\s+video(?:\s+dashboard)?$/i.test(trimmed)) {
    return "AWESOME.VIDEO";
  }
  return trimmed.toUpperCase();
}

// Catalog pages reached from Browse (bare /tag redirects to /categories).
export const BROWSE_ROUTE_PREFIXES = ["/category/", "/subcategory/", "/sub-subcategory/", "/tag/"];

function SearchIcon() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="7" cy="7" r="5" /><path d="M11 11 L14 14" />
  </svg>;
}

export default function AppHeader({ onSearchOpen, user, onLogout, logoutError, onRetryLogout, isLoggingOut, categories = [], siteName, repoUrl, repoBranch }: AppHeaderProps) {
  const [location, navigate] = useLocation();
  const guestSavedCount = useGuestBookmarkIds().size;
  const { data: notificationState } = useQuery<{ unreadCount: number }>({
    queryKey: ["/api/notifications?limit=50"],
    enabled: Boolean(user),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const unreadCount = notificationState?.unreadCount ?? 0;
  const review = useQuery<{ alert: string | null }>({
    queryKey: ["/api/admin/contribution-review/alert"], enabled: user?.role === "admin",
    refetchInterval: 60000, staleTime: 30000,
  });
  const reviewAlert = user?.role === "admin" && !review.isError && review.data?.alert;
  const count = categories
    .filter(c => isRealCategory(c.name))
    .reduce((sum, node) => sum + node.totalResourceCount, 0);
  const firstName = user?.name?.trim() ? user.name.trim().split(/\s+/)[0] : "Account";
  const brand = shellBrand(siteName);
  const repo = shellRepo(repoUrl, repoBranch);
  const docsHref = docsUrl(repo.repoUrl, repo.repoBranch);
  const signIn = () => {
    const here = window.location.pathname + window.location.search;
    const skipNext = here === "/" || here.startsWith("/sign-in") || here.startsWith("/sign-up");
    navigate(skipNext ? "/sign-in" : `/sign-in?redirect_url=${encodeURIComponent(here)}`);
  };
  const isSectionMatch = (href: string) =>
    href === "/categories" && (location === "/" || BROWSE_ROUTE_PREFIXES.some(prefix => location.startsWith(prefix)));
  const isCurrent = (href: string) => location === href || isSectionMatch(href);
  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={`nav-link${isCurrent(href) ? " active" : ""}`}
      aria-current={location === href ? "page" : isSectionMatch(href) ? "true" : undefined}
    >
      {label}
    </Link>
  );

  return <>
    <header className="app-canonical-header">
      <span className="header-menu-control">
        <SidebarTrigger className="btn icon ghost mobile-menu-btn" data-testid="mobile-drawer-trigger" aria-label="Toggle sidebar" />
        <svg className="header-menu-icon" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2 4 H14 M2 8 H14 M2 12 H14" /></svg>
      </span>
      <Link href="/" className="header-brand" data-testid="header-brand">
        <span className="header-logo" aria-hidden="true" data-testid="brand-mark">av</span>
        <span className="header-wordmark" aria-hidden="true">{brand}</span>
        <span className="sr-only">{brand} home</span>
      </Link>
      <div className="header-spacer" />
      {/* One responsive control preserves the existing search selector and focus
          restoration contract without a hidden duplicate winning querySelector. */}
      <button type="button" onClick={onSearchOpen} className="header-search-trigger">
        <SearchIcon />
        <span className="sr-only">{categories.length ? `Search ${count.toLocaleString()} resources` : "Search resources"}</span>
        <span className="header-search-label" aria-hidden="true">Search <span>{categories.length ? count.toLocaleString() : "…"} resources…</span></span>
        <span className="kbd hide-mobile" aria-hidden="true">⌘K</span>
      </button>
      <nav className="header-nav hide-tablet" aria-label="Primary">
        {navLink("/categories", "Browse")}
        {navLink("/submit", "Submit")}
        {navLink("/about", "About")}
        {docsHref && <a className="nav-link" href={docsHref} target="_blank" rel="noopener noreferrer">Docs ↗</a>}
        {user?.role === "admin" && <Link href="/admin" className={`nav-link${location.startsWith("/admin") ? " active" : ""}`} aria-current={location.startsWith("/admin") ? "page" : undefined}>Admin<span className="header-live-dot" aria-hidden="true" /></Link>}
      </nav>
      {/* Backlog X-03: Clerk loads on demand — warm it when the visitor
          reaches for the account menu, ahead of the sign-in page. */}
      <DropdownMenu modal={false} onOpenChange={(open) => { if (open) requestClerk(); }}>
        <DropdownMenuTrigger asChild>
          <button type="button" className="user-pill" onPointerEnter={requestClerk}>
            {user ? <Avatar className="header-avatar" aria-hidden="true">
              <AvatarImage src={user.avatar} alt="" />
              {/* The header chip shows one letter, as in the reference design. */}
              <AvatarFallback>{Array.from(getInitials(user.name, user.email))[0]}</AvatarFallback>
            </Avatar> : <span className="header-avatar"><LogIn size={12} aria-hidden="true" /></span>}
            {reviewAlert && <Bell size={15} aria-label={reviewAlert} />}
            <span className="header-account-name hide-mobile" aria-hidden="true">{user ? firstName : "Sign in"}</span>
            <span className="sr-only">{user ? firstName : "Sign in"}, account menu</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="header-account-menu w-56" align="end" sideOffset={8}>
          <DropdownMenuLabel className="font-normal">
            {user ? <div className="flex min-w-0 flex-col space-y-1">
              <p className="truncate text-sm font-medium">{user.name?.trim() ? user.name : user.email}</p>
              <p className="break-all text-xs text-muted-foreground">{user.email}</p>
            </div> : "Your account"}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {!user && <DropdownMenuItem onSelect={signIn} aria-label="Sign in"><LogIn className="mr-2 h-4 w-4" />Sign in</DropdownMenuItem>}
          {!user && <DropdownMenuItem onSelect={() => navigate("/sign-up")}><UserPlus className="mr-2 h-4 w-4" />Sign up</DropdownMenuItem>}
          {user && <>
            <DropdownMenuItem onSelect={() => navigate("/profile")}><User className="mr-2 h-4 w-4" />Profile</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/continue-learning")}><History className="mr-2 h-4 w-4" />Continue Learning</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/bookmarks")}><Bookmark className="mr-2 h-4 w-4" />Bookmarks</DropdownMenuItem>
            {reviewAlert && <DropdownMenuItem onSelect={() => navigate("/admin/approvals")}><Shield className="mr-2 h-4 w-4 shrink-0" />{reviewAlert}</DropdownMenuItem>}
            <DropdownMenuItem onSelect={() => navigate("/notifications")} data-testid="button-notifications" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}>
              <Bell className="mr-2 h-4 w-4" />Notifications
              {unreadCount > 0 && <span className="ml-auto" data-testid="badge-notification-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/settings")}><Settings className="mr-2 h-4 w-4" />Settings</DropdownMenuItem>
          </>}
          {!user && guestSavedCount > 0 && <DropdownMenuItem onSelect={() => navigate("/bookmarks")} data-testid="button-guest-saved" aria-label={`Saved resources, ${guestSavedCount} on this device`}>
            <Bookmark className="mr-2 h-4 w-4" />Saved resources <span className="ml-auto" data-testid="badge-guest-saved-count">{guestSavedCount > 99 ? "99+" : guestSavedCount}</span>
          </DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => navigate("/settings/theme")} aria-label="Theme Settings" title="Theme settings"><Palette className="mr-2 h-4 w-4" />Theme Settings</DropdownMenuItem>
          {user?.role === "admin" && <DropdownMenuItem onSelect={() => navigate("/admin")}><Shield className="mr-2 h-4 w-4" />Admin</DropdownMenuItem>}
          {user && <><DropdownMenuSeparator /><DropdownMenuItem onSelect={onLogout} disabled={isLoggingOut}><LogOut className="mr-2 h-4 w-4" />Sign out</DropdownMenuItem></>}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
    {logoutError && <div className="w-full border-b border-destructive/40 bg-destructive/10 px-4 py-2 text-center text-sm font-medium text-destructive" role="alert" data-testid="banner-logout-error">Sign out failed. {logoutError}{onRetryLogout && <Button variant="outline" size="sm" className="ml-3" onClick={() => onRetryLogout()} disabled={isLoggingOut}>Try again</Button>}</div>}
  </>;
}