import type { DataSource, Repository } from "typeorm";

import { ConflictError, NotFoundError } from "../../application/app-error.js";
import type {
  AppointmentFilter,
  IAppointmentRepository,
} from "../../application/appointment-repository.js";
import type { AppointmentRecord } from "../../communication/records/appointment.record.js";
import type {
  AppointmentState,
  TreatmentState,
} from "../../domain/appointment/appointment.js";
import { AppointmentEntity } from "./entities/appointment.entity.js";
import { TreatmentEntity } from "./entities/treatment.entity.js";
import { AppointmentStatus } from "./enums.js";

export class TypeOrmAppointmentRepository implements IAppointmentRepository {
  private readonly repo: Repository<AppointmentEntity>;
  private readonly treatments: Repository<TreatmentEntity>;

  public constructor(private readonly dataSource: DataSource) {
    this.repo = dataSource.getRepository(AppointmentEntity);
    this.treatments = dataSource.getRepository(TreatmentEntity);
  }

  public async findById(id: number): Promise<AppointmentRecord | null> {
    const row = await this.repo.findOne({
      where: { id },
      relations: { animal: true, treatments: true },
    });
    return row ? toRecord(row) : null;
  }

  public async findFiltered(filter: AppointmentFilter): Promise<AppointmentRecord[]> {
    const query = this.repo
      .createQueryBuilder("appointment")
      .innerJoinAndSelect("appointment.animal", "animal")
      .leftJoinAndSelect("appointment.treatments", "treatment")
      .orderBy("appointment.startsAt", "ASC")
      .addOrderBy("treatment.id", "ASC");

    if (filter.ownerId !== undefined) {
      query.andWhere("animal.ownerId = :ownerId", { ownerId: filter.ownerId });
    }
    if (filter.animalId !== undefined) {
      query.andWhere("appointment.animalId = :animalId", { animalId: filter.animalId });
    }
    if (filter.from !== undefined) {
      query.andWhere("appointment.startsAt >= :from", { from: filter.from });
    }
    if (filter.to !== undefined) {
      query.andWhere("appointment.startsAt <= :to", { to: filter.to });
    }
    if (filter.status !== undefined) {
      query.andWhere("appointment.status = :status", { status: filter.status });
    }

    const rows = await query.getMany();
    return rows.map(toRecord);
  }

  public async save(state: AppointmentState): Promise<AppointmentRecord> {
    try {
      const id = state.id === 0 ? await this.insertAppointment(state) : await this.updateAppointment(state);
      await this.syncTreatments(id, state.treatments);
      const saved = await this.findById(id);
      if (!saved) {
        throw new NotFoundError("Appointment");
      }
      return saved;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError("This slot is already booked.");
      }
      throw error;
    }
  }

  public async isSlotTaken(startsAt: Date, exceptAppointmentId?: number): Promise<boolean> {
    const query = this.repo
      .createQueryBuilder("appointment")
      .where("appointment.startsAt = :startsAt", { startsAt })
      .andWhere("appointment.status = :status", { status: AppointmentStatus.Booked });
    if (exceptAppointmentId !== undefined) {
      query.andWhere("appointment.id != :exceptAppointmentId", { exceptAppointmentId });
    }
    return (await query.getCount()) > 0;
  }

  public async cancelOpenWithoutTreatments(animalId: number): Promise<void> {
    // Mirrors the domain rule: a booked visit with no treatments is cancelled
    // when its animal becomes inactive or deceased.
    await this.dataSource.query(
      `UPDATE appointments
       SET status = 'cancelled'
       WHERE animal_id = $1
         AND status = 'booked'
         AND NOT EXISTS (
           SELECT 1 FROM treatments
           WHERE treatments.appointment_id = appointments.id
         )`,
      [animalId],
    );
  }

  private async insertAppointment(state: AppointmentState): Promise<number> {
    const saved = await this.repo.save(
      this.repo.create({
        animalId: state.animalId,
        startsAt: state.startsAt,
        reason: state.reason,
        status: state.status as AppointmentStatus,
        createdAt: state.createdAt,
      }),
    );
    return saved.id;
  }

  private async updateAppointment(state: AppointmentState): Promise<number> {
    const existing = await this.repo.findOne({ where: { id: state.id } });
    if (!existing) {
      throw new NotFoundError("Appointment");
    }
    existing.startsAt = state.startsAt;
    existing.reason = state.reason;
    existing.status = state.status as AppointmentStatus;
    await this.repo.save(existing);
    return existing.id;
  }

  /**
   * Treatments whose id is already stored are updated. Any other id is a new
   * row (the aggregate assigns a temporary id). Rows missing from the snapshot
   * are deleted.
   */
  private async syncTreatments(appointmentId: number, treatments: TreatmentState[]): Promise<void> {
    const existing = await this.treatments.find({ where: { appointmentId } });
    const kept = new Set<number>();

    for (const treatment of treatments) {
      const row = existing.find((item) => item.id === treatment.id);
      if (row) {
        row.description = treatment.description;
        row.medication = treatment.medication;
        row.costHuf = treatment.costHuf;
        await this.treatments.save(row);
        kept.add(row.id);
        continue;
      }

      const inserted = await this.treatments.save(
        this.treatments.create({
          appointmentId,
          description: treatment.description,
          medication: treatment.medication,
          costHuf: treatment.costHuf,
          createdAt: treatment.createdAt,
        }),
      );
      kept.add(inserted.id);
    }

    const removed = existing.filter((item) => !kept.has(item.id));
    if (removed.length > 0) {
      await this.treatments.delete(removed.map((item) => item.id));
    }
  }
}

function toRecord(entity: AppointmentEntity): AppointmentRecord {
  const treatments = [...(entity.treatments ?? [])].sort((left, right) => left.id - right.id);
  return {
    id: entity.id,
    animalId: entity.animalId,
    ownerId: entity.animal.ownerId,
    startsAt: entity.startsAt,
    reason: entity.reason,
    status: entity.status,
    treatments: treatments.map((treatment) => ({
      id: treatment.id,
      description: treatment.description,
      medication: treatment.medication,
      costHuf: treatment.costHuf,
      createdAt: treatment.createdAt,
    })),
    createdAt: entity.createdAt,
  };
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const candidate = error as { code?: string; driverError?: { code?: string } };
  return candidate.code === "23505" || candidate.driverError?.code === "23505";
}
