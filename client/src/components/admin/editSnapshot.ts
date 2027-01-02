const EDITOR_FIELDS = [
  "url", "status", "title", "description", "category", "subcategory", "subSubcategory",
  "resourceFormat", "provider", "skillLevel",
] as const;

export type EditSnapshot = Partial<Record<(typeof EDITOR_FIELDS)[number], string | null>>;

/**
 * The stored values the editor opened on. Save sends them back so the server can
 * refuse to write over a change made since.
 */
export function editSnapshot(resource: EditSnapshot): EditSnapshot {
  return Object.fromEntries(EDITOR_FIELDS.map((field) => [field, resource[field]]));
}
