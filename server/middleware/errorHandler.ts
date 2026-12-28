/**
 * ============================================================================
 * ERRORHANDLER.TS - Centralized Express Error Handling Middleware
 * ============================================================================
 *
 * This module provides centralized error handling for the Express application.
 * It processes different error types and returns consistent JSON responses.
 *
 * ERROR HANDLING:
 * - AppError instances: Returns statusCode and message from the error
 * - ZodError instances: Converts to 422 validation error with field details
 * - Unknown errors: Returns 500 Internal Server Error
 *
 * LOGGING:
 * - Client errors (4xx): Logged as info with basic message
 * - Server errors (5xx): Logged as errors with full stack trace
 * - Validation errors: Logged with field-level details
 *
 * USAGE:
 * ```typescript
 * import { errorHandler } from './middleware/errorHandler';
 *
 * // Register as the last middleware in Express
 * app.use(errorHandler);
 * ```
 *
 * See errors.ts for available error classes and asyncHandler.ts for async route handling.
 * ============================================================================
 */

import type { Request, Response, NextFunction } from "express";
import { AppError, ServiceUnavailableError, ValidationError } from "./errors";
import { ZodError } from "zod";
import { databaseErrorCode, isDatabaseUnavailableError } from "../db/errors";
import {
  buildValidationEnvelope,
  normalizeValidationBody,
} from "../contracts/envelope";
import { createLogger } from "../lib/logger";
import { sendDatabaseUnavailable } from "./databaseUnavailable";

const logger = createLogger("errors");

/**
 * Centralized error handling middleware for Express
 *
 * @description Processes all errors thrown in the application and returns
 * consistent JSON responses. Handles AppError instances, ZodError validation
 * errors, and unknown errors with appropriate status codes and logging.
 *
 * @param err - Error object to handle
 * @param _req - Express request object (unused but required for error middleware signature)
 * @param res - Express response object
 * @param _next - Express next function (unused but required for error middleware signature)
 * @returns void - Sends JSON response to client
 *
 * @example
 * ```typescript
 * import { errorHandler } from './middleware/errorHandler';
 * app.use(errorHandler);
 * ```
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // BUG-v3-M06 (run12): malformed JSON bodies. express.json() (body-parser)
  // throws a SyntaxError carrying `status: 400` and the offending `body` when
  // the payload fails to parse. That is a client error — answer 400 with a
  // generic message instead of falling through to the 500 branch.
  if (
    err instanceof SyntaxError &&
    (err as any).status === 400 &&
    "body" in err
  ) {
    res.status(400).json(
      normalizeValidationBody({ message: "Invalid JSON payload" }),
    );
    logger.warn("Request rejected", { status: 400, reason: "malformed JSON body" });
    return;
  }

  // R5-047 (run24): body-parser rejects oversize payloads with a
  // `PayloadTooLargeError` (type "entity.too.large", status 413). It is a
  // client error — answer 413 explicitly instead of a stack-logged 500.
  if ((err as any)?.type === "entity.too.large" || (err as any)?.status === 413) {
    res.status(413).json(
      normalizeValidationBody({ message: "Request body too large" }),
    );
    logger.warn("Request rejected", { status: 413, reason: "request body too large" });
    return;
  }

  // R5-047: PostgreSQL 22021 "invalid byte sequence" — raw NUL bytes (\u0000)
  // inside a string that reached a text column. The bytes came from the
  // client, so this is a 400, not a server fault. NARROW backstop: only this
  // exact SQLSTATE; every other PG error still surfaces as a 500 so real
  // server bugs stay loud.
  if (databaseErrorCode(err) === "22021") {
    res.status(400).json(
      normalizeValidationBody({
        message: "Request contains invalid characters",
      }),
    );
    logger.warn("Request rejected", { status: 400, reason: "invalid byte sequence (PG 22021)" });
    return;
  }

  // Other request errors the body parsers and the router mark as the client's:
  // a body that does not decompress, an unknown encoding or charset, an aborted
  // upload, a broken percent escape in the address.
  const clientStatus = (err as { status?: unknown }).status;
  if (
    !(err instanceof AppError) &&
    typeof clientStatus === "number" && clientStatus >= 400 && clientStatus < 500 &&
    ((err as { expose?: unknown }).expose === true || err instanceof URIError)
  ) {
    res.status(clientStatus).json(
      normalizeValidationBody({ message: "The request could not be read" }),
    );
    logger.warn("Request rejected", { status: clientStatus, reason: "unreadable request" });
    return;
  }

  // An AppError (a capacity 503 from ServiceUnavailableError) already chose its status and
  // message below; only a dropped connection gets the database answer.
  if (!(err instanceof AppError) && isDatabaseUnavailableError(err)) {
    sendDatabaseUnavailable(res, err);
    return;
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const validationError = new ValidationError("Validation failed", err.issues);
    res
      .status(validationError.statusCode)
      .json(buildValidationEnvelope(err, validationError.message));

    logger.warn("Request rejected", {
      status: validationError.statusCode,
      reason: "validation failed",
      errors: err.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
        code: issue.code,
      })),
    });

    return;
  }

  // Handle AppError instances (operational errors)
  if (err instanceof AppError) {
    if (err instanceof ServiceUnavailableError) {
      res.setHeader("Retry-After", "1");
    }
    const body = {
      message: err.message,
      ...(err instanceof ValidationError && err.errors
        ? { errors: err.errors }
        : {}),
    };
    res
      .status(err.statusCode)
      .json(
        err.statusCode === 400 ||
          err.statusCode === 413 ||
          err instanceof ValidationError
          ? normalizeValidationBody(body)
          : body,
      );

    // Only log non-client errors (5xx) as errors
    if (err.statusCode >= 500) {
      logger.error("Request failed", { status: err.statusCode }, err);
    } else {
      logger.warn("Request rejected", { status: err.statusCode, reason: err.message });
    }

    return;
  }

  // Handle unknown/unexpected errors (non-operational)
  logger.error("Unexpected error", { status: 500 }, err);

  // Don't leak error details in production for unknown errors
  res.status(500).json({ message: "Internal Server Error" });
}
