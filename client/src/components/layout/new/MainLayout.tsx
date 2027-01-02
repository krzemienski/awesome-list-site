import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation, useSearch } from "wouter";
import { lazyOptional, retryOptionalChunks } from "@/lib/lazy-optional";
import { ArrowUp } from "lucide-react";
import type { AwesomeListNav } from "@/lib/static-data";
import AppSidebar from "./AppSidebar";
import AppHeader from "./AppHeader";
import PageBreadcrumb from "./PageBreadcrumb";
import { Button } from "@/components/ui/button";
import { SidebarProvider } from "@/components/ui/sidebar";
import "@/styles/shell/layout.css";
import type { ProductProfileId } from "@/lib/design-system";
import { useHomeBoot } from "@/lib/home-boot";
import { focusElement } from "@/hooks/focus-handoff";
import type { AuthUser } from "@/hooks/useAuth";
import { trackCommandPaletteOpened, type CommandPaletteOpenMethod } from "@/lib/analytics";
import { preloadSearchDialog, takePendingPalette } from "@/lib/search-dialog-loader";
import { OPEN_SEARCH_PALETTE_EVENT, type OpenSearchPaletteDetail } from "@/lib/search-palette";

// Contact variants (docs/CONTACT-VARIANTS.md) are opt-in via
// VITE_CONTACT_VARIANT; with it unset (the default) neither chunk is fetched
// and the shell renders exactly as before. Variants a/b/c add footer links,
// b/e host the contact dialog.
import AppFooter from "./AppFooter";
import { useContactConfig } from "@/lib/contact";
import { scrollBehavior } from "@/lib/scroll-behavior";
// Guard the import itself so disabled builds do not emit the contact chunk.
const ContactDialogHost =
  import.meta.env.VITE_CONTACT_VARIANT === "b" || import.meta.env.VITE_CONTACT_VARIANT === "e"
    ? lazyOptional(() => import("@/components/contact/contact-dialog"), (module) => module.ContactDialogHost)
    : null;

/** Mounts the lazy contact host only after hydration. Server-rendered, its
 * empty Suspense boundary stayed dehydrated on the client until the chunk
 * arrived, and any update reaching it first threw React #421/#419 and forced
 * a client re-render of the boundary. */
function ClientContactDialogHost() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!ContactDialogHost || !mounted) return null;
  return <ContactDialogHost />;
}

/** The button appears after this many viewport heights of scrolling. */
const BACK_TO_TOP_SHOW_AFTER_VIEWPORTS = 1.5;
/** How long it lingers once the user stops scrolling up. */
const BACK_TO_TOP_LINGER_MS = 2000;
/** A scroll counts as the user's when a wheel/touch/key/pointer event came this recently. */
const USER_SCROLL_WINDOW_MS = 600;

/**
 * Floating "back to top" button (NN/g: lower right, shown only after several
 * screens and an upward scroll, one per page). It overlays content instead of
 * reserving a gutter, so it must not sit there while someone reads: it shows
 * on an upward scroll, lingers briefly, hides near the footer, and is
 * unmounted (not just transparent) whenever hidden so it is never a tab stop.
 * While shown, <html data-back-to-top> lets CSS keep focus scrolling clear of it.
 */
