import type { Resource } from "@shared/schema";
import { loadRelatedResources, type RelatedPoolSource } from "./relatedResources";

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

interface TitleSearch {
  listResources(options: {
    status: "approved"; search: string; exactSearchOnly: true; limit: number;
  }): Promise<{ resources: Pick<Resource, "id" | "title">[] }>;
}

export async function buildRemovedResourcePayload(
  resource: Resource,
  tree: unknown,
  source: RelatedPoolSource & TitleSearch,
): Promise<RemovedResourcePayload> {
  const where = locateRemovedResource(tree as { categories?: TaxonomyNode[] } | null, resource);
  // The same product is often listed under another category, so entries that
  // match the removed title come before its category's nearest neighbours.
  const [sameName, { similar }] = await Promise.all([
    source.listResources({ status: "approved", search: resource.title, exactSearchOnly: true, limit: REMOVED_RELATED_LIMIT }),
    loadRelatedResources(source, resource, REMOVED_RELATED_LIMIT),
  ]);
  const nearest = new Map([...sameName.resources, ...similar.map((item) => item.resource)].map(({ id, title }) => [id, title]));
  const related = Array.from(nearest, ([id, title]) => ({ id, title })).slice(0, REMOVED_RELATED_LIMIT);
  return { status: "archived", title: resource.title, ...where, related };
}

export function removedResourceLinks(payload: RemovedResourcePayload): { path: string; label: string }[] {
  return [
    ...(payload.category ? [{ path: `/category/${payload.category.slug}`, label: payload.category.name }] : []),
    ...(payload.subcategory ? [{ path: `/subcategory/${payload.subcategory.slug}`, label: payload.subcategory.name }] : []),
    ...payload.related.map((item) => ({ path: `/resource/${item.id}`, label: item.title })),
  ];
}
