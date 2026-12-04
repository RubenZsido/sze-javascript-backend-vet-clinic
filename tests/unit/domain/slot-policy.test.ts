import { describe, expect, it } from "vitest";

import { DomainError } from "../../../src/domain/shared/domain-error.js";
import { SlotPolicy } from "../../../src/domain/appointment/slot-policy.js";

const policy = new SlotPolicy("Europe/Budapest");

describe("SlotPolicy", () => {
  it("returns sixteen half-hour weekday slots", () => {
    const slots = policy.getSlotsForDate("2026-12-07");

    expect(slots).toHaveLength(16);
    expect(slots[0]?.toISOString()).toBe("2026-12-07T07:00:00.000Z");
    expect(slots.at(-1)?.toISOString()).toBe("2026-12-07T14:30:00.000Z");
  });

  it("returns no slots for weekends", () => {
    expect(policy.getSlotsForDate("2026-12-06")).toEqual([]);
  });

  it("rejects invalid calendar dates", () => {
    expect(() => policy.getSlotsForDate("2026-02-30")).toThrowError(
      new DomainError("INVALID_DATE", "Date must use YYYY-MM-DD format."),
    );
  });
});
