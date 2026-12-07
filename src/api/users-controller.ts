import type { RequestHandler } from "express";

import type { UserService } from "../application/user-service.js";
import { authOf, idOf, sendJson } from "./middleware.js";

export class UsersController {
  public constructor(private readonly users: UserService) {}

  public getMe: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () => this.users.getMe(auth.userId));
  };

  public patchMe: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () =>
      this.users.updateMe(auth.userId, request.body),
    );
  };

  public getById: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 200, () => this.users.getById(idOf(request)));
  };
}
