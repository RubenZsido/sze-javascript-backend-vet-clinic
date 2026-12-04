import { Router } from "express";

import { GetAppointmentSlots } from "../application/get-appointment-slots.js";
import { SlotPolicy } from "../domain/appointment/slot-policy.js";
import { DomainError } from "../domain/shared/domain-error.js";

export function createAppointmentsRouter(): Router {
  const router = Router();
  const getAppointmentSlots = new GetAppointmentSlots(new SlotPolicy());

  router.get("/api/v1/appointments/slots", (request, response, next) => {
    try {
      const { date } = request.query;
      if (typeof date !== "string") {
        throw new DomainError("INVALID_DATE", "Date must use YYYY-MM-DD format.");
      }

      response.status(200).json({ data: getAppointmentSlots.execute(date) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
