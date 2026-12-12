import type { DataSource } from "typeorm";

import { ConflictError } from "../../application/app-error.js";
import { SlotPolicy } from "../../domain/appointment/slot-policy.js";
import { AnimalEntity } from "./entities/animal.entity.js";
import { UserEntity } from "./entities/user.entity.js";
import { AnimalStatus, Species } from "./enums.js";
import { TypeOrmAppointmentRepository } from "./typeorm-appointment-repository.js";

const ADMIN_EMAIL = "admin@example.com";
const FIXTURE_ANIMAL = "Fixture Patient";
const OPEN_VISITS = 2;

/**
 * Keeps two booked visits that have already started and have no treatments.
 * Booking only accepts a future slot, and treatments only attach after the
 * visit has started, so the Bruno treatment requests need these rows.
 * Completing one visit consumes it; the next admin appointment list fills it back.
 */
export async function ensureDemoVisits(dataSource: DataSource): Promise<void> {
  const admin = await dataSource.getRepository(UserEntity).findOne({
    where: { email: ADMIN_EMAIL },
  });
  if (!admin) {
    return;
  }

  const animals = dataSource.getRepository(AnimalEntity);
  let animal = await animals.findOne({
    where: { ownerId: admin.id, name: FIXTURE_ANIMAL },
  });
  if (!animal) {
    animal = await animals.save(
      animals.create({
        ownerId: admin.id,
        name: FIXTURE_ANIMAL,
        species: Species.Dog,
        breed: "Labrador",
        birthDate: "2020-01-01",
        notes: null,
        status: AnimalStatus.Active,
      }),
    );
  }

  const appointments = new TypeOrmAppointmentRepository(dataSource);
  const open = (
    await appointments.findFiltered({ animalId: animal.id, status: "booked" })
  ).filter((row) => row.startsAt.getTime() <= Date.now() && row.treatments.length === 0);

  for (const startsAt of pastSlots(new SlotPolicy(), new Date())) {
    if (open.length >= OPEN_VISITS) {
      return;
    }
    if (await appointments.isSlotTaken(startsAt)) {
      continue;
    }
    try {
      open.push(
        await appointments.save({
          id: 0,
          animalId: animal.id,
          startsAt,
          reason: "Fixture visit",
          status: "booked",
          treatments: [],
          createdAt: startsAt,
        }),
      );
    } catch (error) {
      if (!(error instanceof ConflictError)) {
        throw error;
      }
    }
  }
}

function pastSlots(policy: SlotPolicy, now: Date): Date[] {
  const slots: Date[] = [];
  for (let daysAgo = 1; daysAgo <= 21; daysAgo += 1) {
    const day = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const date = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Budapest",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(day);
    for (const slot of policy.getSlotsForDate(date)) {
      if (slot.getTime() < now.getTime()) {
        slots.push(slot);
      }
    }
  }
  return slots;
}
