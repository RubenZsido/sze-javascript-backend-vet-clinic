import type { z } from "zod";

import { ValidationError } from "./app-error.js";

/** Parse untrusted input with a Zod schema; failures become 422 ValidationError. */
export function parseInput<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) {
    return result.data;
  }

  // Report the first issue as "path: message" (root issues have no path).
  const issue = result.error.issues[0]!;
  const path = issue.path.join(".");
  throw new ValidationError(path ? `${path}: ${issue.message}` : issue.message);
}
