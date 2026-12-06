export const USER_ROLES = ["user", "admin"] as const;
export type UserRoleDto = (typeof USER_ROLES)[number];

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
