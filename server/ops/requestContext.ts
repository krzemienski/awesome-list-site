import { PageTiming } from "./pageTiming";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { noteDatabaseReachable, noteDatabaseUnreachable } from "../db/outage";
import { markRequestServed } from "./serviceActivity";

type OperationalRequestState = {
  timing?: PageTiming;
  kind: "request";
  closed: boolean;
  outstandingDatabaseOperations: number;
  outcomeRecorded: boolean;
  databaseUnavailable: boolean;
  /** At least one query of this request completed. */
  databaseReached: boolean;
  /** Short per-request id so every log line of one request can be traced. */
  id: string;
  method: string;
  /** Raw path; the logger scrubs it before printing. */
  path: string;
};

interface JobState {
  kind: "job";
  databaseUnavailable: boolean;
  job: string;
  jobId: string;
}

const requestContext = new AsyncLocalStorage<OperationalRequestState | JobState>();

export function pageTiming() {
  const state = requestContext.getStore();
  return state?.kind === "request" ? state.timing : undefined;
}

export type LogContext =
  | { kind: "request"; id: string; method: string; path: string }
  | { kind: "job"; job: string; jobId: string };

export interface RequestDatabaseOperation {
  markUnavailable(): void;
  finish(reached?: boolean): void;
}

export function markRequestDatabaseUnavailable(): void {
  const state = requestContext.getStore();
  if (state && (state.kind === "job" || !state.outcomeRecorded)) state.databaseUnavailable = true;
}

function recordRequestDatabaseOutcome(state: OperationalRequestState): void {
  if (!state.closed || state.outstandingDatabaseOperations > 0 || state.outcomeRecorded) return;
  state.outcomeRecorded = true;
  if (state.databaseUnavailable) noteDatabaseUnreachable();
  else if (state.databaseReached) noteDatabaseReachable();
}

/** Captures ownership until settlement, even if the HTTP response closes first. */
export function startRequestDatabaseOperation(stage?: "db" | "wait"): RequestDatabaseOperation | undefined {
  const state = requestContext.getStore();
  if (state?.kind !== "request" || state.outcomeRecorded) return;
  state.outstandingDatabaseOperations++;
  const stop = stage && state.timing?.start(stage);
  let finished = false;
  return {
    markUnavailable() {
      state.databaseUnavailable = true;
    },
    finish(reached = false) {
      if (finished) return;
      finished = true;
      stop?.();
      if (reached) state.databaseReached = true;
      state.outstandingDatabaseOperations--;
      recordRequestDatabaseOutcome(state);
    },
  };
}

/** Request id, method and path (or job name and id) for log lines written inside either. */
export function getRequestLogContext(): LogContext | null {
  const state = requestContext.getStore();
  if (!state) return null;
  if (state.kind === "job") return { kind: "job", job: state.job, jobId: state.jobId };
  return { kind: "request", id: state.id, method: state.method, path: state.path };
}

/**
 * Runs a background job so every log line it writes carries `job=`/`jobId=`
 * instead of the request id of whatever happened to start it (a cron request,
 * a timer). Context follows the awaits, so repository logs are tagged too.
 */
export function runWithJobContext<T>(job: string, jobId: string | number, fn: () => T): T {
  return requestContext.run({ kind: "job", databaseUnavailable: false, job, jobId: String(jobId) }, fn);
}

export function requestHadDatabaseUnavailableError(): boolean {
  return requestContext.getStore()?.databaseUnavailable === true;
}

/**
 * Makes transient database failures consistently become a generic 503 even
 * when a legacy route catches its own error and attempts to send a 500.
 */
export function operationalRequestContext(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  markRequestServed(req.path);
  res.locals.requestStartedAt = Date.now();
  const id = randomBytes(3).toString("hex");
  res.locals.requestId = id;
  const state: OperationalRequestState = {
    kind: "request",
    closed: false,
    outstandingDatabaseOperations: 0,
    outcomeRecorded: false,
    databaseUnavailable: false,
    databaseReached: false,
    id,
    method: req.method,
    path: req.path,
  };
  if ((req.method === "GET" || req.method === "HEAD") && !/^\/(?:admin|api|auth)(?:\/|$)/.test(req.path)) {
    const timing = state.timing = new PageTiming();
    const writeHead = res.writeHead;
    res.writeHead = function (this: Response, ...args: Parameters<Response["writeHead"]>) {
      if (!this.headersSent) this.setHeader("Server-Timing", timing.header());
      return writeHead.apply(this, args);
    } as Response["writeHead"];
  }
  // One outcome per request for the outage tracker: a failure if the request saw the database
  // unavailable, a success if it ran queries and saw none. A listing runs several queries and a
  // readiness probe five, so counting queries would let one healthy request close an episode.
  // Promise.all can reject and close the response while sibling queries are still running.
  res.once("close", () => {
    state.closed = true;
    recordRequestDatabaseOutcome(state);
  });
  requestContext.run(state, () => {
    const originalStatus = res.status.bind(res);
    const originalJson = res.json.bind(res);

    res.status = ((statusCode: number) => {
      if (
        statusCode === 500 &&
        requestHadDatabaseUnavailableError()
      ) {
        res.locals.databaseUnavailableTranslated = true;
        res.locals.databaseUnavailable = true;
        res.setHeader("Retry-After", "1");
        return originalStatus(503);
      }
      // A route that answers its own 503 for a dropped connection (sendOperationalFailure,
      // the home feed) is a database 503 for the access log too.
      if (statusCode === 503 && requestHadDatabaseUnavailableError()) res.locals.databaseUnavailable = true;
      return originalStatus(statusCode);
    }) as Response["status"];

    res.json = ((body: unknown) => {
      if (res.locals.databaseUnavailableTranslated) {
        return originalJson({ message: "Service is temporarily unavailable" });
      }
      return originalJson(body);
    }) as Response["json"];

    next();
  });
}