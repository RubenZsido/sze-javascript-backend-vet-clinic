import "reflect-metadata";
import "dotenv/config";

import express from "express";

import { createAnimalsRouter } from "./api/animals-router.js";
import { createAppointmentsRouter } from "./api/appointments-router.js";
import { errorHandler, requestLogger } from "./api/middleware.js";
import type { IAnimalRepository } from "./application/animal-repository.js";
import type { IBookedSlotReader } from "./application/booked-slot-reader.js";
import { EmptyBookedSlotReader } from "./infrastructure/database/empty-booked-slot-reader.js";
import { initializeDatabase } from "./infrastructure/database/data-source.js";
import { ensureDemoOwner } from "./infrastructure/database/ensure-demo-owner.js";
import { TypeOrmAnimalRepository } from "./infrastructure/database/typeorm-animal-repository.js";
import { TypeOrmBookedSlotReader } from "./infrastructure/database/typeorm-booked-slot-reader.js";

export type AppDependencies = {
  bookedSlotReader?: IBookedSlotReader;
  animalRepository?: IAnimalRepository;
  /** Temporary owner for POST /animals until JWT auth. */
  defaultOwnerId?: number;
};

export function createApp(dependencies: AppDependencies = {}): express.Express {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);

  // Animals CRUD needs a real repository (TypeORM). Slot tests can omit it.
  if (dependencies.animalRepository) {
    const animalsDeps: {
      animalRepository: IAnimalRepository;
      defaultOwnerId?: number;
    } = { animalRepository: dependencies.animalRepository };
    if (dependencies.defaultOwnerId !== undefined) {
      animalsDeps.defaultOwnerId = dependencies.defaultOwnerId;
    }
    app.use(createAnimalsRouter(animalsDeps));
  }
  // Composition root picks the adapter (Empty for DB-free slot tests).
  app.use(
    createAppointmentsRouter(
      dependencies.bookedSlotReader ?? new EmptyBookedSlotReader(),
    ),
  );
  app.use(errorHandler);
  return app;
}

// Slot HTTP tests import this singleton without connecting to Postgres.
export const app = createApp();

async function bootstrap(): Promise<void> {
  const dataSource = await initializeDatabase();
  const defaultOwnerId = await ensureDemoOwner(dataSource);
  const animalRepository = new TypeOrmAnimalRepository(dataSource);
  const bookedSlotReader = new TypeOrmBookedSlotReader(dataSource);
  const server = createApp({ animalRepository, bookedSlotReader, defaultOwnerId });
  const port = Number(process.env.PORT ?? 3000);
  server.listen(port, () => {
    console.log(`Vet clinic API listening on port ${port}`);
  });
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error: unknown) => {
    console.error("Failed to start the API.", error);
    process.exit(1);
  });
}