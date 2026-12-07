import { toAppointmentDto } from "../communication/mappers/appointment.mapper.js";
import {
  AppointmentCreateSchema,
  AppointmentQuerySchema,
  AppointmentUpdateSchema,
  TreatmentCreateSchema,
  TreatmentUpdateSchema,
  type AppointmentDto,
} from "../communication/dto/appointment.dto.js";
import type { AppointmentRecord } from "../communication/records/appointment.record.js";
import {
  Appointment,
  type AppointmentState,
  type TreatmentPatch as DomainTreatmentPatch,
} from "../domain/appointment/appointment.js";
import { DomainError } from "../domain/shared/domain-error.js";
import type { IAnimalRepository } from "./animal-repository.js";
import type { IAppointmentRepository } from "./appointment-repository.js";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "./app-error.js";
import type { Actor } from "./animal-service.js";
import { parseInput } from "./validation.js";

const CONFLICT_CODES = new Set([
  "NOT_FUTURE",
  "INVALID_SLOT",
  "ANIMAL_INACTIVE",
  "SLOT_TAKEN",
  "NOT_BOOKED",
  "HAS_TREATMENTS",
  "NOT_STARTED",
  "NO_TREATMENTS",
]);

/** Domain rule failures that mean "this transition is illegal" become 409. */
function rethrowAppointmentRule(error: unknown): never {
  if (error instanceof DomainError && error.code === "TREATMENT_NOT_FOUND") {
    throw new NotFoundError("Treatment");
  }
  if (error instanceof DomainError && CONFLICT_CODES.has(error.code)) {
    throw new ConflictError(error.message);
  }
  throw error;
}

function toAppointmentState(record: AppointmentRecord): AppointmentState {
  return {
    id: record.id,
    animalId: record.animalId,
    startsAt: record.startsAt,
    reason: record.reason,
    status: record.status,
    treatments: record.treatments.map((treatment) => ({ ...treatment })),
    createdAt: record.createdAt,
  };
}

