import { Router } from "express";

import type { UserService } from "../application/user-service.js";
import { UsersController } from "./users-controller.js";
import { authMiddleware, requireAdmin } from "./middleware.js";

export function createUsersRouter(userService: UserService): Router {
  const controller = new UsersController(userService);
  const router = Router();

  router.get("/api/v1/users/me", authMiddleware, controller.getMe);
  router.patch("/api/v1/users/me", authMiddleware, controller.patchMe);
  router.get("/api/v1/users/:id", authMiddleware, requireAdmin, controller.getById);

  return router;
}
