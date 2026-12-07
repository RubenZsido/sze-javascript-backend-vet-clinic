import { z } from "zod";

import { toAppointmentSlotsDto } from "../communication/mappers/appointment-slots.mapper.js";
import type { AppointmentSlotsDto } from "../communication/dto/appointment-slots.dto.js";
import { SlotPolicy } from "../domain/appointment/slot-policy.js";
import { DomainError } from "../domain/shared/domain-error.js";
import type { IBookedSlotReader } from "./booked-slot-reader.js";

export class GetAppointmentSlots {
  public constructor(
    private readonly bookedSlotReader: IBookedSlotReader,
    private readonly slotPolicy: SlotPolicy = new SlotPolicy(),
  ) {}

  public async execute(rawDate: unknown): Promise<AppointmentSlotsDto> {
    // Only the type is checked here (?date=a&date=b arrives as an array); SlotPolicy owns the format rule.
    const parsed = z.string().safeParse(rawDate);
    if (!parsed.success) {
      throw new DomainError("INVALID_DATE", "Date must use YYYY-MM-DD format.");
    }
    const date = parsed.data;

    const candidates = this.slotPolicy.getSlotsForDate(date);
    if (candidates.length === 0) {
      return toAppointmentSlotsDto(date, []);
    }

    const from = candidates[0]!;
    const to = candidates[candidates.length - 1]!;
    const booked = new Set(
      (await this.bookedSlotReader.findBookedStartsAt(from, to)).map((slot) =>
        slot.toISOString(),
      ),
    );

    const free = candidates.filter((slot) => !booked.has(slot.toISOString()));
    return toAppointmentSlotsDto(date, free);
  }
}
