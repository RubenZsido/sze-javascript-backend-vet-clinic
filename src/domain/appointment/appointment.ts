import { DomainError } from "../shared/domain-error";
import { SlotPolicy } from "./slot-policy";

export type AnimalStatus = "active" | "inactive" | "deceased";
export type AppointmentStatus = "booked" | "done" | "cancelled";

export interface Treatment {
  readonly id: number;
  readonly description: string;
  readonly medication?: string;
  readonly costHuf: number;
  readonly createdAt: Date;
}

interface BookAppointmentInput {
  readonly animalId: number;
  readonly startsAt: Date;
  readonly reason: string;
  readonly animalStatus: AnimalStatus;
  readonly now: Date;
  readonly slotPolicy: SlotPolicy;
}

interface TreatmentInput {
  readonly id: number;
  readonly description: string;
  readonly medication?: string;
  readonly costHuf: number;
}

export class Appointment {
  private readonly treatmentItems: Treatment[] = [];

  private constructor(
    public readonly animalId: number,
    public startsAt: Date,
    public reason: string,
    public status: AppointmentStatus,
  ) {}

  public static book(input: BookAppointmentInput): Appointment {
    if (input.animalStatus !== "active") {
      throw new DomainError("ANIMAL_NOT_ACTIVE", "Animal is not active.");
    }
    input.slotPolicy.assertBookable(input.startsAt, input.now);

    return new Appointment(
      input.animalId,
      new Date(input.startsAt),
      input.reason,
      "booked",
    );
  }

  public get treatments(): readonly Treatment[] {
    return [...this.treatmentItems];
  }

  public addTreatment(input: TreatmentInput, now: Date): void {
    this.assertBooked();
    if (now.getTime() < this.startsAt.getTime()) {
      throw new DomainError(
        "APPOINTMENT_NOT_STARTED",
        "Appointment has not started.",
      );
    }
    if (!Number.isInteger(input.costHuf) || input.costHuf < 0) {
      throw new DomainError("INVALID_COST", "Treatment cost must be non-negative.");
    }
    if (input.description.trim().length === 0) {
      throw new DomainError(
        "INVALID_TREATMENT",
        "Treatment description is required.",
      );
    }

    this.treatmentItems.push({
      ...input,
      createdAt: new Date(now),
    });
  }

  public totalCostHuf(): number {
    return this.treatmentItems.reduce(
      (total, treatment) => total + treatment.costHuf,
      0,
    );
  }

  public reschedule(
    startsAt: Date,
    reason: string,
    now: Date,
    slotPolicy: SlotPolicy,
  ): void {
    this.assertCanChange();
    slotPolicy.assertBookable(startsAt, now);
    this.startsAt = new Date(startsAt);
    this.reason = reason;
  }

  public cancel(): void {
    this.assertCanChange();
    this.status = "cancelled";
  }

  public complete(): void {
    this.assertBooked();
    if (this.treatmentItems.length === 0) {
      throw new DomainError(
        "TREATMENT_REQUIRED",
        "At least one treatment is required.",
      );
    }
    this.status = "done";
  }

  private assertBooked(): void {
    if (this.status !== "booked") {
      throw new DomainError(
        "APPOINTMENT_NOT_BOOKED",
        "Appointment must be booked.",
      );
    }
  }

  private assertCanChange(): void {
    this.assertBooked();
    if (this.treatmentItems.length > 0) {
      throw new DomainError(
        "TREATMENTS_EXIST",
        "Appointment with treatments cannot be changed.",
      );
    }
  }
}
