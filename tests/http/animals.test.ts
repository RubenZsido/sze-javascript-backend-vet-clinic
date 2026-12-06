/**
 * Animals CRUD HTTP tests against real Postgres (Docker).
 */

import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DataSource } from "typeorm";

import { createApp } from "../../src/main.js";
import { initializeDatabase } from "../../src/infrastructure/database/data-source.js";
import { EmptyBookedSlotReader } from "../../src/infrastructure/database/empty-booked-slot-reader.js";
import { ensureDemoOwner } from "../../src/infrastructure/database/ensure-demo-owner.js";
import { TypeOrmAnimalRepository } from "../../src/infrastructure/database/typeorm-animal-repository.js";

describe("Animals CRUD /api/v1/animals", () => {
  let dataSource: DataSource;
  let defaultOwnerId: number;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    dataSource = await initializeDatabase();
    defaultOwnerId = await ensureDemoOwner(dataSource);
    const repository = new TypeOrmAnimalRepository(dataSource);
    app = createApp({
      animalRepository: repository,
      bookedSlotReader: new EmptyBookedSlotReader(),
      defaultOwnerId,
    });
  });

  beforeEach(async () => {
    // CASCADE clears appointment/treatment FKs that block plain TRUNCATE.
    await dataSource.query(
      "TRUNCATE TABLE animals RESTART IDENTITY CASCADE",
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it("creates an animal and returns AnimalDto with 201", async () => {
    const response = await request(app).post("/api/v1/animals").send({
      name: "Bodri",
      species: "dog",
      breed: "Labrador",
      birthDate: "2020-05-12",
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      ownerId: defaultOwnerId,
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
    const response = await request(app).post("/api/v1/animals").send({
      name: "",
      species: "dragon",
    });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.message).toBeTruthy();
  });

  it("lists animals as AnimalDto[]", async () => {
    await request(app).post("/api/v1/animals").send({ name: "Cirmi", species: "cat" });

    const response = await request(app).get("/api/v1/animals");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe("Cirmi");
    expect(response.body[0]).not.toHaveProperty("passwordHash");
  });

  it("gets one animal by id", async () => {
    const created = await request(app)
      .post("/api/v1/animals")
      .send({ name: "Bodri", species: "dog" });

    const response = await request(app).get(`/api/v1/animals/${created.body.id}`);

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Bodri");
  });

  it("returns 404 for a missing animal", async () => {
    const response = await request(app).get("/api/v1/animals/999999");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("updates an animal with PATCH", async () => {
    const created = await request(app)
      .post("/api/v1/animals")
      .send({ name: "Bodri", species: "dog", breed: "Labrador" });

    const response = await request(app)
      .patch(`/api/v1/animals/${created.body.id}`)
      .send({ name: "Bodri Updated", breed: "Golden Retriever" });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Bodri Updated");
    expect(response.body.breed).toBe("Golden Retriever");
  });

  it("soft-deletes an animal to inactive with 200", async () => {
    const created = await request(app)
      .post("/api/v1/animals")
      .send({ name: "Bodri", species: "dog" });

    const response = await request(app).delete(`/api/v1/animals/${created.body.id}`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("inactive");
    expect(response.body.id).toBe(created.body.id);
  });
});
