import type { AuthResponseDto, UserDto } from "../dto/user.dto.js";
import type { UserRecord } from "../records/user.record.js";

export function toUserDto(user: UserRecord): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toAuthResponseDto(accessToken: string, user: UserRecord): AuthResponseDto {
  return {
    accessToken,
    user: toUserDto(user),
  };
}
