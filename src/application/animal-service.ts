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
import { ForbiddenError, NotFoundError, ValidationError } from "./app-error.js";
import type { IAnimalRepository } from "./animal-repository.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type Actor = {
  userId: number;
  role: "user" | "admin";
};

export class AnimalService {
  public constructor(private readonly animals: IAnimalRepository) {}

  public async list(actor: Actor): Promise<AnimalDto[]> {
    const rows =
      actor.role === "admin"
        ? await this.animals.findAll()
        : await this.animals.findByOwnerId(actor.userId);
    return toAnimalDtoList(rows);
  }

  public async getById(actor: Actor, id: number): Promise<AnimalDto> {
    const animal = await this.requireAccessible(actor, id);
    return toAnimalDto(animal);
  }

  public async create(actor: Actor, body: unknown): Promise<AnimalDto> {
    const dto = parseCreateDto(body);
    const created = await this.animals.create({
      ownerId: actor.userId,
      name: dto.name,
      species: dto.species,
      breed: dto.breed ?? null,
      birthDate: dto.birthDate ?? null,
      notes: dto.notes ?? null,
      status: "active",
    });
    return toAnimalDto(created);
  }

  public async update(actor: Actor, id: number, body: unknown): Promise<AnimalDto> {
    await this.requireAccessible(actor, id);
    const dto = parseUpdateDto(body, actor.role);
    const updated = await this.animals.update(id, dto);
    if (!updated) {
      throw new NotFoundError("Animal");
    }
    return toAnimalDto(updated);
  }

  // Soft delete -> inactive; Bruno expects AnimalDto back.
  public async remove(actor: Actor, id: number): Promise<AnimalDto> {
    await this.requireAccessible(actor, id);
    const updated = await this.animals.update(id, { status: "inactive" });
    if (!updated) {
      throw new NotFoundError("Animal");
    }
    return toAnimalDto(updated);
  }

  private async requireAccessible(actor: Actor, id: number) {
    const animal = await this.animals.findById(id);
    if (!animal) {
      throw new NotFoundError("Animal");
    }
    if (actor.role !== "admin" && animal.ownerId !== actor.userId) {
      throw new ForbiddenError("You do not own this animal.");
    }
    return animal;
  }
}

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

function parseUpdateDto(body: unknown, role: Actor["role"]): AnimalUpdateDto {
  const data = asRecord(body);
  const dto: AnimalUpdateDto = {};

  if ("name" in data) dto.name = requiredName(data.name);
  if ("species" in data) dto.species = requiredSpecies(data.species);
  if ("breed" in data) dto.breed = optionalString(data, "breed", 120);
  if ("birthDate" in data) dto.birthDate = optionalBirthDate(data.birthDate);

  // notes/status are admin-only per feladat-5
  if ("notes" in data || "status" in data) {
    if (role !== "admin") {
      throw new ForbiddenError("Only admin can change notes or status.");
    }
    if ("notes" in data) dto.notes = optionalString(data, "notes", 2000);
    if ("status" in data) dto.status = requiredStatus(data.status);
  }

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
