import { and, eq, inArray, sql } from "drizzle-orm";
import { resources, type EnrichmentJob } from "@shared/schema";
import { ENRICHMENT_AGENTS, type EnrichmentScope } from "@shared/enrichmentContract";
import { db } from "../db";
import { logDatabaseError } from "../db/errors";
import { createLogger } from "../lib/logger";
import { EnrichmentRepository } from "../repositories/EnrichmentRepository";
import { AgentEventEmitter } from "./agentEvents";
import { defaultEnrichmentModel, resolveModel } from "./agentRuntime";
import { enrichBatch, prepareBatch, type AgentContext } from "./enrichmentAgent";
import { currentHaikuResult } from "./enrichmentCoverage";
import { failedItemsMessage, MAX_BATCHES_WITHOUT_SAVES, REASONS, retryRead, safeReason } from "./enrichmentRecovery";
import { EnrichmentRun } from "./enrichmentRun";
import { isJobOrphaned, startJobHeartbeat } from "./jobLiveness";
import { BUDGET_STOPPED_STATUS } from "./runAgentQuery";
import { asEstimate } from "@shared/researcherContract";

const logger = createLogger("enrichment");
const AGENTS = Array.from({ length: ENRICHMENT_AGENTS }, (_, index) => `agent-${index + 1}`);
const TAKEOVER_CHECK_MS = 30_000;

interface StartOptions {
  scope: EnrichmentScope;
  resourceIds?: number[];
  batchSize: number;
  budgetUsd: number;
  startedBy?: string;
  model?: string | null;
  baseUrl?: string | null;
  authTokenEncrypted?: string | null;
  authTokenLast4?: string | null;
}

/**
 * Runs enrichment from start to finish. One run is active at a time across all
 * servers; its agents share one queue. A resource that is not saved is tried
 * again, up to three times. When the server running it goes away, another
 * server continues the same run.
 */
class EnrichmentService {
  private readonly repo = new EnrichmentRepository();
  private readonly running = new Map<number, EnrichmentRun>();
  private takeoverTimer: NodeJS.Timeout | undefined;

  async start(options: StartOptions): Promise<number> {
    const { scope, resourceIds, budgetUsd, ...config } = options;
    const chosen = scope === "selected" ? inArray(resources.id, resourceIds ?? []) : undefined;
    const rows = scope === "unenriched"
      ? (await db.execute<{ id: number }>(sql`SELECT r.id FROM resources r WHERE r.status = 'approved' AND NOT ${currentHaikuResult} ORDER BY r.id`)).rows
      : await db.select({ id: resources.id }).from(resources).where(and(eq(resources.status, "approved"), chosen)).orderBy(resources.id);
    if (!rows.length) throw Object.assign(new Error("There is nothing to enrich in that selection."), { code: "NOTHING_TO_ENRICH" });
    const job = await this.repo.createEnrichmentJobExclusive(
      { ...config, filter: scope, model: options.model?.trim() || defaultEnrichmentModel() }, budgetUsd, { resourceIds: rows.map(row => row.id) });
    logger.info("Enrichment run created", { jobId: job.id, scope, resources: rows.length });
    this.launch(job);
    return job.id;
  }

  async resume(id: number, fingerprint: string, budgetUsd: number, startedBy?: string): Promise<number> {
    const job = await this.repo.createEnrichmentJobExclusive({ startedBy }, budgetUsd, { resume: { id, fingerprint } });
    this.launch(job);
    return job.id;
  }

  async cancelJob(jobId: number): Promise<void> {
    await this.repo.cancelEnrichmentJob(jobId);
    this.running.get(jobId)?.abort.abort();
  }

  /** Check now and then every 30 seconds for runs whose server is gone, and continue them here. */
  startTakeovers(): void {
    if (this.takeoverTimer) return;
    const check = () => void this.takeOverOrphans().catch((error: unknown) => logDatabaseError(logger, "Enrichment takeover check failed; the next check runs in 30 seconds", error));
    this.takeoverTimer = setInterval(check, TAKEOVER_CHECK_MS);
    this.takeoverTimer.unref();
    check();
  }

