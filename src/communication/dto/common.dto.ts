import { z } from "zod";

/** Positive integer route id; coerces the raw `:id` string. */
export const IdSchema = z.coerce.number().int().positive();

/** Required display name: trimmed, 1-120 chars. */
export const nameField = z.string().trim().min(1, "is required").max(120);

/** Optional nullable field: missing -> undefined, null or "" -> null. */
export function nullableField<T extends z.ZodType>(schema: T) {
  return z.union([z.literal("").transform(() => null), schema]).nullish();
}

/** Optional nullable free text with a max length. */
export const optionalText = (max: number) => nullableField(z.string().max(max));
