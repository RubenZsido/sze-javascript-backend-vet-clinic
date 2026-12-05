/**
 * Appointment slots DTOs (communication layer).
 * GET /slots returns { data: AppointmentSlotsDto }.
 */

/** Docs SlotDto — one free slot start instant (ISO). */
export type SlotDto = {
  startsAt: string;
};

/** Public payload for GET /slots (wrapped as { data } by the controller). */
export type AppointmentSlotsDto = {
  date: string;
  /** ISO-8601 start times (string[] matches live Bruno contract). */
  slots: string[];
};