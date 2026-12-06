import { Router } from "express";

import { AnimalService } from "../application/animal-service.js";
import type { IAnimalRepository } from "../application/animal-repository.js";
import { AnimalsController } from "./animals-controller.js";
import { authMiddleware } from "./middleware.js";

export type AnimalsRouterDeps = {
  animalRepository: IAnimalRepository;
};

export function createAnimalsRouter(deps: AnimalsRouterDeps): Router {
  const service = new AnimalService(deps.animalRepository);
  const controller = new AnimalsController(service);
  const router = Router();

  router.get("/api/v1/animals", authMiddleware, controller.list);
  router.get("/api/v1/animals/:id", authMiddleware, controller.getById);
  router.post("/api/v1/animals", authMiddleware, controller.create);
  router.patch("/api/v1/animals/:id", authMiddleware, controller.update);
  router.delete("/api/v1/animals/:id", authMiddleware, controller.remove);

  return router;
}
