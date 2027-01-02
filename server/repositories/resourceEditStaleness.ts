import { EDITABLE_RESOURCE_FIELDS, type Resource, type ResourceEdit } from "@shared/schema";

/**
 * What makes a pending suggestion unsafe to merge: the suggested fields whose
 * stored value is no longer the one the contributor saw, or "status" when the
 * resource changed status since. An empty list means it still applies cleanly.
 *
 * Judged per field because `updatedAt` also moves for writes that change none
 * of them (kind, featured, a category rename, a link-health flag).
 */
export function staleEditFields(
  edit: Pick<ResourceEdit, "proposedChanges" | "originalResourceUpdatedAt">,
  resource: Resource,
): string[] {
  if (resource.statusChangedAt && resource.statusChangedAt > edit.originalResourceUpdatedAt) {
    return ["status"];
  }
  const changes = (edit.proposedChanges ?? {}) as Record<string, { old?: unknown } | undefined>;
  return EDITABLE_RESOURCE_FIELDS.filter((field) => {
    const change = changes[field];
    if (!change) return false;
    // The value the submit route records as `old`.
    const current = field === "tags"
      ? (resource.metadata as { tags?: unknown } | null)?.tags ?? []
      : resource[field] ?? null;
    return JSON.stringify(current) !== JSON.stringify(change.old);
  });
}
