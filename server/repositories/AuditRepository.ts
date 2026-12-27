/**
 * ============================================================================
 * AUDIT REPOSITORY - Audit Log and Resource Edits Data Access Layer
 * ============================================================================
 *
 * This module provides the data access layer for audit logging and resource edits.
 * It encapsulates all database queries related to tracking changes and suggested edits.
 *
 * KEY OPERATIONS:
 * - logResourceAudit: Record audit log entries for resource changes
 * - getResourceAuditLog: Retrieve audit history for resources
 * - createResourceEdit: Create a suggested edit for a resource
 * - getResourceEdit: Retrieve a specific edit by ID
 * - getResourceEditsByResource: Get all edits for a specific resource
 * - getResourceEditsByUser: Get all edits submitted by a user
 * - getPendingResourceEdits: Get all pending edit suggestions
 * - approveResourceEdit: Approve and apply an edit suggestion
 * - rejectResourceEdit: Reject an edit suggestion with reason
 *
 * DESIGN NOTES:
 * - Audit logs preserve originalResourceId for deleted resources
 * - Resource edits support conflict detection via timestamp comparison
 * - Security: Only whitelisted fields can be modified via edits
 * - Uses Drizzle ORM for type-safe database operations
 * ============================================================================
 */

import {
  resourceAuditLog,
  resourceEdits,
  resources,
  userInteractions,
  users,
  EDITABLE_RESOURCE_FIELDS,
  type ResourceEdit,
  type InsertResourceEdit,
  type ResolvedResourceEdit,
} from "@shared/schema";
import { auditActionsMatching } from "@shared/auditActions";
import { resolveCategoryPath } from "./categoryPath";
import { syncResourceTags } from "./resourcePublication";
import { cleanTags } from "../ai/enrichmentFields";
import { db } from "../db";
import {
  resourceFormatSchema,
  resourceProviderSchema,
  resourceSkillLevelSchema,
} from "@shared/resourceFacets";
import { and, eq, ne, desc, asc, or, sql, inArray } from "drizzle-orm";
import { invalidatePublicCache } from "../cache/publicCache";

export type ContributorLifecycleStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "withdrawn"
  | "superseded";

type ContributorChangeValue =
  | string
  | number
  | boolean
  | null
  | Array<string | number | boolean | null>;

export interface ContributorChange {
  field: string;
  old: ContributorChangeValue;
  new: ContributorChangeValue;
}

export interface ContributorItem {
  id: number;
  kind: "resource" | "edit";
  status: ContributorLifecycleStatus;
  title: string;
  submittedAt: Date;
  changedAt: Date;
  canWithdraw: boolean;
  rejectionReason: string | null;
  publicResource: { id: number; title: string; path: string } | null;
  submission?: {
    url: string;
    description: string;
    category: string;
    subcategory: string | null;
    subSubcategory: string | null;
    tags: string[];
  };
  changes?: ContributorChange[];
}

export interface ContributorImpact {
  acceptedContributions: number;
  publicResources: number;
  recordedViews: number;
}

/**
 * Repository class for audit log and resource edit operations
 */
export class AuditRepository {
  /**
   * Log an audit entry for a resource action
   * @param resourceId - Resource ID (null for system-wide actions)
   * @param action - Action performed (e.g., 'created', 'updated', 'deleted', 'approved')
   * @param performedBy - User ID who performed the action (optional)
   * @param changes - Object containing the changes made (optional)
   * @param notes - Additional notes about the action (optional)
   */
  async logResourceAudit(
    resourceId: number | null,
    action: string,
    performedBy?: string,
    changes?: any,
    notes?: string
  ): Promise<void> {
    await db.insert(resourceAuditLog).values({
      resourceId,
      originalResourceId: resourceId, // Preserve original ID even if resource is deleted later
      action,
      performedBy,
      changes,
      notes
    });
  }

