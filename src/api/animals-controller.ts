import type { RequestHandler } from "express";

import type { AnimalService } from "../application/animal-service.js";
import { authOf, idOf, sendJson } from "./middleware.js";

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
    try {
      const auth = authOf(request);
      await this.animals.remove(auth, idOf(request));
      response.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}
