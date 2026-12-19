/**
 * ----------------------------------------------------------------------------
 * AI-JOBS.TS - Enrichment + AI Researcher Route Registrar
 * ----------------------------------------------------------------------------
 *
 * Domain router module extracted from server/routes.ts (Task #303). It mounts
 * the admin-only AI job surfaces that were previously registered inline inside
 * registerRoutes():
 *
 *   - Enrichment API routes    (/api/enrichment/*, /api/admin/enrichment/*)
 *   - AI Researcher routes      (/api/researcher/*)
 *
 * Behavior is copied verbatim from the original inline handlers (former
 * routes.ts lines ~6704-7183); route ordering is preserved exactly. The
 * registrar accepts an `app` plus a context object supplying the shared
 * middleware, repositories, and services the handlers depend on so nothing has
 * to be re-instantiated here.
 * ----------------------------------------------------------------------------
 */

import type { Express, RequestHandler } from "express";
import { sql } from "drizzle-orm";
import { db } from "../../db";
import { enrichmentService } from "../../ai/enrichmentService";
import { reconcileCounts, recoveryPlan, safeReason } from "../../ai/enrichmentRecovery";
import type { EnrichmentJob } from "@shared/schema";
import {
  parseAgentConfigFromRequest,
  stripJobAuthSecret,
  validateBaseUrl,
} from "../../ai/agentRuntime";
import { researchPreflightMessage, resolveResearchRunConfig } from "../../ai/researchRunConfig";
import type { EnrichmentRepository } from "../../repositories";
import type { CategoryRepository } from "../../repositories";
import type { ResourceRepository } from "../../repositories";
import {
  MULTILINE_CONTROL_RE,
  BIDI_CONTROL_RE,
  BIDI_CONTROL_MESSAGE,
  SINGLE_LINE_CONTROL_RE,
  insecureHttpRefusal,
  visibleLength,
} from "@shared/validation";
import { asyncHandler } from "../../middleware/asyncHandler";
import { isUniqueViolation } from "../../errors/pgErrors";
import { createLogger } from "../../lib/logger";
import { resourceAuditLog } from "@shared/schema";

const logger = createLogger("ai-jobs");

function validBudget(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0.01;
}

function enrichmentView(job: EnrichmentJob) {
  const metadata = { ...job.metadata };
  delete metadata.agentLog;
  return { ...stripJobAuthSecret(job), metadata, errorMessage: safeReason(job.errorMessage) };
}

/**
 * Dependencies the AI job handlers need from the composing module. These mirror
 * the values that live in the registerRoutes() closure so the extracted
 * handlers keep behaving identically.
 */
export interface AiJobsRouteContext {
  isAuthenticated: RequestHandler;
  isAdmin: RequestHandler;
  enrichmentRepo: EnrichmentRepository;
  categoryRepo: CategoryRepository;
  resourceRepo: ResourceRepository;
}

/**
 * Registers the enrichment + AI researcher route surfaces onto `app`.
 * Ordering is identical to the original inline registration.
 */
