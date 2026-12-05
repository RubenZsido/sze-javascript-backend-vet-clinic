/**
 * AnimalMapper: persistence record -> AnimalDto.
 * Controllers only return the DTO — never AnimalEntity.
 */

import type { AnimalDto, AnimalSpecies, AnimalStatusDto } from "../dto/animal.dto.js";
import type { AnimalRecord } from "../../application/animal-repository.js";

/** Maps one animal record to the public response shape. */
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

/** Maps a list for GET /animals. */
export function toAnimalDtoList(animals: AnimalRecord[]): AnimalDto[] {
  return animals.map(toAnimalDto);
}