import { describe, expect, it } from "vitest";

import {
  Appointment,
  DomainError,
  SlotPolicy,
} from "../../../src/domain/appointment";

const policy = new SlotPolicy("Europe/Budapest");
const slot = new Date("2026-12-07T09:00:00.000Z");
const beforeSlot = new Date("2026-12-07T08:59:59.000Z");
const afterSlot = new Date("2026-12-07T09:00:00.000Z");

describe("SlotPolicy", () => {
  it("generates sixteen half-hour slots for a weekday", () => {
    const slots = policy.getSlotsForDate("2026-12-07");

    expect(slots).toHaveLength(16);
    expect(slots[0]?.toISOString()).toBe("2026-12-07T07:00:00.000Z");
    expect(slots.at(-1)?.toISOString()).toBe("2026-12-07T14:30:00.000Z");
  });

  it("does not generate slots on weekends", () => {
    expect(policy.getSlotsForDate("2026-12-06")).toEqual([]);
  });

  it("accepts only future slots aligned to the clinic schedule", () => {
    expect(policy.isBookable(slot, new Date("2026-12-07T08:00:00.000Z"))).toBe(
      true,
    );
    expect(policy.isBookable(slot, afterSlot)).toBe(false);
    expect(
      policy.isBookable(new Date("2026-12-07T09:15:00.000Z"), beforeSlot),
    ).toBe(false);
  });
});

describe("Appointment", () => {
  it("books only an active animal into a valid future slot", () => {
    const appointment = Appointment.book({
      animalId: 7,
      startsAt: slot,
      reason: "Annual check",
      animalStatus: "active",
      now: new Date("2026-12-07T08:00:00.000Z"),
      slotPolicy: policy,
    });

    expect(appointment.status).toBe("booked");
    expect(appointment.treatments).toEqual([]);
  });

  it("rejects inactive animals", () => {
    expect(() =>
      Appointment.book({
        animalId: 7,
        startsAt: slot,
        reason: "Annual check",
        animalStatus: "inactive",
        now: new Date("2026-12-07T08:00:00.000Z"),
        slotPolicy: policy,
      }),
    ).toThrowError(new DomainError("ANIMAL_NOT_ACTIVE", "Animal is not active."));
  });

  it("allows treatment changes only after the appointment starts", () => {
    const appointment = Appointment.book({
      animalId: 7,
      startsAt: slot,
      reason: "Annual check",
      animalStatus: "active",
      now: beforeSlot,
      slotPolicy: policy,
    });

    expect(() =>
      appointment.addTreatment(
        {
          id: 1,
          description: "Vaccination",
          costHuf: 12_000,
        },
        beforeSlot,
      ),
    ).toThrowError(
      new DomainError("APPOINTMENT_NOT_STARTED", "Appointment has not started."),
    );

    appointment.addTreatment(
      {
        id: 1,
        description: "Vaccination",
        costHuf: 12_000,
      },
      afterSlot,
    );

    expect(appointment.totalCostHuf()).toBe(12_000);
  });

  it("prevents rescheduling and cancellation once treatment exists", () => {
    const appointment = Appointment.book({
      animalId: 7,
      startsAt: slot,
      reason: "Annual check",
      animalStatus: "active",
      now: beforeSlot,
      slotPolicy: policy,
    });
    appointment.addTreatment(
      { id: 1, description: "Vaccination", costHuf: 12_000 },
      afterSlot,
    );

    expect(() =>
      appointment.reschedule(
        new Date("2026-12-07T10:00:00.000Z"),
        "Moved",
        new Date("2026-12-07T09:30:00.000Z"),
        policy,
      ),
    ).toThrowError(
      new DomainError(
        "TREATMENTS_EXIST",
        "Appointment with treatments cannot be changed.",
      ),
    );
    expect(() => appointment.cancel()).toThrowError(
      new DomainError(
        "TREATMENTS_EXIST",
        "Appointment with treatments cannot be changed.",
      ),
    );
  });

  it("can be completed only when at least one treatment exists", () => {
    const appointment = Appointment.book({
      animalId: 7,
      startsAt: slot,
      reason: "Annual check",
      animalStatus: "active",
      now: beforeSlot,
      slotPolicy: policy,
    });

    expect(() => appointment.complete()).toThrowError(
      new DomainError("TREATMENT_REQUIRED", "At least one treatment is required."),
    );

    appointment.addTreatment(
      { id: 1, description: "Vaccination", costHuf: 12_000 },
      afterSlot,
    );
    appointment.complete();

    expect(appointment.status).toBe("done");
  });
});
