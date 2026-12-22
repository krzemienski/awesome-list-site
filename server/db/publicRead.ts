import { ServiceUnavailableError } from "../middleware/errors";
import { setTimeout as delay } from "node:timers/promises";
import { databaseErrorCode, isDatabaseUnavailableError } from "./errors";
import { pageTiming } from "../ops/requestContext";

/** Retry only a fast disconnect on an explicitly repeatable read. Neither
 * statement timeouts nor pool saturation should double the latency budget.
 * Nested cache loaders share one retry through the original error. */
const retried = new WeakSet<Error>();
export async function publicRead<T>(load: () => Promise<T>): Promise<T> {
  const started = performance.now();
  try {
    return await load();
  } catch (error) {
    if (
      !(error instanceof Error) ||
      retried.has(error) ||
      performance.now() - started > 1000 ||
      !isDatabaseUnavailableError(error) ||
      !/^(?:08...|57P0[123]|ECONNRESET|EPIPE|ECONNREFUSED)?$/.test(databaseErrorCode(error)) ||
      error instanceof ServiceUnavailableError
    )
      throw error;
    await delay(100).finally(pageTiming()?.start("wait"));
    try {
      return await load();
    } catch (second) {
      if (second instanceof Error) retried.add(second);
      throw second;
    }
  }
}
