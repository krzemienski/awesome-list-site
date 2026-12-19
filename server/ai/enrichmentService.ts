import { db } from '../db';
import { sql, eq, and } from 'drizzle-orm';
import { enrichmentQueue, enrichmentJobs, resources, resourceAuditLog } from '@shared/schema';
import { EnrichmentRepository, lockOwnedJob } from '../repositories/EnrichmentRepository';
import { ResourceRepository } from '../repositories/ResourceRepository';
import { transitionResourceInTransaction, withResourcePublication } from '../repositories/resourcePublication';
import { READ_FAILURE, REVIEW, retryRead, safeReason } from './enrichmentRecovery';
import { currentHaikuResult } from './enrichmentCoverage';
import { CategoryRepository } from '../repositories/CategoryRepository';
import { fetchUrlMetadata, type UrlMetadata } from './urlScraper';
import { checkSingleLink, type SingleLinkCheck } from '../services/linkRemediation';
import { promoteEnrichmentSuggestions } from './promoteEnrichmentSuggestions';
import { classifyKindForStorage } from '../lib/resourceKinds';
import { humanizeTitle, sanitizeDescription, decodeHtmlEntities } from '../github/importHygiene';
import { tool, createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { AgentEventEmitter } from './agentEvents';
import { runAgentQuery, agentUsageFromError, isBudgetCapStop, isTurnCapStop, BUDGET_STOPPED_STATUS, TURN_STOPPED_STATUS } from './runAgentQuery';
import { startJobHeartbeat, WORKER_ID } from './jobLiveness';
import { defaultEnrichmentModel, resolveModel, type AgentRunConfig } from './agentRuntime';
import type { EnrichmentJob, EnrichmentQueueItem, InsertResource } from '@shared/schema';
import { createLogger } from "../lib/logger";

const logger = createLogger("enrichment");
const haiku55 = /(?:^|\/)claude-haiku-5-5(?:-\d{8})?$/;

type EnrichmentOutcome = 'success' | 'skipped' | 'failed';

interface QueueBatchEnrichmentOptions {
  budgetUsd: number;
  filter?: 'all' | 'unenriched';
  batchSize?: number;
  pilot?: boolean;
  startedBy?: string;
  model?: string | null;
  baseUrl?: string | null;
  authTokenEncrypted?: string | null;
  authTokenLast4?: string | null;
}

interface JobStatus {
  id: number;
  status: string;
  totalResources: number;
  processedResources: number;
  successfulResources: number;
  failedResources: number;
  skippedResources: number;
  progress: number;
  errorMessage?: string;
  startedAt?: Date;
  completedAt?: Date;
  estimatedTimeRemaining?: string;
}

// A resource pre-loaded + pre-scraped for the current agent batch. The scraped
// UrlMetadata is cached here so submit_enrichment reuses the exact scrape that
// get_pending_batch surfaced (no double fetch) and the media-preservation
// contract in buildScrapedFields is honored.
interface BatchItem {
  queueItemId: number;
  resourceId: number;
  title: string;
  description: string;
  url: string;
  category: string | null;
  subcategory: string | null;
  subSubcategory: string | null;
  /** Stored kind at batch time; null means enrichment should fill it. */
  kind: string | null;
  metadata: Record<string, any>;
  urlMetadata: UrlMetadata | null;
  linkCheck: SingleLinkCheck | null;
  submitted: boolean;
  attempted?: boolean;
  updatedAt: Date | null;
}

function preview(text: string, n = 500): string {
  const t = (text || '').trim();
  return t.length > n ? t.slice(0, n) + '…' : t;
}

/**
 * Build the scraped-metadata patch that gets merged over a resource's existing
 * metadata during enrichment.
 *
 * Media-preservation contract: only fields the scrape actually returned are
 * included, so spreading the result over existing metadata can never wipe media
 * saved by an earlier successful run (a partial re-scrape leaves old values
 * intact). ogImage + ogImageBlurhash are handled as a coupled unit:
 *  - no fresh ogImage  → neither key is written (existing image + hash preserved)
 *  - fresh ogImage + new hash → both written
 *  - fresh, CHANGED ogImage but no new hash → hash is explicitly cleared
 *    (undefined) so the stale placeholder can't outlive its image
 *  - fresh, UNCHANGED ogImage but no new hash → hash left untouched (a transient
 *    blurhash failure must not drop a good existing placeholder)
 */
export function buildScrapedFields(
  urlMetadata: UrlMetadata | null,
  existingMetadata: Record<string, any> = {}
): Record<string, any> {
  const scrapedFields: Record<string, any> = {};
  if (urlMetadata && !urlMetadata.error) {
    scrapedFields.urlScraped = true;
    scrapedFields.urlScrapedAt = new Date().toISOString();
    if (urlMetadata.ogImage) {
      scrapedFields.ogImage = urlMetadata.ogImage;
      if (urlMetadata.ogImageBlurhash) {
        scrapedFields.ogImageBlurhash = urlMetadata.ogImageBlurhash;
      } else if (urlMetadata.ogImage !== existingMetadata.ogImage) {
        // Image changed but no new blurhash → drop the stale placeholder
        // rather than keep a blur that no longer matches the image.
        scrapedFields.ogImageBlurhash = undefined;
      }
    }
    if (urlMetadata.title) scrapedFields.scrapedTitle = urlMetadata.title;
    if (urlMetadata.description) scrapedFields.scrapedDescription = urlMetadata.description;
    if (urlMetadata.ogTitle) scrapedFields.ogTitle = urlMetadata.ogTitle;
    if (urlMetadata.ogDescription) scrapedFields.ogDescription = urlMetadata.ogDescription;
    if (urlMetadata.twitterCard) scrapedFields.twitterCard = urlMetadata.twitterCard;
    if (urlMetadata.twitterImage) scrapedFields.twitterImage = urlMetadata.twitterImage;
    if (urlMetadata.favicon) scrapedFields.favicon = urlMetadata.favicon;
    if (urlMetadata.author) scrapedFields.author = urlMetadata.author;
    if (urlMetadata.keywords && urlMetadata.keywords.length > 0) {
      scrapedFields.keywords = urlMetadata.keywords;
    }
  }
  return scrapedFields;
}

interface ActiveJob {
  jobId: number;
  abortController: AbortController;
}

interface EnrichmentRunTotals {
  costUsd: number;
  tokensIn: number;
  tokensOut: number;
  turns: number;
  batches: number;
  /** A batch ended without an SDK result, so part of costUsd is estimated from streamed usage. */
  costEstimated?: boolean;
  actualModel?: string;
  unknownCost?: boolean;
  incompleteSubmission?: boolean;
}

export class EnrichmentService {
  private static instance: EnrichmentService;
  private processingJobs: Set<number> = new Set();
  private activeJobs: Map<number, ActiveJob> = new Map();
  private enrichmentRepo: EnrichmentRepository;
  private resourceRepo: ResourceRepository;

  private categoryRepo: CategoryRepository;

  private constructor() {
    this.enrichmentRepo = new EnrichmentRepository();
    this.resourceRepo = new ResourceRepository();

    this.categoryRepo = new CategoryRepository();
  }

  public static getInstance(): EnrichmentService {
    if (!EnrichmentService.instance) {
      EnrichmentService.instance = new EnrichmentService();
    }
    return EnrichmentService.instance;
  }

  // Run15 BUG-011 (architect review): the periodic orphan sweep must never
  // flip jobs that a live in-process worker still owns — startedAt is written
  // once and long enrichment runs routinely exceed the 5-minute threshold.
  public getActiveJobIds(): number[] {
    return Array.from(this.processingJobs);
  }

  async queueBatchEnrichment(options: QueueBatchEnrichmentOptions): Promise<number> {
    const {
      filter = 'unenriched',
      batchSize = 10,
      startedBy
    } = options;

    // One ordered snapshot, independent of the public listing's page cap.
    const { rows: candidates } = await db.execute<{ id: number; url: string }>(sql`
      SELECT r.id, r.url FROM resources r WHERE r.status = 'approved'
      AND coalesce(r.metadata->>'manuallyEnriched', 'false') = 'false'
      ${filter === 'unenriched' ? sql`AND NOT ${currentHaikuResult}` : sql``}
      ORDER BY r.id
    `);
    const eligible = candidates.filter(row => this.isValidUrl(row.url));
    const resourcesToEnrich = options.pilot ? eligible.slice(0, batchSize) : eligible;

    // BUG-047 (run25): one enrichment run at a time — a double-click or a
    // second admin used to silently queue a concurrent job over the same
    // resource set (duplicate spend, racing writes). Admission is atomic
    // (advisory-locked transaction in the repository), so simultaneous
    // requests cannot both pass a read-before-insert check.
    // A pending/processing row whose worker is provably gone (restart) is
    // reclaimed inside admission; only a job a live worker owns blocks.
    const job = await this.enrichmentRepo.createEnrichmentJobExclusive({
      filter,
      batchSize,
      startedBy: startedBy || undefined,
      model: options.model?.trim() || defaultEnrichmentModel(),
      baseUrl: options.baseUrl || undefined,
    }, options.budgetUsd, (id) => this.processingJobs.has(id));

    // Initialization is one transaction, and any failure marks the admitted
    // job failed before rethrowing — a job stuck in 'pending' would otherwise
    // block every future start under the single-active-job guard.
    try {
      await this.enrichmentRepo.initializeEnrichmentJob(
        job.id,
        {
          totalResources: resourcesToEnrich.length,
          status: 'pending',
          authTokenEncrypted: options.authTokenEncrypted || null,
          authTokenLast4: options.authTokenLast4 || null,
        },
        resourcesToEnrich.map((resource) => ({
          jobId: job.id,
          resourceId: resource.id,
          status: 'pending' as const,
        }))
      );
    } catch (initError: any) {
      try {
        await this.enrichmentRepo.updateEnrichmentJob(job.id, {
          status: 'failed',
          errorMessage: 'Failed to initialize job',
          completedAt: new Date(),
        });
      } catch (cleanupError) {
        logger.error(`Failed to mark job ${job.id} failed after init error:`, cleanupError);
      }
      throw initError;
    }

    logger.info('Enrichment job queued', {
      jobId: job.id,
      filter,
      resources: resourcesToEnrich.length,
      batchSize,
    });

    this.launch(job.id);
    return job.id;
  }

  async resume(id: number, fingerprint: string, budgetUsd: number, startedBy?: string) {
    const job = await this.enrichmentRepo.createEnrichmentJobExclusive({ startedBy }, budgetUsd,
      jobId => this.processingJobs.has(jobId), { id, fingerprint });
    this.launch(job.id);
    return job.id;
  }

  private launch(jobId: number) {
    this.startProcessing(jobId).catch(error => {
      logger.error(`Error processing enrichment job ${jobId}:`, error);
      this.enrichmentRepo.updateEnrichmentJobIfActive(jobId, {
        status: 'failed',
        errorMessage: safeReason(String(error)),
        completedAt: new Date()
      })
        .then((landed) => landed ? this.enrichmentRepo.closeOutQueue(jobId, 'Not processed: the job failed') : undefined)
        .catch(updateError => {
          // Previously an unhandled rejection; the job row stays as it was.
          logger.error(`Failed to mark enrichment job ${jobId} as failed:`, updateError);
        });
    });
  }

  private async startProcessing(jobId: number): Promise<void> {
    if (this.processingJobs.has(jobId)) {
      logger.info("Enrichment job already running", { jobId });
      return;
    }

    this.processingJobs.add(jobId);
    const abortController = new AbortController();
    this.activeJobs.set(jobId, { jobId, abortController });

    const totals: EnrichmentRunTotals = { costUsd: 0, tokensIn: 0, tokensOut: 0, turns: 0, batches: 0 };
    const agentLog: Array<{ role: string; content: string; timestamp: string }> = [];

    // Capture the provider echo before best-effort event persistence. A failed
    // event insert must not hide a substituted model from the save guard.
    const emitter = new class extends AgentEventEmitter {
      override emit(event: Parameters<AgentEventEmitter['emit']>[0]) {
        if (event.eventType === 'message' && event.model !== '<synthetic>') {
          totals.actualModel = event.model || undefined;
        }
        return super.emit(event);
      }
    }('enrichment', jobId);

    // Liveness heartbeat: lets another instance (or this one after a restart)
    // tell a running job from an orphaned one. If the row leaves the active
    // states under us — cancelled from another instance, or reclaimed as
    // orphaned after missed heartbeats — stop the run. The heartbeat is only
    // the fast path: every status write below lands only while the row is
    // still active, so a reclaimed or cancelled job keeps its verdict even if
    // the worker has not noticed yet.
    const stopHeartbeat = startJobHeartbeat({
      label: `enrichment:${jobId}`,
      beat: () => this.enrichmentRepo.heartbeatEnrichmentJob(jobId),
      onLost: () => abortController.abort(),
    });

    try {
      const job = await retryRead(() => this.enrichmentRepo.getEnrichmentJob(jobId));
      if (!job) {
        throw new Error(`Job ${jobId} not found`);
      }

      if (job.status === 'cancelled') {
        logger.info('Enrichment job cancelled before start', { jobId });
        return;
      }

      const started = await this.enrichmentRepo.updateEnrichmentJobIfActive(jobId, {
        status: 'processing',
        startedAt: new Date(),
        workerId: WORKER_ID,
        heartbeatAt: new Date(),
      });
      if (!started) {
        this.logDiscardedResult(jobId, 'processing');
        return;
      }

      const config: AgentRunConfig = {
        model: job.model || null,
        baseUrl: job.baseUrl || null,
        authTokenEncrypted: job.authTokenEncrypted || null,
      };
      const model = resolveModel(config, defaultEnrichmentModel());
      logger.info('Enrichment job started', { jobId, model, resources: job.totalResources ?? 0 });

      await this.processJobBatches(jobId, job.batchSize || 10, model, config, abortController, emitter, totals, agentLog);

      const updatedJob = await retryRead(() => this.enrichmentRepo.getEnrichmentJob(jobId));
      const metadata = this.buildJobMetadata(updatedJob, model, totals, agentLog);
      // SDK stall/circuit stops also abort the controller. Only the persisted
      // cancellation verdict is a deliberate user cancel.
      const cancelled = updatedJob?.status === 'cancelled';
      if (abortController.signal.aborted && !cancelled) throw new Error('Agent interrupted');
      const partial = (updatedJob?.failedResources ?? 0) > 0 ||
        (updatedJob?.successfulResources ?? 0) + (updatedJob?.skippedResources ?? 0) !== job.totalResources;
      const finalStatus = cancelled ? 'cancelled' : partial ? 'failed' : 'completed';
      const finished = await this.enrichmentRepo.updateEnrichmentJobIfActive(jobId, {
        status: finalStatus,
        errorMessage: partial ? (totals.incompleteSubmission ? REVIEW : READ_FAILURE) : null,
        completedAt: new Date(),
        metadata,
      });
      if (!finished) {
        // Reclaimed or cancelled while we ran: record usage, keep its verdict.
        // Whoever set that verdict already closed out the queue.
        await this.enrichmentRepo.updateEnrichmentJob(jobId, { metadata });
        this.logDiscardedResult(jobId, finalStatus);
        return;
      }
      logger.info('Enrichment job finished', {
        jobId,
        status: finalStatus,
        processed: updatedJob?.processedResources ?? 0,
        succeeded: updatedJob?.successfulResources ?? 0,
        failed: updatedJob?.failedResources ?? 0,
        costUsd: Number(totals.costUsd.toFixed(4)),
      });
      // A completed run drained its queue; a cancelled one leaves items behind.
      await this.enrichmentRepo.closeOutQueue(jobId, 'Not processed: the job was cancelled');
    } catch (error: any) {
      // A failed batch still spent tokens; fold its reported usage into the totals.
      const usage = agentUsageFromError(error);
      if (usage) {
        totals.turns += usage.numTurns;
        totals.tokensIn += usage.tokensIn;
        totals.tokensOut += usage.tokensOut;
        totals.costUsd += usage.totalCostUsd;
        if (usage.costBasis === 'unknown') totals.unknownCost = true;
        if (usage.costBasis !== 'reported') totals.costEstimated = true;
      }
      const cur = await retryRead(() => this.enrichmentRepo.getEnrichmentJob(jobId));
      if (!usage && cur?.metadata?.inFlight === true) totals.unknownCost = true;
      agentLog.push({ role: 'error', content: safeReason(String(error)) ?? "Job failed", timestamp: new Date().toISOString() });
      // BUG-013 (run25): status must reflect the work, not just the exception.
      // A run that already processed its whole target (all successes) and then
      // hit an error during wrap-up is 'completed' (errorMessage retained);
      // only runs with unfinished/failed work are 'failed'.
      const total = cur?.totalResources || 0;
      const processed = cur?.processedResources || 0;
      const failedItems = cur?.failedResources || 0;
      const finishedAllWork = total > 0 && processed === total && failedItems === 0 && cur?.successfulResources === total;
      // A batch that hit its configured USD cap is a budget stop, not a crash:
      // give it a distinct status so admins can tell "spent its allowance"
      // from "broke".
      const budgetStop = isBudgetCapStop(error);
      const turnStop = isTurnCapStop(error);
      const status = budgetStop ? BUDGET_STOPPED_STATUS : turnStop ? TURN_STOPPED_STATUS :
        finishedAllWork && !totals.unknownCost && !totals.costEstimated && totals.costUsd > 0 && totals.tokensOut > 0 ? 'completed' : 'failed';
      const errorMetadata = this.buildJobMetadata(cur, cur?.model || defaultEnrichmentModel(), totals, agentLog);
      const ended = await this.enrichmentRepo.updateEnrichmentJobIfActive(jobId, {
        status,
        errorMessage: budgetStop ? 'Batch budget reached' : turnStop ? 'Batch turn cap reached' : safeReason(String(error)),
        completedAt: new Date(),
        metadata: errorMetadata,
      });
      if (!ended) {
        await this.enrichmentRepo.updateEnrichmentJob(jobId, { metadata: errorMetadata });
        this.logDiscardedResult(jobId, status);
        return;
      }
      await this.enrichmentRepo.closeOutQueue(
        jobId,
        budgetStop ? 'Not processed: the job stopped at its budget cap' : turnStop ? 'Not processed: the job stopped at its turn cap' : 'Not processed: the job failed',
      );
      logger[status === 'failed' ? 'error' : 'warn']('Enrichment job ended with an error', {
        jobId,
        status,
        processed,
        failed: failedItems,
        reason: error.message,
      }, ...(status === 'failed' ? [error] : []));
    } finally {
      stopHeartbeat();
      this.processingJobs.delete(jobId);
      this.activeJobs.delete(jobId);
    }
  }

  private logDiscardedResult(jobId: number, attemptedStatus: string): void {
    logger.warn('enrichment job reclaimed or cancelled; worker result discarded', { jobId, attemptedStatus });
  }

  private buildJobMetadata(
    job: EnrichmentJob | undefined,
    model: string,
    totals: EnrichmentRunTotals,
    agentLog: Array<{ role: string; content: string; timestamp: string }>,
  ): Record<string, any> {
    return {
      ...(job?.metadata || {}),
      inFlight: false,
      agent: {
        model: totals.actualModel ?? model,
        requestedModel: model,
        batches: totals.batches,
        turns: totals.turns,
        totalInputTokens: totals.tokensIn,
        totalOutputTokens: totals.tokensOut,
        estimatedCostUsd: totals.costUsd.toFixed(4),
        costBasis: totals.unknownCost ? 'unknown' : totals.costEstimated ? 'lower_bound' : 'reported',
      },
      // Keep only the most recent lines; agent_events holds the full structured trace.
      agentLog: agentLog.slice(-100),
    };
  }

  private async processJobBatches(
    jobId: number,
    batchSize: number,
    model: string,
    config: AgentRunConfig,
    abortController: AbortController,
    emitter: AgentEventEmitter,
    totals: EnrichmentRunTotals,
    agentLog: Array<{ role: string; content: string; timestamp: string }>,
  ): Promise<void> {
    while (true) {
      if (abortController.signal.aborted) break;

      const job = await retryRead(() => this.enrichmentRepo.getEnrichmentJob(jobId));
      if (!job || (job.status !== 'pending' && job.status !== 'processing')) {
        logger.info("Enrichment job stopped between batches", { jobId, reason: "cancelled, reclaimed or not found" });
        break;
      }

      const pendingItems = await retryRead(() => this.enrichmentRepo.getPendingEnrichmentQueueItems(jobId, batchSize));
      if (pendingItems.length === 0) break;
      const budget: unknown = job.metadata?.budgetUsd;
      if (typeof budget !== 'number' || !Number.isFinite(budget) || budget - totals.costUsd < 0.01) {
        throw Object.assign(new Error('Job budget reached'), { agentSubtype: 'error_max_budget_usd' });
      }

      // Prepare the batch: load resources, apply skip rules, pre-scrape.
      const batch = await this.prepareBatch(jobId, pendingItems, job.filter, abortController.signal);

      if (batch.length === 0) {
        // Every pending item in this window was skipped/failed during prep.
        continue;
      }

      if (abortController.signal.aborted) break;
      await this.enrichmentRepo.claimBatch(jobId, batch.map(item => item.queueItemId));
      if (abortController.signal.aborted) break;
      totals.actualModel = undefined;
      await this.runEnrichmentBatch(jobId, batch, model, config, abortController, emitter, totals, agentLog, budget - totals.costUsd);

      if (abortController.signal.aborted) break;
      // No automatic replay after dispatch. A lost commit acknowledgement
      // leaves a completed row; the conditional transition below then does nothing.
      for (const item of batch) {
        if (!item.submitted) totals.incompleteSubmission = true;
        if (!item.submitted) await this.settle(jobId, item.queueItemId, item.resourceId, 'failed', REVIEW, 'processing');
      }

      await this.delay(1500);
    }
  }

  /**
   * Load each pending queue item's resource, apply the skip rules (invalid URL /
   * manually curated / missing resource) directly, and pre-scrape the survivors
   * so the agent works from real page content.
   */
  private async prepareBatch(jobId: number, pendingItems: EnrichmentQueueItem[], filter: string | null, signal: AbortSignal): Promise<BatchItem[]> {
    const enrichable: BatchItem[] = [];

    for (const queueItem of pendingItems) {
      if (signal.aborted) break;
      let resource;
      try {
        if (filter === 'unenriched') {
          const check = await retryRead(() => db.execute<{ complete: boolean }>(sql`
            SELECT ${currentHaikuResult} AS complete FROM resources r WHERE r.id = ${queueItem.resourceId}
          `), queueItem.resourceId);
          if (check.rows[0]?.complete) {
            await this.settle(jobId, queueItem.id, queueItem.resourceId, 'skipped', 'Already enriched');
            continue;
          }
        }
        resource = await retryRead(() => this.resourceRepo.getResource(queueItem.resourceId), queueItem.resourceId);
      } catch {
        await this.settle(jobId, queueItem.id, queueItem.resourceId, 'failed', READ_FAILURE);
        continue;
      }
      const metadata = resource?.metadata ?? {};
      if (resource?.status !== 'approved' || !this.isValidUrl(resource.url) || metadata.manuallyEnriched) {
        await this.settle(jobId, queueItem.id, queueItem.resourceId, 'skipped', 'No longer eligible');
        continue;
      }

      const [urlMetadata, linkCheck] = await Promise.all([
        fetchUrlMetadata(resource.url).catch((error: unknown) => {
          logger.error(`Error fetching URL metadata for ${resource.url}:`, error);
          return null;
        }),
        checkSingleLink(resource.url).catch((error: unknown) => {
          logger.error(`Link check failed for ${resource.url}:`, error);
          return null;
        }),
      ]);

      enrichable.push({
        queueItemId: queueItem.id,
        resourceId: resource.id,
        title: resource.title,
        description: resource.description || '',
        url: resource.url,
        category: resource.category,
        subcategory: resource.subcategory,
        subSubcategory: resource.subSubcategory,
        kind: resource.kind ?? null,
        metadata,
        urlMetadata,
        linkCheck,
        submitted: false,
        updatedAt: resource.updatedAt,
      });
    }

    return enrichable;
  }

  /**
   * ONE Claude Agent SDK run per batch. The orchestrator pulls the batch via the
   * get_pending_batch tool and calls submit_enrichment for each resource; the
   * tool does the deterministic scrape-merge + hierarchy promotion + persistence.
   */
  private async runEnrichmentBatch(
    jobId: number,
    batch: BatchItem[],
    model: string,
    config: AgentRunConfig,
    abortController: AbortController,
    emitter: AgentEventEmitter,
    totals: EnrichmentRunTotals,
    agentLog: Array<{ role: string; content: string; timestamp: string }>,
    remainingBudget: number,
  ): Promise<void> {
    const byResourceId = new Map<number, BatchItem>();
    for (const item of batch) byResourceId.set(item.resourceId, item);

    const addLog = async (role: string, content: string) => {
      const stored = content.length > 8000 ? content.slice(0, 8000) + `\n…[truncated]` : content;
      agentLog.push({ role, content: stored, timestamp: new Date().toISOString() });
      logger.info(`Agent ${role}: ${content}`, { jobId });
    };
    const emitCall = (name: string, input: any) =>
      emitter.emit({ actor: 'orchestrator', actorType: 'orchestrator', eventType: 'tool_call', targetActor: name, summary: preview(JSON.stringify(input)) });
    const emitResult = (name: string, out: string, ms: number) =>
      emitter.emit({ actor: name, actorType: 'tool', eventType: 'tool_result', targetActor: 'orchestrator', summary: preview(out), durationMs: ms });

    const getPendingBatch = tool(
      'get_pending_batch',
      'Return the resources awaiting enrichment in this batch, with the scraped page title/description/keywords and the current categorization. Call this ONCE at the start.',
      {},
      async () => {
        const started = Date.now();
        await emitCall('get_pending_batch', { count: batch.filter(b => !b.submitted).length });
        const resourcesOut = batch
          .filter(b => !b.submitted)
          .map(b => ({
            resourceId: b.resourceId,
            title: b.title,
            description: preview(b.description, 400),
            url: b.url,
            current_category: b.category || null,
            current_subcategory: b.subcategory || null,
            current_sub_subcategory: b.subSubcategory || null,
            scraped_title: b.urlMetadata?.error ? null : preview(b.urlMetadata?.title || '', 200) || null,
            scraped_description: b.urlMetadata?.error ? null : preview(b.urlMetadata?.description || '', 400) || null,
            keywords: b.urlMetadata?.keywords?.slice(0, 12) || [],
          }));
        const text = JSON.stringify({ count: resourcesOut.length, resources: resourcesOut });
        await emitResult('get_pending_batch', `${resourcesOut.length} resources`, Date.now() - started);
        return { content: [{ type: 'text', text }] };
      },
    );

    const submitEnrichment = tool(
      'submit_enrichment',
      'Persist your categorization for ONE resource from the batch. Call once per resource.',
      {
        resourceId: z.number().describe('The resourceId from get_pending_batch'),
        tags: z.array(z.string().trim().min(1)).min(3).max(5).describe('3-5 relevant tags (video technologies, codecs, streaming, processing features)'),
        category: z.string().trim().min(1).describe('Primary category (e.g. Video Processing, Streaming, Codecs, Players, Editing). Prefer an existing category from the guidance list.'),
        subcategory: z.string().optional().describe('Subcategory if applicable'),
        subSubcategory: z.string().optional().describe('Sub-subcategory (more specific topic) if applicable'),
        confidence: z.number().min(1).max(100).describe('Confidence 1-100 in this categorization'),
      },
      async (input) => {
        const started = Date.now();
        await emitCall('submit_enrichment', { resourceId: input.resourceId, category: input.category, confidence: input.confidence });
        const item = byResourceId.get(input.resourceId);
        let text: string;
        if (!item) {
          text = JSON.stringify({ saved: false, reason: `resourceId ${input.resourceId} is not part of this batch` });
        } else if (item.attempted || abortController.signal.aborted) {
          text = JSON.stringify({ saved: false, reason: 'already submitted' });
        } else {
          item.attempted = true;
          try {
            if (!totals.actualModel || (haiku55.test(model) && !haiku55.test(totals.actualModel))) {
              throw new Error('Unexpected model');
            }
            await this.applyEnrichment(jobId, item, {
              tags: input.tags || [],
              category: input.category,
              subcategory: input.subcategory,
              subSubcategory: input.subSubcategory,
              confidence: input.confidence,
            }, totals.actualModel);
            item.submitted = true;
            const remaining = batch.filter(b => !b.submitted).length;
            text = JSON.stringify({ saved: true, remaining });
            await addLog('enriched', `Resource ${item.resourceId} "${item.title}" → ${input.category}${input.subcategory ? ' › ' + input.subcategory : ''} (confidence ${input.confidence})`);
          } catch (error) {
            logger.error('Enrichment save not confirmed', { jobId, resourceId: item.resourceId }, error);
            text = JSON.stringify({ saved: false, reason: 'Save not confirmed. Do not retry.' });
          }
        }
        await emitResult('submit_enrichment', text, Date.now() - started);
        return { content: [{ type: 'text', text }] };
      },
    );

    const mcpServer = createSdkMcpServer({ name: 'enrichment', version: '1.0.0', tools: [getPendingBatch, submitEnrichment] });

    const taxonomyHint = await this.buildTaxonomyHint();
    const systemPrompt =
`You are the ENRICHMENT agent for an "awesome video" curated resource database (video streaming, codecs, players, infrastructure, tools). Your job is to categorize and tag resources.

YOUR TOOLS (in-process):
- get_pending_batch — returns the resources to enrich in this batch, each with its scraped page title/description/keywords and current categorization. Call ONCE.
- submit_enrichment — save your categorization (tags + category + optional subcategory/sub-subcategory + confidence) for ONE resource.

WORKFLOW:
1. Call get_pending_batch once to see every resource in the batch.
2. For EACH resource: read its title, description and scraped page content, then decide:
   - 3-5 relevant tags (video technologies, codecs, streaming, processing features).
   - A primary category. Prefer an EXISTING category/subcategory from the guidance below over inventing a new one.
   - A subcategory and sub-subcategory when a more specific fit clearly applies.
   - A confidence score from 1-100.
3. Call submit_enrichment for that resource with your decision.
4. Repeat until you have submitted EVERY resource returned by get_pending_batch, then stop.

RULES:
- Process ALL resources in the batch — do not stop early.
- Base your tags and categories on the ACTUAL title/description/scraped content. Never invent facts about a resource.
- Prefer specific, accurate categories over generic ones. Reuse existing taxonomy paths when they fit.

==== EXISTING TAXONOMY (prefer these paths) ====
${taxonomyHint}`;

    const items = batch.length;
    const maxTurns = Math.min(80, items * 4 + 12);
    const maxBudgetUsd = Math.min(remainingBudget, 2.0, +(items * 0.03 + 0.05).toFixed(2));

    await addLog('system', `Enrichment batch started. Model: ${model}, Items: ${items}, Budget: $${maxBudgetUsd}, Max turns: ${maxTurns}${config.baseUrl ? `, Base URL: ${config.baseUrl}` : ''}`);

    const result = await runAgentQuery({
      jobType: 'enrichment',
      jobId,
      emitter,
      prompt: `Enrich the ${items} resource${items === 1 ? '' : 's'} in this batch. Start by calling get_pending_batch.`,
      systemPrompt,
      model,
      config,
      mcpServers: { enrichment: mcpServer },
      allowedTools: ['mcp__enrichment__get_pending_batch', 'mcp__enrichment__submit_enrichment'],
      // Single-agent flow: no delegation, no web access.
      extraDisallowedTools: [
        'WebSearch', 'Task', 'Agent', 'TaskCreate', 'TaskGet', 'TaskList', 'TaskOutput', 'TaskStop', 'TaskUpdate', 'SendMessage', 'ReportFindings',
      ],
      maxTurns,
      maxBudgetUsd,
      abortController,
      log: addLog,
    });

    totals.batches += 1;
    totals.turns += result.numTurns;
    totals.tokensIn += result.tokensIn;
    totals.tokensOut += result.tokensOut;
    totals.costUsd += result.totalCostUsd;
    if (result.costBasis === 'unknown') totals.unknownCost = true;
    if (result.costBasis !== 'reported') totals.costEstimated = true;

    const submitted = batch.filter(b => b.submitted).length;
    await addLog('system', `Batch ${result.aborted ? 'cancelled' : (result.subtype || 'done')}: ${submitted}/${items} enriched, turns ${result.numTurns}, cost $${result.totalCostUsd.toFixed(4)}`);

    // Persist running aggregates so the admin UI reflects progress mid-job.
    const cur = await retryRead(() => this.enrichmentRepo.getEnrichmentJob(jobId));
    await this.enrichmentRepo.updateEnrichmentJob(jobId, {
      metadata: this.buildJobMetadata(cur, model, totals, agentLog),
    });

    if (result.aborted) {
      if (!abortController.signal.aborted) throw new Error('Agent interrupted');
      return;
    }
    // The SDK can also RETURN (not throw) a budget-cap result. With items of
    // this batch still unsubmitted, the next loop pass would re-run them and
    // pay again; stop the job here so processJob records budget_stopped.
    // Usage is already folded into totals above, so the error carries none.
    if (isBudgetCapStop(result) || result.totalCostUsd > remainingBudget) {
      const stop = new Error(
        `Reached maximum budget (${maxBudgetUsd}) for an enrichment batch with ${submitted}/${items} enriched`,
      ) as Error & { agentSubtype?: string; agentTerminalReason?: string };
      stop.agentSubtype = 'error_max_budget_usd';
      if (result.terminalReason) stop.agentTerminalReason = result.terminalReason;
      throw stop;
    }
    // Same for a returned turn-cap result: re-running the unsubmitted items
    // would pay again, so stop the job and record turn_stopped.
    if (isTurnCapStop(result)) {
      const stop = new Error(
        `Reached maximum number of turns (${maxTurns}) for an enrichment batch with ${submitted}/${items} enriched`,
      ) as Error & { agentSubtype?: string };
      stop.agentSubtype = 'error_max_turns';
      throw stop;
    }
    if (!totals.actualModel || (haiku55.test(model) && !haiku55.test(totals.actualModel))) {
      throw new Error('Unexpected model');
    }
    if (result.costBasis !== 'reported' || !(result.totalCostUsd > 0) || !result.tokensOut) {
      totals.unknownCost = true;
      throw new Error(REVIEW);
    }
    if (!submitted) {
      throw new Error('Model produced no confirmed saves. Check the endpoint and tool support.');
    }
  }

  /**
   * Deterministic persistence for one enriched resource: merge the scraped
   * fields, promote hierarchy suggestions (blanks only), backfill title/description,
   * write the resource + audit log, and advance the queue-item + job counters.
   */
  private async applyEnrichment(
    jobId: number,
    item: BatchItem,
    ai: { tags: string[]; category: string; subcategory?: string; subSubcategory?: string; confidence: number },
    model: string,
  ): Promise<void> {
    // Tool contract is a 1-100 scale, so always normalize by 100 (a model
    // sending 1 = lowest, not 100%). Clamp to guard out-of-range values.
    const confidence01 = Math.max(0, Math.min(1, (ai.confidence || 0) / 100));

    // Task #248: decode entity-escaped LLM output ("A &amp; B") before the
    // suggestions are stashed in metadata or promoted onto hierarchy columns.
    if (ai.category) ai.category = decodeHtmlEntities(ai.category);
    if (!ai.category.trim() || new Set(ai.tags.map(tag => tag.toLowerCase())).size !== ai.tags.length) throw new Error(REVIEW);
    if (ai.subcategory) ai.subcategory = decodeHtmlEntities(ai.subcategory);
    if (ai.subSubcategory) ai.subSubcategory = decodeHtmlEntities(ai.subSubcategory);

    const scrapedFields = buildScrapedFields(item.urlMetadata, item.metadata);
    // Same verdict a scheduled scan would reach; a dead link is hidden by the
    // next scans' remediation, never by enrichment alone.
    if (item.linkCheck) scrapedFields.linkCheck = item.linkCheck;

    const enhancedMetadata = {
      ...item.metadata,
      aiEnriched: true,
      aiEnrichedAt: new Date().toISOString(),
      suggestedTags: ai.tags,
      suggestedCategory: ai.category,
      suggestedSubcategory: ai.subcategory,
      suggestedSubSubcategory: ai.subSubcategory,
      confidence: confidence01,
      aiModel: model,
      ...scrapedFields,
    };

    // Promote AI tags into the live `tags` field when the resource has none.
    const existingTags = (item.metadata as Record<string, unknown> | null | undefined)?.tags;
    if (!(Array.isArray(existingTags) && existingTags.length > 0)) {
      const seen = new Set<string>();
      const promoted: string[] = [];
      for (const raw of ai.tags ?? []) {
        if (typeof raw !== 'string') continue;
        const tag = decodeHtmlEntities(raw).trim().replace(/\s+/g, ' ').slice(0, 50);
        const key = tag.toLowerCase();
        if (!tag || seen.has(key)) continue;
        seen.add(key);
        promoted.push(tag);
        if (promoted.length >= 5) break;
      }
      if (promoted.length > 0) (enhancedMetadata as Record<string, unknown>).tags = promoted;
    }

    const updates: Partial<InsertResource> = { metadata: enhancedMetadata };

    const hierarchyUpdates = await promoteEnrichmentSuggestions(
      this.categoryRepo,
      {
        category: item.category,
        subcategory: item.subcategory,
        subSubcategory: item.subSubcategory,
      },
      {
        category: ai.category,
        subcategory: ai.subcategory,
        subSubcategory: ai.subSubcategory,
      },
    );
    Object.assign(updates, hierarchyUpdates);

    if (!item.description || item.description.trim() === '') {
      const description = this.generateDescriptionFromUrl(item.url, item.title);
      if (description) updates.description = description;
    }

    if (!item.title.trim()) {
      const improvedTitle = this.improveTitle(item.title, item.url);
      if (improvedTitle) updates.title = improvedTitle;
    }

    // Run3 audit R3-25/26/27: enrichment must never persist slug titles,
    // HTML entities, or email bylines into the live columns.
    if (updates.title) updates.title = humanizeTitle(updates.title);
    if (updates.description) updates.description = sanitizeDescription(updates.description);

    // Task #661: a resource that still has no kind gets the classifier's
    // answer for its enriched fields. A stored kind (admin or earlier
    // classification) is never touched here.
    if (!item.kind) {
      updates.kind = classifyKindForStorage({
        title: updates.title ?? item.title,
        description: updates.description ?? item.description,
        url: item.url,
        category: updates.category ?? item.category,
        subcategory: updates.subcategory !== undefined ? updates.subcategory : item.subcategory,
        subSubcategory: updates.subSubcategory !== undefined ? updates.subSubcategory : item.subSubcategory,
        metadata: enhancedMetadata,
      });
    }

    const receipt = {
      providerModel: model, savedAt: enhancedMetadata.aiEnrichedAt, sourceUrl: item.url,
      sourceTitle: updates.title ?? item.title, sourceDescription: updates.description ?? item.description,
    };
    await withResourcePublication(async tx => {
      await lockOwnedJob(tx, jobId);
      const [claimed] = await tx.update(enrichmentQueue).set({
        status: 'completed', processedAt: new Date(), updatedAt: new Date(),
        aiMetadata: {
          ...receipt,
          suggestedTags: ai.tags, suggestedCategory: ai.category,
          suggestedSubcategory: ai.subcategory, suggestedSubSubcategory: ai.subSubcategory,
          confidence: confidence01,
        },
      }).where(and(eq(enrichmentQueue.id, item.queueItemId), eq(enrichmentQueue.jobId, jobId),
        eq(enrichmentQueue.resourceId, item.resourceId), eq(enrichmentQueue.status, 'processing')))
        .returning({ id: enrichmentQueue.id });
      if (!claimed) throw new Error('Submission no longer active');
      // Reject stale scrape snapshots, including edits that did not touch updatedAt.
      const [current] = await tx.select().from(resources).where(and(eq(resources.id, item.resourceId),
        sql`coalesce(${resources.metadata}, '{}'::jsonb) = ${JSON.stringify(item.metadata)}::jsonb`)).for('update');
      if (!current || current.updatedAt?.getTime() !== item.updatedAt?.getTime() || current.url !== item.url ||
          current.title !== item.title || (current.description ?? '') !== item.description ||
          current.category !== item.category || current.subcategory !== item.subcategory ||
          current.subSubcategory !== item.subSubcategory || current.kind !== item.kind) {
        throw new Error('Resource changed while enriching');
      }
      await transitionResourceInTransaction(tx, item.resourceId, updates, undefined, { audit: false, expectedStatus: 'approved' });
      await tx.insert(resourceAuditLog).values({ resourceId: item.resourceId, originalResourceId: item.resourceId,
        action: 'ai_enriched', changes: { jobId, queueItemId: item.queueItemId, aiResult: { ...ai, confidence: confidence01 }, updates },
        notes: 'AI enrichment completed with confidence ' + confidence01 });
      await this.bumpJobCounters(tx, jobId, 'success', item.resourceId);
    });
  }

  private async settle(jobId: number, queueId: number, resourceId: number, status: 'failed' | 'skipped', errorMessage: string, from = 'pending') {
    await retryRead(() => db.transaction(async tx => {
      await lockOwnedJob(tx, jobId);
      const [changed] = await tx.update(enrichmentQueue).set({ status, errorMessage, processedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(enrichmentQueue.jobId, jobId), eq(enrichmentQueue.id, queueId), eq(enrichmentQueue.status, from)))
        .returning({ id: enrichmentQueue.id });
      if (changed) await this.bumpJobCounters(tx, jobId, status, resourceId);
    }), resourceId);
  }

  /**
   * Advance the per-job counters for one processed resource with a single
   * SQL-atomic UPDATE. The Agent SDK can execute several submit_enrichment tool
   * calls concurrently within one assistant turn, so a read-then-write here
   * would lose increments / drop ids; DB-side `+ 1` and jsonb `||` are race-safe.
   */
  private async bumpJobCounters(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], jobId: number, outcome: EnrichmentOutcome, resourceId: number): Promise<void> {
    if (outcome === 'success') {
      await tx.update(enrichmentJobs).set({
        processedResources: sql`COALESCE(${enrichmentJobs.processedResources}, 0) + 1`,
        successfulResources: sql`COALESCE(${enrichmentJobs.successfulResources}, 0) + 1`,
        processedResourceIds: sql`COALESCE(${enrichmentJobs.processedResourceIds}, '[]'::jsonb) || ${JSON.stringify([resourceId])}::jsonb`,
      }).where(eq(enrichmentJobs.id, jobId));
    } else if (outcome === 'skipped') {
      await tx.update(enrichmentJobs).set({
        processedResources: sql`COALESCE(${enrichmentJobs.processedResources}, 0) + 1`,
        skippedResources: sql`COALESCE(${enrichmentJobs.skippedResources}, 0) + 1`,
      }).where(eq(enrichmentJobs.id, jobId));
    } else if (outcome === 'failed') {
      await tx.update(enrichmentJobs).set({
        processedResources: sql`COALESCE(${enrichmentJobs.processedResources}, 0) + 1`,
        failedResources: sql`COALESCE(${enrichmentJobs.failedResources}, 0) + 1`,
        failedResourceIds: sql`COALESCE(${enrichmentJobs.failedResourceIds}, '[]'::jsonb) || ${JSON.stringify([resourceId])}::jsonb`,
      }).where(eq(enrichmentJobs.id, jobId));
    }
  }

  /** Compact "Category › Subcategory" list to steer the agent toward existing taxonomy paths. */
  private async buildTaxonomyHint(): Promise<string> {
    try {
      const rows = await db.execute<{ category: string; subcategory: string | null }>(sql`
        SELECT c.name AS category, sc.name AS subcategory
          FROM categories c
          LEFT JOIN subcategories sc ON sc.category_id = c.id
         ORDER BY c.name, sc.name NULLS FIRST
         LIMIT 200
      `);
      const lines = rows.rows.map(r => (r.subcategory ? `  ${r.category} › ${r.subcategory}` : `  ${r.category}`));
      return lines.length ? lines.join('\n') : '  (no categories defined yet — choose sensible video/multimedia categories)';
    } catch {
      return '  (taxonomy unavailable — choose sensible video/multimedia categories)';
    }
  }

  async getJobStatus(jobId: number): Promise<JobStatus> {
    const job = await retryRead(() => this.enrichmentRepo.getEnrichmentJob(jobId));
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    const totalResources = job.totalResources || 0;
    const processedResources = job.processedResources || 0;

    const progress = totalResources > 0
      ? Math.round((processedResources / totalResources) * 100)
      : 0;

    let estimatedTimeRemaining: string | undefined;
    if (job.status === 'processing' && job.startedAt && processedResources > 0) {
      const elapsedMs = Date.now() - new Date(job.startedAt).getTime();
      const avgTimePerResource = elapsedMs / processedResources;
      const remainingResources = totalResources - processedResources;
      const estimatedRemainingMs = avgTimePerResource * remainingResources;

      const minutes = Math.floor(estimatedRemainingMs / 60000);
      const seconds = Math.floor((estimatedRemainingMs % 60000) / 1000);
      estimatedTimeRemaining = `${minutes}m ${seconds}s`;
    }

    return {
      id: job.id,
      status: job.status || 'unknown',
      totalResources: job.totalResources || 0,
      processedResources: job.processedResources || 0,
      successfulResources: job.successfulResources || 0,
      failedResources: job.failedResources || 0,
      skippedResources: job.skippedResources || 0,
      progress,
      errorMessage: safeReason(job.errorMessage) ?? undefined,
      startedAt: job.startedAt || undefined,
      completedAt: job.completedAt || undefined,
      estimatedTimeRemaining
    };
  }

  async cancelJob(jobId: number): Promise<void> {
    await this.enrichmentRepo.cancelEnrichmentJob(jobId);
    const active = this.activeJobs.get(jobId);
    if (active) active.abortController.abort();
  }

  private isValidUrl(url: string): boolean {
    try {
      return ['http:', 'https:'].includes(new URL(url).protocol);
    } catch {
      return false;
    }
  }

  private improveTitle(title: string, url: string): string | null {
    if (url.includes('github.com')) {
      const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
      if (match) {
        const repoName = match[2].replace(/\.git$/, '');
        return repoName
          .split('-')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      }
    }

    return null;
  }

  private generateDescriptionFromUrl(url: string, title: string): string | null {
    if (url.includes('github.com')) {
      return `${title} - A GitHub repository for video/multimedia development`;
    }

    const domain = this.extractDomain(url);
    if (domain) {
      return `${title} - Resource from ${domain}`;
    }

    return null;
  }

  private extractDomain(url: string): string | null {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return null;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const enrichmentService = EnrichmentService.getInstance();
