import { Router } from "express";

import {
  EmptyBookedSlotReader,
  type IBookedSlotReader,
} from "../application/booked-slot-reader.js";
import { GetAppointmentSlots } from "../application/get-appointment-slots.js";
import { SlotPolicy } from "../domain/appointment/slot-policy.js";
import { DomainError } from "../domain/shared/domain-error.js";

export function createAppointmentsRouter(
  bookedSlotReader: IBookedSlotReader = new EmptyBookedSlotReader(),
): Router {
  const router = Router();
  const getAppointmentSlots = new GetAppointmentSlots(
    new SlotPolicy(),
    bookedSlotReader,
  );

  // Docs: GET /slots?date=YYYY-MM-DD (versioned under /api/v1).
  router.get("/api/v1/slots", async (request, response, next) => {
    try {
      const { date } = request.query;
      if (typeof date !== "string") {
        throw new DomainError("INVALID_DATE", "Date must use YYYY-MM-DD format.");
      }

      response.status(200).json({ data: await getAppointmentSlots.execute(date) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
