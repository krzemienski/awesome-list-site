import type { Server, ServerResponse } from "node:http";
import { createLogger, flushLogs } from "../lib/logger";
import { flushTraffic } from "./trafficFlush";

const logger = createLogger("process");
const FLUSH_TIMEOUT_MS = 3000;
// Replit documents no stop grace period, so a signal keeps the earlier 6 s worst case.
const SHUTDOWN_LIMIT_MS = 6000;
/** New requests are still answered, each with `Connection: close`, before idle connections are closed. */
const DRAIN_WINDOW_MS = 1000;
/** Open requests get until this long after the signal. */
const REQUEST_LIMIT_MS = 3000;
/** Kept back from the traffic write so the final log lines can still be shipped. */
const LOG_RESERVE_MS = 1500;

let installed = false;
let crashed = false;
let draining = false;
let server: Server | undefined;
const openResponses = new Set<ServerResponse>();

const asError = (reason: unknown): Error =>
  reason instanceof Error ? reason : new Error(typeof reason === "string" ? reason : "non-Error rejection");

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function endConnectionAfter(response: ServerResponse): void {
  if (!response.headersSent) response.setHeader("Connection", "close");
}

/** Call once the server is listening, so a signal can drain it before the process exits. */
export function drainOnShutdown(listening: Server): void {
  server = listening;
  listening.prependListener("request", (_request, response) => {
    openResponses.add(response);
    if (draining) endConnectionAfter(response);
    response.once("close", () => {
      openResponses.delete(response);
      // A response whose headers left before the signal stays keep-alive; close it once it is done.
      if (draining && !listening.listening) listening.closeIdleConnections();
    });
  });
}

/**
 * `server.close()` also drops idle connections at once, and a proxy that reuses
 * one at that moment shows its own error page. So answer with
 * `Connection: close` for a short window first, then close.
 */
async function drainRequests(): Promise<void> {
  if (!server?.listening) return;
  const startedAt = Date.now();
  openResponses.forEach(endConnectionAfter);
  await sleep(DRAIN_WINDOW_MS);
  const closed = new Promise<void>((resolve) => server!.close(() => resolve()));
  await Promise.race([closed, sleep(REQUEST_LIMIT_MS - DRAIN_WINDOW_MS)]);
  logger.info("Request drain finished", { requestsOpen: openResponses.size, ms: Date.now() - startedAt });
}

async function crash(): Promise<void> {
  try {
    await flushLogs(FLUSH_TIMEOUT_MS);
  } finally {
    process.exit(1);
  }
}

async function shutdown(): Promise<void> {
  const deadline = Date.now() + SHUTDOWN_LIMIT_MS;
  const left = () => Math.max(0, deadline - Date.now());
  try {
    await drainRequests();
    await Promise.race([flushTraffic(), sleep(left() - LOG_RESERVE_MS)]);
    await flushLogs(left());
  } finally {
    // A crash during the drain owns the exit, with code 1.
    if (!crashed) process.exit(0);
  }
}

/**
 * Crash and shutdown visibility. An uncaught exception leaves Node in an
 * undefined state, so it is logged, flushed and followed by exit 1, also during
 * a drain. An unhandled rejection is logged and the server keeps serving (owner
 * decision 18). SIGTERM and SIGINT log one line, finish open requests, write the
 * pending traffic counts, flush buffered logs and exit 0.
 */
export function installProcessHandlers(): void {
  if (installed) return;
  installed = true;

  process.on("uncaughtException", (error, origin) => {
    if (crashed) return;
    crashed = true;
    logger.error("Uncaught exception; exiting", error, { origin });
    void crash();
  });

  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection; still serving", asError(reason));
  });

  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.on(signal, () => {
      if (crashed || draining) return;
      draining = true;
      logger.warn(`${signal} received; draining and exiting`, { uptimeS: Math.round(process.uptime()) });
      void shutdown();
    });
  }
}
