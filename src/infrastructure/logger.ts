import pino, { type DestinationStream } from "pino";

import type { ILogger, LogFields } from "../application/logger.js";

// Keys that must never appear in a log line, including one level of nesting.
const SECRET_KEYS = ["password", "passwordHash", "token", "accessToken", "authorization", "pass"];

const REDACT_PATHS = [
  ...SECRET_KEYS,
  ...SECRET_KEYS.map((key) => `*.${key}`),
  "headers.authorization",
];

export function createLogger(level = process.env.LOG_LEVEL ?? "info", stream?: DestinationStream): ILogger {
  const log = pino({ level, redact: { paths: REDACT_PATHS, censor: "[REDACTED]" } }, stream);

  return {
    info(message: string, fields?: LogFields): void {
      if (fields) {
        log.info(fields, message);
        return;
      }
      log.info(message);
    },
    error(message: string, fields?: LogFields): void {
      if (fields) {
        log.error(fields, message);
        return;
      }
      log.error(message);
    },
  };
}
