import { Router } from "express";

import { AppointmentService } from "../application/appointment-service.js";
import type { IAnimalRepository } from "../application/animal-repository.js";
import type { IAppointmentRepository } from "../application/appointment-repository.js";
import type { IBookedSlotReader } from "../application/booked-slot-reader.js";
import { GetAppointmentSlots } from "../application/get-appointment-slots.js";
import { AppointmentsController } from "./appointments-controller.js";
import { authMiddleware, requireAdmin } from "./middleware.js";

export type AppointmentsRouterDeps = {
  bookedSlotReader: IBookedSlotReader;
  animalRepository: IAnimalRepository;
  appointmentRepository: IAppointmentRepository;
  ensureDemoVisits?: () => Promise<void>;
};

export function createAppointmentsRouter(deps: AppointmentsRouterDeps): Router {
  const controller = new AppointmentsController(
    new GetAppointmentSlots(deps.bookedSlotReader),
    new AppointmentService(deps.appointmentRepository, deps.animalRepository),
    deps.ensureDemoVisits,
  );
  const router = Router();

  router.get("/api/v1/slots", controller.listSlots);
  router.get("/api/v1/appointments", authMiddleware, controller.list);
  router.post("/api/v1/appointments", authMiddleware, controller.create);
  router.get("/api/v1/appointments/:id", authMiddleware, controller.getById);
  router.patch("/api/v1/appointments/:id", authMiddleware, controller.update);
  router.post("/api/v1/appointments/:id/cancel", authMiddleware, controller.cancel);
  router.post(
    "/api/v1/appointments/:id/complete",
    authMiddleware,
    requireAdmin,
    controller.complete,
  );
  router.post(
    "/api/v1/appointments/:id/treatments",
    authMiddleware,
    requireAdmin,
    controller.addTreatment,
  );
  router.patch(
    "/api/v1/appointments/:id/treatments/:treatmentId",
    authMiddleware,
    requireAdmin,
    controller.updateTreatment,
  );
  router.delete(
    "/api/v1/appointments/:id/treatments/:treatmentId",
    authMiddleware,
    requireAdmin,
    controller.removeTreatment,
  );

  return router;
}
