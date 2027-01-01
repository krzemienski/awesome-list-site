import { slugify } from "@/lib/utils";

/**
 * The downloaded file's name, after what is in it: the whole list keeps the
 * list's name. A category name with no Latin letters slugs to nothing, so its
 * 1-based position stands in (the client's categories carry no id).
 */
export function exportBaseName(listTitle: string, categoryNames: string[], selected: string[]): string {
  const listName = listTitle.toLowerCase().replace(/\s+/g, "-");
  if (selected.length === categoryNames.length) return listName;
  if (selected.length !== 1) return `${listName}-${selected.length}-categories`;
  const scope = slugify(selected[0]) || `category-${categoryNames.indexOf(selected[0]) + 1}`;
  return `${listName}-${scope}`;
}

export const formatDescriptions = {
  markdown: "Standard Markdown format compatible with GitHub",
  json: "Structured JSON data for programmatic use",
  csv: "Spreadsheet-compatible format for data analysis",
  pdf: "Professional PDF document for sharing",
  html: "Web-ready HTML with styling",
  yaml: "YAML configuration format"
};
