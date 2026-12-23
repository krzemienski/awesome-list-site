-- Bookmarks, favorites, collection entries and journey steps that still point
-- at an archived duplicate move to the approved row it duplicates. Bookmark and
-- favorite lists show approved rows only, so those saves were hidden. New
-- duplicates move their saves when an admin combines them
-- (server/repositories/resourcePublication.ts); this covers the ones combined
-- before that existed. Safe to run again: nothing is left to move.
DO $$
DECLARE pair record;
BEGIN
  FOR pair IN
    WITH RECURSIVE chain AS (
      SELECT id AS from_id, duplicate_of AS next_id, 1 AS hop
      FROM resources WHERE status = 'archived' AND duplicate_of IS NOT NULL
      UNION ALL
      SELECT c.from_id, r.duplicate_of, c.hop + 1
      FROM chain c JOIN resources r ON r.id = c.next_id
      WHERE r.status = 'archived' AND r.duplicate_of IS NOT NULL AND c.hop < 5
    )
    SELECT c.from_id, c.next_id AS kept_id
    FROM chain c JOIN resources k ON k.id = c.next_id AND k.status = 'approved'
    ORDER BY c.from_id
  LOOP
    INSERT INTO user_bookmarks AS kept (user_id, resource_id, notes, queue_status, archived_at, personal_tags, created_at)
    SELECT user_id, pair.kept_id, notes, queue_status, archived_at, personal_tags, created_at
    FROM user_bookmarks WHERE resource_id = pair.from_id
    ON CONFLICT (user_id, resource_id) DO UPDATE SET
      notes = NULLIF(concat_ws(E'\n\n', NULLIF(kept.notes, ''), NULLIF(EXCLUDED.notes, '')), ''),
      personal_tags = (
        SELECT coalesce(jsonb_agg(DISTINCT tag), '[]'::jsonb)
        FROM jsonb_array_elements(kept.personal_tags || EXCLUDED.personal_tags) AS tag
      );
    INSERT INTO bookmark_collection_items (collection_id, user_id, resource_id, position, created_at)
    SELECT collection_id, user_id, pair.kept_id, position, created_at
    FROM bookmark_collection_items WHERE resource_id = pair.from_id
    ON CONFLICT (collection_id, resource_id) DO NOTHING;
    DELETE FROM user_bookmarks WHERE resource_id = pair.from_id;
    INSERT INTO user_favorites (user_id, resource_id, created_at)
    SELECT user_id, pair.kept_id, created_at FROM user_favorites WHERE resource_id = pair.from_id
    ON CONFLICT (user_id, resource_id) DO NOTHING;
    DELETE FROM user_favorites WHERE resource_id = pair.from_id;
    UPDATE journey_steps SET resource_id = pair.kept_id WHERE resource_id = pair.from_id;
  END LOOP;
END $$;
