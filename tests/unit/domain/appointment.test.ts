import { describe, expect, it } from "vitest";

import { Appointment } from "../../../src/domain/appointment/appointment.js";
import { DomainError } from "../../../src/domain/shared/domain-error.js";

// Monday 10:00 Europe/Budapest (CET, UTC+1) is a real clinic slot.
const SLOT = new Date("2026-12-07T09:00:00.000Z");
const NEXT_SLOT = new Date("2026-12-08T09:00:00.000Z");
const BEFORE = new Date("2026-12-01T08:00:00.000Z");
const DURING = new Date("2026-12-07T10:00:00.000Z");

function book(
  overrides: Partial<{
    startsAt: Date;
    now: Date;
    animalActive: boolean;
    slotTaken: boolean;
  }> = {},
): Appointment {
  return Appointment.book({
    animalId: 1,
    startsAt: overrides.startsAt ?? SLOT,
    reason: "checkup",
    now: overrides.now ?? BEFORE,
    animalActive: overrides.animalActive ?? true,
    slotTaken: overrides.slotTaken ?? false,
  });
}

function started(): Appointment {
  return Appointment.restore({
    id: 7,
    animalId: 1,
    startsAt: SLOT,
    reason: "checkup",
    status: "booked",
    treatments: [],
    createdAt: BEFORE,
  });
}

function errorCode(run: () => void): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(DomainError);
    return (error as DomainError).code;
  }
  throw new Error("Expected a DomainError.");
}

describe("Appointment.book", () => {
  it("books a future weekday slot for an active animal", () => {
    expect(book().toState()).toMatchObject({
      animalId: 1,
      startsAt: SLOT,
      reason: "checkup",
      status: "booked",
      treatments: [],
    });
  });

  it("rejects a slot that is not in the future", () => {
    expect(errorCode(() => book({ now: DURING }))).toBe("NOT_FUTURE");
  });

  it("rejects a time that is not a 30-minute weekday slot", () => {
    expect(
      errorCode(() => book({ startsAt: new Date("2026-12-07T09:15:00.000Z") })),
    ).toBe("INVALID_SLOT");
    expect(
      errorCode(() => book({ startsAt: new Date("2026-12-12T09:00:00.000Z") })),
    ).toBe("INVALID_SLOT");
  });

  it("rejects an inactive animal", () => {
    expect(errorCode(() => book({ animalActive: false }))).toBe("ANIMAL_INACTIVE");
  });

  it("rejects a slot that already has a booked appointment", () => {
    expect(errorCode(() => book({ slotTaken: true }))).toBe("SLOT_TAKEN");
  });
});

describe("Appointment reschedule and cancel", () => {
  it("reschedules a booked appointment that has no treatments", () => {
    const appointment = book();

    appointment.reschedule({
      startsAt: NEXT_SLOT,
      reason: "follow-up",
      now: BEFORE,
      slotTaken: false,
    });

    expect(appointment.toState()).toMatchObject({
      startsAt: NEXT_SLOT,
      reason: "follow-up",
      status: "booked",
    });
  });

  it("keeps the same slot even when that slot is reported as taken", () => {
    const appointment = book();

    appointment.reschedule({
      reason: "same time",
      now: BEFORE,
      slotTaken: true,
    });

    expect(appointment.toState().startsAt).toEqual(SLOT);
    expect(appointment.toState().reason).toBe("same time");
  });

  it("rejects reschedule onto a taken slot or a non-booked visit", () => {
    expect(
      errorCode(() =>
        book().reschedule({
          startsAt: NEXT_SLOT,
          now: BEFORE,
          slotTaken: true,
        }),
      ),
    ).toBe("SLOT_TAKEN");

    const withTreatment = started();
    withTreatment.addTreatment(
      { description: "exam", medication: null, costHuf: 1000 },
      DURING,
    );
    expect(
      errorCode(() =>
        withTreatment.reschedule({
          startsAt: NEXT_SLOT,
          now: DURING,
          slotTaken: false,
        }),
      ),
    ).toBe("HAS_TREATMENTS");
  });

  it("lets a user cancel only a future booked appointment without treatments", () => {
    const appointment = book();
    appointment.cancel({ asUser: true, now: BEFORE });
    expect(appointment.toState().status).toBe("cancelled");

    expect(
      errorCode(() => started().cancel({ asUser: true, now: DURING })),
    ).toBe("NOT_FUTURE");
  });

  it("lets an admin cancel a past booked appointment without treatments", () => {
    const appointment = started();
    appointment.cancel({ asUser: false, now: DURING });
    expect(appointment.toState().status).toBe("cancelled");
  });
});

describe("Appointment treatments and complete", () => {
  it("adds, updates, and removes a treatment only after the visit has started", () => {
    const appointment = started();
    expect(
      errorCode(() =>
        appointment.addTreatment(
          { description: "too early", medication: null, costHuf: 1 },
          BEFORE,
        ),
      ),
    ).toBe("NOT_STARTED");

    appointment.addTreatment(
      { description: "exam", medication: "Rimadyl", costHuf: 4000 },
      DURING,
    );
    appointment.addTreatment(
      { description: "bandage", medication: null, costHuf: 1500 },
      DURING,
    );
    const [first, second] = appointment.toState().treatments;
    expect(first?.description).toBe("exam");
    expect(second).toBeTruthy();

    appointment.updateTreatment(first!.id, { description: "full exam", costHuf: 5000 }, DURING);
    expect(appointment.totalCostHuf()).toBe(6500);

    appointment.removeTreatment(second!.id, DURING);
    expect(appointment.toState().treatments).toHaveLength(1);
    expect(appointment.totalCostHuf()).toBe(5000);
    expect(errorCode(() => appointment.updateTreatment(second!.id, { description: "nope" }, DURING))).toBe(
      "TREATMENT_NOT_FOUND",
    );
  });

  it("completes only a booked appointment that has a treatment", () => {
    const empty = started();
    expect(errorCode(() => empty.complete())).toBe("NO_TREATMENTS");

    const appointment = started();
    appointment.addTreatment(
      { description: "exam", medication: null, costHuf: 2000 },
      DURING,
    );
    appointment.complete();
    expect(appointment.toState().status).toBe("done");
    expect(errorCode(() => appointment.complete())).toBe("NOT_BOOKED");
    expect(
      errorCode(() =>
        appointment.addTreatment(
          { description: "late", medication: null, costHuf: 1 },
          DURING,
        ),
      ),
    ).toBe("NOT_BOOKED");
  });
});
