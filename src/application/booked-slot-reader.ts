export interface IBookedSlotReader {
  findBookedStartsAt(from: Date, to: Date): Promise<Date[]>;
}
