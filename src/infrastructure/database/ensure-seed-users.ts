import bcrypt from "bcrypt";
import type { DataSource } from "typeorm";

import { UserEntity } from "./entities/user.entity.js";
import { UserRole } from "./enums.js";

const ADMIN_EMAIL = "admin@example.com";
const ADMIN_PASSWORD = "AdminPass123!";

/** Ensure Bruno login-admin works: bcrypt-hashed admin seed. */
export async function ensureSeedUsers(dataSource: DataSource): Promise<void> {
  const users = dataSource.getRepository(UserEntity);
  const existing = await users.findOne({ where: { email: ADMIN_EMAIL } });
  if (existing) {
    return;
  }

  try {
    await users.save(
      users.create({
        email: ADMIN_EMAIL,
        passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
        name: "Clinic Admin",
        phone: null,
        role: UserRole.Admin,
      }),
    );
  } catch {
    // Parallel test suites may race on first insert; re-check.
    const afterRace = await users.findOne({ where: { email: ADMIN_EMAIL } });
    if (!afterRace) {
      throw new Error("Failed to seed admin user.");
    }
  }
}
