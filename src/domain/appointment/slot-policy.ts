import { DomainError } from "../shared/domain-error.js";

export const CLINIC_TIME_ZONE = "Europe/Budapest";

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) return cached;

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  formatters.set(timeZone, formatter);
  return formatter;
}

function getDateParts(date: Date, timeZone: string): DateParts {
  const values = Object.fromEntries(
    getFormatter(timeZone)
      .formatToParts(date)
      .filter(({ type }) => type !== "literal")
      .map(({ type, value }) => [type, Number(value)]),
  ) as Partial<DateParts>;

  if (
    values.year === undefined ||
    values.month === undefined ||
    values.day === undefined ||
    values.hour === undefined ||
    values.minute === undefined
  ) {
    throw new Error("Could not read the clinic-local date.");
  }

  return values as DateParts;
}

function parseDateOnly(value: string): [number, number, number] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new DomainError("INVALID_DATE", "Date must use YYYY-MM-DD format.");
  }

  const [year, month, day] = value.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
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
  const local = getDateParts(guessedInstant, timeZone);
  const offset =
    Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
    ) - guessedInstant.getTime();

  return new Date(wallClock - offset);
}

export class SlotPolicy {
  public constructor(
    private readonly timeZone = CLINIC_TIME_ZONE,
    private readonly openingHour = 8,
    private readonly closingHour = 16,
    private readonly slotMinutes = 30,
  ) {}

  public getSlotsForDate(date: string): Date[] {
    const [year, month, day] = parseDateOnly(date);
    const weekday = getWeekday(year, month, day);
    if (weekday === 0 || weekday === 6) return [];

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
}
