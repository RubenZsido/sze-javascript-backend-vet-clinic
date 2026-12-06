import request from "supertest";
import { describe, expect, it } from "vitest";

import type { IAnimalRepository } from "../../src/application/animal-repository.js";
import type { IUserRepository } from "../../src/application/user-repository.js";
import { createApp } from "../../src/main.js";
import { EmptyBookedSlotReader } from "../../src/infrastructure/database/empty-booked-slot-reader.js";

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

const app = createApp({
  bookedSlotReader: new EmptyBookedSlotReader(),
  animalRepository: unusedAnimals,
  userRepository: unusedUsers,
});

describe("GET /api/v1/slots", () => {
  it("returns the clinic slots for a valid weekday", async () => {
    const response = await request(app)
      .get("/api/v1/slots")
      .query({ date: "2026-12-07" });

    expect(response.status).toBe(200);
    expect(response.body.data.date).toBe("2026-12-07");
    expect(response.body.data.slots).toHaveLength(16);
    expect(response.body.data.slots[0]).toBe("2026-12-07T07:00:00.000Z");
  });

  it("returns an empty list for a weekend", async () => {
    const response = await request(app)
      .get("/api/v1/slots")
      .query({ date: "2026-12-06" });

    expect(response.status).toBe(200);
    expect(response.body.data.slots).toEqual([]);
  });

  it("returns a consistent error for an invalid date", async () => {
    const response = await request(app)
      .get("/api/v1/slots")
      .query({ date: "2026-02-30" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_DATE");
  });
});