  /** Record registration once per application user, even after a lost commit acknowledgement. */
  async logRegisterOnce(userId: string, notes: string): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtextextended(${`auth.register:${userId}`}, 0))`,
      );
      // A separate READ COMMITTED query sees the previous lock holder's committed row.
      const [existing] = await tx
        .select({ id: resourceAuditLog.id })
        .from(resourceAuditLog)
        .where(and(
          eq(resourceAuditLog.action, "auth.register"),
          eq(resourceAuditLog.performedBy, userId),
        ))
        .limit(1);
      if (existing) return;

      await tx.insert(resourceAuditLog).values({
        resourceId: null,
        originalResourceId: null,
        action: "auth.register",
        performedBy: userId,
        changes: { method: "clerk" },
        notes,
      });
    }, { isolationLevel: "read committed" });
  }

  /**
   * Insert one `auth.login` row for a sign-in unless the database already has
   * it. Check and insert are a single statement, so two requests in one
   * process cannot both pass, and a second server instance sees the first
   * instance's row. With a Clerk session id the row is unique per
   * (user, session); without one the user gets one row per `windowMs`.
   * @returns true when a row was written
   */
  async logSignInOnce(userId: string, sessionId: string | undefined, notes: string, windowMs: number): Promise<boolean> {
    const changes = JSON.stringify(sessionId ? { method: "clerk", sessionId } : { method: "clerk" });
    const alreadyRecorded = sessionId
      ? sql`changes->>'sessionId' = ${sessionId}`
      : sql`created_at > now() - ${`${windowMs} milliseconds`}::interval`;
    const result = await db.execute(sql`
      INSERT INTO resource_audit_log (action, performed_by, changes, notes)
      SELECT 'auth.login', ${userId}, ${changes}::jsonb, ${notes}
      WHERE NOT EXISTS (
        SELECT 1 FROM resource_audit_log
        WHERE action = 'auth.login' AND performed_by = ${userId} AND ${alreadyRecorded}
      )
      RETURNING id`);
    return result.rows.length > 0;
  }

  /**
   * Get audit log entries for a resource
   * @param resourceId - Resource ID to get logs for (null for all logs)
   * @param limit - Maximum number of entries to return (default: 50)
   * @returns Array of audit log entries, ordered by most recent first
   */
  // Run16 BUG-041: real offset-based pagination (the endpoint used to ignore
  // offset entirely and report total = page size). Run16 BUG-084: LEFT JOIN
  // users so the admin UI can show WHO acted (email) instead of a raw UUID.
  //
  // Matching on resourceId uses both originalResourceId and resourceId:
  // - New logs (have originalResourceId set)
  // - Old logs from before migration (only have resourceId set)
  // Note: Logs for deleted resources created before migration are lost (both fields NULL)
  private auditLogWhere(resourceId: number | null, actions?: string[], search?: string) {
    const byResource = resourceId === null ? undefined : or(
      eq(resourceAuditLog.originalResourceId, resourceId),
      eq(resourceAuditLog.resourceId, resourceId)
    );
    const byAction = actions && actions.length > 0 ? inArray(resourceAuditLog.action, actions) : undefined;
    const like = search ? `%${search.replace(/[\\%_]/g, "\\$&")}%` : undefined;
    const labelled = search ? auditActionsMatching(search) : [];
    // Match what the screen shows: the action's name, the item, the note and the person.
    const bySearch = like
      ? or(
          sql`replace(replace(${resourceAuditLog.action}, '_', ' '), '.', ' ') ILIKE ${like}`,
          labelled.length > 0 ? inArray(resourceAuditLog.action, labelled) : undefined,
          sql`${resourceAuditLog.notes} ILIKE ${like}`,
          sql`${resourceAuditLog.changes}->>'title' ILIKE ${like}`,
          sql`${resourceAuditLog.changes}->'resource'->>'title' ILIKE ${like}`,
          sql`${resourceAuditLog.changes}->'target'->>'label' ILIKE ${like}`,
          sql`${resourceAuditLog.originalResourceId} IN (SELECT ${resources.id} FROM ${resources} WHERE ${resources.title} ILIKE ${like})`,
          sql`${resourceAuditLog.performedBy} IN (SELECT ${users.id} FROM ${users} WHERE ${users.email} ILIKE ${like} OR concat_ws(' ', ${users.firstName}, ${users.lastName}) ILIKE ${like})`,
        )
      : undefined;
    return and(byResource, byAction, bySearch);
  }

  async getResourceAuditLog(resourceId: number | null, limit = 50, offset = 0, actions?: string[], search?: string): Promise<any[]> {
    const whereClause = this.auditLogWhere(resourceId, actions, search);
    let query = db
      .select({
        id: resourceAuditLog.id,
        resourceId: resourceAuditLog.resourceId,
        originalResourceId: resourceAuditLog.originalResourceId,
        action: resourceAuditLog.action,
        performedBy: resourceAuditLog.performedBy,
        performedByEmail: users.email,
        resourceTitle: resources.title,
        changes: resourceAuditLog.changes,
        notes: resourceAuditLog.notes,
        createdAt: resourceAuditLog.createdAt,
      })
      .from(resourceAuditLog)
      .leftJoin(users, eq(resourceAuditLog.performedBy, users.id))
      .leftJoin(resources, eq(resources.id, sql`coalesce(${resourceAuditLog.originalResourceId}, ${resourceAuditLog.resourceId})`));

    if (whereClause) {
      query = query.where(whereClause) as any;
    }

    return await query
      // createdAt is not unique (bulk actions write several rows in one
      // millisecond), so id breaks ties to keep LIMIT/OFFSET pages stable.
      .orderBy(desc(resourceAuditLog.createdAt), desc(resourceAuditLog.id))
      .limit(limit)
      .offset(offset);
  }

  /**
   * Count audit log entries (same matching semantics as getResourceAuditLog)
   * so the admin UI can paginate against the REAL total, not the page size.
   */
  async countAuditLogs(resourceId: number | null, actions?: string[], search?: string): Promise<number> {
    const whereClause = this.auditLogWhere(resourceId, actions, search);
    let query = db
      .select({ count: sql<number>`count(*)::int` })
      .from(resourceAuditLog);
    if (whereClause) {
      query = query.where(whereClause) as any;
    }
    const [row] = await query;
    return row?.count ?? 0;
  }

  /**
   * Create a new resource edit suggestion
   * @param data - Resource edit data including resourceId, submittedBy, and proposed changes
   * @returns The created resource edit object
   */
  async createResourceEdit(data: InsertResourceEdit): Promise<ResourceEdit> {
    const [edit] = await db.insert(resourceEdits).values([data as any]).returning();

    await this.logResourceAudit(
      data.resourceId,
      'edit_suggested',
      data.submittedBy,
      { proposedChanges: data.proposedChanges },
      'User submitted edit suggestion'
    );

    return edit;
  }

  /**
   * Run19 BUG-015: attach AI analysis to an edit after the fact. The suggest
   * endpoint responds immediately and runs Claude analysis in the background,
   * so the admin Edits queue's "AI Analysis" column actually populates.
   */
  async updateResourceEditAnalysis(
    editId: number,
    claudeMetadata: NonNullable<ResourceEdit['claudeMetadata']>,
  ): Promise<void> {
    await db
      .update(resourceEdits)
      .set({ claudeMetadata, claudeAnalyzedAt: new Date() })
      .where(eq(resourceEdits.id, editId));
  }

  /**
   * Get a specific resource edit by ID
   * @param id - Resource edit ID
   * @returns ResourceEdit object or undefined if not found
   */
  async getResourceEdit(id: number): Promise<ResourceEdit | undefined> {
    const [edit] = await db.select().from(resourceEdits).where(eq(resourceEdits.id, id));
    return edit;
  }

  /**
   * Get all edits for a specific resource
   * @param resourceId - Resource ID to get edits for
   * @returns Array of resource edits, ordered by most recent first
   */
  async getResourceEditsByResource(resourceId: number): Promise<ResourceEdit[]> {
    return await db
      .select()
      .from(resourceEdits)
      .where(eq(resourceEdits.resourceId, resourceId))
      .orderBy(desc(resourceEdits.createdAt));
  }

  /**
   * Get all edits submitted by a specific user
   * @param userId - User ID who submitted the edits
   * @returns Array of resource edits, ordered by most recent first
   */
  async getResourceEditsByUser(userId: string): Promise<ResourceEdit[]> {
    return await db
      .select()
      .from(resourceEdits)
      .where(eq(resourceEdits.submittedBy, userId))
      .orderBy(desc(resourceEdits.createdAt));
  }

  /**
   * Build the contributor dashboard from ownership-scoped selects only.
   *
   * This is deliberately a safe serializer rather than `select *`: moderator
   * identity, audit notes, Claude metadata, proposedData, and contributor
   * identity never enter the response shape.
   */
  async getContributorDashboardData(userId: string): Promise<{
    items: ContributorItem[];
    impact: ContributorImpact;
  }> {
    const [resourceRows, editRows, impactResult] = await Promise.all([
      db
        .select({
          id: resources.id,
          title: resources.title,
          url: resources.url,
          description: resources.description,
          category: resources.category,
          subcategory: resources.subcategory,
          subSubcategory: resources.subSubcategory,
          metadata: resources.metadata,
          status: resources.status,
          contributorRejectionReason: resources.contributorRejectionReason,
          createdAt: resources.createdAt,
          updatedAt: resources.updatedAt,
          approvedAt: resources.approvedAt,
          statusChangedAt: resources.statusChangedAt,
        })
        .from(resources)
        .where(eq(resources.submittedBy, userId)),
      db
        .select({
          id: resourceEdits.id,
          resourceId: resourceEdits.resourceId,
          status: resourceEdits.status,
          proposedChanges: resourceEdits.proposedChanges,
          rejectionReason: resourceEdits.rejectionReason,
          originalResourceUpdatedAt: resourceEdits.originalResourceUpdatedAt,
          createdAt: resourceEdits.createdAt,
          updatedAt: resourceEdits.updatedAt,
          handledAt: resourceEdits.handledAt,
          withdrawnAt: resourceEdits.withdrawnAt,
          resourceTitle: resources.title,
          currentResourceStatus: resources.status,
          currentResourceUpdatedAt: resources.updatedAt,
        })
        .from(resourceEdits)
        .innerJoin(resources, eq(resourceEdits.resourceId, resources.id))
        .where(eq(resourceEdits.submittedBy, userId)),
      db.execute(sql`
        WITH impacted_resources AS (
          SELECT ${resources.id} AS id
          FROM ${resources}
          WHERE ${resources.submittedBy} = ${userId}
            AND ${resources.status} = 'approved'
          UNION
          SELECT current_resource.id
          FROM ${resourceEdits} contribution_edit
          INNER JOIN ${resources} current_resource
            ON current_resource.id = contribution_edit.resource_id
          WHERE contribution_edit.submitted_by = ${userId}
            AND contribution_edit.status = 'approved'
            AND current_resource.status = 'approved'
        )
        SELECT
          (
            (SELECT count(*) FROM ${resources}
             WHERE ${resources.submittedBy} = ${userId}
               AND ${resources.status} = 'approved')
            +
            (SELECT count(*) FROM ${resourceEdits}
             WHERE ${resourceEdits.submittedBy} = ${userId}
               AND ${resourceEdits.status} = 'approved')
          )::int AS accepted_contributions,
          (SELECT count(*) FROM impacted_resources)::int AS public_resources,
          (
             SELECT count(DISTINCT interaction.user_id)
            FROM ${userInteractions} interaction
            INNER JOIN impacted_resources impacted
              ON impacted.id = interaction.resource_id
            WHERE interaction.interaction_type = 'view'
          )::int AS recorded_views
      `),
    ]);

    const contributorStatuses = new Set<ContributorLifecycleStatus>([
      "pending",
      "approved",
      "rejected",
      "withdrawn",
      "superseded",
    ]);
    const asLifecycleStatus = (
      status: string | null,
    ): ContributorLifecycleStatus =>
      contributorStatuses.has(status as ContributorLifecycleStatus)
        ? (status as ContributorLifecycleStatus)
        : "superseded";
    const asDate = (value: Date | null | undefined, fallback: Date): Date =>
      value instanceof Date ? value : fallback;
    const safeReason = (value: string | null | undefined): string | null => {
      const trimmed = value?.trim();
      return trimmed ? trimmed.slice(0, 1000) : null;
    };
    const safeValue = (value: unknown): ContributorChangeValue => {
      if (
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
      ) {
        return typeof value === "string" ? value.slice(0, 2048) : value;
      }
      if (Array.isArray(value)) {
        return value
          .filter(
            (entry): entry is string | number | boolean | null =>
              entry === null ||
              typeof entry === "string" ||
              typeof entry === "number" ||
              typeof entry === "boolean",
          )
          .slice(0, 20)
          .map((entry) =>
            typeof entry === "string" ? entry.slice(0, 2048) : entry,
          );
      }
      return String(value ?? "").slice(0, 2048);
    };

    const resourceItems: ContributorItem[] = resourceRows.map((resource) => {
      const status = asLifecycleStatus(resource.status);
      const submittedAt = asDate(resource.createdAt, new Date(0));
      const changedAt =
        status === "approved"
          ? asDate(resource.approvedAt, asDate(resource.updatedAt, submittedAt))
          : status === "pending"
            ? submittedAt
            : asDate(
                resource.statusChangedAt,
                asDate(resource.updatedAt, submittedAt),
              );
      const metadata = resource.metadata as Record<string, unknown> | null;
      const tags = Array.isArray(metadata?.tags)
        ? metadata.tags
            .filter((tag): tag is string => typeof tag === "string")
            .slice(0, 20)
        : [];

      return {
        id: resource.id,
        kind: "resource",
        status,
        title: resource.title,
        submittedAt,
        changedAt,
        canWithdraw: status === "pending",
        rejectionReason:
          status === "rejected"
            ? safeReason(resource.contributorRejectionReason)
            : null,
        publicResource:
          status === "approved"
            ? {
                id: resource.id,
                title: resource.title,
                path: `/resource/${resource.id}`,
              }
            : null,
        submission: {
          url: resource.url,
          description: resource.description,
          category: resource.category,
          subcategory: resource.subcategory,
          subSubcategory: resource.subSubcategory,
          tags,
        },
      };
    });

    const editItems: ContributorItem[] = editRows.map((edit) => {
      const submittedAt = edit.createdAt;
      const resourceChangedAfterSubmission =
        !!edit.currentResourceUpdatedAt &&
        edit.currentResourceUpdatedAt.getTime() >
          edit.originalResourceUpdatedAt.getTime();
      const storedStatus = asLifecycleStatus(edit.status);
      const status: ContributorLifecycleStatus =
        storedStatus === "pending" && resourceChangedAfterSubmission
          ? "superseded"
          : storedStatus;
      const changedAt =
        status === "pending"
          ? submittedAt
          : status === "withdrawn"
            ? asDate(edit.withdrawnAt, edit.updatedAt)
            : status === "superseded"
              ? asDate(edit.currentResourceUpdatedAt, edit.updatedAt)
              : asDate(edit.handledAt, edit.updatedAt);
      const changes: ContributorChange[] = [];
      const proposedChanges = edit.proposedChanges as Record<
        string,
        { old?: unknown; new?: unknown }
      >;
      for (const field of EDITABLE_RESOURCE_FIELDS) {
        const change = proposedChanges?.[field];
        if (!change || typeof change !== "object") continue;
        if (!("old" in change) && !("new" in change)) continue;
        changes.push({
          field,
          old: safeValue(change.old),
          new: safeValue(change.new),
        });
      }

      return {
        id: edit.id,
        kind: "edit",
        status,
        title: edit.resourceTitle,
        submittedAt,
        changedAt,
        canWithdraw: status === "pending",
        rejectionReason:
          status === "rejected" ? safeReason(edit.rejectionReason) : null,
        publicResource:
          status === "approved" && edit.currentResourceStatus === "approved"
            ? {
                id: edit.resourceId,
                title: edit.resourceTitle,
                path: `/resource/${edit.resourceId}`,
              }
            : null,
        changes,
      };
    });

    const impactRow = impactResult.rows[0] as
      | {
          accepted_contributions: number | string;
          public_resources: number | string;
          recorded_views: number | string;
        }
      | undefined;

    return {
      items: [...resourceItems, ...editItems],
      impact: {
        acceptedContributions: Number(
          impactRow?.accepted_contributions ?? 0,
        ),
        publicResources: Number(impactRow?.public_resources ?? 0),
        recordedViews: Number(impactRow?.recorded_views ?? 0),
      },
    };
  }

  /**
   * Atomically withdraw a contributor's own still-pending edit suggestion.
   */
  async withdrawPendingResourceEdit(
    editId: number,
    userId: string,
  ): Promise<ResourceEdit | undefined> {
    return db.transaction(async (tx) => {
      const [withdrawn] = await tx
        .update(resourceEdits)
        .set({
          status: "withdrawn",
          withdrawnAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(resourceEdits.id, editId),
            eq(resourceEdits.submittedBy, userId),
            eq(resourceEdits.status, "pending"),
            sql`EXISTS (
              SELECT 1
              FROM ${resources} current_resource
              WHERE current_resource.id = ${resourceEdits.resourceId}
                -- The snapshot was written from a JS Date (millisecond
                -- precision) while updated_at keeps microseconds, so compare
                -- at the snapshot's precision like the JS supersede checks do.
                AND date_trunc('milliseconds', current_resource.updated_at)
                  <= ${resourceEdits.originalResourceUpdatedAt}
            )`,
          ),
        )
        .returning();

      if (!withdrawn) return undefined;

      await tx.insert(resourceAuditLog).values({
        resourceId: withdrawn.resourceId,
        originalResourceId: withdrawn.resourceId,
        action: "edit_withdrawn",
        performedBy: userId,
        changes: {
          editId,
          previousStatus: "pending",
          newStatus: "withdrawn",
        },
        notes: "Contributor withdrew pending edit suggestion",
      });

      return withdrawn;
    });
  }

  /**
   * Get all pending resource edit suggestions
   * @returns Array of pending resource edits, ordered by oldest first, each
   *   with the submitter's email so the queue can name the editor (C3-V5A-03)
   */
  async getPendingResourceEdits(): Promise<(ResourceEdit & { submittedByEmail: string | null })[]> {
    const rows = await db
      .select({ edit: resourceEdits, submittedByEmail: users.email })
      .from(resourceEdits)
      .leftJoin(users, eq(resourceEdits.submittedBy, users.id))
      .where(eq(resourceEdits.status, 'pending'))
      .orderBy(asc(resourceEdits.createdAt));

    return rows.map((row) => ({
      ...row.edit,
      submittedByEmail: row.submittedByEmail ?? null,
    }));
  }

  /**
   * Get the most recently resolved (approved, rejected, withdrawn or
   * superseded) edit suggestions, newest first, for the admin edit history.
   * @param limit - Maximum rows to return
   */
  async getRecentResolvedResourceEdits(limit: number): Promise<ResolvedResourceEdit<Date>[]> {
    const rows = await db
      .select({
        id: resourceEdits.id,
        resourceId: resourceEdits.resourceId,
        status: resourceEdits.status,
        proposedChanges: resourceEdits.proposedChanges,
        rejectionReason: resourceEdits.rejectionReason,
        createdAt: resourceEdits.createdAt,
        resolvedAt: resourceEdits.updatedAt,
        submittedByEmail: users.email,
        resourceTitle: resources.title,
      })
      .from(resourceEdits)
      .leftJoin(users, eq(resourceEdits.submittedBy, users.id))
      .leftJoin(resources, eq(resourceEdits.resourceId, resources.id))
      .where(ne(resourceEdits.status, 'pending'))
      .orderBy(desc(resourceEdits.updatedAt), desc(resourceEdits.id))
      .limit(limit);

    // The WHERE already drops pending rows; the check narrows `status` for the type.
    return rows.flatMap(({ status, proposedChanges, submittedByEmail, resourceTitle, ...edit }) =>
      status === 'pending' ? [] : [{
        ...edit,
        status,
        fields: Object.keys(proposedChanges ?? {}),
        submittedByEmail: submittedByEmail ?? null,
        resourceTitle: resourceTitle ?? null,
      }]);
  }

  /**
   * Approve a resource edit and apply the changes
   * @param editId - Resource edit ID to approve
   * @param adminId - Admin user ID approving the edit
   * @param reason - Optional moderator note, recorded on the audit row
   * @throws Error if edit not found, already processed, resource not found, or merge conflict detected
   */
  async approveResourceEdit(editId: number, adminId: string, reason?: string): Promise<void> {
    const outcome = await db.transaction(async (tx) => {
      // Lock the contribution before inspecting it. A contributor withdrawal
      // racing this moderation action will either commit first (and be seen
      // here) or wait until this transaction commits and then lose its
      // status='pending' predicate. Neither path can overwrite the other.
      const [edit] = await tx
        .select()
        .from(resourceEdits)
        .where(eq(resourceEdits.id, editId))
        .for('update');
      if (!edit || edit.status !== 'pending') {
        return { kind: 'not_pending' as const };
      }

      // Lock the resource too, so no content write can land between the
      // version check and applying this proposal.
      const [currentResource] = await tx
        .select()
        .from(resources)
        .where(eq(resources.id, edit.resourceId))
        .for('update');
      if (!currentResource) {
        return { kind: 'missing_resource' as const };
      }

      const editTimestamp = edit.originalResourceUpdatedAt.getTime();
      const currentTimestamp = (currentResource.updatedAt ?? new Date()).getTime();
      const now = new Date();
      if (editTimestamp < currentTimestamp) {
        await tx
          .update(resourceEdits)
          .set({
            status: 'superseded',
            handledBy: adminId,
            handledAt: now,
            updatedAt: now,
          })
          .where(and(eq(resourceEdits.id, editId), eq(resourceEdits.status, 'pending')));
        await tx.insert(resourceAuditLog).values({
          resourceId: edit.resourceId,
          originalResourceId: edit.resourceId,
          action: 'edit_superseded',
          performedBy: adminId,
          changes: { editId },
          notes: `Edit #${editId} superseded by a newer resource version`,
        });
        return { kind: 'superseded' as const };
      }

      // Older submissions could contain independently forged diff/value maps.
      // Refuse them rather than applying values the moderator never reviewed.
      const values = edit.proposedData as Record<string, unknown> | null;
      const changes = edit.proposedChanges as Record<string, { old: unknown; new: unknown }> | null;
      if (!values || !changes || Array.isArray(values) || Array.isArray(changes) ||
          Object.keys(values).length === 0 ||
          Object.keys(values).some(field =>
            !(EDITABLE_RESOURCE_FIELDS as readonly string[]).includes(field) ||
            !changes[field] || JSON.stringify(changes[field].new) !== JSON.stringify(values[field])) ||
          Object.keys(changes).some(field => !(field in values))) {
        throw new Error('Conflict detected: This legacy suggestion has inconsistent review data. Please resubmit it.');
      }
      // Values must also be applicable verbatim: anything approval would have
      // to coerce, re-split or truncate would differ from what was reviewed.
      const facetSchemas: Record<string, { safeParse: (v: unknown) => { success: boolean } }> = {
        resourceFormat: resourceFormatSchema,
        provider: resourceProviderSchema,
        skillLevel: resourceSkillLevelSchema,
      };
      const unapplicable = Object.entries(values).some(([field, value]) => {
        if (field === 'tags') {
          return !Array.isArray(value) || value.length > 20 || value.some(tag => typeof tag !== 'string' || tag.trim() === '');
        }
        if (facetSchemas[field]) return !facetSchemas[field].safeParse(value).success;
        if (field === 'subcategory' || field === 'subSubcategory') {
          return value !== null && (typeof value !== 'string' || value.includes('›'));
        }
        return typeof value !== 'string' || (field === 'category' && (value.includes('›') || value.trim() === ''));
      });
      if (unapplicable) {
        throw new Error('Conflict detected: This legacy suggestion contains values that cannot be applied exactly as reviewed. Please resubmit it.');
      }
      if (typeof values.url === 'string' && values.url !== currentResource.url) {
        const [conflict] = await tx.select({ id: resources.id, title: resources.title })
          .from(resources).where(eq(resources.url, values.url)).limit(1);
        if (conflict) {
          throw Object.assign(new Error('That URL already belongs to another resource'), {
            code: 'EDIT_URL_CONFLICT', conflictingResourceId: conflict.id, title: conflict.title,
          });
        }
      }

      // SAFE MERGE: apply exactly the reviewed values (validated above) for
      // whitelisted fields only — no re-normalization, truncation or path split.
      const updates: Record<string, any> = {};
      for (const field of EDITABLE_RESOURCE_FIELDS) {
        if (!(field in values)) continue;
        if (field === 'tags') {
          updates.metadata = {
            ...((currentResource.metadata as Record<string, any> | null) ?? {}),
            tags: values.tags,
          };
        } else {
          // Submission canonicalizes text before building the reviewed diff.
          // Decoding again here could apply a different value than that diff.
          updates[field] = values[field];
        }
      }

      if (['category', 'subcategory', 'subSubcategory'].some(level => level in values)) {
        Object.assign(updates, await resolveCategoryPath(tx, { ...currentResource, ...updates }));
      }

      await tx
        .update(resources)
        .set({ ...updates, updatedAt: now })
        .where(eq(resources.id, edit.resourceId));
      if ('tags' in values) await syncResourceTags(tx, edit.resourceId, cleanTags(values.tags as string[]));
      await tx
        .update(resourceEdits)
        .set({
          status: 'approved',
          handledBy: adminId,
          handledAt: now,
          updatedAt: now,
        })
        .where(and(eq(resourceEdits.id, editId), eq(resourceEdits.status, 'pending')));
      await tx.insert(resourceAuditLog).values({
        resourceId: edit.resourceId,
        originalResourceId: edit.resourceId,
        action: 'edit_approved',
        performedBy: adminId,
        changes: { changes: edit.proposedChanges, ...(reason ? { reason } : {}) },
        notes: reason ? `Edit #${editId} approved and merged: ${reason}` : `Edit #${editId} approved and merged`,
      });
      return { kind: 'approved' as const };
    });

    if (outcome.kind === 'superseded') {
      throw new Error('Merge conflict detected: Resource was modified after this edit was submitted. Please review and resubmit.');
    }
    if (outcome.kind === 'missing_resource') {
      throw new Error('Resource not found');
    }
    if (outcome.kind === 'not_pending') {
      throw new Error('Edit not found or already processed');
    }
    invalidatePublicCache('resource-mutation');
  }

  /**
   * Reject a resource edit suggestion
   * @param editId - Resource edit ID to reject
   * @param adminId - Admin user ID rejecting the edit
   * @param reason - Reason for rejection (minimum 10 characters)
   * @throws Error if edit not found, not pending, or reason too short
   */
  async rejectResourceEdit(editId: number, adminId: string, reason: string): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new Error('Rejection reason must be at least 10 characters');
    }

    const rejected = await db.transaction(async (tx) => {
      const now = new Date();
      const contributorReason = reason.trim();
      const [updated] = await tx
        .update(resourceEdits)
        .set({
          status: 'rejected',
          handledBy: adminId,
          handledAt: now,
          rejectionReason: contributorReason,
          updatedAt: now,
        })
        .where(
          and(
            eq(resourceEdits.id, editId),
            eq(resourceEdits.status, 'pending'),
          ),
        )
        .returning();
      if (!updated) return undefined;

      await tx.insert(resourceAuditLog).values({
        resourceId: updated.resourceId,
        originalResourceId: updated.resourceId,
        action: 'edit_rejected',
        performedBy: adminId,
        changes: { reason: contributorReason },
        notes: `Edit #${editId} rejected: ${contributorReason}`,
      });
      return updated;
    });
    if (!rejected) throw new Error('Edit is not pending');
  }
}
