import type { Request, RequestHandler } from "express";

import { ValidationError } from "../application/app-error.js";
import type { UserService } from "../application/user-service.js";
import { authOf, sendJson } from "./middleware.js";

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

function idOf(request: Request): number {
  const raw = request.params.id;
  const id = typeof raw === "string" ? Number(raw) : Number.NaN;
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError("id must be a positive integer.");
  }
  return id;
}
