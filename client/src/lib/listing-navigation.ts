import type { MouseEvent } from "react";
import { track } from "./analytics";

type Surface = "home" | "category" | "subcategory" | "sub-subcategory" | "tag";

function currentSurface(): Surface | null {
  if (location.pathname === "/") return "home";
  return (/^\/(category|subcategory|sub-subcategory|tag)\//.exec(location.pathname)?.[1] as Surface | undefined) ?? null;
}

/**
 * Records which link a visitor used to go on from a listing page. The page and
 * the sidebar share it, so both are counted the same way. `area` is the nearest
 * `data-nav-area` around the link. Only destination types are sent, never the
 * query, slug or page URL.
 */
export function listingNavigation(event: MouseEvent<HTMLElement>) {
  const surface = currentSurface();
  if (!surface || !(event.target instanceof Element)) return;
  const link = event.target.closest("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin) return;
  const destination = /^\/(category|subcategory|sub-subcategory|resource|tag|search|categories)(?:\/|$)/.exec(link.pathname)?.[1];
  if (!destination || (link.pathname === location.pathname && link.search === location.search)) return;
  const area = link.closest<HTMLElement>("[data-nav-area]")?.dataset.navArea ?? "other";
  track("listing_link_clicked", { surface, destination, area });
}
