import type { RequestHandler } from "express";

import type { GetAppointmentSlots } from "../application/get-appointment-slots.js";
import { sendJson } from "./middleware.js";

export class AppointmentsController {
  public constructor(private readonly getSlots: GetAppointmentSlots) {}

  public listSlots: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 200, async () => ({
      data: await this.getSlots.execute(request.query.date),
    }));
  };
}
