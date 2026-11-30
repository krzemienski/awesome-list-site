/** Page templates shared by the server's traffic counters and the client's consent beacon. */
export type DocTemplate =
  | "home"
  | "category"
  | "subcategory"
  | "subsubcategory"
  | "resource"
  | "search"
  | "tag"
  | "journey"
  | "journeys"
  | "collection"
  | "other";

export const DOC_TEMPLATES = [
  "home", "category", "subcategory", "subsubcategory", "resource",
  "search", "tag", "journey", "journeys", "collection", "other",
] as const satisfies readonly DocTemplate[];

const DOC_TEMPLATE_PREFIXES: readonly (readonly [string, DocTemplate])[] = [
  ["/category/", "category"],
  ["/subcategory/", "subcategory"],
  ["/sub-subcategory/", "subsubcategory"],
  ["/resource/", "resource"],
  ["/tag/", "tag"],
  ["/journey/", "journey"],
  ["/collection/", "collection"],
];

export function documentTemplate(path: string): DocTemplate {
  if (path === "/" || path === "") return "home";
  if (path === "/search") return "search";
  if (path === "/journeys") return "journeys";
  return DOC_TEMPLATE_PREFIXES.find(([prefix]) => path.startsWith(prefix))?.[1] ?? "other";
}
