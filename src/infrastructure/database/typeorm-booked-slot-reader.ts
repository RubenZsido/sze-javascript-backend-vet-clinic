import { Between, type DataSource } from "typeorm";

import type { IBookedSlotReader } from "../../application/booked-slot-reader.js";
import { AppointmentEntity } from "./entities/appointment.entity.js";
import { AppointmentStatus } from "./enums.js";

/** Loads booked starts_at values from PostgreSQL. */
export class TypeOrmBookedSlotReader implements IBookedSlotReader {
  public constructor(private readonly dataSource: DataSource) {}

  public async findBookedStartsAt(from: Date, to: Date): Promise<Date[]> {
    const rows = await this.dataSource.getRepository(AppointmentEntity).find({
      select: { startsAt: true },
      where: {
        status: AppointmentStatus.Booked,
        startsAt: Between(from, to),
      },
    });
    return rows.map((row) => row.startsAt);
  }
}
