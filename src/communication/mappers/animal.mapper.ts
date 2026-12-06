import type { AnimalDto, AnimalSpecies, AnimalStatusDto } from "../dto/animal.dto.js";
import type { AnimalRecord } from "../records/animal.record.js";

export function toAnimalDto(animal: AnimalRecord): AnimalDto {
  return {
    id: animal.id,
    ownerId: animal.ownerId,
    name: animal.name,
    species: animal.species as AnimalSpecies,
    breed: animal.breed,
    birthDate: animal.birthDate,
    notes: animal.notes,
    status: animal.status as AnimalStatusDto,
    createdAt: animal.createdAt.toISOString(),
  };
}

export function toAnimalDtoList(animals: AnimalRecord[]): AnimalDto[] {
  return animals.map(toAnimalDto);
}
