import { DomainError } from "../shared/domain-error.js";
import { CLINIC_TIME_ZONE, SlotPolicy } from "./slot-policy.js";

export type AppointmentStatus = "booked" | "done" | "cancelled";

export type TreatmentState = {
  id: number;
  description: string;
  medication: string | null;
  costHuf: number;
  createdAt: Date;
};

/** Plain snapshot of the appointment aggregate. id 0 means not saved yet. */
export type AppointmentState = {
  id: number;
  animalId: number;
  startsAt: Date;
  reason: string;
  status: AppointmentStatus;
  treatments: TreatmentState[];
  createdAt: Date;
};

export type BookAppointmentInput = {
  animalId: number;
  startsAt: Date;
  reason: string;
  now: Date;
  animalActive: boolean;
  /** True when another booked appointment already owns this slot. */
  slotTaken: boolean;
};

export type TreatmentDraft = {
  description: string;
  medication: string | null;
  costHuf: number;
};

export type TreatmentPatch = {
  description?: string;
  medication?: string | null;
  costHuf?: number;
};

const slotPolicy = new SlotPolicy();

function clinicDate(instant: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** startsAt must be one of the generated weekday slots, not merely on the hour. */
function assertBookableSlot(startsAt: Date): void {
  const slots = slotPolicy.getSlotsForDate(clinicDate(startsAt));
  const matches = slots.some((slot) => slot.getTime() === startsAt.getTime());
  if (!matches) {
    throw new DomainError(
      "INVALID_SLOT",
      "Appointments must use a weekday slot between 08:00 and 15:30.",
    );
  }
}

function assertFuture(startsAt: Date, now: Date): void {
  if (startsAt.getTime() <= now.getTime()) {
    throw new DomainError("NOT_FUTURE", "Appointments must be in the future.");
  }
}

function copyState(state: AppointmentState): AppointmentState {
  return {
    ...state,
    startsAt: new Date(state.startsAt),
    createdAt: new Date(state.createdAt),
    treatments: state.treatments.map((treatment) => ({
      ...treatment,
      createdAt: new Date(treatment.createdAt),
    })),
  };
}

/**
 * Appointment is the aggregate root. Treatments are created and changed only
 * through it, so a treatment cannot exist without its visit.
 */
export class Appointment {
  private constructor(private readonly state: AppointmentState) {}

  public static book(input: BookAppointmentInput): Appointment {
    assertBookableSlot(input.startsAt);
    assertFuture(input.startsAt, input.now);
    if (!input.animalActive) {
      throw new DomainError("ANIMAL_INACTIVE", "Only an active animal can be booked.");
    }
    if (input.slotTaken) {
      throw new DomainError("SLOT_TAKEN", "This slot is already booked.");
    }

    return new Appointment({
      id: 0,
      animalId: input.animalId,
      startsAt: new Date(input.startsAt),
      reason: input.reason,
      status: "booked",
      treatments: [],
      createdAt: new Date(input.now),
    });
  }

  public static restore(state: AppointmentState): Appointment {
    return new Appointment(copyState(state));
  }

  public toState(): AppointmentState {
    return copyState(this.state);
  }

  public totalCostHuf(): number {
    return this.state.treatments.reduce((sum, treatment) => sum + treatment.costHuf, 0);
  }

  public reschedule(input: {
    startsAt?: Date;
    reason?: string;
    now: Date;
    slotTaken: boolean;
  }): void {
    this.assertOpenWithoutTreatments();
    if (
      input.startsAt !== undefined &&
      input.startsAt.getTime() !== this.state.startsAt.getTime()
    ) {
      assertBookableSlot(input.startsAt);
      assertFuture(input.startsAt, input.now);
      if (input.slotTaken) {
        throw new DomainError("SLOT_TAKEN", "This slot is already booked.");
      }
      this.state.startsAt = new Date(input.startsAt);
    }
    if (input.reason !== undefined) {
      this.state.reason = input.reason;
    }
  }

  /** Users can cancel only a future visit. Admin can also cancel a past one. */
  public cancel(input: { asUser: boolean; now: Date }): void {
    this.assertOpenWithoutTreatments();
    if (input.asUser) {
      assertFuture(this.state.startsAt, input.now);
    }
    this.state.status = "cancelled";
  }

  public complete(): void {
    if (this.state.status !== "booked") {
      throw new DomainError("NOT_BOOKED", "Only a booked appointment can be completed.");
    }
    if (this.state.treatments.length === 0) {
      throw new DomainError(
        "NO_TREATMENTS",
        "A visit needs at least one treatment before it can be closed.",
      );
    }
    this.state.status = "done";
  }

  public addTreatment(input: TreatmentDraft, now: Date): void {
    this.assertTreatmentWindow(now);
    const nextId =
      this.state.treatments.reduce((max, treatment) => Math.max(max, treatment.id), 0) + 1;
    this.state.treatments.push({
      id: nextId,
      description: input.description,
      medication: input.medication,
      costHuf: input.costHuf,
      createdAt: new Date(now),
    });
  }

  public updateTreatment(treatmentId: number, patch: TreatmentPatch, now: Date): void {
    this.assertTreatmentWindow(now);
    const treatment = this.findTreatment(treatmentId);
    if (patch.description !== undefined) treatment.description = patch.description;
    if (patch.medication !== undefined) treatment.medication = patch.medication;
    if (patch.costHuf !== undefined) treatment.costHuf = patch.costHuf;
  }

  public removeTreatment(treatmentId: number, now: Date): void {
    this.assertTreatmentWindow(now);
    this.findTreatment(treatmentId);
    this.state.treatments = this.state.treatments.filter(
      (treatment) => treatment.id !== treatmentId,
    );
  }

  /** Reschedule and cancel are allowed only while the visit is still an empty booking. */
  private assertOpenWithoutTreatments(): void {
    if (this.state.status !== "booked") {
      throw new DomainError("NOT_BOOKED", "Only a booked appointment can be changed.");
    }
    if (this.state.treatments.length > 0) {
      throw new DomainError(
        "HAS_TREATMENTS",
        "An appointment with treatments cannot be rescheduled or cancelled.",
      );
    }
  }

  /** Treatments are editable only after a booked visit has started. */
  private assertTreatmentWindow(now: Date): void {
    if (this.state.status !== "booked") {
      throw new DomainError(
        "NOT_BOOKED",
        "Treatments can be changed only while the appointment is booked.",
      );
    }
    if (this.state.startsAt.getTime() > now.getTime()) {
      throw new DomainError(
        "NOT_STARTED",
        "Treatments can be recorded only after the appointment has started.",
      );
    }
  }

  private findTreatment(treatmentId: number): TreatmentState {
    const treatment = this.state.treatments.find((item) => item.id === treatmentId);
    if (!treatment) {
      throw new DomainError("TREATMENT_NOT_FOUND", "Treatment not found.");
    }
    return treatment;
  }
}
