import { toUserDto } from "../communication/mappers/user.mapper.js";
import { UserUpdateSchema, type UserDto } from "../communication/dto/user.dto.js";
import { NotFoundError } from "./app-error.js";
import type { IUserRepository } from "./user-repository.js";
import { parseInput } from "./validation.js";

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
    const updated = await this.users.update(userId, parseInput(UserUpdateSchema, body));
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
