import type { Request, RequestHandler } from "express";

import type { AnimalService } from "../application/animal-service.js";
import { ValidationError } from "../application/app-error.js";
import { authOf, sendJson } from "./middleware.js";

export class AnimalsController {
  public constructor(private readonly animals: AnimalService) {}

  public list: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () => this.animals.list(auth));
  };

  public getById: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () =>
      this.animals.getById(auth, idOf(request)),
    );
  };

  public create: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 201, () =>
      this.animals.create(auth, request.body),
    );
  };

  public update: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () =>
      this.animals.update(auth, idOf(request), request.body),
    );
  };

  public remove: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () =>
      this.animals.remove(auth, idOf(request)),
    );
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
