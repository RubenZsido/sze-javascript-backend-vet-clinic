import type { AnimalSpecies, AnimalStatusDto } from "../dto/animal.dto.js";

export type AnimalRecord = {
  id: number;
  ownerId: number;
  name: string;
  species: AnimalSpecies;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: AnimalStatusDto;
  createdAt: Date;
};
