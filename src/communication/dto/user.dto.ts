import { z } from "zod";

import { nameField, optionalText } from "./common.dto.js";

export const UserRoleSchema = z.enum(["user", "admin"]);
export type UserRoleDto = z.infer<typeof UserRoleSchema>;

// Normalised before the format check so " A@B.hu " is accepted as "a@b.hu".
const emailField = z.string().trim().toLowerCase().pipe(z.email().max(255));
// bcrypt ignores bytes past 72, so cap it.
const passwordField = z.string().min(8).max(72);

export const RegisterSchema = z.object({
  email: emailField,
  password: passwordField,
  name: nameField,
  phone: optionalText(40),
});
export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({ email: emailField, password: passwordField });
export type LoginDto = z.infer<typeof LoginSchema>;

export const UserUpdateSchema = z.object({
  name: nameField.optional(),
  phone: optionalText(40),
});
export type UserUpdateDto = z.infer<typeof UserUpdateSchema>;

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
