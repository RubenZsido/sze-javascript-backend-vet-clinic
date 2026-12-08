import { Router } from "express";

import { AuthService } from "../application/auth-service.js";
import type { IMailer } from "../application/mailer.js";
import type { IUserRepository } from "../application/user-repository.js";
import { AuthController } from "./auth-controller.js";

export function createAuthRouter(userRepository: IUserRepository, mailer: IMailer): Router {
  const controller = new AuthController(new AuthService(userRepository, mailer));
  const router = Router();

  router.post("/api/v1/auth/register", controller.register);
  router.post("/api/v1/auth/login", controller.login);

  return router;
}
