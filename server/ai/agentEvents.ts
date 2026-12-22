import { db } from "../db";
import { agentEvents, type AgentEvent } from "@shared/schema";
import { and, desc, asc, eq, gt, lt, sql } from "drizzle-orm";
import { createLogger, scrubText } from "../lib/logger";
import { logDatabaseError } from "../db/errors";

const logger = createLogger("ai-agent");

/**
 * Structured, persisted logging for the Claude Agent SDK multi-agent runs
 * (Researcher + Enrichment). Every meaningful step in a run — lifecycle,
 * assistant turns, tool calls/results, delegations to subagents, and the final
 * result — is written to the `agent_events` table with a monotonic per-run
 * sequence number so the admin log viewer and communication graph can replay
 * the run in order and attribute tokens/cost per actor.
 *
 * Persistence is best-effort: an emit failure logs to the console but never
 * throws into the run loop (a dropped log line must not fail a research job).
 */

export type JobType = "research" | "enrichment";

export type ActorType = "orchestrator" | "subagent" | "tool" | "system";

export type AgentEventType =
  | "lifecycle"
  | "message"
  | "thinking"
  | "tool_call"
  | "tool_result"
  | "delegation"
  | "delegation_result"
  | "result"
  | "error"
  // Researcher progress contract (shared/researcherContract.ts).
  | "phase"
  | "scout_start"
  | "scout_end";

export interface EmitInput {
  actor: string;
  actorType: ActorType;
  eventType: AgentEventType;
  model?: string | null;
  targetActor?: string | null;
  summary?: string | null;
  detail?: Record<string, any>;
  tokensIn?: number | null;
  tokensOut?: number | null;
  costUsd?: string | null;
  durationMs?: number | null;
}

const MAX_SUMMARY = 4000;

const DATABASE_TEXT = /failed query:|(?:select|insert into|update|delete from) "[a-z_]+"|violates [a-z-]+(?: key)? constraint|(?:relation|column) "[^"]+" (?:of relation "[^"]+" )?does not exist/i;

/** Take credentials and database text out of anything an event carries, however deeply nested. */
export function cleanEventText<T>(value: T): T;
export function cleanEventText(value: unknown): unknown {
  if (typeof value === "string") return DATABASE_TEXT.test(value) ? "A database operation failed." : scrubText(value);
  if (Array.isArray(value)) return value.map(item => cleanEventText<unknown>(item));
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cleanEventText<unknown>(item)]));
  }
  return value;
}

/**
 * Hard cap on how long one event insert may take. A wedged DB pool must never
 * hang a caller awaiting emit() — tool handlers and run loops await emits, and
 * an indefinite hang there reads to the agent as "the tool server is down".
 */
const EMIT_TIMEOUT_MS = 8000;

function withEmitTimeout<T>(p: PromiseLike<T>): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    t = setTimeout(() => reject(new Error(`emit timed out after ${EMIT_TIMEOUT_MS}ms`)), EMIT_TIMEOUT_MS);
  });
  // The insert's own rejection reason passes through unchanged.
  return Promise.race([Promise.resolve(p), timeout]).finally(() => clearTimeout(t));
}

export class AgentEventEmitter {
  private afterEmitHook: ((e: EmitInput) => void) | null = null;

  /** `counter` is shared by the emitters of one run, so seq stays monotonic across its agents. */
  constructor(
    protected readonly jobType: JobType,
    protected readonly jobId: number,
    protected readonly counter: { next: number } = { next: 0 },
  ) {}

  /** Next sequence number that will be assigned (for diagnostics). */
  get currentSeq(): number {
    return this.counter.next;
  }

  /** An emitter for a run that may already have events (taken over after a restart). */
  static async continuing(jobType: JobType, jobId: number): Promise<AgentEventEmitter> {
    const [row] = await db.select({ last: sql<number | null>`max(${agentEvents.seq})` }).from(agentEvents)
      .where(and(eq(agentEvents.jobType, jobType), eq(agentEvents.jobId, jobId)));
    return new AgentEventEmitter(jobType, jobId, { next: (row?.last ?? -1) + 1 });
  }

