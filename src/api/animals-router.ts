import { Router } from "express";

import type { AnimalService } from "../application/animal-service.js";
import { AnimalsController } from "./animals-controller.js";
import { authMiddleware } from "./middleware.js";

export function createAnimalsRouter(animalService: AnimalService): Router {
  const controller = new AnimalsController(animalService);
  const router = Router();

  router.get("/api/v1/animals", authMiddleware, controller.list);
  router.get("/api/v1/animals/:id", authMiddleware, controller.getById);
  router.post("/api/v1/animals", authMiddleware, controller.create);
  router.patch("/api/v1/animals/:id", authMiddleware, controller.update);
  router.delete("/api/v1/animals/:id", authMiddleware, controller.remove);

  return router;
}
