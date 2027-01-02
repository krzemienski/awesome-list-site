import { resources, resourceAuditLog, type InsertResource, type Resource } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { ensureMinDescription } from "../github/importHygiene";
import { invalidatePublicCache } from "../cache/publicCache";
import { resolveDuplicateTarget } from "../lib/duplicateTarget";
import { resolveCategoryPath } from "./categoryPath";

type ResourceTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The row no longer has the values the caller planned its write from. */
export class StaleResourceError extends Error {
  constructor(readonly fields: readonly string[] = []) {
    super();
  }
}

/**
 * Every field a planned write may overwrite, directly or (the taxonomy ids in
 * metadata) by deriving from it.
 */
const EXPECTED_FIELDS = ["url", "status", "title", "description", "category", "subcategory", "subSubcategory"] as const;
export type ExpectedRow = Pick<Resource, (typeof EXPECTED_FIELDS)[number]>;

/** The values an editor was opened with. Only the keys present are compared. */
export type ExpectedValues = Partial<Record<
  (typeof EXPECTED_FIELDS)[number] | "resourceFormat" | "provider" | "skillLevel",
  string | null
>>;

/**
 * Commit boundary for publication and its dependent writes. Research approvals
 * should insert their pending resource and update the discovery inside this
 * callback, then call transitionResourceInTransaction with status approved.
 * Cache invalidation happens ONLY after the enclosing transaction commits.
 * A job that saves every second or so passes background: its saves reach the
 * public pages through the 30-second catalog check (cache/catalogStamp.ts), so
 * visitors are not left rebuilding every page after every save.
 */
export async function withResourcePublication<T>(
  work: (tx: ResourceTransaction) => Promise<T>, options: { background?: boolean } = {},
): Promise<T> {
  const result = await db.transaction(work);
  if (!options.background) invalidatePublicCache('resource-mutation');
  return result;
}

/**
 * Move what members and journeys saved from an archived duplicate to the row it
 * duplicates. Bookmark and favorite lists show approved rows only, so without
 * this a save on the duplicate would vanish. When a member saved both rows, the
 * kept row's save wins and gains the duplicate's note, tags and collections.
 */
async function moveSavesToKeptResource(tx: ResourceTransaction, fromId: number, keptId: number): Promise<void> {
  await tx.execute(sql`
    INSERT INTO user_bookmarks AS kept (user_id, resource_id, notes, queue_status, archived_at, personal_tags, created_at)
    SELECT user_id, ${keptId}::int, notes, queue_status, archived_at, personal_tags, created_at
    FROM user_bookmarks WHERE resource_id = ${fromId}
    ON CONFLICT (user_id, resource_id) DO UPDATE SET
      notes = NULLIF(concat_ws(E'\\n\\n', NULLIF(kept.notes, ''), NULLIF(EXCLUDED.notes, '')), ''),
      personal_tags = (
        SELECT coalesce(jsonb_agg(DISTINCT tag), '[]'::jsonb)
        FROM jsonb_array_elements(kept.personal_tags || EXCLUDED.personal_tags) AS tag
      )`);
  await tx.execute(sql`
    INSERT INTO bookmark_collection_items (collection_id, user_id, resource_id, position, created_at)
    SELECT collection_id, user_id, ${keptId}::int, position, created_at
    FROM bookmark_collection_items WHERE resource_id = ${fromId}
    ON CONFLICT (collection_id, resource_id) DO NOTHING`);
  await tx.execute(sql`DELETE FROM user_bookmarks WHERE resource_id = ${fromId}`);
  await tx.execute(sql`
    INSERT INTO user_favorites (user_id, resource_id, created_at)
    SELECT user_id, ${keptId}::int, created_at FROM user_favorites WHERE resource_id = ${fromId}
    ON CONFLICT (user_id, resource_id) DO NOTHING`);
  await tx.execute(sql`DELETE FROM user_favorites WHERE resource_id = ${fromId}`);
  await tx.execute(sql`UPDATE journey_steps SET resource_id = ${keptId} WHERE resource_id = ${fromId}`);
}

/**
 * Shared publication/status transition, compatible with an enclosing transaction.
 * Caller MUST use withResourcePublication (or invalidate after its own commit).
 * The row lock makes moderation conflicts fail before description/audit writes.
 */