function BackToTop() {
  const [visible, setVisible] = useState(false);
  const focusHeld = useRef(false); // the button has keyboard focus
  const hoverHeld = useRef(false); // the pointer is over the button
  const timer = useRef<number | undefined>(undefined);

  // The button never hides while it holds focus (that would drop focus to
  // <body>): every hide waits for blur, which re-arms the linger.
  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    if (focusHeld.current) return;
    // An unmount never fires pointerleave, so clear the hover hold here.
    hoverHeld.current = false;
    setVisible(false);
  }, []);
  const lingerThenHide = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!focusHeld.current && !hoverHeld.current) hide();
    }, BACK_TO_TOP_LINGER_MS);
  }, [hide]);

  useEffect(() => {
    let lastY = window.scrollY;
    let lastIntent = 0;
    // An upward scroll only counts when the user caused it: scroll restoration
    // on Back/Forward, hash jumps and route resets scroll without any of these.
    const noteIntent = () => {
      lastIntent = performance.now();
    };
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "PageUp", "Home"].includes(e.key) || (e.key === " " && e.shiftKey)) noteIntent();
    };
    const onScroll = () => {
      const y = window.scrollY;
      const goingUp = y < lastY;
      lastY = y;
      const footerTop = document.querySelector(".app-footer")?.getBoundingClientRect().top;
      const nearFooter = footerTop !== undefined && footerTop < window.innerHeight;
      if (y <= window.innerHeight * BACK_TO_TOP_SHOW_AFTER_VIEWPORTS || nearFooter) {
        hide();
      } else if (goingUp && performance.now() - lastIntent < USER_SCROLL_WINDOW_MS) {
        setVisible(true);
        lingerThenHide();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", noteIntent, { passive: true });
    window.addEventListener("touchmove", noteIntent, { passive: true });
    window.addEventListener("pointerdown", noteIntent, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", noteIntent);
      window.removeEventListener("touchmove", noteIntent);
      window.removeEventListener("pointerdown", noteIntent);
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer.current);
    };
  }, [hide, lingerThenHide]);

  useEffect(() => {
    if (!visible) return;
    document.documentElement.setAttribute("data-back-to-top", "");
    return () => document.documentElement.removeAttribute("data-back-to-top");
  }, [visible]);

  if (!visible) return null;

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={(e) => {
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
        // The button hides once the page is back near the top. Move focus to
        // <main> without scrolling so keyboard users don't drop to <body>.
        if (e.currentTarget.matches(":focus")) {
          focusElement(document.getElementById("main"), { preventScroll: true });
        }
      }}
      onFocus={() => {
        focusHeld.current = true;
      }}
      onBlur={(e) => {
        // A window or app switch blurs the window while the button keeps focus.
        if (document.activeElement === e.currentTarget) return;
        focusHeld.current = false;
        lingerThenHide();
      }}
      onPointerEnter={() => {
        hoverHeld.current = true;
      }}
      onPointerLeave={() => {
        hoverHeld.current = false;
        lingerThenHide();
      }}
      aria-label="Back to top"
      data-testid="button-back-to-top"
      // Fixed to the SCREEN. The bottom offset clears whichever is larger: the
      // app shell's --app-bottom-inset (consent banner, which already includes
      // the safe area) or the device's own bottom inset.
      className="fixed bottom-[calc(var(--back-to-top-offset)+var(--back-to-top-lift))] right-[max(var(--back-to-top-offset),env(safe-area-inset-right,0px))] z-40 h-[var(--back-to-top-size)] w-[var(--back-to-top-size)] shadow-lg bg-[var(--surface)] motion-safe:animate-in motion-safe:fade-in-0"
    >
      <ArrowUp className="h-5 w-5" />
    </Button>
  );
}

interface MainLayoutProps {
  productProfile: ProductProfileId;
  // Run22 BUG-008: chrome (sidebar/header) renders from the lightweight nav
  // tree, not the 2.7MB corpus — non-listing pages never download the corpus.
  nav?: AwesomeListNav;
  isLoading: boolean;
  // R5-024 (run24): nav tree failed to load — the sidebar resolves its
  // "Loading…" subtitle instead of showing it forever.
  navError?: boolean;
  // R5-024 (run25): let the sidebar's error state retry the nav fetch, matching
  // the /categories card's Retry button.
  onRetryNav?: () => void;
  children: React.ReactNode;
  user?: AuthUser;
  onLogout?: () => void;
  logoutError?: string | null;
  onRetryLogout?: () => void;
  isLoggingOut?: boolean;
  renderSearchDialog?: (controls: {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
  }) => React.ReactNode;
}

