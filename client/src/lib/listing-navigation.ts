import type { MouseEvent } from "react";
import { track } from "./analytics";

type Surface = "home" | "category" | "subcategory" | "sub-subcategory" | "tag";

// Use the same vocabulary for links across all three listings. Only send
// destination types, never the query, slug or page URL.
export function listingNavigation(surface: Surface) {
  return (event: MouseEvent<HTMLElement>) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin) return;
    const destination = /^\/(category|subcategory|sub-subcategory|resource|tag|search|categories)(?:\/|$)/.exec(link.pathname)?.[1];
    if (!destination || (link.pathname === location.pathname && link.search === location.search)) return;
    track("listing_link_clicked", { surface, destination });
  };
}
