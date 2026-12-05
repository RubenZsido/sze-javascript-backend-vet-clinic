/**
 * Appointments routes: controller -> use case wiring (slots for now).
 */

import { Router } from "express";

import type { IBookedSlotReader } from "../application/booked-slot-reader.js";
import { GetAppointmentSlots } from "../application/get-appointment-slots.js";
import { AppointmentsController } from "./appointments-controller.js";

export function createAppointmentsRouter(
  bookedSlotReader: IBookedSlotReader,
): Router {
  const controller = new AppointmentsController(
    new GetAppointmentSlots(bookedSlotReader),
  );
  const router = Router();

  router.get("/api/v1/slots", controller.listSlots);

  return router;
}