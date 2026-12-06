import { Router } from "express";

import { AnimalService } from "../application/animal-service.js";
import type { IAnimalRepository } from "../application/animal-repository.js";
import { AnimalsController } from "./animals-controller.js";

export type AnimalsRouterDeps = {
  animalRepository: IAnimalRepository;
  // Temporary until JWT auth (task 7).
  defaultOwnerId: number;
};

export function createAnimalsRouter(deps: AnimalsRouterDeps): Router {
  const { defaultOwnerId } = deps;
  const service = new AnimalService(deps.animalRepository);
  const controller = new AnimalsController(service, defaultOwnerId);
  const router = Router();

  router.get("/api/v1/animals", controller.list);
  router.get("/api/v1/animals/:id", controller.getById);
  router.post("/api/v1/animals", controller.create);
  router.patch("/api/v1/animals/:id", controller.update);
  router.delete("/api/v1/animals/:id", controller.remove);

  return router;
}
