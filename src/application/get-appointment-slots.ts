import type { BookedSlotReader } from "./booked-slot-reader.js";
import { SlotPolicy } from "../domain/appointment/slot-policy.js";

export interface AppointmentSlots {
  readonly date: string;
  readonly slots: string[];
}

export class GetAppointmentSlots {
  public constructor(
    private readonly slotPolicy: SlotPolicy,
    private readonly bookedSlotReader: BookedSlotReader,
  ) {}

  public async execute(date: string): Promise<AppointmentSlots> {
    // Generate clinic-local candidate slots, then drop booked ones.
    const candidates = this.slotPolicy.getSlotsForDate(date);
    if (candidates.length === 0) {
      return { date, slots: [] };
    }

    const from = candidates[0]!;
    const to = candidates[candidates.length - 1]!;
    const booked = new Set(
      (await this.bookedSlotReader.findBookedStartsAt(from, to)).map((slot) =>
        slot.toISOString(),
      ),
    );

    return {
      date,
      slots: candidates
        .filter((slot) => !booked.has(slot.toISOString()))
        .map((slot) => slot.toISOString()),
    };
  }
}
