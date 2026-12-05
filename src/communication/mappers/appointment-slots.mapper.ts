/**
 * AppointmentSlotsMapper: use-case result -> AppointmentSlotsDto.
 */

import type { AppointmentSlotsDto } from "../dto/appointment-slots.dto.js";

/** Maps clinic-local Date slots + date key to the public DTO. */
export function toAppointmentSlotsDto(
  date: string,
  slots: Date[],
): AppointmentSlotsDto {
  return {
    date,
    slots: slots.map((slot) => slot.toISOString()),
  };
}