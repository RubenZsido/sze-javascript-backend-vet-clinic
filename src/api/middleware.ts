import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";

import { AppError, ForbiddenError, UnauthorizedError } from "../application/app-error.js";
import { DomainError } from "../application/domain-error.js";
import { verifyAccessToken } from "../application/jwt.js";
import { toErrorFields, type ILogger } from "../application/logger.js";
import { parseInput } from "../application/validation.js";
import { IdSchema } from "../communication/dto/common.dto.js";
import type { AuthUser, AuthenticatedRequest } from "./auth-types.js";

export async function sendJson(
  response: Response,
  next: NextFunction,
  status: number,
  action: () => Promise<unknown>,
): Promise<void> {
  try {
    response.status(status).json(await action());
  } catch (error) {
    next(error);
  }
}

export async function sendNoContent(
  response: Response,
  next: NextFunction,
  action: () => Promise<void>,
): Promise<void> {
  try {
    await action();
    response.status(204).end();
  } catch (error) {
    next(error);
  }
}

/** Require valid Bearer JWT; attach request.auth. */
export const authMiddleware: RequestHandler = (request, _response, next) => {
  try {
    const header = request.header("authorization");
    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing Bearer token.");
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw new UnauthorizedError("Missing Bearer token.");
    }

    const payload = verifyAccessToken(token);
    (request as AuthenticatedRequest).auth = {
      userId: payload.sub,
      role: payload.role,
    } satisfies AuthUser;
    next();
  } catch (error) {
    next(error);
  }
};

/** Require admin role after authMiddleware. */
export const requireAdmin: RequestHandler = (request, _response, next) => {
  try {
    const auth = (request as AuthenticatedRequest).auth;
    if (!auth || auth.role !== "admin") {
      throw new ForbiddenError("Admin role required.");
    }
    next();
  } catch (error) {
    next(error);
  }
};

export function authOf(request: Request): AuthUser {
  const auth = (request as AuthenticatedRequest).auth;
  if (!auth) {
    throw new UnauthorizedError("Authentication required.");
  }
  return auth;
}

/** Validated positive-integer route param (422 otherwise). */
export function paramOf(request: Request, name: string): number {
  return parseInput(IdSchema, request.params[name]);
}

/** Validated positive-integer `:id` route param (422 otherwise). */
export function idOf(request: Request): number {
  return paramOf(request, "id");
}

/** Method, path, status, duration. No body, query, or Authorization header. */
export function requestLogger(logger: ILogger): RequestHandler {
  return (request, response, next) => {
    const startedAt = Date.now();

    response.on("finish", () => {
      // Skip noisy output while HTTP tests run.
      if (process.env.NODE_ENV === "test") {
        return;
      }

      logger.info("Request finished.", {
        method: request.method,
        path: request.path,
        status: response.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });

    next();
  };
}

export function errorHandler(logger: ILogger): ErrorRequestHandler {
  return (error, _request, response, _next) => {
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

    logger.error("Unhandled error.", toErrorFields(error));
    response.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Internal server error." },
    });
  };
}

function isJsonParseError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  // body-parser / express.json() sets this type on malformed JSON bodies.
  return (error as { type?: string }).type === "entity.parse.failed";
}