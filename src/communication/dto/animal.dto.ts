export const ANIMAL_SPECIES = ["dog", "cat", "other"] as const;
export type AnimalSpecies = (typeof ANIMAL_SPECIES)[number];

export function isAnimalSpecies(value: unknown): value is AnimalSpecies {
  return typeof value === "string" && (ANIMAL_SPECIES as readonly string[]).includes(value);
}

export const ANIMAL_STATUSES = ["active", "inactive", "deceased"] as const;
export type AnimalStatusDto = (typeof ANIMAL_STATUSES)[number];

export function isAnimalStatusDto(value: unknown): value is AnimalStatusDto {
  return typeof value === "string" && (ANIMAL_STATUSES as readonly string[]).includes(value);
}

export type AnimalCreateDto = {
  name: string;
  species: AnimalSpecies;
  breed?: string | null;
  birthDate?: string | null;
  notes?: string | null;
};

export type AnimalUpdateDto = {
  name?: string;
  species?: AnimalSpecies;
  breed?: string | null;
  birthDate?: string | null;
  notes?: string | null;
  status?: AnimalStatusDto;
};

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
