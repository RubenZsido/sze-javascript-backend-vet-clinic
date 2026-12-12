import "reflect-metadata";
import "dotenv/config";

import cors from "cors";
import express from "express";

import { errorHandler, requestLogger } from "./api/middleware.js";
import { toErrorFields } from "./application/logger.js";
import {
  createAppDependencies,
  registerApiRoutes,
  type AppDependencies,
} from "./container.js";
import { createLogger } from "./infrastructure/logger.js";

export type { AppDependencies };

export function createApp(dependencies: AppDependencies): express.Express {
  const app = express();

  const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim();
  app.use(cors({ origin: allowedOrigin ? [allowedOrigin] : false }));
  app.use(express.json());
  app.use(requestLogger(dependencies.logger));

  registerApiRoutes(app, dependencies);
  app.use(errorHandler(dependencies.logger));
  return app;
}

async function bootstrap(): Promise<void> {
  const logger = createLogger();
  try {
    const dependencies = await createAppDependencies(logger);
    const server = createApp(dependencies);
    const port = Number(process.env.PORT ?? 3000);
    server.listen(port, () => {
      dependencies.logger.info("Vet clinic API listening.", { port });
    });
  } catch (error: unknown) {
    logger.error("Failed to start the API.", toErrorFields(error));
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap();
}