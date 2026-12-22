import type { EnrichmentJob } from "@shared/schema";
import type { EnrichmentAgentState, EnrichmentPhase } from "@shared/enrichmentContract";
import type { EnrichmentRepository } from "../repositories/EnrichmentRepository";
import { createLogger } from "../lib/logger";
import { retryRead } from "./enrichmentRecovery";
import type { AgentRunUsage } from "./runAgentQuery";

const logger = createLogger("enrichment");
const MIN_GRANT_USD = 0.01;

/** What an agent records about itself; its saves are counted from the queue. */
type StoredAgent = Omit<EnrichmentAgentState, "saved">;

interface StoredSpend {
  model?: string; requestedModel?: string; batches?: number; turns?: number;
  totalInputTokens?: number; totalOutputTokens?: number; estimatedCostUsd?: string; assumedUsd?: number;
}

/**
 * The live state of one run: money, phase and what each agent is doing. It is
 * kept in memory by the owning server and merged into the job row in order, so
 * the agents never overwrite each other and another server can take over.
 */
export class EnrichmentRun {
  readonly jobId: number;
  readonly abort = new AbortController();
  readonly agents: Record<string, StoredAgent>;
  /** Set once the run must hand out no more work; batches already sent still finish. */
  stopped: "budget" | "no_saves" | null = null;
  batchesWithoutSaves = 0;

  private readonly limitUsd: number;
  private readonly spend: Required<StoredSpend>;
  private readonly reservations = new Map<string, number>();
  private phase: EnrichmentPhase = "preparing";
  /** When each phase was first entered. */
  private readonly phases: Partial<Record<EnrichmentPhase, string>>;
  private writes: Promise<unknown> = Promise.resolve();
  private wake: (() => void)[] = [];

  constructor(job: EnrichmentJob, model: string, private readonly repo: EnrichmentRepository) {
    this.jobId = job.id;
    this.agents = { ...(job.metadata?.agents as Record<string, StoredAgent> | undefined) };
    this.phases = { preparing: new Date().toISOString(), ...(job.metadata?.phases as Partial<Record<EnrichmentPhase, string>> | undefined) };
    this.limitUsd = Number(job.metadata?.budgetUsd);
    const before = (job.metadata?.agent ?? {}) as StoredSpend;
    // A run taken over from a dead server: nobody can learn what its last
    // requests cost, so each counts at the full amount reserved for it.
    const lost = Object.values((job.metadata?.reservations ?? {}) as Record<string, number>).reduce((sum, usd) => sum + usd, 0);
    this.spend = {
      model: before.model ?? model, requestedModel: model,
      batches: before.batches ?? 0, turns: before.turns ?? 0,
      totalInputTokens: before.totalInputTokens ?? 0, totalOutputTokens: before.totalOutputTokens ?? 0,
      estimatedCostUsd: String(Number(before.estimatedCostUsd ?? 0) + lost), assumedUsd: (before.assumedUsd ?? 0) + lost,
    };
    this.abort.signal.addEventListener("abort", () => this.notify(), { once: true });
  }

  get spentUsd() { return Number(this.spend.estimatedCostUsd); }
  get halted() { return this.abort.signal.aborted || this.stopped !== null; }

  /** Resolves at the next change that could unblock a waiting agent. */
  changed(): Promise<void> {
    if (this.abort.signal.aborted) return Promise.resolve();
    return new Promise(resolve => this.wake.push(resolve));
  }

  notify() {
    for (const resolve of this.wake.splice(0)) resolve();
  }

  stop(reason: "budget" | "no_saves") {
    this.stopped ??= reason;
    this.notify();
  }

  /**
   * Hold money for one request before it is sent, and record the hold in the
   * database first. Near the limit an agent waits for running requests to
   * report their real cost. Returns null when the limit leaves nothing to spend.
   */
  async reserve(agent: string, wantUsd: number): Promise<number | null> {
    while (!this.halted) {
      const held = [...this.reservations.values()].reduce((sum, usd) => sum + usd, 0);
      const available = this.limitUsd - this.spentUsd - held;
      if (available >= wantUsd || (this.reservations.size === 0 && available >= MIN_GRANT_USD)) {
        const grant = Number(Math.min(available, wantUsd).toFixed(4));
        this.reservations.set(agent, grant);
        const status = await this.save();
        if (status === "processing") return grant;
        this.reservations.delete(agent);
        this.abort.abort();
        return null;
      }
      if (this.reservations.size === 0) {
        this.stop("budget");
        return null;
      }
      await this.changed();
    }
    return null;
  }

  /** Replace a hold with what the request cost, or with the whole hold when the cost was never reported. */
  async settle(agent: string, usage: AgentRunUsage | null, model: string | null): Promise<void> {
    const held = this.reservations.get(agent) ?? 0;
    this.reservations.delete(agent);
    const reported = usage?.costBasis === "reported";
    const cost = reported ? usage.totalCostUsd : Math.max(held, usage?.totalCostUsd ?? 0);
    this.spend.estimatedCostUsd = String(this.spentUsd + cost);
    if (!reported) this.spend.assumedUsd += cost;
    this.spend.batches += 1;
    this.spend.turns += usage?.numTurns ?? 0;
    this.spend.totalInputTokens += usage?.tokensIn ?? 0;
    this.spend.totalOutputTokens += usage?.tokensOut ?? 0;
    if (model) this.spend.model = model;
    await this.save();
    this.notify();
  }

  async setPhase(phase: EnrichmentPhase): Promise<boolean> {
    if (this.phase === phase) return false;
    this.phase = phase;
    this.phases[phase] ??= new Date().toISOString();
    await this.save();
    return true;
  }

  async setAgent(name: string, patch: Partial<StoredAgent>): Promise<void> {
    this.agents[name] = {
      ...(this.agents[name] ?? { status: "starting", working: [], batches: 0, lastProblem: null }),
      ...patch, updatedAt: new Date().toISOString(),
    };
    await this.save();
  }

  /** Write the current state. Calls queue up; each writes what is true when its turn comes. */
  save(): Promise<string | null> {
    const write = this.writes.catch(() => undefined).then(() => retryRead(() => this.repo.mergeJobMetadata(this.jobId, {
      phase: this.phase,
      phases: this.phases,
      agents: this.agents,
      reservations: Object.fromEntries(this.reservations),
      agent: {
        ...this.spend, estimatedCostUsd: this.spentUsd.toFixed(6),
        costBasis: this.spend.assumedUsd > 0 ? "unknown" : "reported",
      },
    })));
    this.writes = write;
    write.catch((error: unknown) => logger.error("Enrichment progress write failed", { jobId: this.jobId }, error));
    return write;
  }
}