  private async takeOverOrphans(): Promise<void> {
    for (const job of await retryRead(() => this.repo.listActiveJobs())) {
      if (!isJobOrphaned(job, this.running.has(job.id))) continue;
      const mine = await this.repo.takeOverJob(job);
      if (!mine) continue;
      logger.warn("Continuing an enrichment run after a restart", { jobId: job.id });
      this.launch(mine, true);
    }
  }

  private launch(job: EnrichmentJob, continued = false): void {
    const model = resolveModel({ model: job.model }, defaultEnrichmentModel());
    const run = new EnrichmentRun(job, model, this.repo);
    this.running.set(job.id, run);
    // A cancel or takeover on another server shows up here as a lost heartbeat.
    const stopHeartbeat = startJobHeartbeat({
      label: `enrichment:${job.id}`,
      beat: () => retryRead(() => this.repo.heartbeatEnrichmentJob(job.id)),
      onLost: () => run.abort.abort(),
    });
    this.process(job, run, model, continued)
      .catch(async (error: unknown) => {
        logger.error("Enrichment run failed", { jobId: job.id }, error);
        run.abort.abort();
        await this.finish(run, "failed", safeReason(String(error)));
      })
      .catch((error: unknown) => logger.error("Enrichment run could not record its failure", { jobId: job.id }, error))
      .finally(() => {
        stopHeartbeat();
        this.running.delete(job.id);
      });
  }

  private async process(job: EnrichmentJob, run: EnrichmentRun, model: string, continued: boolean): Promise<void> {
    const started = await retryRead(() => this.repo.updateEnrichmentJobIfActive(job.id, { status: "processing", startedAt: job.startedAt ?? new Date() }));
    if (!started) return;
    const events = await retryRead(() => AgentEventEmitter.continuing("enrichment", job.id));
    const say = (eventType: "phase" | "lifecycle", summary: string, detail: Record<string, unknown> = {}) =>
      events.emit({ actor: "orchestrator", actorType: "orchestrator", eventType, summary, detail });
    await run.save();
    await say("lifecycle", continued ? "Continuing after a server restart" : `Started with ${AGENTS.length} agents for ${job.totalResources} resources`);
    await say("phase", "Preparing", { phase: "preparing" });

    const enterPhase = async (phase: "enriching" | "retrying" | "finishing", summary: string) => {
      if (await run.setPhase(phase)) await say("phase", summary, { phase });
    };
    const config = { model: job.model, baseUrl: job.baseUrl, authTokenEncrypted: job.authTokenEncrypted };
    const working = new Set<string>();
    await Promise.all(AGENTS.map(agent => this.workAs({ run, agent, events, repo: this.repo, model, config, scope: job.filter },
      job.batchSize ?? 10, working, enterPhase)));

    if (run.abort.signal.aborted) {
      // Cancelled, or continued by another server. Whoever did that set the outcome; only the spend is ours to record.
      await run.save();
      await say("lifecycle", "Stopped before the end");
      return;
    }
    await enterPhase("finishing", "Finishing");
    const totals = await retryRead(() => this.repo.getEnrichmentJob(job.id));
    const failed = totals?.failedResources ?? 0;
    if (run.stopped === "budget") await this.finish(run, BUDGET_STOPPED_STATUS, REASONS.budget);
    else if (run.stopped === "no_saves") await this.finish(run, "failed", REASONS.noSaves);
    else if (failed && !totals?.successfulResources) await this.finish(run, "failed", failedItemsMessage(failed));
    else await this.finish(run, "completed", failed ? failedItemsMessage(failed) : null);
    await say("lifecycle", `Finished: ${totals?.successfulResources ?? 0} saved, ${totals?.skippedResources ?? 0} skipped, ${failed} failed, ${asEstimate(`$${run.spentUsd.toFixed(4)}`)} spent`);
  }

