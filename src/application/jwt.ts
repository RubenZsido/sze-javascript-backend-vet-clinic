import jwt, { type SignOptions } from "jsonwebtoken";

import { UnauthorizedError } from "./app-error.js";

export type AccessTokenPayload = {
  sub: number;
  role: "user" | "admin";
};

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
    const decoded = jwt.verify(token, requireJwtSecret());
    if (typeof decoded !== "object" || decoded === null) {
      throw new UnauthorizedError("Invalid access token.");
    }

    const subRaw = (decoded as jwt.JwtPayload).sub;
    const role = (decoded as jwt.JwtPayload).role;
    const sub = typeof subRaw === "string" ? Number(subRaw) : Number(subRaw);

    if (!Number.isInteger(sub) || sub < 1) {
      throw new UnauthorizedError("Invalid access token.");
    }
    if (role !== "user" && role !== "admin") {
      throw new UnauthorizedError("Invalid access token.");
    }

    return { sub, role };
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
