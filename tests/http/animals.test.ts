/**
 * Animals CRUD HTTP tests against real Postgres (Docker).
 */

import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DataSource } from "typeorm";

import { createLogger } from "../../src/infrastructure/logger.js";
import { createApp } from "../../src/main.js";
import { initializeDatabase } from "../../src/infrastructure/database/data-source.js";
import { EmptyAppointmentRepository } from "../../src/infrastructure/database/empty-appointment-repository.js";
import { EmptyBookedSlotReader } from "../../src/infrastructure/database/empty-booked-slot-reader.js";
import { EmptyMailer } from "../../src/infrastructure/email/empty-mailer.js";
import { ensureSeedUsers } from "../../src/infrastructure/database/ensure-seed-users.js";
import { TypeOrmAnimalRepository } from "../../src/infrastructure/database/typeorm-animal-repository.js";
import { TypeOrmUserRepository } from "../../src/infrastructure/database/typeorm-user-repository.js";

describe("Animals CRUD /api/v1/animals", () => {
  let dataSource: DataSource;
  let app: ReturnType<typeof createApp>;
  let userToken: string;
  let ownerId: number;

  beforeAll(async () => {
    dataSource = await initializeDatabase();
    await ensureSeedUsers(dataSource);
    app = createApp({
      animalRepository: new TypeOrmAnimalRepository(dataSource),
      userRepository: new TypeOrmUserRepository(dataSource),
      bookedSlotReader: new EmptyBookedSlotReader(),
      appointmentRepository: new EmptyAppointmentRepository(),
      mailer: new EmptyMailer(),
      logger: createLogger("silent"),
    });

    const email = `animal-owner-${Date.now()}@example.com`;
    const registered = await request(app).post("/api/v1/auth/register").send({
      email,
      password: "StrongPass123!",
      name: "Animal Owner",
    });
    userToken = registered.body.accessToken as string;
    ownerId = registered.body.user.id as number;
  });

  beforeEach(async () => {
    // CASCADE clears appointment/treatment FKs that block plain TRUNCATE.
    await dataSource.query("TRUNCATE TABLE animals RESTART IDENTITY CASCADE");
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  function auth() {
    return { Authorization: `Bearer ${userToken}` };
  }

  it("returns 401 without a Bearer token", async () => {
    const response = await request(app).post("/api/v1/animals").send({
      name: "Bodri",
      species: "dog",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("creates an animal and returns AnimalDto with 201", async () => {
    const response = await request(app)
      .post("/api/v1/animals")
      .set(auth())
      .send({
        name: "Bodri",
        species: "dog",
        breed: "Labrador",
        birthDate: "2020-05-12",
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      ownerId,
      name: "Bodri",
      species: "dog",
      breed: "Labrador",
      birthDate: "2020-05-12",
      notes: null,
      status: "active",
    });
    expect(typeof response.body.id).toBe("number");
    expect(typeof response.body.createdAt).toBe("string");
  });

  it("rejects invalid create body with 422", async () => {
    const response = await request(app)
      .post("/api/v1/animals")
      .set(auth())
      .send({
        name: "",
        species: "dragon",
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.message).toBeTruthy();
  });

  it("lists animals as AnimalDto[]", async () => {
    await request(app)
      .post("/api/v1/animals")
      .set(auth())
      .send({ name: "Cirmi", species: "cat" });

    const response = await request(app).get("/api/v1/animals").set(auth());

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe("Cirmi");
    expect(response.body[0]).not.toHaveProperty("passwordHash");
  });

  it("gets one animal by id", async () => {
    const created = await request(app)
      .post("/api/v1/animals")
      .set(auth())
      .send({ name: "Bodri", species: "dog" });

    const response = await request(app)
      .get(`/api/v1/animals/${created.body.id}`)
      .set(auth());

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Bodri");
  });

  it("returns 404 for a missing animal", async () => {
    const response = await request(app).get("/api/v1/animals/999999").set(auth());

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("updates an animal with PATCH", async () => {
    const created = await request(app)
      .post("/api/v1/animals")
      .set(auth())
      .send({ name: "Bodri", species: "dog", breed: "Labrador" });

    const response = await request(app)
      .patch(`/api/v1/animals/${created.body.id}`)
      .set(auth())
      .send({ name: "Bodri Updated", breed: "Golden Retriever" });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Bodri Updated");
    expect(response.body.breed).toBe("Golden Retriever");
  });

  it("soft-deletes an animal to inactive with 204", async () => {
    const created = await request(app)
      .post("/api/v1/animals")
      .set(auth())
      .send({ name: "Bodri", species: "dog" });

    const response = await request(app)
      .delete(`/api/v1/animals/${created.body.id}`)
      .set(auth());

    expect(response.status).toBe(204);
    expect(response.text).toBe("");

    const loaded = await request(app)
      .get(`/api/v1/animals/${created.body.id}`)
      .set(auth());
    expect(loaded.status).toBe(200);
    expect(loaded.body.status).toBe("inactive");
    expect(loaded.body.id).toBe(created.body.id);
  });
});
