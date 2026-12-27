// Cut "Name — what it does": the description already says what it does.
const leadingName = (text: string) => text.split(/\s+[—–|]\s+|\s+-\s+|:\s+/)[0].trim();
const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The README's first top-level heading as plain text ("" when it has none). */
function readmeHeading(readme: string): string {
  const text = readme.replace(/```[\s\S]*?(?:```|$)|<!--[\s\S]*?(?:-->|$)/g, "");
  const found = /^#[ \t]+(.+)$|<h1\b[^>]*>([\s\S]*?)<\/h1>|^(?![ \t]*[<![])(.+)\r?\n=+[ \t]*$/im.exec(text);
  const heading = found?.[1] ?? found?.[2] ?? found?.[3] ?? "";
  return leadingName(heading
    .replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g, "")
    .replace(/\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g, "$1")
    .replace(/<[^>]*>|[`*]|\s#+\s*$/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[^\p{L}\p{N}.]+|[^\p{L}\p{N}.+#)!]+$/gu, ""));
}

/**
 * Research finds are titled with the project's own name; the description says what it does.
 * A repository slug is only respelled when the README heading spells the same name.
 */
export function researchTitle(title: string, url: string, readme?: string): string {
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
  const name = leadingName(trimmed);
  const own = name.toLowerCase().startsWith(`${owner.toLowerCase()}/`) ? name.slice(owner.length + 1) : name;
  // "repo (Product Name)" → "Product Name" when both spell the same thing.
  const alias = /^(\S+) \(([^()]+)\)$/.exec(own);
  const cleaned = (alias && same(alias[1], alias[2]) ? alias[2] : own) || repo;
  // Only a lowercase "-" or "_" slug: x264, hls.js or PHP-FFMpeg are already names.
  if (!readme || !/[-_]/.test(repo) || repo !== repo.toLowerCase() || cleaned.toLowerCase() !== repo) return cleaned;
  const heading = readmeHeading(readme);
  return same(heading, repo) ? heading : cleaned;
}
