import "reflect-metadata";
import "dotenv/config";

import express from "express";

import { createAppointmentsRouter } from "./api/appointments-router.js";
import { errorHandler, requestLogger } from "./api/middleware.js";
import type { BookedSlotReader } from "./application/booked-slot-reader.js";
import { initializeDatabase } from "./infrastructure/database/data-source.js";
import { TypeOrmBookedSlotReader } from "./infrastructure/database/typeorm-booked-slot-reader.js";

export type AppDependencies = {
  bookedSlotReader?: BookedSlotReader;
};

export function createApp(dependencies: AppDependencies = {}): express.Express {
  const app = express();


  app.use(express.json());
  app.use(requestLogger);

  app.use(createAppointmentsRouter(dependencies.bookedSlotReader));
  app.use(errorHandler);
  return app;
}

// HTTP tests import this singleton without connecting to Postgres.
export const app = createApp();

async function bootstrap(): Promise<void> {
  const dataSource = await initializeDatabase();
  const bookedSlotReader = new TypeOrmBookedSlotReader(dataSource);
  const server = createApp({ bookedSlotReader });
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