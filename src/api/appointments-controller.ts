/**
 * AppointmentsController: HTTP <-> appointment use cases.
 * No business rules here — query params, status codes, DTO envelope.
 */

import type { NextFunction, RequestHandler, Response } from "express";

import type { GetAppointmentSlots } from "../application/get-appointment-slots.js";

export class AppointmentsController {
  public constructor(private readonly getSlots: GetAppointmentSlots) {}

  /** GET /api/v1/slots?date=YYYY-MM-DD */
  public listSlots: RequestHandler = async (request, response, next) => {
    await this.send(response, next, 200, async () => ({
      data: await this.getSlots.execute(request.query.date),
    }));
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