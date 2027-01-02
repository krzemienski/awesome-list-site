/**
 * ----------------------------------------------------------------------------
 * DOMAIN ROUTER: admin-content
 * ----------------------------------------------------------------------------
 *
 * Task #303 (safer modular API architecture). This module is a verbatim
 * extraction of the admin "content" surface from server/routes.ts — the
 * routes originally registered in source order across the block that begins
 * at the `// --- Admin Routes ---` marker and ends just before the
 * `// --- GitHub Sync Routes ---` marker.
 *
 * Endpoints registered here (order preserved exactly as in routes.ts):
 *   - GET    /api/admin/stats
 *   - GET    /api/admin/users
 *   - GET    /api/admin/users/export
 *   - PATCH  /api/admin/users/:id/name
 *   - PUT    /api/admin/users/:id/role
 *   - DELETE /api/admin/users/:id
 *   - POST   /api/admin/users/:id/link-clerk
 *   - GET    /api/admin/audit-logs
 *   - GET    /api/admin/pending-resources
 *   - POST   /api/admin/resources/:id(\d+)/approve
 *   - POST   /api/admin/resources/:id(\d+)/reject
 *   - POST   /api/admin/resources/:id(\d+)/unapprove
 *   - PUT    /api/admin/resources/:id
 *   - DELETE /api/admin/resources/:id
 *   - POST   /api/admin/resources/bulk/approve
 *   - POST   /api/admin/resources/bulk/reject
 *   - POST   /api/admin/resources/bulk/delete
 *   - GET    /api/admin/resources
 *   - POST   /api/admin/resources
 *   - GET    /api/admin/resource-edits
 *   - GET    /api/admin/resource-edits/recent
 *   - POST   /api/admin/resource-edits/:id/approve
 *   - POST   /api/admin/resource-edits/:id/reject
 *   - POST   /api/claude/analyze
 *   - GET    /api/admin/categories
 *   - POST   /api/admin/categories
 *   - PATCH  /api/admin/categories/:id
 *   - DELETE /api/admin/categories/:id
 *   - GET    /api/admin/subcategories
 *   - POST   /api/admin/subcategories
 *   - PATCH  /api/admin/subcategories/:id
 *   - DELETE /api/admin/subcategories/:id
 *   - GET    /api/admin/sub-subcategories
 *   - POST   /api/admin/sub-subcategories
 *   - PATCH  /api/admin/sub-subcategories/:id
 *   - DELETE /api/admin/sub-subcategories/:id
 *
 * Middleware, statuses, headers and per-route comments are copied byte-for-byte
 * from routes.ts. Every symbol the handlers close over is supplied through the
 * explicit `AdminContentContext` so this module never depends on module-scoped
 * state inside routes.ts.
 */
import type { Express, Request, Response } from "express";
import type { RequestHandler } from "express";
import { z } from "zod";
import { adminResourceWriteSchema } from "@shared/schema";
import { PgRateLimitStore } from "../../middleware/pgRateLimitStore";
import { resourceKindSchema } from "@shared/resourceKinds";
import { classifyKindForStorage } from "../../lib/resourceKinds";
import { resolveDuplicateTarget, duplicateUrlResponse } from "../../lib/duplicateTarget";
import {
  httpsUrlSchema,
  resourceTitleSchema,
  optionalResourceDescriptionSchema,
  editableResourceMetadataSchema,
  DISPLAY_NAME_MAX,
  stripInvisible,
  parseIntInRange,
} from "@shared/validation";
import { sanitizeUser, parseBoundedInt, PG_INT_MAX, validateBody } from "../../validation/inputs";
import { decodeResourceTextFields } from "../../github/importHygiene";
import { sendCategoryPathError } from "../../repositories/categoryPath";
import { countResourcesByName } from "../../repositories/resourceNameCounts";
import { StaleResourceError } from "../../repositories/resourcePublication";
import { takeExpectedResource, staleEditorMessage } from "../../validation/expectedResource";
import { staleEditFields } from "../../repositories/resourceEditStaleness";
import { isDatabaseUnavailableError } from "../../db/errors";
import { runInTransaction } from "../../db";
import { isUniqueViolation } from "../../errors/pgErrors";
import { claudeService, AiUnavailableError } from "../../ai/claudeService";
import { send429 } from "../../middleware/rateLimit";
import { ConflictError } from "../../middleware/errors";
import { buildValidationEnvelope } from "../../contracts/envelope";
import { REJECTION_REASON_MESSAGE, resourceRejectionSchema } from "../../validation/rejection";
import { deleteClerkIdentity } from "../../lib/clerkAccountDeletion";
import { linkClerkUserToRow } from "../../lib/clerkAccountLink";
import { withRelatedGroups } from "../../lib/submissionGroups";
import type {
  UserRepository,
  ResourceRepository,
  CategoryRepository,
  AuditRepository,
  AdminRepository,
} from "../../repositories";
import { asyncHandler } from "../../middleware/asyncHandler";
import { createLogger } from "../../lib/logger";

const logger = createLogger("admin");

// Every value resources.status can hold (shared/schema.ts resources.status).
const ADMIN_RESOURCE_STATUSES = ['approved', 'pending', 'rejected', 'withdrawn', 'archived'];

const RECENT_RESOLVED_EDITS_LIMIT = 10;

const bulkResourceIdsSchema = z.object({
  ids: z.array(z.number().int().positive().max(PG_INT_MAX)).min(1).max(1000)
    .refine(ids => new Set(ids).size === ids.length, 'Resource IDs must be unique'),
});

/** Honest bulk summary: names the failures instead of a bare success count. */
function bulkOutcomeMessage(verb: string, succeeded: number, failures: { id: number; reason: string }[]): string {
  if (failures.length === 0) return `${verb[0].toUpperCase()}${verb.slice(1)} ${succeeded} resource(s)`;
  const first = `#${failures[0].id}: ${failures[0].reason}`;
  return succeeded === 0
    ? `No resources were ${verb}; ${failures.length} failed (${first})`
    : `${verb[0].toUpperCase()}${verb.slice(1)} ${succeeded} resource(s); ${failures.length} failed (${first})`;
}
function taxonomyConflict(error: unknown): boolean {
  if (error instanceof ConflictError) return true;
  if (!(error instanceof Object)) return false;
  const cause = error as { code?: string; cause?: unknown };
  return cause.code === '23505' || (cause.cause !== error && taxonomyConflict(cause.cause));
}

function sendTaxonomyConflict(res: Response, error: unknown): boolean {
  if (!taxonomyConflict(error)) return false;
  const message = error instanceof ConflictError ? error.message : 'Taxonomy name or slug already exists; choose a unique value in the destination parent';
  res.status(409).json({ message, fieldErrors: { name: message, slug: message } });
  return true;
}

/**
 * Explicit dependency context for the admin-content routes. Everything the
 * handlers need — repositories, auth/limiter middleware, and the shared
 * operational-failure helper — is passed in so this module is decoupled from
 * routes.ts internals.
 */
/** Audit note naming what changed on a category, including the old and new name. */
function describeTaxonomyChange(kind: string, before: { name: string; slug: string }, after: { name: string; slug: string }): string {
  const parts = [
    before.name !== after.name && `renamed to “${after.name}”`,
    before.slug !== after.slug && `address changed from ${before.slug} to ${after.slug}`,
    ('categoryId' in before && 'categoryId' in after && before.categoryId !== after.categoryId)
      || ('subcategoryId' in before && 'subcategoryId' in after && before.subcategoryId !== after.subcategoryId)
      ? 'moved to another parent' : false,
  ].filter(Boolean);
  return `Updated ${kind} “${before.name}”: ${parts.length > 0 ? parts.join('; ') : 'saved with no change'}`;
}

export interface AdminContentContext {
  isAuthenticated: RequestHandler;
  isAdmin: RequestHandler;
  aiLimiter: RequestHandler;
  userRepo: UserRepository;
  resourceRepo: ResourceRepository;
  categoryRepo: CategoryRepository;
  auditRepo: AuditRepository;
  adminRepo: AdminRepository;
  sendOperationalFailure: (
    res: Response,
    error: unknown,
    fallbackMessage: string,
  ) => void;
}

