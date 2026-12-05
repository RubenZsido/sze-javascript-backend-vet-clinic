import "reflect-metadata";

import { DataSource } from "typeorm";

import {
  AnimalEntity,
  AppointmentEntity,
  TreatmentEntity,
  UserEntity,
} from "./entities/index.js";

const DEFAULT_DATABASE_URL =
  "postgresql://postgres:postgres@localhost:55432/vet_clinic";

/** Builds a Postgres DataSource for the vet clinic schema. */
export function createDataSource(databaseUrl: string): DataSource {
  return new DataSource({
    type: "postgres",
    url: databaseUrl,
    entities: [UserEntity, AnimalEntity, AppointmentEntity, TreatmentEntity],
    // Dev-only: TypeORM creates/updates tables from entities.
    // Production should use migrations instead (see README).
    synchronize: true,
    logging: false,
  });
}

/** Connects and lets synchronize create the four entity tables. */
export async function initializeDatabase(
  databaseUrl = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL,
): Promise<DataSource> {
  const dataSource = createDataSource(databaseUrl);
  if (!dataSource.isInitialized) {
    await dataSource.initialize();
  }
  return dataSource;
}

// TypeORM CLI default export (local default URL only).
export default createDataSource(process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL);
