/**
 * Slot listing uses fakes. Appointment CRUD hits real Postgres (Docker).
 */

import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DataSource } from "typeorm";

import type { IAnimalRepository } from "../../src/application/animal-repository.js";
import type { IUserRepository } from "../../src/application/user-repository.js";
import { Appointment } from "../../src/domain/appointment/appointment.js";
import { SlotPolicy } from "../../src/domain/appointment/slot-policy.js";
import { createLogger } from "../../src/infrastructure/logger.js";
import { createApp } from "../../src/main.js";
import { initializeDatabase } from "../../src/infrastructure/database/data-source.js";
import { EmptyAppointmentRepository } from "../../src/infrastructure/database/empty-appointment-repository.js";
import { EmptyBookedSlotReader } from "../../src/infrastructure/database/empty-booked-slot-reader.js";
import { EmptyMailer } from "../../src/infrastructure/email/empty-mailer.js";
import { ensureSeedUsers } from "../../src/infrastructure/database/ensure-seed-users.js";
import { TypeOrmAnimalRepository } from "../../src/infrastructure/database/typeorm-animal-repository.js";
import { TypeOrmAppointmentRepository } from "../../src/infrastructure/database/typeorm-appointment-repository.js";
import { TypeOrmUserRepository } from "../../src/infrastructure/database/typeorm-user-repository.js";

const unusedAnimals: IAnimalRepository = {
  findAll: async () => [],
  findByOwnerId: async () => [],
  findById: async () => null,
  create: async () => {
    throw new Error("unused");
  },
  update: async () => null,
};

const unusedUsers: IUserRepository = {
  findById: async () => null,
  findByEmail: async () => null,
  create: async () => {
    throw new Error("unused");
  },
  update: async () => null,
};

const slotsApp = createApp({
  bookedSlotReader: new EmptyBookedSlotReader(),
  animalRepository: unusedAnimals,
  userRepository: unusedUsers,
  appointmentRepository: new EmptyAppointmentRepository(),
  mailer: new EmptyMailer(),
  logger: createLogger("silent"),
});

