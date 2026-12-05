/**
 * Shared Express middleware: request logger + central error handler.
 * express.json() stays in createApp (built-in body parser).
 */

import type { ErrorRequestHandler, RequestHandler } from "express";

import { AppError } from "../domain/shared/app-error.js";
import { DomainError } from "../domain/shared/domain-error.js";

/** Logs method, URL, status and duration after the response finishes. */
export const requestLogger: RequestHandler = (request, response, next) => {
  const startedAt = Date.now();

  response.on("finish", () => {
    // Skip noisy output while HTTP tests run.
    if (process.env.NODE_ENV === "test") {
      return;
    }

    const durationMs = Date.now() - startedAt;
    console.log(
      `${request.method} ${request.originalUrl} ${response.statusCode} ${durationMs}ms`,
    );
  });

  next();
};

/** Unified { error: { code, message } } responses for domain and unexpected errors. */
export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  // AppError carries an explicit HTTP status (404 / 422 / …).
  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }

  if (error instanceof DomainError) {
    response.status(400).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }

  // express.json() parse failures.
  if (isJsonParseError(error)) {
    response.status(400).json({
      error: { code: "INVALID_JSON", message: "Request body must be valid JSON." },
    });
    return;
  }

  console.error("Unhandled error.", error);
  response.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Internal server error." },
  });
};

function isJsonParseError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  // body-parser / express.json() sets this type on malformed JSON bodies.
  return (error as { type?: string }).type === "entity.parse.failed";
}