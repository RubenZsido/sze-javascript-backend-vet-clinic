import "reflect-metadata";
import "dotenv/config";

import express from "express";

import { createAnimalsRouter } from "./api/animals-router.js";
import { createAppointmentsRouter } from "./api/appointments-router.js";
import { createAuthRouter } from "./api/auth-router.js";
import { createUsersRouter } from "./api/users-router.js";
import { errorHandler, requestLogger } from "./api/middleware.js";
import type { IAnimalRepository } from "./application/animal-repository.js";
import type { IAppointmentRepository } from "./application/appointment-repository.js";
import type { IBookedSlotReader } from "./application/booked-slot-reader.js";
import type { IMailer } from "./application/mailer.js";
import type { IUserRepository } from "./application/user-repository.js";
import { initializeDatabase } from "./infrastructure/database/data-source.js";
import { ensureSeedUsers } from "./infrastructure/database/ensure-seed-users.js";
import { TypeOrmAnimalRepository } from "./infrastructure/database/typeorm-animal-repository.js";
import { TypeOrmAppointmentRepository } from "./infrastructure/database/typeorm-appointment-repository.js";
import { TypeOrmBookedSlotReader } from "./infrastructure/database/typeorm-booked-slot-reader.js";
import { TypeOrmUserRepository } from "./infrastructure/database/typeorm-user-repository.js";
import { createNodemailerMailer } from "./infrastructure/email/nodemailer-mailer.js";

export type AppDependencies = {
  bookedSlotReader: IBookedSlotReader;
  animalRepository: IAnimalRepository;
  userRepository: IUserRepository;
  appointmentRepository: IAppointmentRepository;
  mailer: IMailer;
};

export function createApp(dependencies: AppDependencies): express.Express {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);

  app.use(createAuthRouter(dependencies.userRepository, dependencies.mailer));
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
    }),
  );
  app.use(errorHandler);
  return app;
}

async function bootstrap(): Promise<void> {
  const dataSource = await initializeDatabase();
  await ensureSeedUsers(dataSource);
  const animalRepository = new TypeOrmAnimalRepository(dataSource);
  const userRepository = new TypeOrmUserRepository(dataSource);
  const bookedSlotReader = new TypeOrmBookedSlotReader(dataSource);
  const appointmentRepository = new TypeOrmAppointmentRepository(dataSource);
  const mailer = await createNodemailerMailer();
  const server = createApp({
    animalRepository,
    userRepository,
    bookedSlotReader,
    appointmentRepository,
    mailer,
  });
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
