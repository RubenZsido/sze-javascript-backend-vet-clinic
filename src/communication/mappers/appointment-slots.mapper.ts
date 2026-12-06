import type { AppointmentSlotsDto } from "../dto/appointment-slots.dto.js";

export function toAppointmentSlotsDto(
  date: string,
  slots: Date[],
): AppointmentSlotsDto {
  return {
    date,
    slots: slots.map((slot) => slot.toISOString()),
  };
}
