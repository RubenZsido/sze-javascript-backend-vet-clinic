/**
 * Animals routes: controller -> service -> repository wiring for the main resource.
 */

import { Router } from "express";

import { AnimalService } from "../application/animal-service.js";
import type { IAnimalRepository } from "../application/animal-repository.js";
import { AnimalsController } from "./animals-controller.js";

export type AnimalsRouterDeps = {
  animalRepository: IAnimalRepository;
  /** Owner used for POST until auth middleware exists. */
  defaultOwnerId?: number;
};

export function createAnimalsRouter(deps: AnimalsRouterDeps): Router {
  const defaultOwnerId = deps.defaultOwnerId ?? 1;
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
