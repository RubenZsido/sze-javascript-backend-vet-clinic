/**
 * Animal DTOs (communication layer).
 * Incoming create/update shapes + outgoing AnimalDto — never expose entities.
 */

/** Allowed species values stored on animals.species. */
export const ANIMAL_SPECIES = ["dog", "cat", "other"] as const;
export type AnimalSpecies = (typeof ANIMAL_SPECIES)[number];

/** Soft-delete / lifecycle status on the main resource. */
export const ANIMAL_STATUSES = ["active", "inactive", "deceased"] as const;
export type AnimalStatusDto = (typeof ANIMAL_STATUSES)[number];

/** POST /animals body — name + species required. */
export type AnimalCreateDto = {
  name: string;
  species: AnimalSpecies;
  breed?: string | null;
  birthDate?: string | null;
  notes?: string | null;
};

/** PATCH /animals/:id body — all fields optional. */
export type AnimalUpdateDto = {
  name?: string;
  species?: AnimalSpecies;
  breed?: string | null;
  birthDate?: string | null;
  notes?: string | null;
  status?: AnimalStatusDto;
};

/** Response DTO for every animals endpoint. */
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