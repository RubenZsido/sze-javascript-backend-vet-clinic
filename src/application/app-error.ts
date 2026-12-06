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

export class ValidationError extends AppError {
  public constructor(message: string) {
    super(422, "VALIDATION_ERROR", message);
  }
}

export class NotFoundError extends AppError {
  public constructor(what: string) {
    super(404, "NOT_FOUND", `${what} not found.`);
  }
}

export class UnauthorizedError extends AppError {
  public constructor(message = "Authentication required.") {
    super(401, "UNAUTHORIZED", message);
  }
}

export class ForbiddenError extends AppError {
  public constructor(message = "Forbidden.") {
    super(403, "FORBIDDEN", message);
  }
}

export class ConflictError extends AppError {
  public constructor(message: string) {
    super(409, "CONFLICT", message);
  }
}
