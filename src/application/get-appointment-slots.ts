import { SlotPolicy } from "../domain/appointment/slot-policy.js";

export interface AppointmentSlots {
  readonly date: string;
  readonly slots: string[];
}

export class GetAppointmentSlots {
  public constructor(private readonly slotPolicy: SlotPolicy) {}

  public execute(date: string): AppointmentSlots {
    return {
      date,
      slots: this.slotPolicy.getSlotsForDate(date).map((slot) => slot.toISOString()),
    };
  }
}
