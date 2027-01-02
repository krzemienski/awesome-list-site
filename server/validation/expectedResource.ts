import { z } from "zod";

const opened = z.string().nullable().optional();

const expectedResourceSchema = z.object({
  url: opened,
  status: opened,
  title: opened,
  description: opened,
  category: opened,
  subcategory: opened,
  subSubcategory: opened,
  resourceFormat: opened,
  provider: opened,
  skillLevel: opened,
}).strict().optional();

/**
 * Takes what the resource editor was opened with off the request body: it is
 * sent back with the save but is not a resource column.
 */
export function takeExpectedResource(body: unknown) {
  const holder = body as { expected?: unknown };
  const parsed = expectedResourceSchema.safeParse(holder.expected);
  delete holder.expected;
  return parsed;
}

const LABELS: Record<string, string> = {
  url: "URL",
  subSubcategory: "sub-subcategory",
  resourceFormat: "format",
  skillLevel: "skill level",
};

export function staleEditorMessage(fields: readonly string[]): string {
  const names = fields.map((field) => LABELS[field] ?? field).join(", ");
  return `This resource changed after you opened it (${names}). Nothing was saved. Close the editor and open it again to see the current values.`;
}
