import type { UserRoleDto } from "../communication/dto/user.dto.js";
import type { UserRecord } from "../communication/records/user.record.js";

export type { UserRecord };

export type UserCreateData = {
  email: string;
  passwordHash: string;
  name: string;
  phone: string | null;
  role: UserRoleDto;
};

export type UserUpdateData = Partial<{
  name: string;
  phone: string | null;
}>;

export interface IUserRepository {
  findById(id: number): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(data: UserCreateData): Promise<UserRecord>;
  update(id: number, data: UserUpdateData): Promise<UserRecord | null>;
}
