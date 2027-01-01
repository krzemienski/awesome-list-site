import type { LinkChange } from "@shared/github-import";
import { scrubText } from "../lib/logger";

/**
 * What a queued import keeps on its queue row besides the errors. A large list
 * can give thousands of notes, each quoting a foreign README, so the row holds
 * the first ones, cut to length, and the full count.
 */
export const MAX_STORED_NOTES = 200;
const MAX_TEXT = 600;

/** Keeps both ends of a long text: a note names the entry first and gives the reason last. */
const cut = (text: string) => {
  const clean = scrubText(text);
  if (clean.length <= MAX_TEXT) return clean;
  const half = (MAX_TEXT - 1) / 2;
  // A cut inside an emoji leaves half of it at the edge: drop that half.
  const head = clean.slice(0, Math.floor(half)).replace(/[\uD800-\uDBFF]$/, "");
  const tail = clean.slice(-Math.ceil(half)).replace(/^[\uDC00-\uDFFF]/, "");
  return `${head}…${tail}`;
};

export function importNotes({ warnings, linkChanges }: { warnings: string[]; linkChanges: LinkChange[] }) {
  return {
    notes: warnings.length,
    noteMessages: warnings.slice(0, MAX_STORED_NOTES).map(cut),
    linkChangeCount: linkChanges.length,
    linkChanges: linkChanges.slice(0, MAX_STORED_NOTES)
      .map(({ id, title, from, to }) => ({ id, title: cut(title), from: cut(from), to: cut(to) })),
  };
}
