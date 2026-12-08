export type LogFields = Record<string, unknown>;

/** Application port. The pino adapter lives in infrastructure and is wired in main.ts. */
export interface ILogger {
  info(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
}

/** Name, message, and stack only. Extra error properties can hold a request body. */
export function toErrorFields(error: unknown): LogFields {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { message: "Unknown error" };
}
