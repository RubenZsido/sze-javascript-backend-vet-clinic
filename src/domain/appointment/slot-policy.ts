import { DomainError } from "../shared/domain-error";

export const CLINIC_TIME_ZONE = "Europe/Budapest";

interface ClinicDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatterCache.get(timeZone);
  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  formatterCache.set(timeZone, formatter);
  return formatter;
}

function getClinicDateParts(date: Date, timeZone: string): ClinicDateParts {
  const parts = getFormatter(timeZone).formatToParts(date);
  const values = Object.fromEntries(
    parts
      .filter(({ type }) => type !== "literal")
      .map(({ type, value }) => [type, Number(value)]),
  ) as Partial<Record<keyof ClinicDateParts, number>>;

  if (
    values.year === undefined ||
    values.month === undefined ||
    values.day === undefined ||
    values.hour === undefined ||
    values.minute === undefined
  ) {
    throw new Error("Could not read the clinic-local date.");
  }

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
  };
}

function isDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function parseDateOnly(date: string): [number, number, number] {
  if (!isDateOnly(date)) {
    throw new DomainError("INVALID_DATE", "Date must use YYYY-MM-DD format.");
  }

  const [year, month, day] = date.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new DomainError("INVALID_DATE", "Date must use YYYY-MM-DD format.");
  }
  return [year, month, day];
}

function getWeekday(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function getClinicInstant(
  date: string,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  const [year, month, day] = parseDateOnly(date);
  const wallClock = Date.UTC(year, month - 1, day, hour, minute);
  const guessedInstant = new Date(wallClock);
  const guessedParts = getClinicDateParts(guessedInstant, timeZone);
  const offset = Date.UTC(
    guessedParts.year,
    guessedParts.month - 1,
    guessedParts.day,
    guessedParts.hour,
    guessedParts.minute,
  ) - guessedInstant.getTime();

  return new Date(wallClock - offset);
}

export class SlotPolicy {
  public constructor(
    private readonly timeZone: string = CLINIC_TIME_ZONE,
    private readonly openingHour = 8,
    private readonly closingHour = 16,
    private readonly slotMinutes = 30,
  ) {}

  public getSlotsForDate(date: string): Date[] {
    const [year, month, day] = parseDateOnly(date);
    const weekday = getWeekday(year, month, day);
    if (weekday === 0 || weekday === 6) {
      return [];
    }

    const slots: Date[] = [];
    for (
      let minutes = this.openingHour * 60;
      minutes < this.closingHour * 60;
      minutes += this.slotMinutes
    ) {
      slots.push(
        getClinicInstant(
          date,
          Math.floor(minutes / 60),
          minutes % 60,
          this.timeZone,
        ),
      );
    }
    return slots;
  }

  public isBookable(startsAt: Date, now: Date): boolean {
    if (startsAt.getTime() <= now.getTime()) {
      return false;
    }

    const local = getClinicDateParts(startsAt, this.timeZone);
    const weekday = getWeekday(local.year, local.month, local.day);
    const withinHours =
      local.hour >= this.openingHour && local.hour < this.closingHour;
    const aligned = local.minute % this.slotMinutes === 0;

    return weekday !== 0 && weekday !== 6 && withinHours && aligned;
  }

  public assertBookable(startsAt: Date, now: Date): void {
    if (startsAt.getTime() <= now.getTime()) {
      throw new DomainError(
        "APPOINTMENT_IN_PAST",
        "Appointment must start in the future.",
      );
    }
    if (!this.isBookable(startsAt, now)) {
      throw new DomainError("INVALID_SLOT", "Appointment is not a valid slot.");
    }
  }
}