describe("GET /api/v1/slots", () => {
  it("returns the clinic slots for a valid weekday", async () => {
    const response = await request(slotsApp)
      .get("/api/v1/slots")
      .query({ date: "2026-12-07" });

    expect(response.status).toBe(200);
    expect(response.body.data.date).toBe("2026-12-07");
    expect(response.body.data.slots).toHaveLength(16);
    expect(response.body.data.slots[0]).toBe("2026-12-07T07:00:00.000Z");
  });

  it("returns an empty list for a weekend", async () => {
    const response = await request(slotsApp)
      .get("/api/v1/slots")
      .query({ date: "2026-12-06" });

    expect(response.status).toBe(200);
    expect(response.body.data.slots).toEqual([]);
  });

  it("returns a consistent error for an invalid date", async () => {
    const response = await request(slotsApp)
      .get("/api/v1/slots")
      .query({ date: "2026-02-30" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_DATE");
  });

  it("allows only ALLOWED_ORIGIN", async () => {
    const previous = process.env.ALLOWED_ORIGIN;
    process.env.ALLOWED_ORIGIN = "http://localhost:5173";
    const app = createApp({
      bookedSlotReader: new EmptyBookedSlotReader(),
      animalRepository: unusedAnimals,
      userRepository: unusedUsers,
      appointmentRepository: new EmptyAppointmentRepository(),
      mailer: new EmptyMailer(),
      logger: createLogger("silent"),
    });

    try {
      const allowed = await request(app)
        .get("/api/v1/slots")
        .set("Origin", "http://localhost:5173")
        .query({ date: "2026-12-07" });
      expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");

      const blocked = await request(app)
        .get("/api/v1/slots")
        .set("Origin", "http://evil.example")
        .query({ date: "2026-12-07" });
      expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
    } finally {
      if (previous === undefined) {
        delete process.env.ALLOWED_ORIGIN;
      } else {
        process.env.ALLOWED_ORIGIN = previous;
      }
    }
  });
});

/** Upcoming bookable instants, so tests do not depend on the clock. */
function futureSlots(count: number): Date[] {
  const policy = new SlotPolicy();
  const found: Date[] = [];
  const cursor = new Date();
  for (let day = 1; day <= 21 && found.length < count; day += 1) {
    const instant = new Date(cursor.getTime() + day * 86_400_000);
    const date = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Budapest",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(instant);
    for (const slot of policy.getSlotsForDate(date)) {
      if (slot.getTime() > Date.now()) {
        found.push(slot);
      }
      if (found.length === count) {
        return found;
      }
    }
  }
  throw new Error("Not enough future clinic slots.");
}

describe("Appointments and treatments", () => {
  let dataSource: DataSource;
  let app: ReturnType<typeof createApp>;
  let appointments: TypeOrmAppointmentRepository;
  let userToken: string;
  let otherToken: string;
  let adminToken: string;

  beforeAll(async () => {
    dataSource = await initializeDatabase();
    await ensureSeedUsers(dataSource);
    const animalRepository = new TypeOrmAnimalRepository(dataSource);
    const userRepository = new TypeOrmUserRepository(dataSource);
    appointments = new TypeOrmAppointmentRepository(dataSource);
    app = createApp({
      animalRepository,
      userRepository,
      bookedSlotReader: new EmptyBookedSlotReader(),
      appointmentRepository: appointments,
      mailer: new EmptyMailer(),
      logger: createLogger("silent"),
    });

    const suffix = Date.now();
    userToken = await register(`owner-${suffix}@example.com`, "Owner");
    otherToken = await register(`other-${suffix}@example.com`, "Other");
    const admin = await request(app).post("/api/v1/auth/login").send({
      email: "admin@example.com",
      password: "AdminPass123!",
    });
    expect(admin.status).toBe(200);
    adminToken = admin.body.accessToken as string;
  });

  beforeEach(async () => {
    await dataSource.query(
      "TRUNCATE TABLE treatments, appointments, animals RESTART IDENTITY CASCADE",
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  async function register(email: string, name: string): Promise<string> {
    const response = await request(app).post("/api/v1/auth/register").send({
      email,
      password: "StrongPass123!",
      name,
    });
    expect(response.status).toBe(201);
    return response.body.accessToken as string;
  }

  function bearer(token: string) {
    return { Authorization: `Bearer ${token}` };
  }

  async function createAnimal(token: string, name = "Bodri"): Promise<number> {
    const response = await request(app)
      .post("/api/v1/animals")
      .set(bearer(token))
      .send({ name, species: "dog" });
    expect(response.status).toBe(201);
    return response.body.id as number;
  }

  async function book(token: string, animalId: number, startsAt: Date) {
    return request(app)
      .post("/api/v1/appointments")
      .set(bearer(token))
      .send({ animalId, startsAt: startsAt.toISOString(), reason: "checkup" });
  }

  it("returns 401 without a Bearer token", async () => {
    const response = await request(app).get("/api/v1/appointments");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("books a future slot and returns AppointmentDto", async () => {
    const animalId = await createAnimal(userToken);
    const [startsAt] = futureSlots(1);
    const response = await book(userToken, animalId, startsAt!);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      animalId,
      startsAt: startsAt!.toISOString(),
      reason: "checkup",
      status: "booked",
      treatments: [],
      totalCostHuf: 0,
    });
    expect(typeof response.body.id).toBe("number");
    expect(typeof response.body.createdAt).toBe("string");

    const loaded = await request(app)
      .get(`/api/v1/appointments/${response.body.id}`)
      .set(bearer(userToken));
    expect(loaded.status).toBe(200);
    expect(loaded.body.id).toBe(response.body.id);
  });

  it("rejects an invalid booking body with 422", async () => {
    const response = await request(app)
      .post("/api/v1/appointments")
      .set(bearer(userToken))
      .send({ animalId: 1, startsAt: "tomorrow", reason: "" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 403 when a user books another owner's animal", async () => {
    const animalId = await createAnimal(otherToken, "Cirmi");
    const [startsAt] = futureSlots(1);
    const response = await book(userToken, animalId, startsAt!);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("returns 404 when the animal does not exist", async () => {
    const [startsAt] = futureSlots(1);
    const response = await book(userToken, 999999, startsAt!);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 409 when the slot is taken or the animal is not active", async () => {
    const animalId = await createAnimal(userToken);
    const [startsAt, otherSlot] = futureSlots(2);
    const first = await book(userToken, animalId, startsAt!);
    expect(first.status).toBe(201);

    const conflict = await book(adminToken, animalId, startsAt!);
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("CONFLICT");

    const inactive = await request(app)
      .patch(`/api/v1/animals/${animalId}`)
      .set(bearer(adminToken))
      .send({ status: "deceased" });
    expect(inactive.status).toBe(200);

    const blocked = await book(userToken, animalId, otherSlot!);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("CONFLICT");
  });

  it("lists, filters, and hides other owners' appointments", async () => {
    const ownAnimal = await createAnimal(userToken, "Bodri");
    const otherAnimal = await createAnimal(otherToken, "Cirmi");
    const [first, second, third] = futureSlots(3);
    const booked = await book(userToken, ownAnimal, first!);
    const cancelled = await book(userToken, ownAnimal, second!);
    const foreign = await book(otherToken, otherAnimal, third!);
    expect(booked.status).toBe(201);
    expect(cancelled.status).toBe(201);
    expect(foreign.status).toBe(201);

    const cancel = await request(app)
      .post(`/api/v1/appointments/${cancelled.body.id}/cancel`)
      .set(bearer(userToken));
    expect(cancel.status).toBe(200);
    expect(cancel.body.status).toBe("cancelled");

    const mine = await request(app).get("/api/v1/appointments").set(bearer(userToken));
    expect(mine.status).toBe(200);
    expect(mine.body.map((row: { id: number }) => row.id).sort()).toEqual(
      [booked.body.id, cancelled.body.id].sort(),
    );

    const bookedOnly = await request(app)
      .get("/api/v1/appointments")
      .query({ animalId: ownAnimal, status: "booked" })
      .set(bearer(userToken));
    expect(bookedOnly.status).toBe(200);
    expect(bookedOnly.body).toHaveLength(1);
    expect(bookedOnly.body[0].id).toBe(booked.body.id);

    const hidden = await request(app)
      .get(`/api/v1/appointments/${foreign.body.id}`)
      .set(bearer(userToken));
    expect(hidden.status).toBe(403);

    const adminList = await request(app)
      .get("/api/v1/appointments")
      .set(bearer(adminToken));
    expect(adminList.body).toHaveLength(3);

    const missing = await request(app)
      .get("/api/v1/appointments/999999")
      .set(bearer(adminToken));
    expect(missing.status).toBe(404);
  });

  it("reschedules a booked appointment and rejects a taken target slot", async () => {
    const animalId = await createAnimal(userToken);
    const [first, second] = futureSlots(2);
    const created = await book(userToken, animalId, first!);
    const other = await book(userToken, animalId, second!);
    expect(created.status).toBe(201);
    expect(other.status).toBe(201);

    const moved = await request(app)
      .patch(`/api/v1/appointments/${created.body.id}`)
      .set(bearer(userToken))
      .send({ reason: "vaccination" });
    expect(moved.status).toBe(200);
    expect(moved.body.reason).toBe("vaccination");
    expect(moved.body.startsAt).toBe(first!.toISOString());

    const clash = await request(app)
      .patch(`/api/v1/appointments/${created.body.id}`)
      .set(bearer(userToken))
      .send({ startsAt: second!.toISOString() });
    expect(clash.status).toBe(409);

    const empty = await request(app)
      .patch(`/api/v1/appointments/${created.body.id}`)
      .set(bearer(userToken))
      .send({});
    expect(empty.status).toBe(422);
  });

  it("records treatments and completes only a started booked visit", async () => {
    const animalId = await createAnimal(userToken);
    const saved = await appointments.save(
      Appointment.restore({
        id: 0,
        animalId,
        startsAt: new Date("2026-01-05T09:00:00.000Z"),
        reason: "limp",
        status: "booked",
        treatments: [],
        createdAt: new Date("2026-01-01T08:00:00.000Z"),
      }).toState(),
    );

    const forbidden = await request(app)
      .post(`/api/v1/appointments/${saved.id}/treatments`)
      .set(bearer(userToken))
      .send({ description: "exam", costHuf: 1000 });
    expect(forbidden.status).toBe(403);

    const created = await request(app)
      .post(`/api/v1/appointments/${saved.id}/treatments`)
      .set(bearer(adminToken))
      .send({ description: "exam", medication: "Rimadyl", costHuf: 4000 });
    expect(created.status).toBe(201);
    expect(created.body.totalCostHuf).toBe(4000);
    expect(created.body.treatments).toHaveLength(1);
    const treatmentId = created.body.treatments[0].id as number;

    const extra = await request(app)
      .post(`/api/v1/appointments/${saved.id}/treatments`)
      .set(bearer(adminToken))
      .send({ description: "bandage", costHuf: 1500 });
    expect(extra.status).toBe(201);
    const extraId = extra.body.treatments.find(
      (row: { description: string }) => row.description === "bandage",
    ).id as number;

    const patched = await request(app)
      .patch(`/api/v1/appointments/${saved.id}/treatments/${treatmentId}`)
      .set(bearer(adminToken))
      .send({ description: "full exam", costHuf: 5000 });
    expect(patched.status).toBe(200);
    expect(patched.body.totalCostHuf).toBe(6500);

    const removed = await request(app)
      .delete(`/api/v1/appointments/${saved.id}/treatments/${extraId}`)
      .set(bearer(adminToken));
    expect(removed.status).toBe(200);
    expect(removed.body.treatments).toHaveLength(1);
    expect(removed.body.totalCostHuf).toBe(5000);

    const userComplete = await request(app)
      .post(`/api/v1/appointments/${saved.id}/complete`)
      .set(bearer(userToken));
    expect(userComplete.status).toBe(403);

    const done = await request(app)
      .post(`/api/v1/appointments/${saved.id}/complete`)
      .set(bearer(adminToken));
    expect(done.status).toBe(200);
    expect(done.body.status).toBe("done");

    const again = await request(app)
      .post(`/api/v1/appointments/${saved.id}/complete`)
      .set(bearer(adminToken));
    expect(again.status).toBe(409);
  });

  it("cancels open bookings when an animal becomes deceased", async () => {
    const animalId = await createAnimal(userToken);
    const [startsAt] = futureSlots(1);
    const booked = await book(userToken, animalId, startsAt!);
    expect(booked.status).toBe(201);

    const updated = await request(app)
      .patch(`/api/v1/animals/${animalId}`)
      .set(bearer(adminToken))
      .send({ status: "deceased" });
    expect(updated.status).toBe(200);

    const appointment = await request(app)
      .get(`/api/v1/appointments/${booked.body.id}`)
      .set(bearer(adminToken));
    expect(appointment.status).toBe(200);
    expect(appointment.body.status).toBe("cancelled");
  });
});
