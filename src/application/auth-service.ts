import bcrypt from "bcrypt";

import { toAuthResponseDto } from "../communication/mappers/user.mapper.js";
import type { AuthResponseDto } from "../communication/dto/user.dto.js";
import { ConflictError, UnauthorizedError, ValidationError } from "./app-error.js";
import { signAccessToken } from "./jwt.js";
import type { IUserRepository } from "./user-repository.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;

export class AuthService {
  public constructor(private readonly users: IUserRepository) {}

  public async register(body: unknown): Promise<AuthResponseDto> {
    const dto = parseRegister(body);
    const existing = await this.users.findByEmail(dto.email);
    if (existing) {
      throw new ConflictError("Email is already registered.");
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.users.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
      phone: dto.phone,
      role: "user",
    });

    const accessToken = signAccessToken({ sub: user.id, role: user.role });
    return toAuthResponseDto(accessToken, user);
  }

  public async login(body: unknown): Promise<AuthResponseDto> {
    const dto = parseLogin(body);
    const user = await this.users.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    const accessToken = signAccessToken({ sub: user.id, role: user.role });
    return toAuthResponseDto(accessToken, user);
  }
}

function parseRegister(body: unknown): {
  email: string;
  password: string;
  name: string;
  phone: string | null;
} {
  const data = asRecord(body);
  return {
    email: requiredEmail(data.email),
    password: requiredPassword(data.password),
    name: requiredName(data.name),
    phone: optionalPhone(data.phone),
  };
}

function parseLogin(body: unknown): { email: string; password: string } {
  const data = asRecord(body);
  return {
    email: requiredEmail(data.email),
    password: requiredPassword(data.password),
  };
}

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object.");
  }
  return body as Record<string, unknown>;
}

function requiredEmail(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError("email is required.");
  }
  const email = value.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 255) {
    throw new ValidationError("email must be a valid email address.");
  }
  return email;
}

function requiredPassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 8) {
    throw new ValidationError("password must be at least 8 characters.");
  }
  if (value.length > 72) {
    throw new ValidationError("password must be at most 72 characters.");
  }
  return value;
}

function requiredName(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError("name is required.");
  }
  if (value.trim().length > 120) {
    throw new ValidationError("name must be at most 120 characters.");
  }
  return value.trim();
}

function optionalPhone(value: unknown): string | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (typeof value !== "string") {
    throw new ValidationError("phone must be a string.");
  }
  if (value.length > 40) {
    throw new ValidationError("phone must be at most 40 characters.");
  }
  return value;
}
