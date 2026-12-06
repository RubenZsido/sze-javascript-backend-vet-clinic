export type AppointmentSlotsDto = {
  date: string;
  // ISO-8601 start times (string[] matches live Bruno contract).
  slots: string[];
};
