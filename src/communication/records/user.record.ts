import type { UserRoleDto } from "../dto/user.dto.js";

export type UserRecord = {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  phone: string | null;
  role: UserRoleDto;
  createdAt: Date;
};
