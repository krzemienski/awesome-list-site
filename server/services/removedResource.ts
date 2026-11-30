import type { Resource } from "@shared/schema";

export const REMOVED_RELATED_LIMIT = 3;

interface NamedSlug {
  name: string;
  slug: string;
}

/**
 * What a visitor may learn about an archived resource: its title, where it
 * lived and a few live neighbours. Nothing else about the row leaves the server.
 */
export interface RemovedResourcePayload {
  status: "archived";
  title: string;
  category: NamedSlug | null;
  subcategory: NamedSlug | null;
  related: { id: number; title: string }[];
}

interface TaxonomyNode extends NamedSlug {
  subcategories?: NamedSlug[];
}

type ListApproved = (filter: { category: string; subcategory?: string; limit: number }) => Promise<{ resources: Pick<Resource, "id" | "title">[] }>;

/** Former category and subcategory, as long as the catalog still has them. */
export function locateRemovedResource(
  tree: { categories?: TaxonomyNode[] } | null | undefined,
  resource: Pick<Resource, "category" | "subcategory">,
): Pick<RemovedResourcePayload, "category" | "subcategory"> {
  const category = tree?.categories?.find((item) => item.name === resource.category) ?? null;
  const subcategory = resource.subcategory
    ? category?.subcategories?.find((item) => item.name === resource.subcategory) ?? null
    : null;
  return {
    category: category ? { name: category.name, slug: category.slug } : null,
    subcategory: subcategory ? { name: subcategory.name, slug: subcategory.slug } : null,
  };
}

export async function buildRemovedResourcePayload(
  resource: Pick<Resource, "title" | "category" | "subcategory">,
  tree: unknown,
  listApproved: ListApproved,
): Promise<RemovedResourcePayload> {
  const where = locateRemovedResource(tree as { categories?: TaxonomyNode[] } | null, resource);
  const related: { id: number; title: string }[] = [];
  if (resource.category) {
    const scopes = resource.subcategory
      ? [{ category: resource.category, subcategory: resource.subcategory }, { category: resource.category }]
      : [{ category: resource.category }];
    for (const scope of scopes) {
      const { resources } = await listApproved({ ...scope, limit: REMOVED_RELATED_LIMIT });
      for (const item of resources) {
        if (related.length < REMOVED_RELATED_LIMIT && !related.some((r) => r.id === item.id)) {
          related.push({ id: item.id, title: item.title });
        }
      }
      if (related.length >= REMOVED_RELATED_LIMIT) break;
    }
  }
  return { status: "archived", title: resource.title, ...where, related };
}

/** Server-rendered copy of the removed-resource page body. */
export function removedResourceHeading(title: string): string {
  return `No longer listed: ${title}`;
}

export const REMOVED_RESOURCE_LEAD = "This resource was removed from the catalog. These pages are still here.";

export function removedResourceLinks(payload: RemovedResourcePayload): { path: string; label: string }[] {
  return [
    ...(payload.category ? [{ path: `/category/${payload.category.slug}`, label: payload.category.name }] : []),
    ...(payload.subcategory ? [{ path: `/subcategory/${payload.subcategory.slug}`, label: payload.subcategory.name }] : []),
    ...payload.related.map((item) => ({ path: `/resource/${item.id}`, label: item.title })),
  ];
}
