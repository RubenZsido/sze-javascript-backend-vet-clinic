/**
 * AnimalsController: HTTP <-> AnimalService.
 * No business rules here — only params, status codes, and DTO responses.
 */

import type { Request, Response, NextFunction, RequestHandler } from "express";

import type { AnimalService } from "../application/animal-service.js";
import { ValidationError } from "../domain/shared/app-error.js";

export class AnimalsController {
  public constructor(
    private readonly animals: AnimalService,
    /** Temporary until JWT auth (task 7): every create uses this owner. */
    private readonly defaultOwnerId: number,
  ) {}

  public list: RequestHandler = async (_request, response, next) => {
    await this.send(response, next, 200, () => this.animals.list());
  };

  public getById: RequestHandler = async (request, response, next) => {
    await this.send(response, next, 200, () => this.animals.getById(idOf(request)));
  };

  public create: RequestHandler = async (request, response, next) => {
    await this.send(response, next, 201, () =>
      this.animals.create(this.defaultOwnerId, request.body),
    );
  };

  public update: RequestHandler = async (request, response, next) => {
    await this.send(response, next, 200, () =>
      this.animals.update(idOf(request), request.body),
    );
  };

  public remove: RequestHandler = async (request, response, next) => {
    // Soft delete returns the inactivated AnimalDto (200), not 204.
    await this.send(response, next, 200, () => this.animals.remove(idOf(request)));
  };

  private async send(
    response: Response,
    next: NextFunction,
    status: number,
    action: () => Promise<unknown>,
  ): Promise<void> {
    try {
      response.status(status).json(await action());
    } catch (error) {
      next(error);
    }
  }
}

/** :id must be a positive integer. */
function idOf(request: Request): number {
  const raw = request.params.id;
  const id = typeof raw === "string" ? Number(raw) : Number.NaN;
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError("id must be a positive integer.");
  }
  return id;
}