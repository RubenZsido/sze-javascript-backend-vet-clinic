import type { AnimalSpecies, AnimalStatusDto } from "../communication/dto/animal.dto.js";
import type { AnimalRecord } from "../communication/records/animal.record.js";

export type { AnimalRecord };

export type AnimalCreateData = {
  ownerId: number;
  name: string;
  species: AnimalSpecies;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: AnimalStatusDto;
};

export type AnimalUpdateData = Partial<{
  name: string;
  species: AnimalSpecies;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: AnimalStatusDto;
}>;

export interface IAnimalRepository {
  findAll(): Promise<AnimalRecord[]>;
  findByOwnerId(ownerId: number): Promise<AnimalRecord[]>;
  findById(id: number): Promise<AnimalRecord | null>;
  create(data: AnimalCreateData): Promise<AnimalRecord>;
  update(id: number, data: AnimalUpdateData): Promise<AnimalRecord | null>;
}