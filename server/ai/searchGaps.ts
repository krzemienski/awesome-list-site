import { ResourceRepository } from "../repositories/ResourceRepository";

interface SearchGap {
  /** What visitors typed. */
  search: string;
  category: string;
  topic: string;
  /** The gap closes by itself once the site's own search finds this many. */
  enough: number;
}

/**
 * Searches visitors made that the catalog cannot answer well, confirmed by hand
 * on December 22, 2026 after spelling and tag matching were ruled out. Research
 * takes their topics first. Add a row only for a video subject the site should
 * cover, never for an off-topic search.
 */
const SEARCH_GAPS: SearchGap[] = [
  { search: "NDI", category: "Protocols & Transport", topic: "Transport Protocols", enough: 8 },
  { search: "SDI", category: "Protocols & Transport", topic: "Transport Protocols", enough: 8 },
  { search: "RTSP player", category: "Players & Clients", topic: "Desktop Players", enough: 10 },
];

/** Open gaps, as visitor searches per "category/topic". */
export async function openSearchGaps(): Promise<Map<string, string[]>> {
  const repository = new ResourceRepository();
  const totals = await Promise.all(SEARCH_GAPS.map(({ search }) =>
    repository.listResources({ status: "approved", search, limit: 1 }).then(({ total, search: found }) =>
      found?.mode === "fuzzy" ? 0 : total)));
  const open = new Map<string, string[]>();
  SEARCH_GAPS.forEach((gap, index) => {
    if (totals[index] >= gap.enough) return;
    const key = `${gap.category}/${gap.topic}`;
    open.set(key, [...(open.get(key) ?? []), gap.search]);
  });
  return open;
}
