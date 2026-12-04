import express, { type ErrorRequestHandler } from "express";

import { createAppointmentsRouter } from "./api/appointments-router.js";
import { DomainError } from "./domain/shared/domain-error.js";

export function createApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use(createAppointmentsRouter());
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

export const app = createApp();

if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, () => {
    console.log(`Vet clinic API listening on port ${port}`);
  });
}
