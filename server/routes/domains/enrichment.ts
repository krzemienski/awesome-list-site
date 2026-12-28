import type { Express, Request, RequestHandler, Response } from "express";
import { z } from "zod";
import type { EnrichmentJob } from "@shared/schema";
import { insecureHttpRefusal } from "@shared/validation";
import { cleanEventText, getAgentEventPage, getAgentGraph } from "../../ai/agentEvents";
import { parseAgentConfigFromRequest, stripJobAuthSecret, validateBaseUrl } from "../../ai/agentRuntime";
import { sharedLimit, totalEnrichmentSpend } from "../../ai/enrichmentBudget";
import { enrichmentProgress } from "../../ai/enrichmentProgress";
import { reconcileCounts, recoveryPlan, safeReason } from "../../ai/enrichmentRecovery";
import { enrichmentService } from "../../ai/enrichmentService";
import { createLogger } from "../../lib/logger";
import { asyncHandler } from "../../middleware/asyncHandler";
import type { EnrichmentRepository } from "../../repositories";

const logger = createLogger("ai-jobs");

const budget = z.number({ error: "Enter a spending limit of at least $0.01." }).min(0.01, "Enter a spending limit of at least $0.01.");
const startBody = z.object({
  scope: z.enum(["all", "unenriched", "selected"], { error: "Choose what to enrich." }).default("all"),
  resourceIds: z.array(z.number().int().positive()).max(500, "Choose at most 500 resources.").optional(),
  batchSize: z.number({ error: "Batch size must be a whole number from 1 to 50." }).int("Batch size must be a whole number from 1 to 50.")
    .min(1, "Batch size must be a whole number from 1 to 50.").max(50, "Batch size must be a whole number from 1 to 50.").default(10),
  budgetUsd: budget,
  allowInsecureHttp: z.boolean().optional(),
}).refine(body => body.scope !== "selected" || !!body.resourceIds?.length, "Choose at least one resource.");
const resumeBody = z.object({
  fingerprint: z.string({ error: "Refresh the run before resuming it." }), budgetUsd: budget, allowInsecureHttp: z.boolean().optional(),
});
const eventsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(200),
  afterSeq: z.coerce.number().int().optional(),
  beforeSeq: z.coerce.number().int().optional(),
});
const jobsQuery = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) });
const jobId = z.coerce.number().int().positive().max(2147483647);

function view(job: EnrichmentJob) {
  const metadata = { ...job.metadata };
  delete metadata.agentLog;
  // JSON leaves undefined keys out, so the long ID lists never reach the browser.
  return { ...stripJobAuthSecret(job), processedResourceIds: undefined, failedResourceIds: undefined, metadata, errorMessage: safeReason(job.errorMessage) };
}

