import type { AppointmentDto, TreatmentDto } from "../dto/appointment.dto.js";
import type { AppointmentRecord } from "../records/appointment.record.js";

function toTreatmentDto(record: AppointmentRecord["treatments"][number]): TreatmentDto {
  return {
    id: record.id,
    description: record.description,
    medication: record.medication,
    costHuf: record.costHuf,
    createdAt: record.createdAt.toISOString(),
  };
}

export function toAppointmentDto(record: AppointmentRecord): AppointmentDto {
  const treatments = [...record.treatments]
    .sort((left, right) => left.id - right.id)
    .map(toTreatmentDto);

  return {
    id: record.id,
    animalId: record.animalId,
    startsAt: record.startsAt.toISOString(),
    reason: record.reason,
    status: record.status,
    treatments,
    totalCostHuf: treatments.reduce((sum, treatment) => sum + treatment.costHuf, 0),
    createdAt: record.createdAt.toISOString(),
  };
}