export function registerAdminContentRoutes(
  app: Express,
  ctx: AdminContentContext,
): void {
  const {
    isAuthenticated,
    isAdmin,
    aiLimiter,
    userRepo,
    resourceRepo,
    categoryRepo,
    auditRepo,
    adminRepo,
    sendOperationalFailure,
  } = ctx;

  // --- Admin Routes ---
  
  // GET /api/admin/stats - Dashboard statistics
  app.get('/api/admin/stats', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const [stats, database] = await Promise.all([
        adminRepo.getAdminStats(),
        adminRepo.getDatabaseOverview(),
      ]);
      // Map backend property names to frontend expectations
      res.json({
        // Real storage metrics for the Database tab (pg_catalog, never placeholders).
        database,
        users: stats.totalUsers,
        resources: stats.totalResources,
        journeys: stats.totalJourneys,
        pendingApprovals: stats.pendingResources,
        pendingEdits: stats.pendingEdits,
        totalPublic: stats.totalPublic,
        totalPending: stats.totalPending,
        // Audit2 BUG-050: this count is rows with status='rejected', but it
        // shipped under the name `totalDeleted` while the dashboard labeled it
        // "rejected" — field name now matches what is actually counted.
        totalRejected: stats.totalRejected,
      });
    } catch (error) {
      logger.error('Error fetching admin stats:', error);
      res.status(500).json({ message: 'Failed to fetch admin statistics' });
    }
  }));
  
  // GET /api/admin/users - List users
  app.get('/api/admin/users', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      // NB-024 (run23): validate pagination like every public surface —
      // page=-1 previously drove a negative OFFSET into PG → 500, and
      // limit=-1 fell through as PG "LIMIT -1" → every user in one response.
      let page = 1;
      if (req.query.page !== undefined && req.query.page !== '') {
        const parsedPage = parseBoundedInt(req.query.page);
        if (parsedPage === null) {
          return res.status(400).json({ message: 'page must be a positive integer' });
        }
        page = parsedPage;
      }
      let limit = 20;
      if (req.query.limit !== undefined && req.query.limit !== '') {
        const parsedLimit = parseBoundedInt(req.query.limit);
        if (parsedLimit === null) {
          return res.status(400).json({ message: 'limit must be a positive integer between 1 and 100' });
        }
        limit = Math.min(parsedLimit, 100);
      }
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      // Run16 BUG-087: optional sort params (whitelisted in the repository).
      const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined;
      const sortDir = typeof req.query.sortDir === 'string' ? req.query.sortDir : undefined;

      const result = await userRepo.listUsers(page, limit, q, sortBy, sortDir);
      // Never expose password hashes over the API, even to admins. Run21
      // R4-019: whitelist serializer (not destructure-strip) so any future
      // sensitive column is safe by default.
      const sanitizedUsers = result.users.map((u) => sanitizeUser(u));
      res.json({ ...result, users: sanitizedUsers });
    } catch (error) {
      logger.error('Error fetching users:', error);
      res.status(500).json({ message: 'Failed to fetch users' });
    }
  }));
  
  // GET /api/admin/users/export - CSV export of all users (R2-L08).
  // Password hashes are never included. Cells that could be interpreted as
  // spreadsheet formulas (= + - @ prefixes) are quoted with a leading
  // apostrophe to prevent CSV-injection when opened in Excel/Sheets.
  app.get('/api/admin/users/export', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const allUsers = await userRepo.listAllUsers();
      // R5-029 (run24): a bulk unmasked-PII export is the highest-sensitivity
      // admin action on the site — it must appear in the audit trail like
      // every other privileged action. Logged BEFORE the response is sent so
      // a failed send still leaves the access on record.
      await auditRepo.logResourceAudit(
        null,
        'users.exported',
        req.dbUser?.id,
        { rowCount: allUsers.length },
        `Admin exported ${allUsers.length} user rows (unmasked emails, CSV)`
      );
      const csvCell = (value: unknown): string => {
        let s = value === null || value === undefined ? '' : String(value);
        if (/^[=+\-@]/.test(s)) s = `'${s}`;
        if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
        return s;
      };
      // NB-012 (run23, supersedes Run15 BUG-042 masking): the export is an
      // admin-only endpoint and the admin UI already has a reveal toggle that
      // shows the real address — a masked CSV was strictly less useful than
      // the screen it mirrors while gating nothing. Export real emails; the
      // on-screen table stays masked by default.
      const header = ['id', 'email', 'firstName', 'lastName', 'role', 'authProvider', 'createdAt'];
      const lines = [header.join(',')];
      for (const u of allUsers) {
        // No provider column exists: Clerk-provisioned rows carry the Clerk
        // `user_…` id, migrated rows keep their legacy id (password hash =
        // pre-Clerk email/password account, none = Replit OIDC subject).
        const provider = u.id.startsWith('user_') ? 'clerk' : u.password ? 'local' : 'replit';
        lines.push([
          csvCell(u.id),
          csvCell(u.email ?? ''),
          csvCell(u.firstName),
          csvCell(u.lastName),
          csvCell(u.role),
          csvCell(provider),
          csvCell(u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt),
        ].join(','));
      }
      res.set('Content-Type', 'text/csv; charset=utf-8');
      res.set('Content-Disposition', `attachment; filename="users-export-${new Date().toISOString().slice(0, 10)}.csv"`);
      res.send(lines.join('\r\n') + '\r\n');
    } catch (error) {
      logger.error('Error exporting users:', error);
      res.status(500).json({ message: 'Failed to export users' });
    }
  }));

  // PUT /api/admin/users/:id/role - Change user role
  // PATCH /api/admin/users/:id/name — admin-set display name (BUG-009 run19).
  // Exists primarily so the prod data-fix script can backfill names for
  // accounts registered before names were derived at signup (prod DB is not
  // agent-writable; all prod data fixes go through the live admin API).
  app.patch('/api/admin/users/:id/name', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const { firstName, lastName } = req.body ?? {};
      // Run21 R4-049/050: same rules as the profile editor — zero-width chars
      // stripped, ONE shared cap (DISPLAY_NAME_MAX) so admin-set names always
      // round-trip through the self-service editor.
      const clean = (v: unknown): string | null | undefined => {
        if (v === undefined) return undefined;
        if (v === null) return null;
        if (typeof v !== 'string') return undefined;
        const t = stripInvisible(v).slice(0, DISPLAY_NAME_MAX);
        return t.length > 0 ? t : null;
      };
      const first = clean(firstName);
      const last = clean(lastName);
      if (first === undefined && last === undefined) {
        return res.status(400).json({ message: 'firstName or lastName (string or null) is required' });
      }
      // Audited in the same transaction as the write (user.name_changed).
      const updated = await userRepo.adminUpdateUserName(
        req.params.id,
        {
          ...(first !== undefined ? { firstName: first } : {}),
          ...(last !== undefined ? { lastName: last } : {}),
        },
        req.dbUser?.id,
      );
      if (!updated) {
        return res.status(404).json({ message: 'User not found' });
      }
      res.json(sanitizeUser(updated));
    } catch (error) {
      logger.error('Error updating user name:', error);
      res.status(500).json({ message: 'Failed to update user name' });
    }
  }));

  app.put('/api/admin/users/:id/role', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const userId = req.params.id;
      const { role } = req.body;
      
      // No permission check grants "moderator" anything, so assigning it
      // would silently leave the account a plain user.
      if (!role || !['user', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Role must be "user" or "admin"' });
      }
      
      // Run16 BUG-014: block self role changes server-side — a one-click
      // self-demotion would lock the last admin out (mirrors the existing
      // self-delete guard below).
      if (req.dbUser?.id === userId) {
        return res.status(400).json({ message: 'You cannot change your own role' });
      }
      
      // Audited in the same transaction as the write (user.role_changed).
      const user = await userRepo.adminUpdateUserRole(userId, role, req.dbUser?.id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      // Run21 R4-019: this endpoint used to serialize the FULL user row —
      // including the bcrypt hash. Field-whitelist serializer only.
      res.json(sanitizeUser(user));
    } catch (error) {
      logger.error('Error updating user role:', error);
      res.status(500).json({ message: 'Failed to update user role' });
    }
  }));
  
  // DELETE /api/admin/users/:id - Permanently delete an account (NEW-004).
  // Self-deletion is blocked. Clerk-first: the sign-in identity is deleted
  // (revoking every session) BEFORE the local row, and a tombstone written in
  // the same transaction as the row removal stops still-valid session JWTs
  // from JIT re-provisioning the account. If Clerk can't be reached the
  // request fails with 502 and nothing local changes. Content is preserved:
  // submitted/approved resources are detached (attribution nulled); pending
  // edit suggestions are removed; personal data (bookmarks, favorites,
  // progress, preferences, API keys) cascades away.
  app.delete('/api/admin/users/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const targetId = req.params.id;
      if (req.dbUser?.id === targetId) {
        return res.status(400).json({ message: 'You cannot delete your own account' });
      }
      const target = await userRepo.getUser(targetId);
      if (!target) {
        return res.status(404).json({ message: 'User not found' });
      }
      let clerk;
      try {
        clerk = await deleteClerkIdentity(targetId);
      } catch (clerkError) {
        logger.error('Error deleting Clerk identity for user:', clerkError);
        return res.status(502).json({
          message: 'Could not delete the sign-in identity. Nothing was deleted; try again.',
        });
      }
      const summary = await userRepo.deleteUserWithCleanup(targetId, {
        tombstone: {
          clerkUserId: clerk.clerkUserId ?? (targetId.startsWith('user_') ? targetId : null),
          deletedBy: req.dbUser?.id,
        },
        audit: { actorId: req.dbUser?.id, clerkIdentity: clerk.outcome },
      });
      res.json({
        success: true,
        deletedUserId: targetId,
        email: target.email,
        clerkIdentity: clerk.outcome,
        ...summary,
      });
    } catch (error) {
      logger.error('Error deleting user:', error);
      res.status(500).json({ message: 'Failed to delete user' });
    }
  }));

  // POST /api/admin/users/:id/link-clerk — admin reconciliation for the JIT
  // email collision (see server/lib/clerkAccountLink.ts): sets the Clerk
  // user's externalId to this row's id when Clerk's verified primary email
  // matches the row. Body: { clerkUserId: "user_...", allowUnverifiedEmail?:
  // true } — the flag waives only the verification check (exact email match is
  // still required) and is logged.
  app.post('/api/admin/users/:id/link-clerk', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    const clerkUserId = typeof req.body?.clerkUserId === 'string' ? req.body.clerkUserId : '';
    if (!/^user_[A-Za-z0-9]{10,64}$/.test(clerkUserId)) {
      return res.status(400).json({ message: 'clerkUserId must be a Clerk user id (user_...)' });
    }
    const target = await userRepo.getUser(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found' });
    }
    const allowUnverifiedEmail = req.body?.allowUnverifiedEmail === true;
    const result = await linkClerkUserToRow(target, clerkUserId, { allowUnverifiedEmail });
    if (!result.ok) {
      const status = result.reason === 'clerk_user_not_found' ? 404 : 409;
      return res.status(status).json({ message: 'Link refused', reason: result.reason, emails: result.emails });
    }
    logger.info('Clerk account linked to existing user', {
      user: target.id, clerkUserId, changed: result.changed, allowUnverifiedEmail, actor: req.dbUser?.id,
    });
    res.json(result);
  }));

  // --- Audit Log Routes ---

  // GET /api/admin/audit-logs - List audit log entries
  app.get('/api/admin/audit-logs', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      // Run16 BUG-041: honor offset + return the REAL total.
      // Run21 R4-079: invalid pagination/filter params are a CLIENT error —
      // answer 400 instead of silently clamping/ignoring them (offset=-1 and
      // resourceId=0 used to be swallowed and return page 1 unfiltered).
      const rawLimit = req.query.limit as string | undefined;
      const rawOffset = req.query.offset as string | undefined;
      const rawPage = req.query.page as string | undefined;
      const rawResourceId = req.query.resourceId as string | undefined;

      // R5-020 (run24): Number.isInteger(1e20) is TRUE — exponent-notation and
      // beyond-int4 values sailed through and 500'd inside PG. parseIntInRange
      // enforces digit-only strings bounded to int4.
      let limit = 50;
      let rid: number | null = null;
      if (rawResourceId !== undefined) {
        rid = parseIntInRange(rawResourceId, { min: 1 });
        if (rid === null) {
          return res.status(400).json({ message: 'resourceId must be a positive integer' });
        }
      }
      if (rawLimit !== undefined) {
        const n = parseIntInRange(rawLimit, { min: 1, max: 500 });
        if (n === null) {
          return res.status(400).json({ message: 'limit must be an integer between 1 and 500' });
        }
        limit = n;
      }
      let offset = 0;
      if (rawOffset !== undefined) {
        const n = parseIntInRange(rawOffset, { min: 0 });
        if (n === null) {
          return res.status(400).json({ message: 'offset must be a non-negative integer' });
        }
        offset = n;
      }
      // Task-201: `page` used to be silently ignored — a probe sending
      // page=1e20 got page 1 back (and on the pre-Run24 prod build, a PG
      // bigint range error). Validate it like the other list endpoints and,
      // when offset isn't given, translate it to an offset (capped to int4
      // so PG never sees an out-of-range value).
      if (rawPage !== undefined) {
        const p = parseIntInRange(rawPage, { min: 1 });
        if (p === null) {
          return res.status(400).json({ message: 'page must be an integer between 1 and 2147483647' });
        }
        if (rawOffset === undefined) {
          offset = Math.min((p - 1) * limit, PG_INT_MAX);
        }
      }

      // Optional comma-separated action filter (e.g. the Export tab's history
      // asks for export actions only instead of scanning every audit page).
      let actions: string[] | undefined;
      const rawActions = req.query.actions;
      if (rawActions !== undefined) {
        const list = typeof rawActions === 'string' ? rawActions.split(',').map((a) => a.trim()) : [];
        if (list.length === 0 || list.length > 20 || list.some((a) => !/^[a-z][a-z0-9_.]{0,63}$/.test(a))) {
          return res.status(400).json({ message: 'actions must be a comma-separated list of up to 20 audit action names' });
        }
        actions = list;
      }

      const rawSearch = req.query.q;
      if (rawSearch !== undefined && (typeof rawSearch !== 'string' || rawSearch.length > 200)) {
        return res.status(400).json({ message: 'q must be text of up to 200 characters' });
      }
      const search = (rawSearch as string | undefined)?.trim() || undefined;

      const [logs, total] = await Promise.all([
        auditRepo.getResourceAuditLog(rid, limit, offset, actions, search),
        auditRepo.countAuditLogs(rid, actions, search),
      ]);
      res.json({ logs, total, limit, offset });
    } catch (error) {
      logger.error('Error fetching audit logs:', error);
      res.status(500).json({ message: 'Failed to fetch audit logs' });
    }
  }));

  // --- Resource Approval Routes ---
  
  // GET /api/admin/pending-resources - Get all pending resources for approval
  app.get('/api/admin/pending-resources', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const { resources, total } = await resourceRepo.getPendingResources();
      res.json({ resources: withRelatedGroups(resources), total });
    } catch (error) {
      logger.error('Error fetching pending resources:', error);
      res.status(500).json({ message: 'Failed to fetch pending resources' });
    }
  }));
  
  // POST /api/admin/resources/:id/approve - Approve a pending resource
  // :id is constrained to digits so it cannot shadow the literal /resources/bulk/* routes
  // registered later (Express matches first-registered; an unconstrained :id would capture "bulk").
  app.post('/api/admin/resources/:id(\\d+)/approve', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const resourceId = parseInt(req.params.id);
      const userId = req.dbUser.id;
      
      if (isNaN(resourceId)) {
        return res.status(400).json({ message: 'Invalid resource ID' });
      }
      
      // BUG-010: no body required; if a body is present it must be a plain object
      const approveBodySchema = z.object({}).optional();
      if (req.body !== undefined && req.body !== null && !approveBodySchema.safeParse(req.body).success) {
        return res.status(400).json({ message: 'Invalid request body' });
      }
      
      // BUG-010: resource-not-found → 404 (not 500)
      const existing = await resourceRepo.getResource(resourceId);
      if (!existing) {
        return res.status(404).json({ message: 'Resource not found' });
      }
      
      const updatedResource = await resourceRepo.approveResource(resourceId, userId);
      logger.info('Resource approved', { resourceId, admin: userId });
      res.json(updatedResource);
    } catch (error: any) {
      if (sendCategoryPathError(res, error)) return;
      logger.error('Error approving resource:', error);
      if (error?.message?.includes('not pending approval')) {
        return res.status(409).json({ message: error.message });
      }
      res.status(500).json({ message: 'Failed to approve resource' });
    }
  }));
  
  // POST /api/admin/resources/:id/reject - Reject a pending resource
  // :id constrained to digits so it cannot shadow the literal /resources/bulk/* routes.
  app.post('/api/admin/resources/:id(\\d+)/reject', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const resourceId = parseInt(req.params.id);
      const userId = req.dbUser.id;
      
      if (isNaN(resourceId)) {
        return res.status(400).json({ message: 'Invalid resource ID' });
      }
      
      // BUG-010: resource-not-found → 404 (not 500)
      const existing = await resourceRepo.getResource(resourceId);
      if (!existing) {
        return res.status(404).json({ message: 'Resource not found' });
      }
      
      const rejection = resourceRejectionSchema.safeParse(req.body ?? {});
      if (!rejection.success) {
        return res.status(400).json(buildValidationEnvelope(rejection.error, REJECTION_REASON_MESSAGE));
      }

      // Run16 BUG-046: rejecting a non-pending resource used to fall through
      // to the catch → 500. It is a state conflict, not a server error.
      if (existing.status !== 'pending') {
        return res.status(409).json({
          message: `Only pending resources can be rejected here (this resource is '${existing.status}'). Use the resource status controls to change an approved resource.`,
        });
      }

      await resourceRepo.rejectResource(resourceId, userId, rejection.data.reason);
      logger.info('Resource rejected', { resourceId, admin: userId });
      const updatedResource = await resourceRepo.getResource(resourceId);
      
      res.json(updatedResource);
    } catch (error: any) {
      logger.error('Error rejecting resource:', error);
      if (error?.message?.includes('not pending approval')) {
        return res.status(409).json({ message: error.message });
      }
      res.status(500).json({ message: 'Failed to reject resource' });
    }
  }));

  // POST /api/admin/resources/:id/unapprove - Revert an approved resource to pending
  // BUG-010: safe reversal of approval. :id constrained to digits to avoid shadowing bulk routes.
  app.post('/api/admin/resources/:id(\\d+)/unapprove', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const resourceId = parseInt(req.params.id);
      const userId = req.dbUser.id;

      if (isNaN(resourceId)) {
        return res.status(400).json({ message: 'Invalid resource ID' });
      }

      // BUG-010: no body required; if a body is present it must be a plain object
      const unapproveBodySchema = z.object({}).optional();
      if (req.body !== undefined && req.body !== null && !unapproveBodySchema.safeParse(req.body).success) {
        return res.status(400).json({ message: 'Invalid request body' });
      }

      const existing = await resourceRepo.getResource(resourceId);
      if (!existing) {
        return res.status(404).json({ message: 'Resource not found' });
      }

      const updatedResource = await resourceRepo.updateResourceStatus(resourceId, 'pending', userId);
      logger.info('Resource moved back to pending', { resourceId, admin: userId });
      res.json(updatedResource);
    } catch (error: any) {
      if (error?.message?.includes('not approved')) {
        logger.warn('Unapprove refused: resource is not approved', { resourceId: req.params.id });
        return res.status(409).json({ message: error.message });
      }
      logger.error('Error unapproving resource:', error);
      res.status(500).json({ message: 'Failed to unapprove resource' });
    }
  }));

  // PUT /api/admin/resources/:id - Update a resource (admin only)
  app.put('/api/admin/resources/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const resourceId = parseInt(req.params.id);
      const userId = req.dbUser.id;
      
      if (isNaN(resourceId)) {
        return res.status(400).json({ message: 'Invalid resource ID' });
      }
      
      const resource = await resourceRepo.getResource(resourceId);
      if (!resource) {
        return res.status(404).json({ message: 'Resource not found' });
      }
      
      // Run21 R4-016: the admin edit path mounts the SAME shared validators as
      // submit — <script> titles, whitespace-only titles, 5000-char
      // descriptions and 100k URLs all 400 here now. Run24 R4-016: a URL
      // *change* must be https-only (httpsUrlSchema) — no http:// destination
      // may be introduced/kept via an edit. If the submitted URL is byte-equal
      // to what's already stored, the field is skipped entirely, so unrelated
      // edits on legacy http:// rows still succeed and never churn the URL.
      const bodyForValidation = { ...(req.body ?? {}) };
      // The editor's rejection reason is not a resource column: pull it out
      // before the resource schema sees the body. Moving a resource INTO
      // "rejected" needs the same 10+ character reason as the moderation
      // queue, so the contributor learns why (stored on the row by the shared
      // status transition).
      const rawRejectionReason = bodyForValidation.rejectionReason;
      delete bodyForValidation.rejectionReason;
      // Nor is what the editor opened on. Scripted writes may leave it out.
      const expected = takeExpectedResource(bodyForValidation);
      if (!expected.success) {
        return res.status(400).json(buildValidationEnvelope(expected.error));
      }
      let editorRejectionReason: string | undefined;
      if (bodyForValidation.status === 'rejected' && resource.status !== 'rejected') {
        const rejection = resourceRejectionSchema.safeParse({ reason: rawRejectionReason });
        if (!rejection.success) {
          return res.status(400).json({
            error: 'validation_failed',
            message: REJECTION_REASON_MESSAGE,
            fieldErrors: { rejectionReason: REJECTION_REASON_MESSAGE },
            errors: rejection.error.issues,
          });
        }
        editorRejectionReason = rejection.data.reason;
      }
      if (typeof bodyForValidation.url === 'string' && bodyForValidation.url === resource.url) {
        delete bodyForValidation.url;
      }
      // adminResourceWriteSchema (not the contributor insertResourceSchema):
      // this is the only write path, with the PATCH routes below, that may
      // set the admin-owned stored kind.
      const updateSchema = adminResourceWriteSchema.partial().extend({
        title: resourceTitleSchema.optional(),
        description: optionalResourceDescriptionSchema.optional(),
        url: httpsUrlSchema.optional(),
        metadata: editableResourceMetadataSchema.optional(),
      });
      const validationResult = updateSchema.safeParse(bodyForValidation);
      
      if (!validationResult.success) {
        // C3-V5A-02: per-field messages so the dialog can mark the field.
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      // Task #248: entity-escaped text must never be stored (shared decode
      // step with submit/admin-create/AI imports).
      const validatedData = decodeResourceTextFields(validationResult.data);

      // Task #212: resources.url is UNIQUE. A URL change that collides with
      // another resource used to surface as an unhandled 23505 -> opaque 500
      // (all 66 QA-residue rows repointed to one URL in the run25 prod run).
      // Pre-check and answer with an actionable 409 instead.
      if (validatedData.url !== undefined && validatedData.url !== resource.url) {
        const conflicting = await resourceRepo.findAddressOwner(validatedData.url, resourceId);
        if (conflicting) {
          return res.status(409).json(duplicateUrlResponse(conflicting.id));
        }
      }

      // Archive-as-duplicate: duplicateOf names the approved row this one
      // duplicates and is only valid on an archived row. Leaving archived
      // clears the pointer in transitionResourceInTransaction.
      const nextStatus = validatedData.status ?? resource.status;
      const nextDuplicateOf = validatedData.duplicateOf;
      if (nextDuplicateOf != null) {
        if (nextStatus !== 'archived') {
          return res.status(400).json({ message: 'duplicateOf can only be set on an archived resource' });
        }
        const target = await resourceRepo.getResource(nextDuplicateOf);
        if (nextDuplicateOf === resourceId || !target) {
          return res.status(400).json({ message: 'duplicateOf must name a different, existing resource' });
        }
        const keptId = await resolveDuplicateTarget(
          { id: resourceId, status: 'archived', duplicateOf: nextDuplicateOf },
          (rid) => resourceRepo.getResource(rid),
        );
        if (keptId === null) {
          return res.status(400).json({ message: 'duplicateOf must lead to an approved resource without looping back' });
        }
      }

      const updateData: Record<string, any> = {};
      if (nextDuplicateOf !== undefined && nextDuplicateOf !== resource.duplicateOf) {
        updateData.duplicateOf = nextDuplicateOf;
      }
      
      if (validatedData.title !== undefined) updateData.title = validatedData.title;
      if (validatedData.url !== undefined) updateData.url = validatedData.url;
      if (validatedData.description !== undefined) updateData.description = validatedData.description;
      if (validatedData.category !== undefined) updateData.category = validatedData.category;
      if (validatedData.subcategory !== undefined) updateData.subcategory = validatedData.subcategory;
      if (validatedData.subSubcategory !== undefined) updateData.subSubcategory = validatedData.subSubcategory;
      if (validatedData.resourceFormat !== undefined) updateData.resourceFormat = validatedData.resourceFormat;
      if (validatedData.provider !== undefined) updateData.provider = validatedData.provider;
      if (validatedData.skillLevel !== undefined) updateData.skillLevel = validatedData.skillLevel;
      if (validatedData.status !== undefined) updateData.status = validatedData.status;
      if (validatedData.metadata !== undefined) {
        updateData.metadata = { ...(resource.metadata ?? {}), ...validatedData.metadata };
      }
      // Design parity: the admin editor may set the stored kind here too.
      // null = "Automatic": store the classifier's answer for the post-update
      // fields, so a resource never goes back to having no kind (task #661).
      if (validatedData.kind !== undefined) {
        updateData.kind = validatedData.kind ?? classifyKindForStorage({
          ...resource,
          ...updateData,
          metadata: updateData.metadata ?? resource.metadata,
        });
      }

      const updatedResource = await resourceRepo.updateResource(resourceId, updateData, {
        performedBy: userId,
        notes: editorRejectionReason ? 'Resource rejected by admin from the resource editor' : 'Resource updated by admin',
        rejectionReason: editorRejectionReason,
        automaticKind: validatedData.kind === null,
      }, { expectedValues: expected.data });
      
      res.json(updatedResource);
    } catch (error: any) {
      // Task #212 safety net: a concurrent writer can still win the race past
      // the pre-check — map the unique-URL violation to the same 409.
      if (isUniqueViolation(error, 'resources_url')) {
        const url = httpsUrlSchema.safeParse(req.body?.url);
        const owner = url.success ? await resourceRepo.getResourceByUrl(url.data) : undefined;
        return res.status(409).json(duplicateUrlResponse(owner?.id ?? null));
      }
      if (error instanceof StaleResourceError) {
        return res.status(409).json({ message: staleEditorMessage(error.fields) });
      }
      if (sendCategoryPathError(res, error)) return;
      logger.error('Error updating resource:', error);
      res.status(500).json({ message: 'Failed to update resource' });
    }
  }));

  // Design parity (resource kinds): two narrow admin edits used by the catalog
  // table's kind select and featured toggle. Both are admin-only, Zod-checked
  // by validateBody (so OpenAPI documents the exact body), audit-logged with
  // the acting admin, and answer with the updated raw row like the PUT above.
  // :id is digits-only so the literal /resources/bulk/* routes stay reachable.
  const kindBodySchema = z.object({ kind: resourceKindSchema.nullable() }).strict();
  const featuredBodySchema = z.object({ featured: z.boolean() }).strict();

  // PATCH /api/admin/resources/:id/kind - Set or clear the stored kind
  app.patch(
    '/api/admin/resources/:id(\\d+)/kind',
    isAuthenticated,
    isAdmin,
    validateBody(kindBodySchema),
    asyncHandler(async (req: Request, res: Response) => {
      try {
        const resourceId = parseBoundedInt(req.params.id);
        if (resourceId === null) {
          return res.status(400).json({ message: 'Invalid resource ID' });
        }
        const { kind } = req.body as z.infer<typeof kindBodySchema>;
        const existing = await resourceRepo.getResource(resourceId);
        if (!existing) {
          return res.status(404).json({ message: 'Resource not found' });
        }
        const updated = await runInTransaction(async () => {
          const updated = await resourceRepo.setResourceKind(resourceId, kind);
          if (updated) {
            await auditRepo.logResourceAudit(
              resourceId,
              'updated',
              req.dbUser?.id,
              { kind: updated.kind, previousKind: existing.kind ?? null, automatic: kind === null },
              kind === null ? 'Resource kind reset to automatic by admin' : 'Resource kind set by admin',
            );
          }
          return updated;
        });
        if (!updated) {
          return res.status(404).json({ message: 'Resource not found' });
        }
        res.json(updated);
      } catch (error) {
        logger.error('Error updating resource kind:', error);
        sendOperationalFailure(res, error, 'Failed to update resource kind');
      }
    }),
  );

  // PATCH /api/admin/resources/:id/featured - Toggle the featured flag
  // (persisted as metadata.featured; there is no column).
  app.patch(
    '/api/admin/resources/:id(\\d+)/featured',
    isAuthenticated,
    isAdmin,
    validateBody(featuredBodySchema),
    asyncHandler(async (req: Request, res: Response) => {
      try {
        const resourceId = parseBoundedInt(req.params.id);
        if (resourceId === null) {
          return res.status(400).json({ message: 'Invalid resource ID' });
        }
        const { featured } = req.body as z.infer<typeof featuredBodySchema>;
        const existing = await resourceRepo.getResource(resourceId);
        if (!existing) {
          return res.status(404).json({ message: 'Resource not found' });
        }
        const previousFeatured =
          existing.metadata && typeof existing.metadata === 'object' && !Array.isArray(existing.metadata)
            ? (existing.metadata as Record<string, unknown>).featured === true
            : false;
        const updated = await runInTransaction(async () => {
          const updated = await resourceRepo.setResourceFeatured(resourceId, featured);
          if (updated) {
            await auditRepo.logResourceAudit(
              resourceId,
              'updated',
              req.dbUser?.id,
              { featured, previousFeatured },
              featured ? 'Resource featured by admin' : 'Resource unfeatured by admin',
            );
          }
          return updated;
        });
        if (!updated) {
          return res.status(404).json({ message: 'Resource not found' });
        }
        res.json(updated);
      } catch (error) {
        logger.error('Error updating resource featured flag:', error);
        sendOperationalFailure(res, error, 'Failed to update resource featured flag');
      }
    }),
  );

  // DELETE /api/admin/resources/:id - Delete a resource (admin only)
  app.delete('/api/admin/resources/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const resourceId = parseInt(req.params.id);
      const userId = req.dbUser.id;
      
      if (isNaN(resourceId)) {
        return res.status(400).json({ message: 'Invalid resource ID' });
      }
      
      const resource = await resourceRepo.getResource(resourceId);
      if (!resource) {
        return res.status(404).json({ message: 'Resource not found' });
      }
      
      // deleteResource is one transaction: it writes the single 'deleted' audit
      // row and all dependent cleanup, or (on any failure) changes nothing.
      // Logging again here would duplicate the audit entry.
      const cleanup = await resourceRepo.deleteResource(resourceId, userId);

      res.json({ message: 'Resource deleted successfully', cleanup });
    } catch (error) {
      if (error instanceof ConflictError) {
        return res.status(409).json({ message: error.message });
      }
      if (error instanceof Error && error.name === 'ResourceNotFoundError') {
        return res.status(404).json({ message: 'Resource not found' });
      }
      logger.error('Error deleting resource:', error);
      sendOperationalFailure(res, error, 'Failed to delete resource');
    }
  }));

  // POST /api/admin/resources/bulk/approve - Bulk approve resources
  app.post('/api/admin/resources/bulk/approve', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const userId = req.dbUser.id;
      const input = bulkResourceIdsSchema.safeParse(req.body);
      if (!input.success) return res.status(400).json(buildValidationEnvelope(input.error));
      const numericIds = input.data.ids;

      let succeeded = 0;
      let failed = 0;
      const failures: { id: number; reason: string }[] = [];
      // Sequential on purpose: a bulk moderation request must not monopolize
      // all three database connections and starve sessions/catalog reads.
      for (const id of numericIds) {
        try {
          await resourceRepo.approveResource(id, userId);
          succeeded++;
        } catch (error) {
          if (isDatabaseUnavailableError(error)) throw error;
          failed++;
          failures.push({ id, reason: error instanceof Error ? error.message : 'Approval failed' });
        }
      }

      logger[failed ? 'warn' : 'info']('Bulk approve finished', { requested: numericIds.length, succeeded, failed, admin: userId, firstFailure: failures[0]?.reason });
      res.status(succeeded === 0 ? 409 : failed ? 207 : 200).json({ message: bulkOutcomeMessage('approved', succeeded, failures), succeeded, failed, failures });
    } catch (error) {
      logger.error('Error in bulk approve:', error);
      sendOperationalFailure(res, error, 'Failed to bulk approve resources');
    }
  }));

  // POST /api/admin/resources/bulk/reject - Bulk reject resources
  app.post('/api/admin/resources/bulk/reject', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const userId = req.dbUser.id;
      const input = bulkResourceIdsSchema.merge(resourceRejectionSchema).safeParse(req.body);
      if (!input.success) return res.status(400).json(buildValidationEnvelope(input.error));
      const { ids: numericIds, reason } = input.data;

      let succeeded = 0;
      let failed = 0;
      const failures: { id: number; reason: string }[] = [];
      for (const id of numericIds) {
        try {
          await resourceRepo.rejectResource(id, userId, reason);
          succeeded++;
        } catch (error) {
          if (isDatabaseUnavailableError(error)) throw error;
          failed++;
          failures.push({ id, reason: error instanceof Error ? error.message : 'Rejection failed' });
        }
      }

      logger[failed ? 'warn' : 'info']('Bulk reject finished', { requested: numericIds.length, succeeded, failed, admin: userId, firstFailure: failures[0]?.reason });
      res.status(succeeded === 0 ? 409 : failed ? 207 : 200).json({ message: bulkOutcomeMessage('rejected', succeeded, failures), succeeded, failed, failures });
    } catch (error) {
      logger.error('Error in bulk reject:', error);
      sendOperationalFailure(res, error, 'Failed to bulk reject resources');
    }
  }));

  // POST /api/admin/resources/bulk/delete - Bulk delete resources
  app.post('/api/admin/resources/bulk/delete', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const userId = req.dbUser.id;
      const input = bulkResourceIdsSchema.safeParse(req.body);
      if (!input.success) return res.status(400).json(buildValidationEnvelope(input.error));
      const numericIds = input.data.ids;

      let succeeded = 0;
      let failed = 0;
      const failures: { id: number; reason: string }[] = [];
      for (const id of numericIds) {
        try {
          const resource = await resourceRepo.getResource(id);
          if (!resource) {
            failed++;
            failures.push({ id, reason: 'Resource not found' });
            continue;
          }
          // deleteResource is transactional per resource: it records the one
          // 'deleted' audit row with its cleanup, or rolls back everything.
          await resourceRepo.deleteResource(id, userId);
          succeeded++;
        } catch (err) {
          logger.error(`Error deleting resource ${id} in bulk:`, err);
          if (isDatabaseUnavailableError(err)) throw err;
          failed++;
          failures.push({
            id,
            reason: err instanceof ConflictError
              ? err.message
              : 'Deletion failed; nothing was changed for this resource',
          });
        }
      }

      res.status(succeeded === 0 ? 409 : failed ? 207 : 200).json({ message: bulkOutcomeMessage('deleted', succeeded, failures), succeeded, failed, failures });
    } catch (error) {
      logger.error('Error in bulk delete:', error);
      sendOperationalFailure(res, error, 'Failed to bulk delete resources');
    }
  }));

  // GET /api/admin/resources - Get all resources for admin (with pagination and filters)
  app.get('/api/admin/resources', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      // Audit2 BUG-046 + BUG-013: validate pagination like /api/admin/users —
      // page=-5 previously drove a negative OFFSET into PG → 500, and
      // limit=100000 dumped the entire table in one response. Invalid values
      // are 400; limit is clamped to [1,100] (same ceiling as the public
      // /api/resources contract).
      let page = 1;
      if (req.query.page !== undefined && req.query.page !== '') {
        const parsedPage = parseBoundedInt(req.query.page);
        if (parsedPage === null) {
          return res.status(400).json({ message: 'page must be a positive integer' });
        }
        page = parsedPage;
      }
      let limit = 50;
      if (req.query.limit !== undefined && req.query.limit !== '') {
        const parsedLimit = parseBoundedInt(req.query.limit);
        if (parsedLimit === null) {
          return res.status(400).json({ message: 'limit must be a positive integer between 1 and 100' });
        }
        limit = Math.min(parsedLimit, 100);
      }
      const search = req.query.search as string;
      const category = req.query.category as string;
      const status = req.query.status as string;
      // Same invalid_status contract as the public /api/resources; an unknown
      // value used to come back as an empty 200 that looked like "no rows".
      if (status !== undefined && status !== '' && !ADMIN_RESOURCE_STATUSES.includes(status)) {
        return res.status(400).json({
          error: 'invalid_status',
          message: `status must be one of: ${ADMIN_RESOURCE_STATUSES.join(', ')}`,
          allowed: ADMIN_RESOURCE_STATUSES,
        });
      }
      // Run16 BUG-035: pass the whitelisted sort through to the repo
      // (unknown values fall back to newest-first inside listResources).
      const sort = req.query.sort as "name-asc" | "name-desc" | "newest" | "oldest" | undefined;
      // ?featured=true narrows to home-page picks; any other value is a typo,
      // not "no filter", so it must not silently list everything.
      const featuredParam = req.query.featured;
      if (featuredParam !== undefined && featuredParam !== '' && featuredParam !== 'true') {
        return res.status(400).json({ error: 'invalid_featured', message: 'featured must be "true" when provided' });
      }
      
      const result = await resourceRepo.listResources({
        page,
        limit,
        search,
        category,
        status: status || undefined,
        sort,
        featuredOnly: featuredParam === 'true',
        // C9-V5A-06: no fuzzy near-misses in the admin list (bulk actions act on what is shown).
        exactSearchOnly: true,
        matchUrlSubstring: true
      });
      
      res.json({
        resources: result.resources,
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit)
      });
    } catch (error) {
      logger.error('Error fetching admin resources:', error);
      res.status(500).json({ message: 'Failed to fetch resources' });
    }
  }));

  // GET /api/admin/resources/:id - One stored row, for the editor. The public
  // read works some values out (provider), and an editor must show what is stored.
  app.get('/api/admin/resources/:id', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const id = parseBoundedInt(req.params.id);
    const resource = id === null ? undefined : await resourceRepo.getResource(id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    res.json(resource);
  }));

  // POST /api/admin/resources - Create a new resource (admin only)
  app.post('/api/admin/resources', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const userId = req.dbUser.id;
      
      // Run16 BUG-001/BUG-031 + Run21 R4-016: admin-created resources go live
      // immediately — full shared validation (https-only bounded URL, visible
      // title, bounded description when provided).
      const createSchema = adminResourceWriteSchema.omit({ duplicateOf: true }).extend({
        title: resourceTitleSchema,
        url: httpsUrlSchema,
        description: optionalResourceDescriptionSchema.optional(),
        metadata: editableResourceMetadataSchema.optional(),
      });
      
      const validationResult = createSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      // Task #248: entity-escaped text must never be stored (shared decode
      // step with submit/admin-edit/AI imports).
      const validatedData = decodeResourceTextFields(validationResult.data);

      // A rejection needs a reason, and a resource nobody submitted has no one to tell.
      if (validatedData.status === 'rejected') {
        const message = 'A new resource cannot start as rejected';
        return res.status(400).json({ error: 'validation_failed', message, fieldErrors: { status: message }, errors: [] });
      }

      // Audit cycle-01 F022 (slice of task #216): resources.url is UNIQUE —
      // an admin-created duplicate used to die as an unhandled 23505 → opaque
      // "Failed to create resource" 500. Same pre-check + actionable 409 as
      // the admin edit path above.
      const duplicate = await resourceRepo.findAddressOwner(validatedData.url);
      if (duplicate) {
        return res.status(409).json(duplicateUrlResponse(duplicate.id));
      }

      const resolvedCategory = validatedData.category || 'General Tools';
      const resolvedSubcategory = validatedData.subcategory || null;
      const resolvedSubSubcategory = validatedData.subSubcategory || null;

      const newResource = await resourceRepo.createResource({
        title: validatedData.title,
        url: validatedData.url,
        description: validatedData.description || '',
        category: resolvedCategory,
        subcategory: resolvedSubcategory,
        subSubcategory: resolvedSubSubcategory,
        resourceFormat: validatedData.resourceFormat,
        provider: validatedData.provider,
        skillLevel: validatedData.skillLevel,
        status: validatedData.status || 'approved',
        submittedBy: userId,
        kind: validatedData.kind ?? null,
         // The admin editor submits metadata.featured on create. Preserve the
         // validated metadata payload just like the admin update path does;
         // omitting it here silently discarded the featured toggle.
         metadata: validatedData.metadata,
      }, {
        changes: { title: validatedData.title, url: validatedData.url, ...(validatedData.kind ? { kind: validatedData.kind } : {}) },
        notes: 'Resource created by admin',
      });
      
      res.status(201).json(newResource);
    } catch (error: any) {
      // Race window: two concurrent creates can both pass the pre-check; the
      // loser's unique-violation is still a duplicate, not a server fault.
      if (isUniqueViolation(error, 'url')) {
        const url = httpsUrlSchema.safeParse(req.body?.url);
        const owner = url.success ? await resourceRepo.getResourceByUrl(url.data) : undefined;
        return res.status(409).json(duplicateUrlResponse(owner?.id ?? null));
      }
      if (sendCategoryPathError(res, error)) return;
      logger.error('Error creating resource:', error);
      res.status(500).json({ message: 'Failed to create resource' });
    }
  }));
  
  // --- Resource Edit Management Routes ---
  
  // GET /api/admin/resource-edits - Get all pending resource edits (admin only)
  app.get('/api/admin/resource-edits', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const edits = await auditRepo.getPendingResourceEdits();
      
      const editsWithResources = await Promise.all(
        edits.map(async (edit) => {
          const resource = await resourceRepo.getResource(edit.resourceId);
          return {
            ...edit,
            resource,
            staleFields: resource ? staleEditFields(edit, resource) : [],
          };
        })
      );
      
      res.json(editsWithResources);
    } catch (error) {
      logger.error('Error fetching pending edits:', error);
      res.status(500).json({ message: 'Failed to fetch pending edits' });
    }
  }));
  
  // GET /api/admin/resource-edits/recent - The most recently resolved edits,
  // so the Edits tab's "Pending and recent edits" history shows outcomes.
  app.get('/api/admin/resource-edits/recent', isAuthenticated, isAdmin, asyncHandler(async (_req, res) => {
    try {
      res.json(await auditRepo.getRecentResolvedResourceEdits(RECENT_RESOLVED_EDITS_LIMIT));
    } catch (error) {
      logger.error('Error fetching recent resolved edits:', error);
      res.status(500).json({ message: 'Failed to fetch recent edits' });
    }
  }));

  // POST /api/admin/resource-edits/:id/approve - Approve an edit (admin only)
  app.post('/api/admin/resource-edits/:id/approve', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const editId = parseInt(req.params.id);
      const userId = req.dbUser.id;
      const approveReason = (req.body ?? {}).reason;
      if (approveReason !== undefined && (typeof approveReason !== 'string' || approveReason.length > 2000)) {
        return res.status(400).json({ message: 'reason must be a string of at most 2000 characters', field: 'reason' });
      }
      
      if (isNaN(editId)) {
        return res.status(400).json({ message: 'Invalid edit ID' });
      }
      
      await auditRepo.approveResourceEdit(editId, userId, approveReason?.trim() || undefined);
      
      res.json({ message: 'Edit approved and merged successfully' });
    } catch (error: any) {
      logger.error('Error approving edit:', error);
      // Drizzle wraps PostgreSQL errors in cause; a URL race must remain a
      // useful conflict response, never leak SQL or change the pending edit.
      let cause = error;
      for (let depth = 0; cause && depth < 8; depth++, cause = cause.cause) {
        // Only the resources.url unique constraint is a URL conflict.
        if (cause.code === 'EDIT_URL_CONFLICT' ||
            (cause.code === '23505' && (!cause.constraint || String(cause.constraint).includes('url')))) {
          let conflictingResourceId = cause.conflictingResourceId;
          if (!conflictingResourceId) {
            try {
              const edit = await auditRepo.getResourceEdit(Number(req.params.id));
              const url = (edit?.proposedData as { url?: string } | undefined)?.url;
              const conflict = url ? await resourceRepo.getResourceByUrl(url) : undefined;
              conflictingResourceId = conflict?.id;
            } catch {
              // The conflict response is still actionable if lookup fails.
            }
          }
          return res.status(409).json(duplicateUrlResponse(conflictingResourceId ?? null));
        }
      }
      
      if (
        error.message &&
        (error.message.includes('Conflict detected') ||
          error.message.includes('Merge conflict detected') ||
          error.message.includes('already processed'))
      ) {
        return res.status(409).json({ 
          message: error.message,
          conflict: true
        });
      }
      
      if (sendCategoryPathError(res, error)) return;
      res.status(500).json({ message: 'Failed to approve edit' });
    }
  }));
  
  // POST /api/admin/resource-edits/:id/reject - Reject an edit (admin only)
  app.post('/api/admin/resource-edits/:id/reject', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const editId = parseInt(req.params.id);
      const userId = req.dbUser.id;
      
      if (isNaN(editId)) {
        return res.status(400).json({ message: 'Invalid edit ID' });
      }
      
      // D11: one strict schema for every moderation reason (edits keep their 2000-char cap).
      const rejection = resourceRejectionSchema
        .extend({ reason: resourceRejectionSchema.shape.reason.max(2000) })
        .safeParse(req.body ?? {});
      if (!rejection.success) {
        return res.status(400).json(buildValidationEnvelope(rejection.error, REJECTION_REASON_MESSAGE));
      }
      
      await auditRepo.rejectResourceEdit(editId, userId, rejection.data.reason);
      
      res.json({ message: 'Edit rejected successfully' });
    } catch (error: any) {
      logger.error('Error rejecting edit:', error);
      if (error?.message?.includes('not pending')) {
        return res.status(409).json({ message: error.message });
      }
      res.status(500).json({ message: 'Failed to reject edit' });
    }
  }));
  
  // POST /api/claude/analyze - Analyze URL with Claude AI (ADMIN ONLY)
  // NB-022 (run23): this endpoint runs a paid Claude call per request; behind
  // the shared aiLimiter (10 req / 15 min / IP), caller errors are 4xx not 5xx.
  // R5-030 (run25): OWNER DECISION — restricted to admins. A signed-up free
  // account could previously mint live paid Claude analyses (20/day quota);
  // the owner chose zero non-admin paid exposure over keeping AI-assisted
  // suggestions for regular users. Non-admin authenticated callers now get
  // 403 (the suggest-edit dialog hides the button for them). The per-user
  // daily quota is kept as defense-in-depth for admin accounts.
  const CLAUDE_ANALYZE_DAILY_LIMIT = 20;
  const DAY_MS = 24 * 60 * 60 * 1000;
  // Counted in the shared rate_limit_hits table, so a restart or a second
  // server instance does not hand out a fresh allowance.
  const claudeAnalyzeQuota = new PgRateLimitStore('claude-analyze-daily', DAY_MS);
  const AI_UNAVAILABLE_MESSAGE = "AI analysis is unavailable right now. Try again later, or fill in the details manually.";
  app.post('/api/claude/analyze', isAuthenticated, isAdmin, aiLimiter, asyncHandler(async (req: any, res) => {
    try {
      const { url } = req.body ?? {};

      const quotaUserId = req.dbUser?.id;
      if (!quotaUserId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      if (!url || typeof url !== 'string' || !url.trim()) {
        return res.status(400).json({ message: 'URL is required' });
      }
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url.trim());
      } catch {
        return res.status(400).json({ message: 'URL must be a valid absolute http(s) URL' });
      }
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        return res.status(400).json({ message: 'URL must use http or https' });
      }

      if (!claudeService.isAvailable()) {
        return res.status(503).json({ 
          message: AI_UNAVAILABLE_MESSAGE,
          available: false
        });
      }

      // A refused address never reaches the paid call, so it is not counted.
      claudeService.assertAnalyzableUrl(url.trim());

      // Count the attempt BEFORE the paid call — a failed/aborted analysis
      // still consumed a Claude request.
      const quota = await claudeAnalyzeQuota.increment(quotaUserId);
      if (quota.totalHits > CLAUDE_ANALYZE_DAILY_LIMIT) {
        // BUG-001 (Audit 2): every 429 carries Retry-After.
        const resetAt = quota.resetTime?.getTime() ?? Date.now() + DAY_MS;
        res.setHeader("Retry-After", String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))));
        return send429(req, res, `AI analysis limit reached (${CLAUDE_ANALYZE_DAILY_LIMIT} in 24 hours). Try again later.`);
      }

      const analysis = await claudeService.analyzeURL(url.trim());
      
      if (!analysis) {
        // R5-030: an allowlisted-but-unretrievable URL (or an empty/unparseable
        // model response) is not a server outage — the paid call already ran or
        // the target could not be fetched. Return a 4xx (never 502) so callers
        // fall back to manual entry instead of retrying against a "server error".
        return res.status(422).json({
          message: "Couldn't analyze that URL — the site may be blocking automated access or returned nothing usable. You can fill in the details manually.",
        });
      }
      
      res.json(analysis);
    } catch (error: any) {
      // R5-030 (run24): caller-side failures are 4xx, never 500 — an
      // unreachable-but-valid URL is not a server outage. An AI endpoint that
      // is down or refuses us is one, so it says so with a 503.
      if (error instanceof AiUnavailableError) {
        return res.status(503).json({ message: AI_UNAVAILABLE_MESSAGE, available: false });
      }
      const msg = String(error?.message ?? '');
      if (
        msg === 'Invalid URL format' ||
        msg === 'Only HTTPS URLs are allowed' ||
        msg.includes('not in the allowlist')
      ) {
        return res.status(400).json({ message: msg });
      }
      if (msg === 'Request timeout' || msg.startsWith('URL fetch failed') || msg.includes('Content too large')) {
        return res.status(422).json({
          message: "Couldn't retrieve that URL — the site may be blocking automated access. You can fill in the details manually.",
        });
      }
      logger.error('Error analyzing URL:', error);
      res.status(500).json({ message: 'Failed to analyze URL' });
    }
  }));

  // --- Category Management Routes ---
  
  // GET /api/admin/categories - List all categories
  app.get('/api/admin/categories', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const categories = await categoryRepo.listCategories();

      // Run3 audit R3-16: use the approved-only per-category counts (single
      // GROUP BY query) so the admin Categories tab matches the public
      // /api/categories resourceCount exactly. getCategoryResourceCount
      // (all-statuses) is intentionally left unchanged — it backs the
      // taxonomy delete guard, which must see pending/rejected rows too.
      const [approvedCounts, subcategoryCounts, heldCounts] = await Promise.all([
        categoryRepo.getResourceCountsByCategory(),
        categoryRepo.getSubcategoryCountsByCategory(),
        countResourcesByName("category"),
      ]);
      const categoriesWithCounts = categories.map((cat) => ({
        ...cat,
        resourceCount: approvedCounts[cat.name] ?? 0,
        blockingCount: heldCounts.get(cat.name) ?? 0,
        subcategoryCount: subcategoryCounts[cat.id] ?? 0,
      }));

      res.json(categoriesWithCounts);
    } catch (error) {
      logger.error('Error fetching categories:', error);
      res.status(500).json({ message: 'Failed to fetch categories' });
    }
  }));
  
  // POST /api/admin/categories - Create a new category
  app.post('/api/admin/categories', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const { insertCategorySchema } = await import('@shared/schema');
      
      const validationResult = insertCategorySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      const newCategory = await runInTransaction(async () => {
        const newCategory = await categoryRepo.createCategory(validationResult.data);
        await auditRepo.logResourceAudit(
          null,
          'category_created',
          req.dbUser.id,
          { category: newCategory },
          `Created category: ${newCategory.name}`
        );
        return newCategory;
      });
      
      res.status(201).json(newCategory);
    } catch (error) {
      logger.error('Error creating category:', error);
      if (sendTaxonomyConflict(res, error)) return;
      
      if (error instanceof Error && error.message.includes('already exists')) {
        return res.status(409).json({ message: error.message });
      }
      
      res.status(500).json({ message: 'Failed to create category' });
    }
  }));
  
  // PATCH /api/admin/categories/:id - Update a category
  app.patch('/api/admin/categories/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      
      if (isNaN(categoryId)) {
        return res.status(400).json({ message: 'Invalid category ID' });
      }
      
      const { updateCategorySchema } = await import('@shared/schema');
      
      const validationResult = updateCategorySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      const existingCategory = await categoryRepo.getCategory(categoryId);
      if (!existingCategory) {
        return res.status(404).json({ message: 'Category not found' });
      }
      
      const updatedCategory = await runInTransaction(async () => {
        const updatedCategory = await categoryRepo.updateCategory(categoryId, validationResult.data);
        await auditRepo.logResourceAudit(
          null,
          'category_updated',
          req.dbUser.id,
          { before: existingCategory, after: updatedCategory },
          describeTaxonomyChange('category', existingCategory, updatedCategory)
        );
        return updatedCategory;
      });
      
      res.json(updatedCategory);
    } catch (error) {
      logger.error('Error updating category:', error);
      if (sendTaxonomyConflict(res, error)) return;
      res.status(500).json({ message: 'Failed to update category' });
    }
  }));
  
  // DELETE /api/admin/categories/:id - Delete a category
  app.delete('/api/admin/categories/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      
      if (isNaN(categoryId)) {
        return res.status(400).json({ message: 'Invalid category ID' });
      }
      
      const category = await categoryRepo.getCategory(categoryId);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }
      
      await runInTransaction(async () => {
        await categoryRepo.deleteCategory(categoryId);
        await auditRepo.logResourceAudit(
          null,
          'category_deleted',
          req.dbUser.id,
          { category },
          `Deleted category: ${category.name}`
        );
      });
      
      res.json({ message: 'Category deleted successfully' });
    } catch (error) {
      if (error instanceof ConflictError) {
        return res.status(409).json({ message: error.message });
      }
      logger.error('Error deleting category:', error);
      res.status(500).json({ message: 'Failed to delete category' });
    }
  }));
  
  // --- Subcategory Management Routes ---
  
  // GET /api/admin/subcategories - List all subcategories (optionally filtered by category)
  app.get('/api/admin/subcategories', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
      
      const subcategories = await categoryRepo.listSubcategories(categoryId);
      const subSubcategoryCounts = await categoryRepo.getSubSubcategoryCountsBySubcategory();
      const resourceCounts = await categoryRepo.getScopedSubcategoryResourceCounts();
      const heldCounts = await countResourcesByName("subcategory");

      const subcategoriesWithCounts = await Promise.all(
        subcategories.map(async (sub) => {
          const count = resourceCounts[sub.id] ?? 0;
          return { ...sub, resourceCount: count, blockingCount: heldCounts.get(sub.name) ?? 0, subSubcategoryCount: subSubcategoryCounts[sub.id] ?? 0 };
        })
      );
      
      res.json(subcategoriesWithCounts);
    } catch (error) {
      logger.error('Error fetching subcategories:', error);
      res.status(500).json({ message: 'Failed to fetch subcategories' });
    }
  }));
  
  // POST /api/admin/subcategories - Create a new subcategory
  app.post('/api/admin/subcategories', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const { insertSubcategorySchema } = await import('@shared/schema');
      
      const validationResult = insertSubcategorySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      const categoryId = validationResult.data.categoryId;
      if (!categoryId) {
        return res.status(400).json({ message: 'Category ID is required', fieldErrors: { categoryId: 'Choose a parent category' } });
      }
      
      const category = await categoryRepo.getCategory(categoryId);
      if (!category) {
        return res.status(404).json({ message: 'Parent category not found' });
      }
      
      // BUG-056 (run25): duplicate display names under the same parent were
      // accepted whenever the caller supplied a different slug — two
      // identically-named siblings are indistinguishable in every picker.
      const siblingSubcategories = await categoryRepo.listSubcategories(categoryId);
      const requestedName = String(validationResult.data.name || '').trim().toLowerCase();
      const nameDup = siblingSubcategories.find(
        (s) => s.name.trim().toLowerCase() === requestedName
      );
      if (nameDup) {
        throw new ConflictError(`A subcategory named "${nameDup.name}" already exists under ${category.name} (id ${nameDup.id}). Rename it or reuse the existing one.`);
      }
      
      const newSubcategory = await runInTransaction(async () => {
        const newSubcategory = await categoryRepo.createSubcategory(validationResult.data);
        await auditRepo.logResourceAudit(
          null,
          'subcategory_created',
          req.dbUser.id,
          { subcategory: newSubcategory },
          `Created subcategory: ${newSubcategory.name} under ${category.name}`
        );
        return newSubcategory;
      });
      
      res.status(201).json(newSubcategory);
    } catch (error) {
      logger.error('Error creating subcategory:', error);
      if (sendTaxonomyConflict(res, error)) return;
      
      if (error instanceof Error && error.message.includes('already exists')) {
        return res.status(409).json({ message: error.message });
      }
      
      res.status(500).json({ message: 'Failed to create subcategory' });
    }
  }));
  
  // PATCH /api/admin/subcategories/:id - Update a subcategory
  app.patch('/api/admin/subcategories/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const subcategoryId = parseInt(req.params.id);
      
      if (isNaN(subcategoryId)) {
        return res.status(400).json({ message: 'Invalid subcategory ID' });
      }
      
      const { updateSubcategorySchema } = await import('@shared/schema');
      
      const validationResult = updateSubcategorySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      const existingSubcategory = await categoryRepo.getSubcategory(subcategoryId);
      if (!existingSubcategory) {
        return res.status(404).json({ message: 'Subcategory not found' });
      }
      
      if (validationResult.data.categoryId !== undefined && validationResult.data.categoryId !== null) {
        const category = await categoryRepo.getCategory(validationResult.data.categoryId);
        if (!category) {
          return res.status(404).json({ message: 'Parent category not found' });
        }
      }
      
      // BUG-056 (run25): neither renames NOR category moves may create
      // duplicate sibling display names — a move with no rename lands the
      // EXISTING name among new siblings, so check the destination whenever
      // either field changes, using the effective (new ?? current) values.
      if (validationResult.data.name !== undefined || validationResult.data.categoryId != null) {
        const targetCategoryId = validationResult.data.categoryId ?? existingSubcategory.categoryId;
        const effectiveName = String(validationResult.data.name ?? existingSubcategory.name ?? '').trim().toLowerCase();
        const siblings = await categoryRepo.listSubcategories(targetCategoryId ?? undefined);
        const nameDup = siblings.find(
          (s) => s.id !== subcategoryId && s.name.trim().toLowerCase() === effectiveName
        );
        if (nameDup) {
          throw new ConflictError(`A subcategory named "${nameDup.name}" already exists under this category (id ${nameDup.id}).`);
        }
      }
      
      const updatedSubcategory = await runInTransaction(async () => {
        const updatedSubcategory = await categoryRepo.updateSubcategory(subcategoryId, validationResult.data);
        await auditRepo.logResourceAudit(
          null,
          'subcategory_updated',
          req.dbUser.id,
          { before: existingSubcategory, after: updatedSubcategory },
          describeTaxonomyChange('subcategory', existingSubcategory, updatedSubcategory)
        );
        return updatedSubcategory;
      });
      
      res.json(updatedSubcategory);
    } catch (error) {
      logger.error('Error updating subcategory:', error);
      if (sendTaxonomyConflict(res, error)) return;
      res.status(500).json({ message: 'Failed to update subcategory' });
    }
  }));
  
  // DELETE /api/admin/subcategories/:id - Delete a subcategory
  app.delete('/api/admin/subcategories/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const subcategoryId = parseInt(req.params.id);
      
      if (isNaN(subcategoryId)) {
        return res.status(400).json({ message: 'Invalid subcategory ID' });
      }
      
      const subcategory = await categoryRepo.getSubcategory(subcategoryId);
      if (!subcategory) {
        return res.status(404).json({ message: 'Subcategory not found' });
      }
      
      await runInTransaction(async () => {
        await categoryRepo.deleteSubcategory(subcategoryId);
        await auditRepo.logResourceAudit(
          null,
          'subcategory_deleted',
          req.dbUser.id,
          { subcategory },
          `Deleted subcategory: ${subcategory.name}`
        );
      });
      
      res.json({ message: 'Subcategory deleted successfully' });
    } catch (error) {
      if (error instanceof ConflictError) {
        return res.status(409).json({ message: error.message });
      }
      logger.error('Error deleting subcategory:', error);
      res.status(500).json({ message: 'Failed to delete subcategory' });
    }
  }));
  
  // --- Sub-subcategory Management Routes ---
  
  // GET /api/admin/sub-subcategories - List all sub-subcategories (optionally filtered by subcategory)
  app.get('/api/admin/sub-subcategories', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const subcategoryId = req.query.subcategoryId ? parseInt(req.query.subcategoryId as string) : undefined;
      
      const subSubcategories = await categoryRepo.listSubSubcategories(subcategoryId);
      
      // D05: parent-chain-scoped display counts in one query (delete guards stay name-global).
      const resourceCounts = await categoryRepo.getScopedSubSubcategoryResourceCounts();
      const heldCounts = await countResourcesByName("subSubcategory");
      const subSubcategoriesWithCounts = subSubcategories.map((subSub) => (
        { ...subSub, resourceCount: resourceCounts[subSub.id] ?? 0, blockingCount: heldCounts.get(subSub.name) ?? 0 }
      ));
      
      res.json(subSubcategoriesWithCounts);
    } catch (error) {
      logger.error('Error fetching sub-subcategories:', error);
      res.status(500).json({ message: 'Failed to fetch sub-subcategories' });
    }
  }));
  
  // POST /api/admin/sub-subcategories - Create a new sub-subcategory
  app.post('/api/admin/sub-subcategories', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const { insertSubSubcategorySchema } = await import('@shared/schema');
      
      const validationResult = insertSubSubcategorySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      const subcategoryId = validationResult.data.subcategoryId;
      if (!subcategoryId) {
        return res.status(400).json({ message: 'Subcategory ID is required', fieldErrors: { subcategoryId: 'Choose a parent subcategory' } });
      }
      
      const subcategory = await categoryRepo.getSubcategory(subcategoryId);
      if (!subcategory) {
        return res.status(404).json({ message: 'Parent subcategory not found' });
      }
      
      // BUG-003 (run19): block creating a duplicate-name/slug row under a
      // different parent — per-import copies fragment the taxonomy (HLS x11).
      const globalDup = await categoryRepo.findSubSubcategoryDuplicateGlobal(
        validationResult.data.name,
        validationResult.data.slug,
      );
      if (globalDup) {
        throw new ConflictError(`A sub-subcategory named "${globalDup.name}" (slug "${globalDup.slug}") already exists (id ${globalDup.id}). Reuse the existing one or choose a unique name and slug.`);
      }
      
      const newSubSubcategory = await runInTransaction(async () => {
        const newSubSubcategory = await categoryRepo.createSubSubcategory(validationResult.data);
        await auditRepo.logResourceAudit(
          null,
          'sub_subcategory_created',
          req.dbUser.id,
          { subSubcategory: newSubSubcategory },
          `Created sub-subcategory: ${newSubSubcategory.name} under ${subcategory.name}`
        );
        return newSubSubcategory;
      });
      
      res.status(201).json(newSubSubcategory);
    } catch (error) {
      logger.error('Error creating sub-subcategory:', error);
      if (sendTaxonomyConflict(res, error)) return;
      
      if (error instanceof Error && error.message.includes('already exists')) {
        return res.status(409).json({ message: error.message });
      }
      
      res.status(500).json({ message: 'Failed to create sub-subcategory' });
    }
  }));
  
  // PATCH /api/admin/sub-subcategories/:id - Update a sub-subcategory
  app.patch('/api/admin/sub-subcategories/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const subSubcategoryId = parseInt(req.params.id);
      
      if (isNaN(subSubcategoryId)) {
        return res.status(400).json({ message: 'Invalid sub-subcategory ID' });
      }
      
      const { updateSubSubcategorySchema } = await import('@shared/schema');
      
      const validationResult = updateSubSubcategorySchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json(buildValidationEnvelope(validationResult.error));
      }
      
      const existingSubSubcategory = await categoryRepo.getSubSubcategory(subSubcategoryId);
      if (!existingSubSubcategory) {
        return res.status(404).json({ message: 'Sub-subcategory not found' });
      }
      
      if (validationResult.data.subcategoryId !== undefined && validationResult.data.subcategoryId !== null) {
        const subcategory = await categoryRepo.getSubcategory(validationResult.data.subcategoryId);
        if (!subcategory) {
          return res.status(404).json({ message: 'Parent subcategory not found' });
        }
      }
      
      const updatedSubSubcategory = await runInTransaction(async () => {
        const updatedSubSubcategory = await categoryRepo.updateSubSubcategory(subSubcategoryId, validationResult.data);
        await auditRepo.logResourceAudit(
          null,
          'sub_subcategory_updated',
          req.dbUser.id,
          { before: existingSubSubcategory, after: updatedSubSubcategory },
          describeTaxonomyChange('sub-subcategory', existingSubSubcategory, updatedSubSubcategory)
        );
        return updatedSubSubcategory;
      });
      
      res.json(updatedSubSubcategory);
    } catch (error) {
      logger.error('Error updating sub-subcategory:', error);
      if (sendTaxonomyConflict(res, error)) return;
      res.status(500).json({ message: 'Failed to update sub-subcategory' });
    }
  }));
  
  // DELETE /api/admin/sub-subcategories/:id - Delete a sub-subcategory
  app.delete('/api/admin/sub-subcategories/:id', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const subSubcategoryId = parseInt(req.params.id);
      
      if (isNaN(subSubcategoryId)) {
        return res.status(400).json({ message: 'Invalid sub-subcategory ID' });
      }
      
      const subSubcategory = await categoryRepo.getSubSubcategory(subSubcategoryId);
      if (!subSubcategory) {
        return res.status(404).json({ message: 'Sub-subcategory not found' });
      }
      
      await runInTransaction(async () => {
        await categoryRepo.deleteSubSubcategory(subSubcategoryId);
        await auditRepo.logResourceAudit(
          null,
          'sub_subcategory_deleted',
          req.dbUser.id,
          { subSubcategory },
          `Deleted sub-subcategory: ${subSubcategory.name}`
        );
      });
      
      res.json({ message: 'Sub-subcategory deleted successfully' });
    } catch (error) {
      if (error instanceof ConflictError) {
        return res.status(409).json({ message: error.message });
      }
      logger.error('Error deleting sub-subcategory:', error);
      res.status(500).json({ message: 'Failed to delete sub-subcategory' });
    }
  }));
}
