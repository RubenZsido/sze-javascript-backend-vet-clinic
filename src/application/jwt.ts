import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";

import { UserRoleSchema } from "../communication/dto/user.dto.js";
import { UnauthorizedError } from "./app-error.js";

// `sub` may come back as a string from the token, so coerce it.
const AccessTokenPayloadSchema = z.object({
  sub: z.coerce.number().int().positive(),
  role: UserRoleSchema,
});
export type AccessTokenPayload = z.infer<typeof AccessTokenPayloadSchema>;

/** Sign a short-lived access JWT (Bearer). */
export function signAccessToken(payload: AccessTokenPayload): string {
  const secret = requireJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || "1h";
  return jwt.sign(
    { sub: payload.sub, role: payload.role },
    secret,
    { expiresIn } as SignOptions,
  );
}

/** Verify Bearer access JWT; throws UnauthorizedError on failure. */
export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const parsed = AccessTokenPayloadSchema.safeParse(jwt.verify(token, requireJwtSecret()));
    if (!parsed.success) {
      throw new UnauthorizedError("Invalid access token.");
    }
    return parsed.data;
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError("Invalid or expired access token.");
  }
}

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }
  return secret;
}
