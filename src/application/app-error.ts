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
  public constructor(what = "Animal") {
    super(404, "NOT_FOUND", `${what} not found.`);
  }
}