export class AppointmentService {
  public constructor(
    private readonly appointments: IAppointmentRepository,
    private readonly animals: IAnimalRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  public async list(actor: Actor, query: unknown): Promise<AppointmentDto[]> {
    const dto = parseInput(AppointmentQuerySchema, query);
    if (dto.animalId !== undefined) {
      await this.requireAnimal(actor, dto.animalId);
    }

    const filter: Parameters<IAppointmentRepository["findFiltered"]>[0] = {};
    // A user only ever sees appointments of their own animals.
    if (actor.role !== "admin") filter.ownerId = actor.userId;
    if (dto.animalId !== undefined) filter.animalId = dto.animalId;
    if (dto.from !== undefined) filter.from = new Date(dto.from);
    if (dto.to !== undefined) filter.to = new Date(dto.to);
    if (dto.status !== undefined) filter.status = dto.status;

    const rows = await this.appointments.findFiltered(filter);
    return rows.map(toAppointmentDto);
  }

  public async getById(actor: Actor, id: number): Promise<AppointmentDto> {
    const record = await this.requireAppointment(actor, id);
    return toAppointmentDto(record);
  }

  public async create(actor: Actor, body: unknown): Promise<AppointmentDto> {
    const dto = parseInput(AppointmentCreateSchema, body);
    const animal = await this.requireAnimal(actor, dto.animalId);
    const startsAt = new Date(dto.startsAt);
    const slotTaken = await this.appointments.isSlotTaken(startsAt);

    let appointment: Appointment;
    try {
      appointment = Appointment.book({
        animalId: animal.id,
        startsAt,
        reason: dto.reason,
        now: this.clock(),
        animalActive: animal.status === "active",
        slotTaken,
      });
    } catch (error) {
      rethrowAppointmentRule(error);
    }

    const saved = await this.appointments.save(appointment.toState());
    return toAppointmentDto(saved);
  }

  public async update(actor: Actor, id: number, body: unknown): Promise<AppointmentDto> {
    const dto = parseInput(AppointmentUpdateSchema, body);
    if (dto.startsAt === undefined && dto.reason === undefined) {
      throw new ValidationError("At least one of startsAt or reason is required.");
    }

    const record = await this.requireAppointment(actor, id);
    const startsAt = dto.startsAt !== undefined ? new Date(dto.startsAt) : undefined;
    const slotTaken =
      startsAt !== undefined && startsAt.getTime() !== record.startsAt.getTime()
        ? await this.appointments.isSlotTaken(startsAt, record.id)
        : false;

    const appointment = Appointment.restore(toAppointmentState(record));
    const input: {
      startsAt?: Date;
      reason?: string;
      now: Date;
      slotTaken: boolean;
    } = { now: this.clock(), slotTaken };
    if (startsAt !== undefined) input.startsAt = startsAt;
    if (dto.reason !== undefined) input.reason = dto.reason;

    try {
      appointment.reschedule(input);
    } catch (error) {
      rethrowAppointmentRule(error);
    }

    return toAppointmentDto(await this.appointments.save(appointment.toState()));
  }

  public async cancel(actor: Actor, id: number): Promise<AppointmentDto> {
    return this.saveChange(actor, id, (appointment) => {
      appointment.cancel({ asUser: actor.role !== "admin", now: this.clock() });
    });
  }

  public async complete(actor: Actor, id: number): Promise<AppointmentDto> {
    return this.saveChange(actor, id, (appointment) => {
      appointment.complete();
    });
  }

  public async addTreatment(actor: Actor, id: number, body: unknown): Promise<AppointmentDto> {
    const dto = parseInput(TreatmentCreateSchema, body);
    return this.saveChange(actor, id, (appointment) => {
      appointment.addTreatment(
        {
          description: dto.description,
          medication: dto.medication ?? null,
          costHuf: dto.costHuf,
        },
        this.clock(),
      );
    });
  }

  public async updateTreatment(
    actor: Actor,
    id: number,
    treatmentId: number,
    body: unknown,
  ): Promise<AppointmentDto> {
    const dto = parseInput(TreatmentUpdateSchema, body);
    const patch: DomainTreatmentPatch = {};
    if (dto.description !== undefined) patch.description = dto.description;
    if (dto.medication !== undefined) patch.medication = dto.medication;
    if (dto.costHuf !== undefined) patch.costHuf = dto.costHuf;
    if (
      patch.description === undefined &&
      patch.medication === undefined &&
      patch.costHuf === undefined
    ) {
      throw new ValidationError("At least one treatment field is required.");
    }

    return this.saveChange(actor, id, (appointment) => {
      appointment.updateTreatment(treatmentId, patch, this.clock());
    });
  }

  public async removeTreatment(
    actor: Actor,
    id: number,
    treatmentId: number,
  ): Promise<AppointmentDto> {
    return this.saveChange(actor, id, (appointment) => {
      appointment.removeTreatment(treatmentId, this.clock());
    });
  }

  private async saveChange(
    actor: Actor,
    id: number,
    change: (appointment: Appointment) => void,
  ): Promise<AppointmentDto> {
    const record = await this.requireAppointment(actor, id);
    const appointment = Appointment.restore(toAppointmentState(record));
    try {
      change(appointment);
    } catch (error) {
      rethrowAppointmentRule(error);
    }
    return toAppointmentDto(await this.appointments.save(appointment.toState()));
  }

  private async requireAnimal(actor: Actor, animalId: number) {
    const animal = await this.animals.findById(animalId);
    if (!animal) {
      throw new NotFoundError("Animal");
    }
    if (actor.role !== "admin" && animal.ownerId !== actor.userId) {
      throw new ForbiddenError("You do not own this animal.");
    }
    return animal;
  }

  private async requireAppointment(actor: Actor, id: number): Promise<AppointmentRecord> {
    const record = await this.appointments.findById(id);
    if (!record) {
      throw new NotFoundError("Appointment");
    }
    if (actor.role !== "admin" && record.ownerId !== actor.userId) {
      throw new ForbiddenError("You do not own this appointment.");
    }
    return record;
  }
}
