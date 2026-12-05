/** Postgres / TypeORM enums matching docs/db/schema.dbml. */
export enum UserRole {
  User = "user",
  Admin = "admin",
}

export enum Species {
  Dog = "dog",
  Cat = "cat",
  Other = "other",
}

export enum AnimalStatus {
  Active = "active",
  Inactive = "inactive",
  Deceased = "deceased",
}

export enum AppointmentStatus {
  Booked = "booked",
  Done = "done",
  Cancelled = "cancelled",
}
