import { useEffect, useState } from "react";
import { uniqueTags } from "@shared/tagNormalize";
import { currentEntryKey, onEntryChange } from "@/lib/nav-history";

// Cards whose hidden tags are revealed, per history entry: Back shows a row as
// it was left there, and the same card on another page starts collapsed. Oldest
// first, so the cap drops the oldest.
const OPEN_ROWS_LIMIT = 200;
const openRows = new Set<string>();
const rowKey = (resourceId: string) => `${currentEntryKey()}:${resourceId}`;

function rememberOpenRow(resourceId: string): void {
  const key = rowKey(resourceId);
  openRows.delete(key);
  openRows.add(key);
  if (openRows.size > OPEN_ROWS_LIMIT) {
    const [oldest] = openRows;
    openRows.delete(oldest);
  }
}

// A push that keeps the path (a filter, another page) carries the open rows to
// the new entry, so a card rebuilt behind a loading state is still open.
onEntryChange({
  leave: (pathChanges) => {
    const from = `${currentEntryKey()}:`;
    if (pathChanges) return undefined;
    return () => {
      [...openRows].filter((key) => key.startsWith(from)).forEach((key) => rememberOpenRow(key.slice(from.length)));
    };
  },
  arrive: () => undefined,
});

// Run15 BUG-022: a card's tag row shows three tags; "+N more" is a real control
// that reveals the rest (and collapses them again). The card places the button
// and the pills itself, because the taxonomy variant keeps them apart.
export function useTagRow(resourceId: string, rawTags: string[] | undefined) {
  const [showAll, setShowAll] = useState(() => openRows.has(rowKey(resourceId)));
  // A card can stay mounted while the route moves under it: on another page it
  // starts collapsed, and Back/Forward shows the row as that entry had it.
  useEffect(
    () =>
      onEntryChange({
        leave: (pathChanges) => {
          if (pathChanges) setShowAll(false);
          return undefined;
        },
        // A new #fragment entry keeps the row as it is on screen.
        arrive: (newEntry) =>
          setShowAll((open) => {
            if (!newEntry) return openRows.has(rowKey(resourceId));
            if (open) rememberOpenRow(resourceId);
            return open;
          }),
      }),
    [resourceId],
  );

  const tags = uniqueTags(rawTags);
  const hiddenCount = tags.length - 3;
  const moreTagsButton = hiddenCount > 0 && (
    <button
      type="button"
      className="btn ghost resource-card__more-tags relative z-10"
      onClick={(e) => {
        e.stopPropagation();
        if (showAll) openRows.delete(rowKey(resourceId));
        else rememberOpenRow(resourceId);
        setShowAll(!showAll);
      }}
      aria-expanded={showAll}
      data-testid={`button-more-tags-${resourceId}`}
    >
      {showAll ? "Show fewer" : `+${hiddenCount} more`}
      <span className="sr-only">{showAll || hiddenCount !== 1 ? " tags" : " tag"}</span>
    </button>
  );

  return { tags, visibleTags: showAll ? tags : tags.slice(0, 3), moreTagsButton };
}
