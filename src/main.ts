import "reflect-metadata";
import "dotenv/config";

import cors from "cors";
import express from "express";

import { createAnimalsRouter } from "./api/animals-router.js";
import { createAppointmentsRouter } from "./api/appointments-router.js";
import { createAuthRouter } from "./api/auth-router.js";
import { createUsersRouter } from "./api/users-router.js";
import { errorHandler, requestLogger } from "./api/middleware.js";
import type { IAnimalRepository } from "./application/animal-repository.js";
import type { IAppointmentRepository } from "./application/appointment-repository.js";
import type { IBookedSlotReader } from "./application/booked-slot-reader.js";
import { toErrorFields, type ILogger } from "./application/logger.js";
import type { IMailer } from "./application/mailer.js";
import type { IUserRepository } from "./application/user-repository.js";
import { initializeDatabase } from "./infrastructure/database/data-source.js";
import { ensureDemoVisits } from "./infrastructure/database/ensure-demo-visits.js";
import { ensureSeedUsers } from "./infrastructure/database/ensure-seed-users.js";
import { TypeOrmAnimalRepository } from "./infrastructure/database/typeorm-animal-repository.js";
import { TypeOrmAppointmentRepository } from "./infrastructure/database/typeorm-appointment-repository.js";
import { TypeOrmBookedSlotReader } from "./infrastructure/database/typeorm-booked-slot-reader.js";
import { TypeOrmUserRepository } from "./infrastructure/database/typeorm-user-repository.js";
import { createNodemailerMailer } from "./infrastructure/email/nodemailer-mailer.js";
import { createLogger } from "./infrastructure/logger.js";

export type AppDependencies = {
  bookedSlotReader: IBookedSlotReader;
  animalRepository: IAnimalRepository;
  userRepository: IUserRepository;
  appointmentRepository: IAppointmentRepository;
  mailer: IMailer;
  logger: ILogger;
  ensureDemoVisits?: () => Promise<void>;
};

export function createApp(dependencies: AppDependencies): express.Express {
  const app = express();

  // One allowed browser origin. A list (not a fixed string) omits the header for every other origin.
  // Empty ALLOWED_ORIGIN denies every cross-origin caller.
  const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim();
  app.use(cors({ origin: allowedOrigin ? [allowedOrigin] : false }));
  app.use(express.json());
  app.use(requestLogger(dependencies.logger));

  app.use(createAuthRouter(dependencies.userRepository, dependencies.mailer, dependencies.logger));
  app.use(createUsersRouter(dependencies.userRepository));
  app.use(
    createAnimalsRouter({
      animalRepository: dependencies.animalRepository,
      appointmentRepository: dependencies.appointmentRepository,
    }),
  );
  app.use(
    createAppointmentsRouter({
      bookedSlotReader: dependencies.bookedSlotReader,
      animalRepository: dependencies.animalRepository,
      appointmentRepository: dependencies.appointmentRepository,
      ...(dependencies.ensureDemoVisits
        ? { ensureDemoVisits: dependencies.ensureDemoVisits }
        : {}),
    }),
  );
  app.use(errorHandler(dependencies.logger));
  return app;
}

async function bootstrap(): Promise<void> {
  const logger = createLogger();
  try {
    const dataSource = await initializeDatabase();
    await ensureSeedUsers(dataSource);
    const animalRepository = new TypeOrmAnimalRepository(dataSource);
    const userRepository = new TypeOrmUserRepository(dataSource);
    const bookedSlotReader = new TypeOrmBookedSlotReader(dataSource);
    const appointmentRepository = new TypeOrmAppointmentRepository(dataSource);
    const mailer = await createNodemailerMailer(logger);
    const server = createApp({
      animalRepository,
      userRepository,
      bookedSlotReader,
      appointmentRepository,
      mailer,
      logger,
      ...(process.env.DEMO_FIXTURES === "true"
        ? { ensureDemoVisits: () => ensureDemoVisits(dataSource) }
        : {}),
    });
    const port = Number(process.env.PORT ?? 3000);
    server.listen(port, () => {
      logger.info("Vet clinic API listening.", { port });
    });
  } catch (error: unknown) {
    logger.error("Failed to start the API.", toErrorFields(error));
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap();
}
