import "reflect-metadata";

import { DataSource } from "typeorm";

const migrationPaths = [
  "src/infrastructure/database/migrations/*.{ts,js}",
  "dist/infrastructure/database/migrations/*.js",
];

export function createDataSource(databaseUrl: string): DataSource {
  return new DataSource({
    type: "postgres",
    url: databaseUrl,
    entities: [],
    migrations: migrationPaths,
    synchronize: false,
    migrationsRun: false,
  });
}

// The CLI needs a default export. Runtime code should pass its validated config
// explicitly through createDataSource instead of relying on this local default.
export default createDataSource(
  process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/vet_clinic",
);