/** Enrichment admin API: start, watch, cancel and resume a run. */
export function registerEnrichmentRoutes(app: Express, context: {
  isAuthenticated: RequestHandler; isAdmin: RequestHandler; enrichmentRepo: EnrichmentRepository;
}): void {
  const { enrichmentRepo } = context;
  const guard = [context.isAuthenticated, context.isAdmin];
  const refuse = (res: Response, status: number, message: string, extra = {}) => res.status(status).json({ success: false, message, ...extra });

  /** Load the run named in the path, or answer 400/404. */
  const withJob = (handler: (job: EnrichmentJob, req: Request, res: Response) => Promise<unknown>) =>
    asyncHandler(async (req, res) => {
      const id = jobId.safeParse(req.params.id);
      if (!id.success) return refuse(res, 400, "Invalid job ID");
      const job = await enrichmentRepo.getEnrichmentJob(id.data);
      if (!job) return refuse(res, 404, "Job not found");
      return handler(job, req, res);
    });

  const answerConflict = (res: Response, error: unknown): boolean => {
    const code = (error as { code?: string } | null)?.code ?? "";
    if (!(error instanceof Error) || !["ENRICHMENT_JOB_ACTIVE", "RECOVERY_CONFLICT", "NOTHING_TO_ENRICH", "ENRICHMENT_SHARED_LIMIT"].includes(code)) return false;
    refuse(res, 409, error.message, { code, leftUsd: (error as { leftUsd?: number }).leftUsd });
    return true;
  };

  app.post("/api/enrichment/start", ...guard, asyncHandler(async (req, res) => {
    const body = startBody.safeParse(req.body);
    if (!body.success) return refuse(res, 400, body.error.issues[0].message);
    const { allowInsecureHttp, ...options } = body.data;
    let agentConfig;
    try {
      agentConfig = await parseAgentConfigFromRequest(req.body);
    } catch (error) {
      return refuse(res, 400, error instanceof Error ? error.message : "Invalid agent configuration");
    }
    const insecureHttp = insecureHttpRefusal(agentConfig.baseUrl, allowInsecureHttp === true);
    if (insecureHttp) return refuse(res, 400, insecureHttp, { code: "insecure_http_unconfirmed" });
    try {
      const id = await enrichmentService.start({ ...options, ...agentConfig, startedBy: req.dbUser?.id });
      return res.json({ success: true, jobId: id });
    } catch (error) {
      if (answerConflict(res, error)) return;
      logger.error("Error starting enrichment run", error);
      return refuse(res, 500, "The run could not be started. Check the run history before trying again.");
    }
  }));

  app.get("/api/enrichment/jobs", ...guard, asyncHandler(async (req, res) => {
    const query = jobsQuery.safeParse(req.query);
    if (!query.success) return refuse(res, 400, "limit must be a positive integer between 1 and 100");
    const [jobs, spend] = await Promise.all([enrichmentRepo.listEnrichmentJobs(query.data.limit), totalEnrichmentSpend()]);
    return res.json({ success: true, jobs: (await reconcileCounts(jobs)).map(view), totalSpentUsd: spend.spentUsd, totalHeldUsd: spend.heldUsd, sharedLimit: sharedLimit(spend.committedUsd) });
  }));

  app.get("/api/enrichment/jobs/:id", ...guard, withJob(async (job, _req, res) => {
    const [[reconciled], recovery] = await Promise.all([reconcileCounts([job]), recoveryPlan(job)]);
    res.json({ success: true, job: view(reconciled), recovery: recovery?.preview ?? null });
  }));

  app.get("/api/enrichment/jobs/:id/progress", ...guard, withJob(async (job, _req, res) => res.json(await enrichmentProgress(job))));

  app.get("/api/enrichment/jobs/:id/graph", ...guard, withJob(async (job, _req, res) => res.json(await getAgentGraph("enrichment", job.id))));

  app.get("/api/enrichment/jobs/:id/events", ...guard, withJob(async (job, req, res) => {
    const query = eventsQuery.safeParse(req.query);
    if (!query.success) return refuse(res, 400, "limit must be 1-500, afterSeq and beforeSeq whole numbers");
    const events = await getAgentEventPage("enrichment", job.id, query.data);
    return res.json(events.map(event => ({ ...event, summary: cleanEventText(event.summary), detail: cleanEventText(event.detail) })));
  }));

  app.post("/api/enrichment/jobs/:id/resume", ...guard, withJob(async (job, req, res) => {
    const body = resumeBody.safeParse(req.body);
    if (!body.success) return refuse(res, 400, body.error.issues[0].message);
    if (job.baseUrl) {
      if (!job.authTokenEncrypted || insecureHttpRefusal(job.baseUrl, body.data.allowInsecureHttp === true)) {
        return refuse(res, 400, "Confirm the saved endpoint and credentials first.");
      }
      await validateBaseUrl(job.baseUrl);
    }
    try {
      const id = await enrichmentService.resume(job.id, body.data.fingerprint, body.data.budgetUsd, req.dbUser?.id);
      return res.json({ success: true, jobId: id });
    } catch (error) {
      if (answerConflict(res, error)) return;
      logger.error("Error resuming enrichment run", error);
      return refuse(res, 500, "The run could not be resumed. Check the run history before trying again.");
    }
  }));

  app.delete("/api/enrichment/jobs/:id", ...guard, withJob(async (job, _req, res) => {
    try {
      await enrichmentService.cancelJob(job.id);
      return res.json({ success: true, message: `Enrichment run ${job.id} cancelled` });
    } catch (error) {
      if (error instanceof Error && error.name === "JobConflictError") return refuse(res, 409, error.message);
      logger.error("Error cancelling enrichment run", error);
      return refuse(res, 500, "Failed to cancel the run");
    }
  }));
}
