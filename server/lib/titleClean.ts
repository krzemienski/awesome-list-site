/** Research finds are titled with the project's own name; the description says what it does. */
export function researchTitle(title: string, url: string): string {
  const trimmed = title.trim();
  let slug: string[];
  try {
    const { hostname, pathname } = new URL(url);
    slug = hostname.replace(/^www\./, "") === "github.com" ? pathname.split("/").filter(Boolean) : [];
  } catch {
    return trimmed;
  }
  if (slug.length !== 2) return trimmed;
  const [owner, repo] = slug;
  // Cut "Name — what it does": the description already says what it does.
  const name = trimmed.split(/\s+[—–]\s+|\s+-\s+|:\s+/)[0].trim();
  const own = name.toLowerCase().startsWith(`${owner.toLowerCase()}/`) ? name.slice(owner.length + 1) : name;
  // "repo (Product Name)" → "Product Name" when both spell the same thing.
  const alias = /^(\S+) \(([^()]+)\)$/.exec(own);
  const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (alias && same(alias[1], alias[2]) ? alias[2] : own) || repo;
}
