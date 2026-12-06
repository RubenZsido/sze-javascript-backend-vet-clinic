import type { AnimalRecord } from "../communication/records/animal.record.js";

export type { AnimalRecord };

export type AnimalCreateData = {
  ownerId: number;
  name: string;
  species: string;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: string;
};

export type AnimalUpdateData = Partial<{
  name: string;
  species: string;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: string;
}>;

export interface IAnimalRepository {
  findAll(): Promise<AnimalRecord[]>;
  findById(id: number): Promise<AnimalRecord | null>;
  create(data: AnimalCreateData): Promise<AnimalRecord>;
  update(id: number, data: AnimalUpdateData): Promise<AnimalRecord | null>;
}
