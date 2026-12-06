import type { RequestHandler } from "express";

import type { AuthService } from "../application/auth-service.js";
import { sendJson } from "./middleware.js";

export class AuthController {
  public constructor(private readonly auth: AuthService) {}

  public register: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 201, () => this.auth.register(request.body));
  };

  public login: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 200, () => this.auth.login(request.body));
  };
}
