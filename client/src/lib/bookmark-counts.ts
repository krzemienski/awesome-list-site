/**
 * How many saves the Bookmarks list can show: in all, and per collection, for
 * the current visibility (active or archived). Counted from the saves
 * themselves, which leave out resources that are no longer public, so a count
 * always matches the rows beside it. A collection's `itemCount` from the server
 * counts every membership, listed or not.
 */
export function listedSaveCounts(
  bookmarks: readonly { archivedAt?: string | Date | null; collectionIds: readonly number[] }[],
  archived: boolean,
): { all: number; in: (collectionId: number) => number } {
  const listed = bookmarks.filter((bookmark) => !!bookmark.archivedAt === archived);
  return {
    all: listed.length,
    in: (collectionId) =>
      listed.filter((bookmark) => bookmark.collectionIds.includes(collectionId)).length,
  };
}
