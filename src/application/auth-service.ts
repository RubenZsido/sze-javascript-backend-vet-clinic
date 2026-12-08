import bcrypt from "bcrypt";

import { toAuthResponseDto } from "../communication/mappers/user.mapper.js";
import {
  LoginSchema,
  RegisterSchema,
  type AuthResponseDto,
} from "../communication/dto/user.dto.js";
import { ConflictError, UnauthorizedError } from "./app-error.js";
import { signAccessToken } from "./jwt.js";
import type { ILogger } from "./logger.js";
import type { IMailer } from "./mailer.js";
import type { IUserRepository } from "./user-repository.js";
import { parseInput } from "./validation.js";

const BCRYPT_ROUNDS = 10;

export class AuthService {
  public constructor(
    private readonly users: IUserRepository,
    private readonly mailer: IMailer,
    private readonly logger: ILogger,
  ) {}

  public async register(body: unknown): Promise<AuthResponseDto> {
    const dto = parseInput(RegisterSchema, body);
    const existing = await this.users.findByEmail(dto.email);
    if (existing) {
      throw new ConflictError("Email is already registered.");
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.users.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
      phone: dto.phone ?? null,
      role: "user",
    });

    try {
      await this.mailer.sendWelcome({ to: user.email, name: user.name });
    } catch (error: unknown) {
      // Mail failure must not fail registration.
      // Message only. The error object can carry SMTP auth or the request body.
      const message = error instanceof Error ? error.message : "Unknown error";
      this.logger.error("Welcome email failed.", { message });
    }

    const accessToken = signAccessToken({ sub: user.id, role: user.role });
    return toAuthResponseDto(accessToken, user);
  }

  public async login(body: unknown): Promise<AuthResponseDto> {
    const dto = parseInput(LoginSchema, body);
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
