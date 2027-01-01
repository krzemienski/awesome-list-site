import type { LinkChange } from "@shared/github-import";
import { scrubText } from "../lib/logger";

/**
 * What a queued import keeps on its queue row besides the errors. A large list
 * can give thousands of notes, each quoting a foreign README, so the row holds
 * the first ones, cut to length, and the full count.
 */
export const MAX_STORED_NOTES = 200;
const MAX_TEXT = 600;

const cut = (text: string) => {
  const clean = scrubText(text);
  return clean.length > MAX_TEXT ? `${clean.slice(0, MAX_TEXT)}…` : clean;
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
