import { z } from "zod";

import { optionalText } from "./common.dto.js";

export const AppointmentStatusSchema = z.enum(["booked", "done", "cancelled"]);
export type AppointmentStatusDto = z.infer<typeof AppointmentStatusSchema>;

const startsAtField = z.iso.datetime();
const reasonField = z.string().trim().min(1, "is required").max(500);
const descriptionField = z.string().trim().min(1, "is required").max(500);
const costField = z.number().int().nonnegative();

export const AppointmentCreateSchema = z.object({
  animalId: z.number().int().positive(),
  startsAt: startsAtField,
  reason: reasonField,
});
export type AppointmentCreateDto = z.infer<typeof AppointmentCreateSchema>;

export const AppointmentUpdateSchema = z.object({
  startsAt: startsAtField.optional(),
  reason: reasonField.optional(),
});
export type AppointmentUpdateDto = z.infer<typeof AppointmentUpdateSchema>;

export const AppointmentQuerySchema = z.object({
  animalId: z.coerce.number().int().positive().optional(),
  from: startsAtField.optional(),
  to: startsAtField.optional(),
  status: AppointmentStatusSchema.optional(),
});
export type AppointmentQueryDto = z.infer<typeof AppointmentQuerySchema>;

export const TreatmentCreateSchema = z.object({
  description: descriptionField,
  medication: optionalText(200),
  costHuf: costField,
});
export type TreatmentCreateDto = z.infer<typeof TreatmentCreateSchema>;

export const TreatmentUpdateSchema = z.object({
  description: descriptionField.optional(),
  medication: optionalText(200),
  costHuf: costField.optional(),
});
export type TreatmentUpdateDto = z.infer<typeof TreatmentUpdateSchema>;

export type TreatmentDto = {
  id: number;
  description: string;
  medication: string | null;
  costHuf: number;
  createdAt: string;
};

export type AppointmentDto = {
  id: number;
  animalId: number;
  startsAt: string;
  reason: string;
  status: AppointmentStatusDto;
  treatments: TreatmentDto[];
  totalCostHuf: number;
  createdAt: string;
};
