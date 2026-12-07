import { Router } from "express";

import { AnimalService } from "../application/animal-service.js";
import type { IAnimalRepository } from "../application/animal-repository.js";
import type { IAppointmentRepository } from "../application/appointment-repository.js";
import { AnimalsController } from "./animals-controller.js";
import { authMiddleware } from "./middleware.js";

export type AnimalsRouterDeps = {
  animalRepository: IAnimalRepository;
  appointmentRepository: IAppointmentRepository;
};

export function createAnimalsRouter(deps: AnimalsRouterDeps): Router {
  const service = new AnimalService(deps.animalRepository, deps.appointmentRepository);
  const controller = new AnimalsController(service);
  const router = Router();

  router.get("/api/v1/animals", authMiddleware, controller.list);
  router.get("/api/v1/animals/:id", authMiddleware, controller.getById);
  router.post("/api/v1/animals", authMiddleware, controller.create);
  router.patch("/api/v1/animals/:id", authMiddleware, controller.update);
  router.delete("/api/v1/animals/:id", authMiddleware, controller.remove);

  return router;
}
