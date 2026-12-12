import { Router } from "express";

import type { AuthService } from "../application/auth-service.js";
import { AuthController } from "./auth-controller.js";

export function createAuthRouter(authService: AuthService): Router {
  const controller = new AuthController(authService);
  const router = Router();

  router.post("/api/v1/auth/register", controller.register);
  router.post("/api/v1/auth/login", controller.login);

  return router;
}
