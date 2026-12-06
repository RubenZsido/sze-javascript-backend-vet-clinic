import { Router } from "express";

import type { IUserRepository } from "../application/user-repository.js";
import { UserService } from "../application/user-service.js";
import { UsersController } from "./users-controller.js";
import { authMiddleware, requireAdmin } from "./middleware.js";

export function createUsersRouter(userRepository: IUserRepository): Router {
  const controller = new UsersController(new UserService(userRepository));
  const router = Router();

  router.get("/api/v1/users/me", authMiddleware, controller.getMe);
  router.patch("/api/v1/users/me", authMiddleware, controller.patchMe);
  router.get("/api/v1/users/:id", authMiddleware, requireAdmin, controller.getById);

  return router;
}
