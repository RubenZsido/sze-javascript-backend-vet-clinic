import { Router } from "express";

import {
  EmptyBookedSlotReader,
  type IBookedSlotReader,
} from "../application/booked-slot-reader.js";
import { GetAppointmentSlots } from "../application/get-appointment-slots.js";

export function createAppointmentsRouter(
  bookedSlotReader: IBookedSlotReader = new EmptyBookedSlotReader(),
): Router {
  const router = Router();
  const getAppointmentSlots = new GetAppointmentSlots(bookedSlotReader);

  // Docs: GET /slots?date=YYYY-MM-DD (versioned under /api/v1).
  router.get("/api/v1/slots", async (request, response, next) => {
    try {
      response
        .status(200)
        .json({ data: await getAppointmentSlots.execute(request.query.date) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}