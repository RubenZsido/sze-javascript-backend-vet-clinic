export type UserRoleDto = "user" | "admin";

export function isUserRole(value: unknown): value is UserRoleDto {
  return value === "user" || value === "admin";
}

export type RegisterDto = {
  email: string;
  password: string;
  name: string;
  phone?: string | null;
};

export type LoginDto = {
  email: string;
  password: string;
};

export type UserUpdateDto = {
  name?: string;
  phone?: string | null;
};

export type UserDto = {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  role: UserRoleDto;
  createdAt: string;
};

export type AuthResponseDto = {
  accessToken: string;
  user: UserDto;
};
