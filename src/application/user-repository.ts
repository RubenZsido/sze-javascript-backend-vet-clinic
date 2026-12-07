import type { UserRoleDto, UserUpdateDto } from "../communication/dto/user.dto.js";
import type { UserRecord } from "../communication/records/user.record.js";

export type { UserRecord };

export type UserCreateData = {
  email: string;
  passwordHash: string;
  name: string;
  phone: string | null;
  role: UserRoleDto;
};

// Same shape as the validated PATCH body; undefined fields are left unchanged.
export type UserUpdateData = UserUpdateDto;

export interface IUserRepository {
  findById(id: number): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(data: UserCreateData): Promise<UserRecord>;
  update(id: number, data: UserUpdateData): Promise<UserRecord | null>;
}