export default function MainLayout({ productProfile, nav, isLoading, navError, onRetryNav, children, user, onLogout, logoutError, onRetryLogout, isLoggingOut, renderSearchDialog }: MainLayoutProps) {
  const homeBoot = useHomeBoot();
  const [location] = useLocation();
  // wouter's location hook tracks pathname only; query-only history changes
  // still represent a new route for the global palette's lifecycle.
  const search = useSearch();
  const isAdmin = /^\/admin(?:\/|$)/.test(location);
  const isAuth = /^\/(?:sign-in|sign-up|logout)(?:\/|$)/.test(location);
  const hasBrowseSidebar = location === "/" || /^\/(?:category|subcategory|sub-subcategory|tag)\//.test(location);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: publicConfig } = useContactConfig(true);

  // A global dialog must not survive browser Back/Forward. Closing through the
  // controlled Radix root also clears SearchDialog's transient query/results
  // and restores focus to the current route's search trigger.
  useEffect(() => {
    setSearchOpen(false);
  }, [location, search]);

  useEffect(() => {
    retryOptionalChunks();
  }, [location]);

  // Fetch the palette chunk before anyone asks for it: once the browser is
  // idle after first paint, and when the pointer or keyboard reaches the
  // header trigger. The open handlers below call it again, which is a no-op
  // when the chunk is already loading or loaded.
  useEffect(() => {
    const warm = (event: Event) => {
      if ((event.target as Element | null)?.closest?.(".header-search-trigger")) preloadSearchDialog();
    };
    document.addEventListener("pointerover", warm);
    document.addEventListener("focusin", warm);
    const hasIdle = "requestIdleCallback" in window;
    const idle = hasIdle
      ? window.requestIdleCallback(preloadSearchDialog, { timeout: 3000 })
      : window.setTimeout(preloadSearchDialog, 1500);
    return () => {
      document.removeEventListener("pointerover", warm);
      document.removeEventListener("focusin", warm);
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  // A search requested before hydration (see the capture script in
  // index.html) opens the palette now; SearchPalette reads the buffered draft.
  // Declared after the location-reset effect above so its open wins on mount.
  useEffect(() => {
    const pending = takePendingPalette();
    if (!pending?.open) return;
    trackCommandPaletteOpened(pending.method);
    setSearchOpen(true);
  }, []);

  // Keep the lightweight global trigger in the eager shell. The palette code
  // itself is loaded only after one of these controls opens it.
  useEffect(() => {
    // One open event per closed → open transition, tagged with its trigger.
    const openPalette = (method: CommandPaletteOpenMethod, surface?: string) => {
      if (!searchOpen) trackCommandPaletteOpened(method, surface);
      preloadSearchDialog();
      setSearchOpen(true);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as Element | null;
      const inField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        openPalette("keyboard_shortcut");
        return;
      }
      // "/" opens the palette only from outside a text field; once it is open
      // the key is ordinary input ("h.264/avc").
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !searchOpen &&
        !inField
      ) {
        event.preventDefault();
        openPalette("slash_key");
      }
    };
    // Page-level search entries (resource and listing pages) pass their method;
    // the /search input's pristine "/" press sends a bare event.
    const openSearch = (event: Event) => {
      const detail = (event as CustomEvent<OpenSearchPaletteDetail | undefined>).detail;
      openPalette(detail?.method ?? "slash_key", detail?.surface);
    };
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_SEARCH_PALETTE_EVENT, openSearch);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_PALETTE_EVENT, openSearch);
    };
  }, [searchOpen]);

  return (
    <SidebarProvider
      // Audit2 BUG-004/005/017/018: default the sidebar CLOSED below 1024px.
      // At tablet widths (768–1023) the expanded 17.5rem panel squeezed main
      // content to ~390px — /advanced chips and tabs clipped past the
      // viewport, the home CTA row overflowed, and /search columns collapsed
      // to 188px. ui/sidebar.tsx additionally force-collapses when a viewport
      // ENTERS that range carrying a stale expanded preference.
      defaultOpen={typeof window !== "undefined" && window.innerWidth >= 1024}
      initialOpen={homeBoot?.sidebarOpen}
      initialDrawer={homeBoot ? homeBoot.viewport !== "desktop" : undefined}
      initialPhone={homeBoot ? homeBoot.viewport === "phone" : undefined}
      // DS shell parity: column layout — the full-width header owns the brand
      // (reference layout.jsx Header), and the sidebar/icon-rail starts BELOW
      // it. Keep the responsive header height in one shell variable so the
      // header, sticky previews, and sidebar all clear the same offset.
      //
      // flex-1 + min-h-[auto] (overriding SidebarProvider's own min-h-svh):
      // this region is a ROW of the #root shell column (see index.css), so it
      // must consume the column's REMAINING height, not claim a full viewport
      // for itself. Claiming 100svh here would push the shell's optional
      // bottom row past the fold, and on a short page a first paint would show
      // that row over the end of this one. Growing past the column on long
      // pages still works: a flex item never shrinks below its content.
      className="flex-col flex-1 min-h-[auto] [--header-height:56px] min-[768px]:[--header-height:60px]"
    >
      {/* CC-17 — Skip-link is the first focusable element on every page. */}
      <a href="#main" className="skip-link">Skip to main content</a>
      {/* WP-1 — Editorial atmosphere: SVG grain overlay + radial accent
          atmosphere. The atmosphere gradient lives on body (handoff parity),
          and .grain is the SVG fractal-noise overlay at 0.32 opacity.
          MR-CH-03 — Wrap chrome subtree in `.page` to satisfy DS handoff
          contract (page-level structural class required by Editorial DS). */}
      <div
        className="page app-shell-page"
        data-product-profile={productProfile}
        style={{ "--shell-page-measure": "var(--profile-page-measure, var(--content-max))" } as CSSProperties}
      >
        <div className="grain" aria-hidden="true" />
        <AppHeader
          onSearchOpen={() => {
            if (!searchOpen) trackCommandPaletteOpened("header_button");
            preloadSearchDialog();
            setSearchOpen(true);
          }}
          siteName={publicConfig?.site?.title}
          repoUrl={publicConfig?.site?.repoUrl}
          repoBranch={publicConfig?.site?.repoBranch}
          user={user}
          onLogout={onLogout}
          logoutError={logoutError}
          onRetryLogout={onRetryLogout}
          isLoggingOut={isLoggingOut}
          categories={nav?.categories ?? []}
        />
        <div className="app-shell-row" data-browse-sidebar={hasBrowseSidebar}>
        <AppSidebar
          categories={nav?.categories ?? []}
          totalResources={nav?.totalResources ?? 0}
          isLoading={isLoading}
          siteName={publicConfig?.site?.title}
          repoUrl={publicConfig?.site?.repoUrl}
          repoBranch={publicConfig?.site?.repoBranch}
          navError={navError}
          onRetryNav={onRetryNav}
          user={user}
        />
        {/* The reference PageFooter closes the content column beside the sticky
            sidebar. Keep it a sibling of <main> so it stays the page's
            top-level contentinfo landmark. */}
        {/* The sidebar appearing or disappearing moves the column sideways. On
            Back/Forward that lands outside any input window and counts as CLS
            (~0.2). Keying the column on the layout mode mounts a new element
            instead of moving the old one; inserted nodes are not shifts. The
            route content under it is replaced by the navigation anyway. */}
        <div key={hasBrowseSidebar ? "with-sidebar" : "full-width"} className="app-shell-column">
        {/*
          CC-14 (landmark half) — single <main id="main"> wrapping route content.
          Canonical page-content-wrap owns the token-backed measure and gutters.
        */}
        <main
          id="main"
          data-product-profile={productProfile}
          // BUG-043 (run13): tabIndex={-1} makes the skip-link target
          // programmatically focusable, so "Skip to content" actually moves
          // keyboard focus instead of only scrolling.
          tabIndex={-1}
          // Task #379: `overflow-x-hidden` computes overflow-y to `auto`, which
          // makes <main> a scroll container that never scrolls — and that silently
          // disables `position: sticky` for every descendant. `overflow-x-clip`
          // clips the same content without creating a scroll container (a `clip`
          // axis leaves the other axis `visible`), so sticky works inside routes.
          className="app-shell-main focus:outline-none"
        >
          <div className="page-content-wrap" data-admin={isAdmin} data-auth={isAuth}>
          <PageBreadcrumb categories={nav?.categories ?? []} />
          {children}
          </div>
        </main>
        {!isAdmin && publicConfig?.site ? (
          <AppFooter
            nav={nav}
            navError={navError}
            site={{
              name: publicConfig.site.title,
              tagline: publicConfig.site.description,
              repoUrl: publicConfig.site.repoUrl,
              repoBranch: publicConfig.site.repoBranch,
              issuesUrl: publicConfig.contact.issues.href,
            }}
          />
        ) : null}
        </div>
        </div>
      </div>
      {ContactDialogHost ? <ClientContactDialogHost /> : null}
      {renderSearchDialog?.({
        isOpen: searchOpen,
        setIsOpen: setSearchOpen,
      })}
      <BackToTop />
    </SidebarProvider>
  );
}
