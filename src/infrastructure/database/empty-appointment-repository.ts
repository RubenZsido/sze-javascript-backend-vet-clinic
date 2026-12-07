import type { IAppointmentRepository } from "../../application/appointment-repository.js";
import type { AppointmentRecord } from "../../communication/records/appointment.record.js";

/** Null adapter for tests that never touch appointments. */
export class EmptyAppointmentRepository implements IAppointmentRepository {
  public async findById(): Promise<AppointmentRecord | null> {
    return null;
  }

  public async findFiltered(): Promise<AppointmentRecord[]> {
    return [];
  }

  public async save(): Promise<AppointmentRecord> {
    throw new Error("Appointment repository is not configured.");
  }

  public async isSlotTaken(): Promise<boolean> {
    return false;
  }

  public async cancelOpenWithoutTreatments(): Promise<void> {}
}