export function registerAiJobsRoutes(
  app: Express,
  context: AiJobsRouteContext,
): void {
  const { isAuthenticated, isAdmin, enrichmentRepo, categoryRepo, resourceRepo } =
    context;

  // --- Enrichment API Routes ---

  // POST /api/enrichment/start - Start batch enrichment job
  app.post('/api/enrichment/start', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const { filter = 'unenriched', batchSize = 10, allowInsecureHttp, pilot, budgetUsd } = req.body as Record<string, unknown>;
      const userId = req.dbUser?.id;
      if (!validBudget(budgetUsd)) return res.status(400).json({ message: 'Enter a USD job budget of at least $0.01.' });
      if (pilot !== undefined && typeof pilot !== 'boolean') {
        return res.status(400).json({ message: 'Invalid pilot setting' });
      }
      if (filter !== 'all' && filter !== 'unenriched') {
        return res.status(400).json({ success: false, message: 'Invalid enrichment filter' });
      }

      // Run15 BUG-019 companion: the client guard alone is bypassable —
      // reject out-of-range batch sizes at the API too.
      const parsedBatchSize = Number(batchSize);
      if (!Number.isInteger(parsedBatchSize) || parsedBatchSize < 1 || parsedBatchSize > 50) {
        return res.status(400).json({
          success: false,
          message: 'Batch size must be an integer between 1 and 50.'
        });
      }

      let agentConfig;
      try {
        agentConfig = await parseAgentConfigFromRequest(req.body);
      } catch (cfgErr: any) {
        return res.status(400).json({ success: false, message: cfgErr.message || 'Invalid agent configuration' });
      }
      const insecureHttp = insecureHttpRefusal(agentConfig.baseUrl, allowInsecureHttp === true);
      if (insecureHttp) {
        return res.status(400).json({ success: false, code: 'insecure_http_unconfirmed', message: insecureHttp });
      }

      const jobId = await enrichmentService.queueBatchEnrichment({
        filter,
        batchSize: parsedBatchSize,
        pilot: pilot === true,
        budgetUsd,
        startedBy: userId,
        model: agentConfig.model,
        baseUrl: agentConfig.baseUrl,
        authTokenEncrypted: agentConfig.authTokenEncrypted,
        authTokenLast4: agentConfig.authTokenLast4,
      });
      
      res.json({
        success: true,
        jobId,
        message: 'Batch enrichment job started successfully'
      });
    } catch (error: any) {
      // BUG-047 (run25): a second concurrent run is a client conflict, not a
      // server failure — surface it as 409 with the explanatory message.
      if (error?.code === 'ENRICHMENT_JOB_ACTIVE') {
        return res.status(409).json({ success: false, message: error.message });
      }
      logger.error('Error starting enrichment job:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start enrichment job',
      });
    }
  }));
  
  // GET /api/enrichment/jobs - List all enrichment jobs
  app.get('/api/enrichment/jobs', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const rawLimit = String(req.query.limit ?? '');
      const limit = rawLimit === ''
        ? 50
        : Number(rawLimit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        return res.status(400).json({
          success: false,
          message: 'limit must be a positive integer between 1 and 100',
        });
      }
      const jobs = await enrichmentRepo.listEnrichmentJobs(limit);
      
      res.json({
        success: true,
        jobs: (await reconcileCounts(jobs)).map(enrichmentView)
      });
    } catch (error: any) {
      logger.error('Error listing enrichment jobs:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to list enrichment jobs',
      });
    }
  }));
  
  // GET /api/enrichment/jobs/:id - Get job status with progress
  app.get('/api/enrichment/jobs/:id', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const jobId = parseInt(req.params.id);
      
      if (isNaN(jobId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid job ID'
        });
      }
      
      const job = await enrichmentRepo.getEnrichmentJob(jobId);
      
      if (!job) {
        return res.status(404).json({
          success: false,
          message: 'Job not found'
        });
      }

      res.json({
        success: true,
        job: enrichmentView((await reconcileCounts([job]))[0]),
        recovery: (await recoveryPlan(job))?.preview ?? null,
      });
    } catch (error: any) {
      logger.error('Error getting job status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get job status',
      });
    }
  }));

  app.post('/api/enrichment/jobs/:id/resume', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const body = req.body as { fingerprint?: unknown; allowInsecureHttp?: boolean; budgetUsd?: unknown } | undefined;
    if (!validBudget(body?.budgetUsd)) return res.status(400).json({ message: 'Enter a USD recovery budget of at least $0.01.' });
    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647 || typeof body?.fingerprint !== 'string') {
      return res.status(400).json({ message: 'Preview recovery before resuming.' });
    }
    try {
      const source = await enrichmentRepo.getEnrichmentJob(id);
      if (!source) return res.status(404).json({ message: 'Job not found' });
      if (source.baseUrl) {
        if (!source.authTokenEncrypted || insecureHttpRefusal(source.baseUrl, body.allowInsecureHttp === true)) {
          return res.status(400).json({ message: 'Confirm the saved endpoint and credentials first.' });
        }
        await validateBaseUrl(source.baseUrl);
      }
      const jobId = await enrichmentService.resume(id, body.fingerprint, body.budgetUsd, req.dbUser?.id);
      res.json({ success: true, jobId });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (error instanceof Error && (code === 'RECOVERY_CONFLICT' || code === 'ENRICHMENT_JOB_ACTIVE')) {
        return res.status(409).json({ message: error.message });
      }
      logger.error('Recovery admission failed', error);
      res.status(500).json({ message: 'Could not confirm recovery. Refresh job history before retrying.' });
    }
  }));

  app.get('/api/enrichment/jobs/:id/events', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const jobId = parseInt(req.params.id);
      if (Number.isNaN(jobId)) return res.status(400).json({ message: 'Invalid job ID' });
      if (!(await enrichmentRepo.getEnrichmentJob(jobId))) {
        return res.status(404).json({ message: 'Job not found' });
      }
      const { getAgentEvents } = await import('../../ai/agentEvents');
      const afterSeq = req.query.afterSeq !== undefined ? parseInt(req.query.afterSeq as string) : undefined;
      const events = await getAgentEvents('enrichment', jobId, afterSeq);
      res.json(events.map(event => /failed query:|params:|(?:select|insert into|update) ".*"/i.test(JSON.stringify(event))
        ? { ...event, summary: 'Database operation failed. Review job progress.', detail: {} } : event));
    } catch {
      res.status(500).json({ message: 'Failed to get agent events' });
    }
  }));
  
  // DELETE /api/enrichment/jobs/:id - Cancel a job
  app.delete('/api/enrichment/jobs/:id', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const jobId = Number(req.params.id);
      
      // int4 job ids: anything else can never exist and would surface as a
      // Postgres range error (500) instead of a client error.
      if (!Number.isInteger(jobId) || jobId <= 0 || jobId > 2147483647) {
        return res.status(400).json({
          success: false,
          message: 'Invalid job ID'
        });
      }
      
      await enrichmentService.cancelJob(jobId);
      
      res.json({
        success: true,
        message: `Enrichment job ${jobId} cancelled successfully`
      });
    } catch (error: any) {
      logger.error('Error cancelling job:', error);
      if (error?.name === 'JobNotFoundError' || error?.name === 'JobConflictError') {
        return res.status(error.name === 'JobNotFoundError' ? 404 : 409).json({ success: false, message: error.message });
      }
      res.status(500).json({
        success: false,
        message: 'Failed to cancel job',
      });
    }
  }));

  // POST /api/admin/enrichment/backfill-suggestions
  // One-shot backfill: take resources that were enriched BEFORE task #59
  // (so their AI category/subcategory guesses sit only in
  // `metadata.suggestedCategory` / `suggestedSubcategory` /
  // `suggestedSubSubcategory`) and promote those guesses onto the real
  // hierarchy columns via `promoteEnrichmentSuggestions`, auto-creating any
  // implied `sub_subcategories` rows. Idempotent — safe to re-run; only
  // touches rows where a corresponding hierarchy column is still blank.
  app.post('/api/admin/enrichment/backfill-suggestions', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const { promoteEnrichmentSuggestions } = await import('../../ai/promoteEnrichmentSuggestions');

      const candidates = await db.execute(sql`
        SELECT id, category, subcategory, sub_subcategory AS "subSubcategory", metadata
        FROM resources
        WHERE status = 'approved'
        AND (
          (metadata->>'suggestedCategory' IS NOT NULL AND length(trim(metadata->>'suggestedCategory')) > 0)
          OR (metadata->>'suggestedSubcategory' IS NOT NULL AND length(trim(metadata->>'suggestedSubcategory')) > 0)
          OR (metadata->>'suggestedSubSubcategory' IS NOT NULL AND length(trim(metadata->>'suggestedSubSubcategory')) > 0)
        )
        AND (
          category IS NULL OR length(trim(category)) = 0
          OR subcategory IS NULL OR length(trim(subcategory)) = 0
          OR sub_subcategory IS NULL OR length(trim(sub_subcategory)) = 0
        )
      `);

      const rows: any[] = (candidates as any).rows ?? (candidates as any);

      const subSubBefore = (await categoryRepo.listSubSubcategories()).length;

      let scanned = 0;
      let resourcesUpdated = 0;
      const updatedIds: number[] = [];
      const errors: { id: number; error: string }[] = [];

      for (const row of rows) {
        scanned++;
        try {
          const metadata = (row.metadata ?? {}) as Record<string, any>;
          const updates = await promoteEnrichmentSuggestions(
            categoryRepo,
            {
              category: row.category,
              subcategory: row.subcategory,
              subSubcategory: row.subSubcategory,
            },
            {
              category: metadata.suggestedCategory,
              subcategory: metadata.suggestedSubcategory,
              subSubcategory: metadata.suggestedSubSubcategory,
            },
          );

          if (Object.keys(updates).length > 0) {
            await resourceRepo.updateResource(row.id, updates, { performedBy: req.dbUser?.id });
            resourcesUpdated++;
            updatedIds.push(row.id);
          }
        } catch (err: any) {
          errors.push({ id: row.id, error: err?.message ?? String(err) });
        }
      }

      const subSubAfter = (await categoryRepo.listSubSubcategories()).length;
      const subSubcategoriesCreated = Math.max(0, subSubAfter - subSubBefore);

      const report = {
        scanned,
        resourcesUpdated,
        subSubcategoriesCreated,
        updatedIds,
        errors,
      };

      logger.info('[backfill-suggestions] report:', JSON.stringify(report));

      res.json({
        success: true,
        message: `Backfill complete: ${resourcesUpdated}/${scanned} resources updated, ${subSubcategoriesCreated} sub_subcategories created`,
        report,
      });
    } catch (error: any) {
      logger.error('Error backfilling enrichment suggestions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to backfill enrichment suggestions',
        error: error.message,
      });
    }
  }));

  // --- AI Researcher Routes ---
  async function researchScope(input: Record<string, unknown>, query = false): Promise<string[] | null> {
    let names = input.categories;
    if (query && typeof names === 'string') {
      try { names = JSON.parse(names); } catch { return null; }
    }
    const legacy = input.categoryFocus;
    if (legacy != null && legacy !== '') {
      if (names !== undefined) return null;
      names = [legacy];
    }
    if (names === undefined) return [];
    if (!Array.isArray(names) || names.length > 2 || names.some(n => typeof n !== 'string' || !n.trim() || n.length > 200 || SINGLE_LINE_CONTROL_RE.test(n) || BIDI_CONTROL_RE.test(n))) return null;
    if (!names.length) return [];
    const allowed = new Set((await categoryRepo.listCategories()).map(c => c.name));
    const selected = (names as string[]).map(n => n.trim());
    return selected.every(n => allowed.has(n)) && new Set(selected.map(n => n.toLowerCase())).size === selected.length ? selected : null;
  }
  const invalidScope = { success: false, message: 'Select up to two distinct catalog categories.' };

  app.post('/api/researcher/start', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      const body = (req.body ?? {}) as Record<string, unknown>;
      const { prompt, maxBudgetUsd, maxTurns } = body;
      const categories = await researchScope(body);
      if (!categories) return res.status(400).json(invalidScope);
      const categoryFocus = categories.join(' + ');

      // WS1 (July 30, 2026): an EMPTY/omitted prompt means "auto-generate the
      // brief server-side" (gap-aware, history-aware, rotating campaign angle).
      // A NON-empty prompt still gets the full R5-021 input contract below —
      // visible prompt (invisible Unicode runs used to pass .trim()), 4000-char
      // cap, no control characters, NUMBER types for the numeric knobs.
      let effectivePrompt: string;
      const promptIsEmpty = prompt === undefined || prompt === null || (typeof prompt === 'string' && prompt.trim() === '');
      if (promptIsEmpty) {
        const generated = await researchService.generateBrief(categories);
        effectivePrompt = generated.brief;
      } else {
        if (typeof prompt !== 'string' || prompt.trim().length < 10) {
          return res.status(400).json({ success: false, message: 'Prompt must be at least 10 characters (or left empty to auto-generate a brief)' });
        }
        if (prompt.length > 4000) {
          return res.status(400).json({ success: false, message: 'Prompt must be at most 4000 characters' });
        }
        if (MULTILINE_CONTROL_RE.test(prompt)) {
          return res.status(400).json({ success: false, message: 'Prompt must not contain control characters' });
        }
        if (BIDI_CONTROL_RE.test(prompt)) {
          return res.status(400).json({ success: false, message: `Prompt ${BIDI_CONTROL_MESSAGE}` });
        }
        if (visibleLength(prompt) < 10) {
          return res.status(400).json({ success: false, message: 'Prompt must contain at least 10 visible characters' });
        }
        effectivePrompt = prompt.trim();
      }

      // Budget/turns are UNBOUNDED per explicit owner request (July 24, 2026):
      // omitted/blank => unlimited (stored as NULL, no cap passed to the SDK).
      // When a value IS provided it still must be a sane positive number so
      // garbage like NaN/-5/5.5-turns can't silently start a run (type checks
      // from R5-021 retained; the old $100 / 100-turn ceilings and $0.25 / 5
      // floors are deliberately removed — this supersedes Run16 BUG-008 and
      // the R5-021 cost-amplification ceiling).
      let budget: string | null = null;
      if (maxBudgetUsd !== undefined && maxBudgetUsd !== null && String(maxBudgetUsd).trim() !== '') {
        const n = Number(maxBudgetUsd);
        if (typeof maxBudgetUsd !== 'number' || !Number.isFinite(n) || n <= 0) {
          return res.status(400).json({ success: false, message: 'maxBudgetUsd must be a positive number, or omitted for unlimited' });
        }
        if (n < 0.01 || Number(n.toFixed(2)) !== n) return res.status(400).json({ success: false, message: 'Budget must be in whole cents.' });
        budget = n.toFixed(2);
      }
      let turns: number | null = null;
      if (maxTurns !== undefined && maxTurns !== null && String(maxTurns).trim() !== '') {
        const n = Number(maxTurns);
        if (typeof maxTurns !== 'number' || !Number.isInteger(n) || n <= 0) {
          return res.status(400).json({ success: false, message: 'maxTurns must be a positive integer, or omitted for unlimited' });
        }
        turns = n;
      }
      const { minDurationMinutes } = body;
      let minDurationMs: number | null = null;
      if (minDurationMinutes !== undefined && minDurationMinutes !== null && String(minDurationMinutes).trim() !== '') {
        const n = Number(minDurationMinutes);
        if (typeof minDurationMinutes !== 'number' || !Number.isInteger(n) || n < 1 || n > 240) {
          return res.status(400).json({ success: false, message: 'minDurationMinutes must be a whole number from 1 to 240, or omitted for no minimum' });
        }
        minDurationMs = n * 60_000;
      }
      // Stop-after-N target: omitted/blank => no target. Bounded to the
      // per-run discovery ceiling (1000) so a typo can't demand a month-long run.
      const { targetDiscoveries, scoutModel, allowInsecureHttp } = body;
      let target: number | null = null;
      if (targetDiscoveries !== undefined && targetDiscoveries !== null && String(targetDiscoveries).trim() !== '') {
        const n = Number(targetDiscoveries);
        if (typeof targetDiscoveries !== 'number' || !Number.isInteger(n) || n <= 0 || n > 1000) {
          return res.status(400).json({ success: false, message: 'targetDiscoveries must be a positive integer up to 1000, or omitted for no target' });
        }
        target = n;
      }
      // Explicit scout model: same single-line contract as categoryFocus.
      let scout: string | null = null;
      if (scoutModel !== undefined && scoutModel !== null && scoutModel !== '') {
        if (typeof scoutModel !== 'string' || scoutModel.trim() === '' || scoutModel.length > 200 || SINGLE_LINE_CONTROL_RE.test(scoutModel)) {
          return res.status(400).json({ success: false, message: 'scoutModel must be a non-empty string of at most 200 characters' });
        }
        scout = scoutModel.trim();
      }

      let agentConfig;
      try {
        agentConfig = await parseAgentConfigFromRequest(req.body);
      } catch (cfgErr: any) {
        return res.status(400).json({ success: false, message: cfgErr.message || 'Invalid agent configuration' });
      }

      // Strict resolution for the researcher: no fallback endpoint or model,
      // and a plain-http override needs the explicit allowInsecureHttp flag.
      const resolvedConfig = resolveResearchRunConfig({
        categories,
        model: agentConfig.model,
        scoutModel: scout,
        baseUrl: agentConfig.baseUrl,
        hasAuthToken: !!agentConfig.authTokenEncrypted,
        authTokenLast4: agentConfig.authTokenLast4,
        allowInsecureHttp: allowInsecureHttp === true,
      });
      resolvedConfig.automaticBrief = promptIsEmpty;
      resolvedConfig.minDurationMs = minDurationMs;
      if (!resolvedConfig.preflight.ok) {
        return res.status(400).json({
          success: false,
          code: resolvedConfig.preflight.issues[0].code,
          message: researchPreflightMessage(resolvedConfig),
          config: resolvedConfig,
        });
      }

      const userId = req.dbUser?.id;
      const jobId = await researchService.startResearchJob({
        prompt: effectivePrompt,
        categoryFocus: categoryFocus || undefined,
        maxBudgetUsd: budget,
        maxTurns: turns,
        minDurationMs,
        startedBy: userId,
        model: agentConfig.model,
        scoutModel: scout,
        targetDiscoveries: target,
        baseUrl: agentConfig.baseUrl,
        authTokenEncrypted: agentConfig.authTokenEncrypted,
        authTokenLast4: agentConfig.authTokenLast4,
        resolvedConfig,
      });

      // Research runs spend money and create public resources, so the launch
      // belongs in the same admin audit trail as other privileged actions.
      // resourceId/originalResourceId stay null: the run is not a resource.
      await db.insert(resourceAuditLog).values({
        action: 'research_started',
        performedBy: userId ?? null,
        changes: {
          jobId,
          model: agentConfig.model ?? resolvedConfig.orchestrator.model,
          scoutModel: scout ?? resolvedConfig.scout.model,
          categoryFocus: categoryFocus || null,
          categories,
          reader: resolvedConfig.reader?.model,
          maxBudgetUsd: budget,
          maxTurns: turns,
          minDurationMs,
          targetDiscoveries: target,
          endpoint: resolvedConfig.endpoint.host,
        },
        notes: `Started research run #${jobId} (${agentConfig.model ?? resolvedConfig.orchestrator.model})`,
      });

      res.json({ success: true, jobId, message: 'Research job started', config: resolvedConfig });
    } catch (error: any) {
      // One active run at a time, on any instance: a conflict, not a failure.
      // (researchService is imported lazily, so match the error by name.)
      if (error instanceof Error && error.name === 'ResearchJobActiveError') {
        return res.status(409).json({ success: false, code: 'RESEARCH_JOB_ACTIVE', message: error.message });
      }
      logger.error('Error starting research job:', error);
      res.status(500).json({ success: false, message: error.message || 'Failed to start research job' });
    }
  }));

  // Resolved run configuration BEFORE launch (endpoint host, credential
  // source, orchestrator + scout model, override flags, preflight). Query
  // params preview overrides exactly as POST /api/researcher/start would
  // apply them; the token itself is never sent, only hasAuthToken=1.
  app.get('/api/researcher/config', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const q = req.query as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 500) : null);
    let baseUrl = str(q.baseUrl);
    let baseUrlError: string | null = null;
    if (baseUrl) {
      try {
        baseUrl = await validateBaseUrl(baseUrl);
      } catch (e) {
        baseUrlError = e instanceof Error ? e.message : 'Invalid base URL';
        baseUrl = null;
      }
    }
    const categories = await researchScope(q, true);
    if (!categories) return res.status(400).json(invalidScope);
    const config = resolveResearchRunConfig({
      categories,
      model: str(q.model),
      scoutModel: str(q.scoutModel),
      baseUrl,
      hasAuthToken: q.hasAuthToken === '1',
      authTokenLast4: null,
      allowInsecureHttp: q.allowInsecureHttp === '1',
    });
    if (baseUrlError) {
      config.preflight.issues.unshift({ code: 'invalid_base_url', message: baseUrlError });
      config.preflight.ok = false;
    }
    res.json({ success: true, config });
  }));

  // WS1 (July 30, 2026): preview the auto-generated research brief so the
  // admin can inspect/edit it in the textarea before launching.
  app.get('/api/researcher/brief', isAuthenticated, isAdmin, asyncHandler(async (_req, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      const categories = await researchScope(_req.query, true);
      if (!categories) return res.status(400).json(invalidScope);
      const { brief, angle } = await researchService.generateBrief(categories);
      res.json({ success: true, brief, angle });
    } catch (error: any) {
      logger.error('Error generating research brief:', error);
      res.status(500).json({ success: false, message: error.message || 'Failed to generate research brief' });
    }
  }));

  app.get('/api/researcher/jobs', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      // Run23 NB-039: ship the total alongside the latest-20 list so the UI
      // can say "showing latest 20 of N" instead of silently truncating.
      // R5-011 (run24): honor a bounded ?limit so the admin UI can "Load
      // more" past the latest 20 (still capped to keep responses sane).
      const rawLimit = Number.parseInt(String(req.query.limit ?? ''), 10);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(rawLimit, 1), 200)
        : 20;
      const [jobs, total, cheapestSavingRun] = await Promise.all([
        researchService.listJobs(limit),
        researchService.countJobs(),
        researchService.cheapestSavingRun().catch((error: unknown) => {
          logger.error('Error computing cheapest saving run:', error);
          return null;
        }),
      ]);
      res.json({ jobs: jobs.map(stripJobAuthSecret), total, cheapestSavingRun });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to list research jobs', error: error.message });
    }
  }));

  app.get('/api/researcher/jobs/:id', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      const job = await researchService.getJob(parseInt(req.params.id));
      if (!job) return res.status(404).json({ message: 'Job not found' });
      res.json({ ...stripJobAuthSecret(job), isActive: researchService.isJobActive(job.id) });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get job', error: error.message });
    }
  }));

  app.get('/api/researcher/jobs/:id/events', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const jobId = parseInt(req.params.id);
      if (Number.isNaN(jobId)) return res.status(400).json({ message: 'Invalid job ID' });
      const { researchService } = await import('../../ai/researchService');
      if (!(await researchService.getJob(jobId))) {
        return res.status(404).json({ message: 'Job not found' });
      }
      const { getAgentEvents } = await import('../../ai/agentEvents');
      const afterSeq = req.query.afterSeq !== undefined ? parseInt(req.query.afterSeq as string) : undefined;
      const events = await getAgentEvents('research', jobId, afterSeq);
      res.json(events);
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get agent events', error: error.message });
    }
  }));

  app.delete('/api/researcher/jobs/:id', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const jobId = Number(req.params.id);
      if (!Number.isInteger(jobId) || jobId <= 0 || jobId > 2147483647) {
        return res.status(400).json({ success: false, message: 'Invalid job ID' });
      }
      const { researchService } = await import('../../ai/researchService');
      await researchService.cancelJob(jobId);
      res.json({ success: true, message: 'Job cancelled' });
    } catch (error: any) {
      if (error?.name === 'JobNotFoundError' || error?.name === 'JobConflictError') {
        return res.status(error.name === 'JobNotFoundError' ? 404 : 409).json({ success: false, message: error.message });
      }
      res.status(500).json({ message: 'Failed to cancel job', error: error.message });
    }
  }));

  app.get('/api/researcher/discoveries', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      const jobId = req.query.jobId ? parseInt(req.query.jobId as string) : undefined;
      const discoveries = jobId
        ? await researchService.getDiscoveries(jobId)
        : await researchService.getAllPendingDiscoveries();
      res.json(discoveries);
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to get discoveries', error: error.message });
    }
  }));

  // Bulk approve: every pending discovery (optionally scoped to one job).
  // Registered before the /:id routes are matched by method+path anyway, but
  // 'approve-all' would also parse as :id — keep it above them for clarity.
  app.post('/api/researcher/discoveries/approve-all', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      const rawJobId = req.body?.jobId;
      let jobId: number | undefined;
      if (rawJobId !== undefined && rawJobId !== null && rawJobId !== '') {
        const n = Number(rawJobId);
        if (!Number.isInteger(n) || n <= 0) {
          return res.status(400).json({ success: false, message: 'jobId must be a positive integer' });
        }
        jobId = n;
      }
      // The acting admin is stamped as approvedBy + audit performer per resource.
      const result = await researchService.approveAllPendingDiscoveries(jobId, req.dbUser?.id);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to bulk-approve discoveries', error: error.message });
    }
  }));

  app.post('/api/researcher/discoveries/:id/approve', isAuthenticated, isAdmin, asyncHandler(async (req: any, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      const discovery = await researchService.approveDiscovery(parseInt(req.params.id), { actorId: req.dbUser?.id });
      res.json({ success: true, discovery });
    } catch (error: any) {
      if (error?.name === 'DiscoveryNotFoundError') {
        return res.status(404).json({ message: 'Discovery not found' });
      }
      if (error?.name === 'DiscoveryConflictError') {
        return res.status(409).json({ message: error.message });
      }
      // The duplicate pre-check runs inside the approval transaction, but a
      // concurrent create of the same URL can still win the race and trip the
      // resources.url unique index. Nothing was committed; say why.
      if (isUniqueViolation(error, 'url')) {
        return res.status(409).json({
          message: 'Another resource with this URL was just added. Nothing was approved — reject this discovery as a duplicate.',
        });
      }
      res.status(500).json({ message: 'Failed to approve discovery', error: error.message });
    }
  }));

  app.post('/api/researcher/discoveries/:id/reject', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    try {
      const { researchService } = await import('../../ai/researchService');
      const { reason } = req.body;
      const discovery = await researchService.rejectDiscovery(parseInt(req.params.id), reason);
      res.json({ success: true, discovery });
    } catch (error: any) {
      if (error?.name === 'DiscoveryNotFoundError') {
        return res.status(404).json({ message: 'Discovery not found' });
      }
      if (error?.name === 'DiscoveryConflictError') {
        return res.status(409).json({ message: error.message });
      }
      res.status(500).json({ message: 'Failed to reject discovery', error: error.message });
    }
  }));
}