  /**
   * An emitter for one named agent of this run. runAgentQuery names its own
   * loop "orchestrator"; events sent through the returned emitter carry the
   * agent's name instead. `onMessage` sees each assistant turn before it is
   * stored, so a failed insert cannot hide the model that answered.
   */
  forAgent(name: string, onMessage?: (model: string | null) => void): AgentEventEmitter {
    const { jobType, jobId, counter } = this;
    return new class extends AgentEventEmitter {
      override emit(e: EmitInput) {
        if (e.eventType === "message") onMessage?.(e.model ?? null);
        return super.emit({
          ...e,
          ...(e.actor === "orchestrator"
            ? { actor: name, actorType: e.actorType === "orchestrator" ? "subagent" as const : e.actorType } : {}),
          ...(e.targetActor === "orchestrator" ? { targetActor: name } : {}),
        });
      }
    }(jobType, jobId, counter);
  }

  /**
   * Register a lightweight synchronous hook called after every successful emit.
   * Used by runAgentQuery to intercept tool_result events for circuit-breaker
   * accounting without requiring handlers to know about the breaker.
   */
  setAfterEmitHook(cb: (e: EmitInput) => void): void {
    this.afterEmitHook = cb;
  }

  /**
   * Persist one event. Sequence numbers are allocated synchronously at call
   * time so ordering follows call order even though the insert is async.
   */
  async emit(e: EmitInput): Promise<void> {
    const seq = this.counter.next++;
    try {
      await withEmitTimeout(db.insert(agentEvents).values({
        jobType: this.jobType,
        jobId: this.jobId,
        seq,
        actor: e.actor,
        actorType: e.actorType,
        eventType: e.eventType,
        model: e.model ?? null,
        targetActor: e.targetActor ?? null,
        summary: e.summary ? cleanEventText(e.summary).slice(0, MAX_SUMMARY) : null,
        detail: cleanEventText(e.detail ?? {}),
        tokensIn: e.tokensIn ?? null,
        tokensOut: e.tokensOut ?? null,
        costUsd: e.costUsd ?? null,
        durationMs: e.durationMs ?? null,
      }));
      if (this.afterEmitHook) {
        try { this.afterEmitHook(e); } catch { /* hook must never break the run */ }
      }
    } catch (err: any) {
      logDatabaseError(
        logger,
        `[agentEvents:${this.jobType}:${this.jobId}] emit failed (seq ${seq}, ${e.eventType}):`,
        err,
      );
    }
  }
}

/**
 * Read the persisted event stream for one run, ordered by the monotonic per-run
 * sequence. `afterSeq` enables incremental polling (fetch only events newer than
 * the highest seq the client already has) while a run is live.
 */
export async function getAgentEvents(
  jobType: JobType,
  jobId: number,
  afterSeq?: number,
): Promise<AgentEvent[]> {
  const conds = [eq(agentEvents.jobType, jobType), eq(agentEvents.jobId, jobId)];
  if (typeof afterSeq === "number" && Number.isFinite(afterSeq)) {
    conds.push(gt(agentEvents.seq, afterSeq));
  }
  return db
    .select()
    .from(agentEvents)
    .where(and(...conds))
    .orderBy(asc(agentEvents.seq));
}

/** One page of a run's events in seq order: the newest `limit`, or those just before/after a seq. */
export async function getAgentEventPage(
  jobType: JobType,
  jobId: number,
  page: { limit: number; beforeSeq?: number; afterSeq?: number },
): Promise<AgentEvent[]> {
  const conds = [eq(agentEvents.jobType, jobType), eq(agentEvents.jobId, jobId)];
  if (page.beforeSeq !== undefined) conds.push(lt(agentEvents.seq, page.beforeSeq));
  if (page.afterSeq !== undefined) {
    conds.push(gt(agentEvents.seq, page.afterSeq));
    return db.select().from(agentEvents).where(and(...conds)).orderBy(asc(agentEvents.seq)).limit(page.limit);
  }
  const rows = await db.select().from(agentEvents).where(and(...conds)).orderBy(desc(agentEvents.seq)).limit(page.limit);
  return rows.reverse();
}

/** Who called whom across a whole run, counted in the database. */
export async function getAgentGraph(jobType: JobType, jobId: number) {
  const rows = await db.select({
    actor: agentEvents.actor,
    actorType: agentEvents.actorType,
    eventType: agentEvents.eventType,
    targetActor: agentEvents.targetActor,
    model: sql<string | null>`max(${agentEvents.model})`,
    count: sql<number>`count(*)::int`,
  }).from(agentEvents)
    .where(and(eq(agentEvents.jobType, jobType), eq(agentEvents.jobId, jobId)))
    .groupBy(agentEvents.actor, agentEvents.actorType, agentEvents.eventType, agentEvents.targetActor);
  return rows;
}
