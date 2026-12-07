import { z } from "zod";

import { nameField, nullableField, optionalText } from "./common.dto.js";

export const AnimalSpeciesSchema = z.enum(["dog", "cat", "other"]);
export type AnimalSpecies = z.infer<typeof AnimalSpeciesSchema>;

export const AnimalStatusSchema = z.enum(["active", "inactive", "deceased"]);
export type AnimalStatusDto = z.infer<typeof AnimalStatusSchema>;

export const AnimalCreateSchema = z.object({
  name: nameField,
  species: AnimalSpeciesSchema,
  breed: optionalText(120),
  // z.iso.date() enforces YYYY-MM-DD and rejects impossible dates (e.g. 2026-02-30).
  birthDate: nullableField(z.iso.date()),
  notes: optionalText(2000),
});
export type AnimalCreateDto = z.infer<typeof AnimalCreateSchema>;

// PATCH: every field optional; notes/status are admin-only (checked in AnimalService).
export const AnimalUpdateSchema = AnimalCreateSchema.partial().extend({
  status: AnimalStatusSchema.optional(),
});
export type AnimalUpdateDto = z.infer<typeof AnimalUpdateSchema>;

export type AnimalDto = {
  id: number;
  ownerId: number;
  name: string;
  species: AnimalSpecies;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: AnimalStatusDto;
  createdAt: string;
};
