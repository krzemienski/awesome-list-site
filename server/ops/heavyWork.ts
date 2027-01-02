import { ServiceUnavailableError } from "../middleware/errors";
import { createLogger } from "../lib/logger";
import { databaseFailureLevel } from "../db/errors";
import { holdInstance } from "./requestHold";

const logger = createLogger("heavy-work");

export type HeavyWorkLabel =
  | "catalog-export"
  | "catalog-validation"
  | "database-export"
  | "database-backup"
  | "github-sync"
  | "link-health"
  | "automatic-seed"
  | "manual-seed";

/** No slot was free, so the work never started. */
export class HeavyWorkBusyError extends ServiceUnavailableError {
  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, HeavyWorkBusyError.prototype);
  }
}

type Waiter = {
  label: HeavyWorkLabel;
  resolve: () => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
};

const MAX_ACTIVE = 2;
const MAX_QUEUED = 2;
const QUEUE_TIMEOUT_MS = 2_000;

const running: HeavyWorkLabel[] = [];
const queue: Waiter[] = [];

// One job at a time, with one exception: GitHub work, which mostly waits on the
// network, may run beside a job that only reads the catalog. Seeds write it.
const READ_ONLY: readonly HeavyWorkLabel[] = [
  "catalog-export",
  "catalog-validation",
  "database-export",
  "database-backup",
  "link-health",
];
const mayShare = (a: HeavyWorkLabel, b: HeavyWorkLabel) =>
  (a === "github-sync" && READ_ONLY.includes(b)) ||
  (b === "github-sync" && READ_ONLY.includes(a));
const canStart = (label: HeavyWorkLabel) => running.every((other) => mayShare(label, other));
const counts = new Map<
  HeavyWorkLabel,
  { started: number; completed: number; failed: number; rejected: number; totalMs: number }
>();
let peakQueued = 0;

function metric(label: HeavyWorkLabel) {
  const value = counts.get(label) ?? {
    started: 0,
    completed: 0,
    failed: 0,
    rejected: 0,
    totalMs: 0,
  };
  counts.set(label, value);
  return value;
}

async function acquire(label: HeavyWorkLabel): Promise<void> {
  if (canStart(label) && queue.every((waiter) => mayShare(label, waiter.label))) {
    running.push(label);
    return;
  }
  if (queue.length >= MAX_QUEUED) {
    metric(label).rejected++;
    throw new HeavyWorkBusyError("A heavy operation is already in progress");
  }
  await new Promise<void>((resolve, reject) => {
    const waiter: Waiter = {
      label,
      resolve,
      reject,
      timer: setTimeout(() => {
        const index = queue.indexOf(waiter);
        if (index >= 0) queue.splice(index, 1);
        metric(label).rejected++;
        reject(new HeavyWorkBusyError("Heavy operation capacity is temporarily full"));
        startWaiting();
      }, QUEUE_TIMEOUT_MS),
    };
    queue.push(waiter);
    peakQueued = Math.max(peakQueued, queue.length);
  });
}

function release(label: HeavyWorkLabel): void {
  const index = running.indexOf(label);
  if (index >= 0) running.splice(index, 1);
  startWaiting();
}

// In order of arrival: no job passes an earlier one that it may not run beside.
function startWaiting(): void {
  const passedOver: HeavyWorkLabel[] = [];
  for (const waiter of [...queue]) {
    if (!canStart(waiter.label) || !passedOver.every((other) => mayShare(waiter.label, other))) {
      passedOver.push(waiter.label);
      continue;
    }
    queue.splice(queue.indexOf(waiter), 1);
    clearTimeout(waiter.timer);
    running.push(waiter.label);
    waiter.resolve();
  }
}

export async function runHeavyWork<T>(
  label: HeavyWorkLabel,
  work: () => Promise<T>,
): Promise<T> {
  await acquire(label);
  const startedAt = Date.now();
  const stats = metric(label);
  stats.started++;
  try {
    const result = await work();
    stats.completed++;
    return result;
  } catch (error) {
    stats.failed++;
    throw error;
  } finally {
    stats.totalMs += Date.now() - startedAt;
    release(label);
  }
}

export async function startHeavyWork(
  label: HeavyWorkLabel,
  work: () => Promise<unknown>,
): Promise<void> {
  await acquire(label);
  const startedAt = Date.now();
  const stats = metric(label);
  stats.started++;
  logger.info("Background work started", { label });
  const releaseInstance = holdInstance();
  Promise.resolve()
    .then(work)
    .then(
      () => {
        stats.completed++;
        logger.info("Background work finished", { label, ms: Date.now() - startedAt });
      },
      (error) => {
        stats.failed++;
        logger[databaseFailureLevel(error)]("Background work failed", {
          label,
          ms: Date.now() - startedAt,
          errorClass: error instanceof Error ? error.name : "unknown",
          reason: error instanceof Error ? error.message : String(error),
        });
      },
    )
    .finally(() => {
      releaseInstance();
      stats.totalMs += Date.now() - startedAt;
      release(label);
    });
}

export function getHeavyWorkSnapshot() {
  return {
    policy: {
      maxActive: MAX_ACTIVE,
      maxQueued: MAX_QUEUED,
      queueTimeoutMs: QUEUE_TIMEOUT_MS,
    },
    active: running.length,
    queued: queue.length,
    peakQueued,
    operations: Object.fromEntries(counts.entries()),
  };
}