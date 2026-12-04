import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../../src/main.js";

describe("GET /api/v1/appointments/slots", () => {
  it("returns the clinic slots for a valid weekday", async () => {
    const response = await request(app)
      .get("/api/v1/appointments/slots")
      .query({ date: "2026-12-07" });

    expect(response.status).toBe(200);
    expect(response.body.data.date).toBe("2026-12-07");
    expect(response.body.data.slots).toHaveLength(16);
    expect(response.body.data.slots[0]).toBe("2026-12-07T07:00:00.000Z");
  });

  it("returns an empty list for a weekend", async () => {
    const response = await request(app)
      .get("/api/v1/appointments/slots")
      .query({ date: "2026-12-06" });

    expect(response.status).toBe(200);
    expect(response.body.data.slots).toEqual([]);
  });

  it("returns a consistent error for an invalid date", async () => {
    const response = await request(app)
      .get("/api/v1/appointments/slots")
      .query({ date: "2026-02-30" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_DATE");
  });
});
