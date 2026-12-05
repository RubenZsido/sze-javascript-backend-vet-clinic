/**
 * HTTP-aware application errors (status + code).
 * API errorHandler maps these into { error: { code, message } }.
 */

export class AppError extends Error {
  public constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/** Create/update body failed basic field checks (Bruno + docs: 422). */
export class ValidationError extends AppError {
  public constructor(message: string) {
    super(422, "VALIDATION_ERROR", message);
  }
}

/** Requested animal (or related row) does not exist. */
export class NotFoundError extends AppError {
  public constructor(what = "Animal") {
    super(404, "NOT_FOUND", `${what} not found.`);
  }
}