export async function transitionResourceInTransaction(
  tx: ResourceTransaction,
  id: number,
  patch: Partial<InsertResource>,
  actor?: string,
  options: {
    expectedStatus?: string; notes?: string;
    /** Write only while the row still has these, checked under the row lock. */
    expectedRow?: ExpectedRow; audit?: boolean; rejectionReason?: string;
    /** Same check for an editor: the error names the fields that moved. */
    expectedValues?: ExpectedValues;
    /** The patch's kind came from the classifier, so the audit entry is not an admin choice. */
    automaticKind?: boolean;
    /**
     * Keys merged into the stored metadata inside the UPDATE, so a writer that
     * read the row earlier cannot drop keys another writer (enrichment) set since.
     */
    mergeMetadata?: Record<string, unknown>;
  } = {},
): Promise<Resource> {
  const [before] = await tx.select().from(resources).where(eq(resources.id, id)).for('update');
  if (!before) throw new Error('Resource not found');
  const { expectedRow } = options;
  if (expectedRow && EXPECTED_FIELDS.some((field) => before[field] !== expectedRow[field])) {
    throw new StaleResourceError();
  }
  const stale = Object.entries(options.expectedValues ?? {})
    .filter(([field, value]) => before[field as keyof ExpectedValues] !== value)
    .map(([field]) => field);
  if (stale.length > 0) throw new StaleResourceError(stale);
  if (options.expectedStatus && before.status !== options.expectedStatus) {
    throw new Error(options.expectedStatus === 'pending' ? 'Resource is not pending approval' : 'Resource is not approved');
  }
  if (patch.status === 'rejected' && before.status !== 'rejected' && !options.rejectionReason?.trim()) {
    throw new Error('A rejected resource needs a reason');
  }
  const now = new Date();
  const status = patch.status ?? before.status ?? 'pending';
  const changed = status !== before.status;
  const data: Partial<typeof resources.$inferInsert> = { ...patch, updatedAt: now };
  // Checked when the path changes or the row is published, so an unrelated edit
  // or an archive never fails because of an older row's path.
  const moved = (["category", "subcategory", "subSubcategory"] as const)
    .some(level => patch[level] !== undefined && patch[level] !== before[level]);
  if (moved || (changed && status === 'approved')) {
    Object.assign(data, await resolveCategoryPath(tx, { ...before, ...patch }));
  }
  if (changed) {
    data.statusChangedAt = now;
    data.approvedAt = status === 'approved' ? now : null;
    data.approvedBy = status === 'approved' ? actor ?? null : null;
    data.contributorRejectionReason = status === 'rejected' ? options.rejectionReason ?? null : null;
    if (status !== 'archived') data.duplicateOf = null;
  }
  // Publishing applies the one minimum-description policy. Later admin edits to
  // an already-published row keep the admin's validated (10+ visible chars)
  // text as an intentional override, but blanking it re-applies the fallback
  // so a public row never ends up with an empty description.
  const blankedPublished = patch.description !== undefined && !(patch.description ?? '').trim();
  if (status === 'approved' && (changed || blankedPublished)) {
    data.description = ensureMinDescription(
      patch.description ?? before.description ?? '',
      patch.title ?? before.title,
      patch.url ?? before.url,
    );
  }
  // metadata.linkHealth belongs to link-health remediation, which writes it
  // only through mergeMetadata. A writer that replaces the whole metadata
  // object from an earlier read (enrichment, admin edits) always keeps the
  // stored value, even if its stale copy carries the key.
  if (!options.mergeMetadata && 'metadata' in patch) {
    const rest = { ...((patch.metadata ?? {}) as Record<string, unknown>) };
    delete rest.linkHealth;
    data.metadata = sql`${JSON.stringify(rest)}::jsonb || jsonb_strip_nulls(jsonb_build_object('linkHealth', ${resources.metadata} -> 'linkHealth'))`;
  }
  const [updated] = await tx.update(resources)
    .set(options.mergeMetadata
      ? { ...data, metadata: sql`coalesce(${resources.metadata}, '{}'::jsonb) || ${JSON.stringify(options.mergeMetadata)}::jsonb` }
      : data)
    .where(eq(resources.id, id))
    .returning();
  if (data.duplicateOf != null) {
    const keptId = await resolveDuplicateTarget(updated, async (rid) => {
      const [row] = await tx.select().from(resources).where(eq(resources.id, rid));
      return row;
    });
    if (keptId !== null) await moveSavesToKeptResource(tx, id, keptId);
  }
  // Status changes are always audited, even when an internal caller suppresses
  // ordinary edit audits because it owns a separate edit-approval audit.
  if (changed || options.audit !== false) {
    await tx.insert(resourceAuditLog).values({
      resourceId: id,
      originalResourceId: id,
      action: changed ? status : 'updated',
      performedBy: actor,
      changes: { ...patch, ...(moved ? { category: updated.category, subcategory: updated.subcategory, subSubcategory: updated.subSubcategory } : {}), previousStatus: before.status, newStatus: status,
        ...(options.automaticKind ? { automatic: true } : {}),
        ...(options.rejectionReason ? { reason: options.rejectionReason } : {}) },
      notes: options.notes,
    });
  }
  return updated;
}