  /** One agent: take a batch, read the pages, send it, give back what was not saved, repeat. */
  private async workAs(
    ctx: AgentContext, batchSize: number, working: Set<string>,
    enterPhase: (phase: "enriching" | "retrying", summary: string) => Promise<void>,
  ): Promise<void> {
    const { run, agent, repo, events } = ctx;
    const unreturned = new Map<number, string>();
    const giveBack = async () => {
      for (const reason of new Set(unreturned.values())) {
        const ids = [...unreturned].filter(([, why]) => why === reason).map(([id]) => id);
        await retryRead(() => repo.returnToQueue(run.jobId, ids, reason, agent));
        ids.forEach(id => unreturned.delete(id));
      }
    };

    while (!run.halted) {
      let worked = false;
      let sent = false;
      let saved = 0;
      let problem: string | null = null;
      working.add(agent);
      try {
        await giveBack();
        const claimed = await retryRead(() => repo.claimNext(run.jobId, batchSize, agent));
        if (!claimed.length) {
          working.delete(agent);
          // Another agent may still hand back resources that need another try.
          if (working.size === 0) {
            run.notify();
            break;
          }
          await run.setAgent(agent, { status: "waiting", working: [] });
          if (working.size > 0) await run.changed();
          continue;
        }
        worked = true;
        claimed.forEach(item => unreturned.set(item.id, REASONS.read));
        await (claimed.every(item => (item.retryCount ?? 0) > 1) ? enterPhase("retrying", "Trying unsaved resources again") : enterPhase("enriching", "Enriching"));
        await run.setAgent(agent, { status: "reading", working: [] });
        const batch = await prepareBatch(ctx, claimed);
        unreturned.clear();
        batch.forEach(item => unreturned.set(item.queueItemId, REASONS.notSubmitted));
        if (batch.length) {
          await run.setAgent(agent, { status: "enriching", working: batch.map(({ resource }) => ({ id: resource.id, title: resource.title })) });
          const tell = (eventType: "delegation" | "delegation_result", summary: string) =>
            events.emit({ actor: "orchestrator", actorType: "orchestrator", eventType, targetActor: agent, summary });
          await tell("delegation", `${batch.length} resources to ${agent}`);
          sent = await enrichBatch(ctx, batch);
          for (const item of batch) {
            if (item.saved) unreturned.delete(item.queueItemId);
            else unreturned.set(item.queueItemId, item.problem ?? REASONS.notSubmitted);
          }
          saved = batch.filter(item => item.saved).length;
          problem = saved < batch.length && sent && !run.abort.signal.aborted ? [...unreturned.values()][0] ?? null : null;
          await tell("delegation_result", sent ? `${agent} saved ${saved} of ${batch.length}` : `${agent} did not start: no money left under the limit`);
        }
        if (!run.halted) await giveBack();
      } catch (error) {
        if (run.abort.signal.aborted) break;
        logger.error("Enrichment batch failed", { jobId: run.jobId, agent }, error);
        sent = true;
        problem = REASONS.notSaved;
      } finally {
        working.delete(agent);
        if (worked) run.notify();
      }

      if (sent) {
        const before = run.agents[agent];
        run.batchesWithoutSaves = saved ? 0 : run.batchesWithoutSaves + 1;
        await run.setAgent(agent, { status: "waiting", working: [], batches: (before?.batches ?? 0) + 1, lastProblem: problem })
          .catch(() => undefined);
        if (run.batchesWithoutSaves >= MAX_BATCHES_WITHOUT_SAVES) run.stop("no_saves");
        else if (!saved) await this.pause(run, Math.min(60_000, 2_000 * 2 ** run.batchesWithoutSaves));
      }
    }
    await run.setAgent(agent, { status: "finished", working: [] }).catch(() => undefined);
  }

  private async pause(run: EnrichmentRun, ms: number): Promise<void> {
    const until = Date.now() + ms;
    while (!run.halted && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 500));
  }

  /** Record the outcome while the run is still ours, and close what it never reached. */
  private async finish(run: EnrichmentRun, status: string, message: string | null): Promise<void> {
    await run.save();
    const ended = await retryRead(() => this.repo.updateEnrichmentJobIfActive(run.jobId, { status, errorMessage: message, completedAt: new Date() }));
    if (!ended) return;
    logger.info("Enrichment run ended", { jobId: run.jobId, status, costUsd: run.spentUsd });
  }
}

export const enrichmentService = new EnrichmentService();
