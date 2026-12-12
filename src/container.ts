import type { Express } from "express";

import { createAnimalsRouter } from "./api/animals-router.js";
import { createAppointmentsRouter } from "./api/appointments-router.js";
import { createAuthRouter } from "./api/auth-router.js";
import { createUsersRouter } from "./api/users-router.js";
import { AnimalService } from "./application/animal-service.js";
import { AppointmentService } from "./application/appointment-service.js";
import { AuthService } from "./application/auth-service.js";
import { GetAppointmentSlots } from "./application/get-appointment-slots.js";
import { UserService } from "./application/user-service.js";
import type { IAnimalRepository } from "./application/animal-repository.js";
import type { IAppointmentRepository } from "./application/appointment-repository.js";
import type { IBookedSlotReader } from "./application/booked-slot-reader.js";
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
import type { ILogger } from "./application/logger.js";

export type AppDependencies = {
  bookedSlotReader: IBookedSlotReader;
  animalRepository: IAnimalRepository;
  userRepository: IUserRepository;
  appointmentRepository: IAppointmentRepository;
  mailer: IMailer;
  logger: ILogger;
  ensureDemoVisits?: () => Promise<void>;
};

export function registerApiRoutes(app: Express, dependencies: AppDependencies): void {
  const authService = new AuthService(
    dependencies.userRepository,
    dependencies.mailer,
    dependencies.logger,
  );
  const userService = new UserService(dependencies.userRepository);
  const animalService = new AnimalService(
    dependencies.animalRepository,
    dependencies.appointmentRepository,
  );
  const appointmentService = new AppointmentService(
    dependencies.appointmentRepository,
    dependencies.animalRepository,
  );
  const slots = new GetAppointmentSlots(dependencies.bookedSlotReader);

  app.use(createAuthRouter(authService));
  app.use(createUsersRouter(userService));
  app.use(createAnimalsRouter(animalService));
  app.use(
    createAppointmentsRouter(
      slots,
      appointmentService,
      dependencies.ensureDemoVisits,
    ),
  );
}

export async function createAppDependencies(logger: ILogger): Promise<AppDependencies> {
  const dataSource = await initializeDatabase();
  await ensureSeedUsers(dataSource);
  const mailer = await createNodemailerMailer(logger);

  return {
    logger,
    mailer,
    animalRepository: new TypeOrmAnimalRepository(dataSource),
    userRepository: new TypeOrmUserRepository(dataSource),
    bookedSlotReader: new TypeOrmBookedSlotReader(dataSource),
    appointmentRepository: new TypeOrmAppointmentRepository(dataSource),
    ...(process.env.DEMO === "true"
      ? { ensureDemoVisits: () => ensureDemoVisits(dataSource) }
      : {}),
  };
}
