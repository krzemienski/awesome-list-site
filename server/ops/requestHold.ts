import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { createLogger } from "../lib/logger";

const logger = createLogger("request-hold");

/**
 * Replit Autoscale gives an instance CPU only while a request is open. A long
 * background job on an instance that is between requests freezes with its
 * database connections, row locks and timers in mid-air: queries time out, and
 * the next visitor waits behind the backlog. So while a job runs, the server
 * keeps one request to itself open through its public address.
 */
const HOLD_PATH = "/api/internal/hold/";
// Each hold counts as one slow request in the platform's latency figures, so few long ones.
const HOLD_MS = 4 * 60_000;
const OVERLAP_MS = 5_000;
const RETRY_MS = 2_000;
/** A byte now and then, so no proxy closes the connection as idle. */
const TICK_MS = 20_000;

const PUBLIC_ORIGIN = new URL(process.env.PUBLIC_SITE_URL ?? "https://awesome.video").origin;
const enabled = process.env.REPLIT_DEPLOYMENT === "1";

/** Tokens this process issued. Another instance does not know them, so a hold that lands there gets a 404 and is retried. */
const tokens = new Set<string>();
let jobs = 0;
let running = false;
let wake: (() => void) | undefined;

/** Answers only holds this process opened; anything else falls through to the normal 404. */
export function requestHoldHandler(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== "GET" || !req.path.startsWith(HOLD_PATH) || !tokens.delete(req.path.slice(HOLD_PATH.length))) {
    next();
    return;
  }
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
  res.write(":\n");
  const tick = setInterval(() => res.write(":\n"), TICK_MS);
  const end = setTimeout(() => res.end(), HOLD_MS);
  res.on("close", () => {
    clearInterval(tick);
    clearTimeout(end);
  });
}

/** Opens one hold. Resolves once it is answered; `ended` settles when it closes. */
async function openHold(signal: AbortSignal): Promise<{ ended: Promise<unknown> }> {
  const token = randomUUID();
  tokens.add(token);
  try {
    const response = await fetch(PUBLIC_ORIGIN + HOLD_PATH + token, { signal: AbortSignal.any([signal, AbortSignal.timeout(HOLD_MS + 30_000)]) });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`HTTP ${response.status}`);
    }
    return { ended: response.text().catch(() => undefined) };
  } finally {
    tokens.delete(token);
  }
}

async function keepHolding(): Promise<void> {
  const abort = new AbortController();
  let failures = 0;
  const pause = (ms: number, ended?: Promise<unknown>) => new Promise<void>(resolve => {
    const timer = setTimeout(resolve, ms);
    wake = () => { clearTimeout(timer); resolve(); };
    void ended?.then(wake);
  });
  while (jobs > 0) {
    try {
      const { ended } = await openHold(abort.signal);
      if (failures) logger.info("Request hold restored", { failures });
      failures = 0;
      // The next one opens before this one ends. One that ends early is replaced at once.
      await pause(HOLD_MS - OVERLAP_MS, ended);
    } catch (error) {
      failures += 1;
      if (failures === 1 || failures % 30 === 0) logger.warn("Request hold failed; retrying", { failures }, error);
      await pause(RETRY_MS);
    }
  }
  running = false;
  abort.abort();
}

/** Keep this instance running until the returned function is called. Does nothing outside a deployment. */
export function holdInstance(): () => void {
  if (!enabled) return () => undefined;
  jobs += 1;
  if (!running) {
    running = true;
    void keepHolding();
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    jobs -= 1;
    if (jobs === 0) wake?.();
  };
}
