import "reflect-metadata";
import "dotenv/config";

import express, { type ErrorRequestHandler } from "express";

import { createAppointmentsRouter } from "./api/appointments-router.js";
import type { BookedSlotReader } from "./application/booked-slot-reader.js";
import { DomainError } from "./domain/shared/domain-error.js";
import { initializeDatabase } from "./infrastructure/database/data-source.js";
import { TypeOrmBookedSlotReader } from "./infrastructure/database/typeorm-booked-slot-reader.js";

export type AppDependencies = {
  bookedSlotReader?: BookedSlotReader;
};

export function createApp(dependencies: AppDependencies = {}): express.Express {
  const app = express();
  app.use(express.json());
  // Tests omit a reader and get the empty in-memory implementation.
  app.use(createAppointmentsRouter(dependencies.bookedSlotReader));
  app.use(errorHandler);
  return app;
}

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof DomainError) {
    response.status(400).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }

  response.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Internal server error." },
  });
};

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
