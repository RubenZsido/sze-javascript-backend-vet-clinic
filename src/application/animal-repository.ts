import type {
  AnimalSpecies,
  AnimalStatusDto,
  AnimalUpdateDto,
} from "../communication/dto/animal.dto.js";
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

// Same shape as the validated PATCH body; undefined fields are left unchanged.
export type AnimalUpdateData = AnimalUpdateDto;

export interface IAnimalRepository {
  findAll(): Promise<AnimalRecord[]>;
  findByOwnerId(ownerId: number): Promise<AnimalRecord[]>;
  findById(id: number): Promise<AnimalRecord | null>;
  create(data: AnimalCreateData): Promise<AnimalRecord>;
  update(id: number, data: AnimalUpdateData): Promise<AnimalRecord | null>;
}