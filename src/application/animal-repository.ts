/**
 * Animal repository port (application layer).
 * Infrastructure adapters (TypeORM) implement this interface.
 */

export type AnimalRecord = {
  id: number;
  ownerId: number;
  name: string;
  species: string;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: string;
  createdAt: Date;
};

/** Fields accepted when inserting a new animal. */
export type AnimalCreateData = {
  ownerId: number;
  name: string;
  species: string;
  breed: string | null;
  birthDate: string | null;
  notes: string | null;
  status: string;
};

/** Partial patch applied by update / soft-delete. */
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