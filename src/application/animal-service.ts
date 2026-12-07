import {
  AnimalCreateSchema,
  AnimalUpdateSchema,
  type AnimalDto,
} from "../communication/dto/animal.dto.js";
import { toAnimalDto, toAnimalDtoList } from "../communication/mappers/animal.mapper.js";
import { ForbiddenError, NotFoundError } from "./app-error.js";
import type { IAnimalRepository } from "./animal-repository.js";
import type { IAppointmentRepository } from "./appointment-repository.js";
import { parseInput } from "./validation.js";

export type Actor = {
  userId: number;
  role: "user" | "admin";
};

export class AnimalService {
  public constructor(
    private readonly animals: IAnimalRepository,
    private readonly appointments: IAppointmentRepository,
  ) {}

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
    const dto = parseInput(AnimalCreateSchema, body);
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
    const dto = parseInput(AnimalUpdateSchema, body);

    // notes/status are admin-only per feladat-5 (null still counts as a change).
    if (actor.role !== "admin" && (dto.notes !== undefined || dto.status !== undefined)) {
      throw new ForbiddenError("Only admin can change notes or status.");
    }

    const updated = await this.animals.update(id, dto);
    if (!updated) {
      throw new NotFoundError("Animal");
    }
    await this.cancelOpenBookings(updated);
    return toAnimalDto(updated);
  }

  // Soft delete -> inactive; Bruno expects AnimalDto back.
  public async remove(actor: Actor, id: number): Promise<AnimalDto> {
    await this.requireAccessible(actor, id);
    const updated = await this.animals.update(id, { status: "inactive" });
    if (!updated) {
      throw new NotFoundError("Animal");
    }
    await this.cancelOpenBookings(updated);
    return toAnimalDto(updated);
  }

  /** Booked visits with no treatments are cancelled when the animal is no longer active. */
  private async cancelOpenBookings(animal: { id: number; status: string }): Promise<void> {
    if (animal.status === "inactive" || animal.status === "deceased") {
      await this.appointments.cancelOpenWithoutTreatments(animal.id);
    }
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
