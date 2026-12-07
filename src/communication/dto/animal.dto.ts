export type AnimalSpecies = "dog" | "cat" | "other";

export function isAnimalSpecies(value: unknown): value is AnimalSpecies {
  return value === "dog" || value === "cat" || value === "other";
}

export type AnimalStatusDto = "active" | "inactive" | "deceased";

export function isAnimalStatusDto(value: unknown): value is AnimalStatusDto {
  return value === "active" || value === "inactive" || value === "deceased";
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
