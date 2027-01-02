import { missingLinks } from "@shared/missing-links";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Home, List, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import SEOHead from "@/components/layout/SEOHead";
import { trackPageNotFound, type NotFoundReason } from "@/lib/analytics";
import { trackMissingRoute } from "@/lib/analytics-discovery";
import { findRouteSuggestion } from "@/lib/not-found-suggestion";
import { useMissingRouteTelemetry } from "@/lib/route-monitor";
import type { AwesomeListNav } from "@/lib/static-data";
import { missingPageSeo, removedResourceSeo } from "@shared/seo-templates";
import "@/styles/pages/system.css";

// Must equal the server's SITE_URL so the 404 og:url/og:image match the
// crawl-pass head byte-for-byte (same env-override rule as SEOHead's base).
const SITE_BASE = (import.meta.env.VITE_SITE_URL || "https://awesome.video").replace(/\/+$/, "");

/** The 410 payload for an archived resource: enough to point the visitor back into the catalog. */
export interface RemovedResource {
  title: string;
  category: { name: string; slug: string } | null;
  subcategory: { name: string; slug: string } | null;
  related: { id: number; title: string }[];
}

interface NotFoundProps {
  /**
   * R5-050: the per-caller heading override ("This page doesn't exist.",
   * "Resource Not Found") produced three different h1s for the same 404
   * state. The prop is retained so existing call sites keep compiling, but
   * the rendered h1 is now always "Page Not Found".
   */
  heading?: string;
  /** Optional "Did you mean …?" suggestion link. */
  suggestion?: { label: string; href: string };
  /**
   * For an unknown path, what the suggestion is worked out from. Done here, not
   * by App, so the matching code loads with this page and not with every page.
   */
  suggestFrom?: { nav: AwesomeListNav | undefined; search?: string };
  /** An archived resource: the page names it and links its former place in the catalog. */
  removedResource?: RemovedResource;
  /**
   * Why nothing was found, as resolved by the caller (a settled 404/410 or an
   * unknown tag). Unknown paths and taxonomy slugs default to route_unknown.
   */
  reason?: NotFoundReason;
}

export default function NotFound({ suggestion: given, suggestFrom, removedResource, reason }: NotFoundProps) {
  const [pathname] = useLocation();
  const suggestion = given ?? (suggestFrom && findRouteSuggestion(pathname, suggestFrom.nav, suggestFrom.search));
  const seo = removedResource ? removedResourceSeo(removedResource.title) : null;
  const notFoundReason: NotFoundReason = reason ?? (removedResource ? "resource_removed" : "route_unknown");
  // A removed resource answers 410 on purpose: no link of ours is broken.
  useMissingRouteTelemetry(notFoundReason !== "resource_removed");
  const lastMissingPath = useRef<string | null>(null);
  // One report per missing path, including a second missing page reached by
  // in-app navigation while this component stays mounted.
  useEffect(() => {
    if (lastMissingPath.current === pathname) return;
    lastMissingPath.current = pathname;
    trackMissingRoute(
      "navigation_not_found",
      undefined,
      notFoundReason === "resource_removed" ? "resource_removed" : undefined,
    );
    trackPageNotFound(pathname, notFoundReason);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps -- the reason describes the same visit

  // min-h-full, not a 100vh calc: <main> already fills whatever the app shell
  // leaves (see index.css), so filling main centers the panel without claiming
  // a viewport height the shell may not have to give.
  return (
    <div className="system-state">
      {/* R5-050: ONE 404 head shared by every not-found surface (unknown path,
          unknown taxonomy slug, unknown resource) — mirrors the server's
          notFoundMeta: same title/description/noindex, og tags kept, og:url
          pointing at the site card (never the dead URL). The one exception is
          a removed (410) resource: it takes removedResourceSeo's title and
          lead (used as the description), as the server does, with the same noindex and og tags. */}
      <SEOHead
        title={seo?.title ?? missingPageSeo.title}
        description={seo?.lead ?? missingPageSeo.description}
        noindex
        ogUrl={`${SITE_BASE}/`}
        image={`${SITE_BASE}/og-image.png?path=%2F`}
      />

      {/* docs/11-patterns.md empty state, opened with the README's 404
          typewriter beat. One primary action: back home. */}
      <div className="system-state-panel">
        <p className="system-state-kicker caret" aria-hidden="true">
          {seo?.kicker ?? "~/awesome.video/404 → not_found"}
        </p>
        <h1 className="display-h system-state-title">
          {seo?.heading ?? missingPageSeo.heading}
        </h1>
        <p className="system-state-copy">
          {seo?.lead ?? missingPageSeo.lead}
        </p>
        {removedResource && (
          <ul className="system-state-copy" data-testid="removed-resource-links">
            {[removedResource.category && { href: `/category/${removedResource.category.slug}`, label: removedResource.category.name },
              removedResource.subcategory && { href: `/subcategory/${removedResource.subcategory.slug}`, label: removedResource.subcategory.name },
              ...removedResource.related.map((item) => ({ href: `/resource/${item.id}`, label: item.title })),
            ].filter((link): link is { href: string; label: string } => Boolean(link)).map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="system-state-suggestion min-h-[44px] inline-flex items-center">{link.label}</Link>
              </li>
            ))}
          </ul>
        )}
        {!removedResource && missingLinks(pathname).filter(link => link.path !== suggestion?.href).map(link => (
          <p key={link.path} className="system-state-copy">
            <Link href={link.path} className="system-state-suggestion min-h-[44px] inline-flex items-center">{link.label}</Link>
          </p>
        ))}
        {suggestion && (
          <p className="system-state-copy">
            <Link
              href={suggestion.href}
              onClick={() => trackMissingRoute("not_found_suggestion_clicked", suggestion.href)}
              className="system-state-suggestion"
              data-testid="link-did-you-mean"
            >
              {suggestion.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </p>
        )}
        <p className="system-state-note">
          You can return to the home page to explore our curated collection of
          awesome resources.
        </p>
        {/* Run16 BUG-045: the CTAs stack full-width at 375px so neither is
            pushed off-screen; the categories CTA points at /categories. */}
        <div className="system-state-actions">
          <Button variant="outline" asChild>
            <Link href="/categories" data-testid="link-browse-categories">
              <List className="h-4 w-4" aria-hidden="true" />
              Browse all categories
            </Link>
          </Button>
          <Button asChild>
            <Link href="/" data-testid="link-go-home">
              <Home className="h-4 w-4" aria-hidden="true" />
              Go home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
