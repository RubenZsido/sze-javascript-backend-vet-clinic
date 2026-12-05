/**
 * Ensures a demo owner user exists so animal FK inserts work before auth (task 7).
 */

import type { DataSource } from "typeorm";

import { UserEntity } from "./entities/user.entity.js";
import { UserRole } from "./enums.js";

const DEMO_EMAIL = "demo@vet.local";

/** Finds or creates the temporary demo owner and returns their id. */
export async function ensureDemoOwner(dataSource: DataSource): Promise<number> {
  const users = dataSource.getRepository(UserEntity);
  const existing = await users.findOne({ where: { email: DEMO_EMAIL } });
  if (existing) {
    return existing.id;
  }

  const created = await users.save(
    users.create({
      email: DEMO_EMAIL,
      // Placeholder hash — real bcrypt hashing arrives with auth (task 7).
      passwordHash: "demo-not-for-login",
      name: "Demo Owner",
      phone: null,
      role: UserRole.User,
    }),
  );
  return created.id;
}