/**
 * Search text that must not appear in the page address: the automatic page
 * views of Google and Replit send the address as it is. The address carries a
 * random key instead, so Back, reload and scroll restore still tell two
 * searches apart, and the text stays in this tab.
 */
const STORAGE_KEY = "private-searches";
// Not `q`, `s`, `search` or `query`: GA4 reports those as search terms.
export const PRIVATE_SEARCH_PARAM = "find";

let texts: Record<string, string> | null = null;

function saved(): Record<string, string> {
  if (texts) return texts;
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "{}");
    texts = parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    texts = {};
  }
  return texts;
}

/** The key for the address, or null for an empty search. */
export function privateSearchKey(text: string): string | null {
  if (!text) return null;
  const all = saved();
  const known = Object.keys(all).find((key) => all[key] === text);
  if (known) return known;
  const key = Math.random().toString(36).slice(2, 10);
  texts = { ...all, [key]: text };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(texts));
  } catch {
    // Storage is blocked: the text lasts until the page is reloaded.
  }
  return key;
}

export function privateSearchText(key: string | null): string {
  const text = key ? saved()[key] : undefined;
  return typeof text === "string" ? text : "";
}

/** At sign-out: the next person in this tab must not see these searches. */
export function forgetPrivateSearches(): void {
  texts = {};
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked: nothing was saved.
  }
}
