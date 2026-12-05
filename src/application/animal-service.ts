/**
 * AnimalService: main-resource CRUD use cases.
 * Validates input, talks to IAnimalRepository, returns DTOs via mapper.
 */

import {
  ANIMAL_SPECIES,
  ANIMAL_STATUSES,
  type AnimalCreateDto,
  type AnimalDto,
  type AnimalSpecies,
  type AnimalStatusDto,
  type AnimalUpdateDto,
} from "../communication/dto/animal.dto.js";
import { toAnimalDto, toAnimalDtoList } from "../communication/mappers/animal.mapper.js";
import { NotFoundError, ValidationError } from "../domain/shared/app-error.js";
import type { IAnimalRepository } from "./animal-repository.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class AnimalService {
  public constructor(private readonly animals: IAnimalRepository) {}

  /** GET /animals — full list as AnimalDto[]. */
  public async list(): Promise<AnimalDto[]> {
    return toAnimalDtoList(await this.animals.findAll());
  }

  /** GET /animals/:id */
  public async getById(id: number): Promise<AnimalDto> {
    const animal = await this.animals.findById(id);
    if (!animal) {
      throw new NotFoundError("Animal");
    }
    return toAnimalDto(animal);
  }

  /** POST /animals — required name + species; ownerId until auth lands (task 7). */
  public async create(ownerId: number, body: unknown): Promise<AnimalDto> {
    const dto = parseCreateDto(body);
    const created = await this.animals.create({
      ownerId,
      name: dto.name,
      species: dto.species,
      breed: dto.breed ?? null,
      birthDate: dto.birthDate ?? null,
      notes: dto.notes ?? null,
      status: "active",
    });
    return toAnimalDto(created);
  }

  /** PATCH /animals/:id */
  public async update(id: number, body: unknown): Promise<AnimalDto> {
    const dto = parseUpdateDto(body);
    const updated = await this.animals.update(id, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.species !== undefined ? { species: dto.species } : {}),
      ...(dto.breed !== undefined ? { breed: dto.breed } : {}),
      ...(dto.birthDate !== undefined ? { birthDate: dto.birthDate } : {}),
      ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    });
    if (!updated) {
      throw new NotFoundError("Animal");
    }
    return toAnimalDto(updated);
  }

  /** DELETE /animals/:id — soft delete to inactive; returns AnimalDto (Bruno). */
  public async remove(id: number): Promise<AnimalDto> {
    const updated = await this.animals.update(id, { status: "inactive" });
    if (!updated) {
      throw new NotFoundError("Animal");
    }
    return toAnimalDto(updated);
  }
}

/** Validates POST body: required non-empty name + valid species. */
function parseCreateDto(body: unknown): AnimalCreateDto {
  const data = asRecord(body);
  return {
    name: requiredName(data.name),
    species: requiredSpecies(data.species),
    breed: optionalString(data, "breed", 120),
    birthDate: optionalBirthDate(data.birthDate),
    notes: optionalString(data, "notes", 2000),
  };
}

/** Validates PATCH body: every present field must be valid. */
function parseUpdateDto(body: unknown): AnimalUpdateDto {
  const data = asRecord(body);
  const dto: AnimalUpdateDto = {};

  if ("name" in data) dto.name = requiredName(data.name);
  if ("species" in data) dto.species = requiredSpecies(data.species);
  if ("breed" in data) dto.breed = optionalString(data, "breed", 120);
  if ("birthDate" in data) dto.birthDate = optionalBirthDate(data.birthDate);
  if ("notes" in data) dto.notes = optionalString(data, "notes", 2000);
  if ("status" in data) dto.status = requiredStatus(data.status);

  return dto;
}

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object.");
  }
  return body as Record<string, unknown>;
}

function requiredName(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError("name is required.");
  }
  if (value.trim().length > 120) {
    throw new ValidationError("name must be at most 120 characters.");
  }
  return value.trim();
}

function requiredSpecies(value: unknown): AnimalSpecies {
  if (typeof value !== "string" || !ANIMAL_SPECIES.includes(value as AnimalSpecies)) {
    throw new ValidationError("species must be one of: dog, cat, other.");
  }
  return value as AnimalSpecies;
}

function requiredStatus(value: unknown): AnimalStatusDto {
  if (typeof value !== "string" || !ANIMAL_STATUSES.includes(value as AnimalStatusDto)) {
    throw new ValidationError("status must be one of: active, inactive, deceased.");
  }
  return value as AnimalStatusDto;
}

function optionalString(
  data: Record<string, unknown>,
  key: string,
  max: number,
): string | null {
  const value = data[key];
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (typeof value !== "string") {
    throw new ValidationError(`${key} must be a string.`);
  }
  if (value.length > max) {
    throw new ValidationError(`${key} must be at most ${max} characters.`);
  }
  return value;
}

function optionalBirthDate(value: unknown): string | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (typeof value !== "string" || !DATE_RE.test(value)) {
    throw new ValidationError("birthDate must use YYYY-MM-DD format.");
  }
  // Reject impossible calendar dates (e.g. 2026-02-30).
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new ValidationError("birthDate must be a valid calendar date.");
  }
  return value;
}