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
