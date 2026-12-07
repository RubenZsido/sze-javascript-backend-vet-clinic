import type { AppointmentStatusDto } from "../dto/appointment.dto.js";

export type TreatmentRecord = {
  id: number;
  description: string;
  medication: string | null;
  costHuf: number;
  createdAt: Date;
};

export type AppointmentRecord = {
  id: number;
  animalId: number;
  ownerId: number;
  startsAt: Date;
  reason: string;
  status: AppointmentStatusDto;
  treatments: TreatmentRecord[];
  createdAt: Date;
};
