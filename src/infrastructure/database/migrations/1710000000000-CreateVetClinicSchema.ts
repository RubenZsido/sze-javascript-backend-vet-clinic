import type { MigrationInterface, QueryRunner } from "typeorm";

/** Creates the four-table schema from docs/db/schema.dbml. */
export class CreateVetClinicSchema1710000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "role" AS ENUM ('user', 'admin');
      CREATE TYPE "species" AS ENUM ('dog', 'cat', 'other');
      CREATE TYPE "animal_status" AS ENUM ('active', 'inactive', 'deceased');
      CREATE TYPE "appointment_status" AS ENUM ('booked', 'done', 'cancelled');

      CREATE TABLE "users" (
        "id" SERIAL PRIMARY KEY,
        "email" VARCHAR(255) NOT NULL UNIQUE,
        "password_hash" VARCHAR(255) NOT NULL,
        "name" VARCHAR(120) NOT NULL,
        "phone" VARCHAR(40),
        "role" "role" NOT NULL DEFAULT 'user',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      );

      CREATE TABLE "animals" (
        "id" SERIAL PRIMARY KEY,
        "owner_id" INTEGER NOT NULL,
        "name" VARCHAR(120) NOT NULL,
        "species" "species" NOT NULL,
        "breed" VARCHAR(120),
        "birth_date" DATE,
        "notes" VARCHAR(2000),
        "status" "animal_status" NOT NULL DEFAULT 'active',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "FK_animals_owner"
          FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT
      );

      CREATE TABLE "appointments" (
        "id" SERIAL PRIMARY KEY,
        "animal_id" INTEGER NOT NULL,
        "starts_at" TIMESTAMPTZ NOT NULL,
        "reason" VARCHAR(500) NOT NULL,
        "status" "appointment_status" NOT NULL DEFAULT 'booked',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "FK_appointments_animal"
          FOREIGN KEY ("animal_id") REFERENCES "animals"("id") ON DELETE RESTRICT
      );

      CREATE TABLE "treatments" (
        "id" SERIAL PRIMARY KEY,
        "appointment_id" INTEGER NOT NULL,
        "description" VARCHAR(500) NOT NULL,
        "medication" VARCHAR(200),
        "cost_huf" INTEGER NOT NULL CHECK ("cost_huf" >= 0),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "FK_treatments_appointment"
          FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE
      );

      CREATE INDEX "IDX_animals_owner_id" ON "animals" ("owner_id");
      CREATE INDEX "IDX_appointments_animal_id" ON "appointments" ("animal_id");
      CREATE INDEX "IDX_appointments_starts_at" ON "appointments" ("starts_at");
      CREATE INDEX "IDX_treatments_appointment_id"
        ON "treatments" ("appointment_id");
      CREATE UNIQUE INDEX "UQ_appointments_booked_starts_at"
        ON "appointments" ("starts_at")
        WHERE "status" = 'booked';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE "treatments";
      DROP TABLE "appointments";
      DROP TABLE "animals";
      DROP TABLE "users";
      DROP TYPE "appointment_status";
      DROP TYPE "animal_status";
      DROP TYPE "species";
      DROP TYPE "role";
    `);
  }
}
