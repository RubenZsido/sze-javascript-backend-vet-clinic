import type { Request, RequestHandler } from "express";

import type { AnimalService } from "../application/animal-service.js";
import { ValidationError } from "../application/app-error.js";
import { sendJson } from "./middleware.js";

export class AnimalsController {
  public constructor(
    private readonly animals: AnimalService,
    // Temporary until JWT auth (task 7).
    private readonly defaultOwnerId: number,
  ) {}

  public list: RequestHandler = async (_request, response, next) => {
    await sendJson(response, next, 200, () => this.animals.list());
  };

  public getById: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 200, () => this.animals.getById(idOf(request)));
  };

  public create: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 201, () =>
      this.animals.create(this.defaultOwnerId, request.body),
    );
  };

  public update: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 200, () =>
      this.animals.update(idOf(request), request.body),
    );
  };

  public remove: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 200, () => this.animals.remove(idOf(request)));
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
