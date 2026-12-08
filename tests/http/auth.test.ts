/**
 * Auth + users HTTP tests against real Postgres (Docker).
 */

import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DataSource } from "typeorm";

import type { IMailer, WelcomeEmail } from "../../src/application/mailer.js";
import { createLogger } from "../../src/infrastructure/logger.js";
import { createApp } from "../../src/main.js";
import { initializeDatabase } from "../../src/infrastructure/database/data-source.js";
import { EmptyAppointmentRepository } from "../../src/infrastructure/database/empty-appointment-repository.js";
import { EmptyBookedSlotReader } from "../../src/infrastructure/database/empty-booked-slot-reader.js";
import { ensureSeedUsers } from "../../src/infrastructure/database/ensure-seed-users.js";
import { TypeOrmAnimalRepository } from "../../src/infrastructure/database/typeorm-animal-repository.js";
import { TypeOrmUserRepository } from "../../src/infrastructure/database/typeorm-user-repository.js";

class RecordingMailer implements IMailer {
  public sent: WelcomeEmail[] = [];

  public async sendWelcome(message: WelcomeEmail): Promise<void> {
    this.sent.push(message);
  }
}

const mailer = new RecordingMailer();

describe("Auth and users", () => {
  let dataSource: DataSource;
  let app: ReturnType<typeof createApp>;
  const suffix = Date.now();
  const userEmail = `owner-${suffix}@example.com`;
  const userPassword = "StrongPass123!";

  beforeAll(async () => {
    dataSource = await initializeDatabase();
    await ensureSeedUsers(dataSource);
    app = createApp({
      animalRepository: new TypeOrmAnimalRepository(dataSource),
      userRepository: new TypeOrmUserRepository(dataSource),
      bookedSlotReader: new EmptyBookedSlotReader(),
      appointmentRepository: new EmptyAppointmentRepository(),
      mailer,
      logger: createLogger("silent"),
    });
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it("registers a user with 201 and returns accessToken", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      email: userEmail,
      password: userPassword,
      name: "New Owner",
      phone: "+36301234567",
    });

    expect(response.status).toBe(201);
    expect(response.body.accessToken).toBeTruthy();
    expect(response.body.user).toMatchObject({
      email: userEmail,
      name: "New Owner",
      phone: "+36301234567",
      role: "user",
    });
    expect(mailer.sent).toEqual([{ to: userEmail, name: "New Owner" }]);
  });

  it("rejects duplicate email with 409", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      email: userEmail,
      password: userPassword,
      name: "Dup",
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
    expect(mailer.sent).toHaveLength(1);
  });

  it("rejects invalid register body with 422", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      email: "bad",
      password: "short",
      name: "",
    });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(mailer.sent).toHaveLength(1);
  });

  it("logs in with 200", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({
      email: userEmail,
      password: userPassword,
    });

    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeTruthy();
    expect(response.body.user.role).toBe("user");
  });

  it("rejects bad password with 401", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({
      email: userEmail,
      password: "WrongPass999!",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns me with Bearer token", async () => {
    const login = await request(app).post("/api/v1/auth/login").send({
      email: userEmail,
      password: userPassword,
    });

    const response = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${login.body.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.email).toBe(userEmail);
  });

  it("returns 401 for me without token", async () => {
    const response = await request(app).get("/api/v1/users/me");
    expect(response.status).toBe(401);
  });

  it("lets admin fetch user by id; forbids regular user", async () => {
    const userLogin = await request(app).post("/api/v1/auth/login").send({
      email: userEmail,
      password: userPassword,
    });
    const userId = userLogin.body.user.id as number;

    const forbidden = await request(app)
      .get(`/api/v1/users/${userId}`)
      .set("Authorization", `Bearer ${userLogin.body.accessToken}`);
    expect(forbidden.status).toBe(403);

    const adminLogin = await request(app).post("/api/v1/auth/login").send({
      email: "admin@example.com",
      password: "AdminPass123!",
    });
    expect(adminLogin.status).toBe(200);

    const allowed = await request(app)
      .get(`/api/v1/users/${userId}`)
      .set("Authorization", `Bearer ${adminLogin.body.accessToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.id).toBe(userId);
  });

  it("patches me", async () => {
    const login = await request(app).post("/api/v1/auth/login").send({
      email: userEmail,
      password: userPassword,
    });

    const response = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .send({ name: "Updated Owner", phone: "+36309876543" });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Updated Owner");
    expect(response.body.phone).toBe("+36309876543");
  });
});
