/** Reads booked appointment starts for free-slot filtering. */
export interface IBookedSlotReader {
  findBookedStartsAt(from: Date, to: Date): Promise<Date[]>;
}