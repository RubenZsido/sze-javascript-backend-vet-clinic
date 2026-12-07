import type { AppointmentStatusDto } from "../communication/dto/appointment.dto.js";
import type { AppointmentRecord } from "../communication/records/appointment.record.js";
import type { AppointmentState } from "../domain/appointment/appointment.js";

export type AppointmentFilter = {
  ownerId?: number;
  animalId?: number;
  from?: Date;
  to?: Date;
  status?: AppointmentStatusDto;
};

export interface IAppointmentRepository {
  findById(id: number): Promise<AppointmentRecord | null>;
  findFiltered(filter: AppointmentFilter): Promise<AppointmentRecord[]>;
  /** Insert when state.id is 0, otherwise update the appointment and its treatments. */
  save(state: AppointmentState): Promise<AppointmentRecord>;
  isSlotTaken(startsAt: Date, exceptAppointmentId?: number): Promise<boolean>;
  /** Cancel booked visits that have no treatments. Used when an animal leaves active status. */
  cancelOpenWithoutTreatments(animalId: number): Promise<void>;
}
