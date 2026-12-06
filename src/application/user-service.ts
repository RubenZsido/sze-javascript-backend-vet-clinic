import { toUserDto } from "../communication/mappers/user.mapper.js";
import type { UserDto } from "../communication/dto/user.dto.js";
import { NotFoundError, ValidationError } from "./app-error.js";
import type { IUserRepository } from "./user-repository.js";

export class UserService {
  public constructor(private readonly users: IUserRepository) {}

  public async getMe(userId: number): Promise<UserDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundError("User");
    }
    return toUserDto(user);
  }

  public async updateMe(userId: number, body: unknown): Promise<UserDto> {
    const dto = parseUpdate(body);
    const updated = await this.users.update(userId, dto);
    if (!updated) {
      throw new NotFoundError("User");
    }
    return toUserDto(updated);
  }

  public async getById(id: number): Promise<UserDto> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundError("User");
    }
    return toUserDto(user);
  }
}

function parseUpdate(body: unknown): { name?: string; phone?: string | null } {
  const data = asRecord(body);
  const dto: { name?: string; phone?: string | null } = {};

  if ("name" in data) {
    if (typeof data.name !== "string" || data.name.trim().length === 0) {
      throw new ValidationError("name must be a non-empty string.");
    }
    if (data.name.trim().length > 120) {
      throw new ValidationError("name must be at most 120 characters.");
    }
    dto.name = data.name.trim();
  }

  if ("phone" in data) {
    if (data.phone === null || data.phone === "") {
      dto.phone = null;
    } else if (typeof data.phone === "string") {
      if (data.phone.length > 40) {
        throw new ValidationError("phone must be at most 40 characters.");
      }
      dto.phone = data.phone;
    } else {
      throw new ValidationError("phone must be a string or null.");
    }
  }

  return dto;
}

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object.");
  }
  return body as Record<string, unknown>;
}
