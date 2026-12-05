/** Reads booked appointment starts for free-slot filtering. */
export interface IBookedSlotReader {
  findBookedStartsAt(from: Date, to: Date): Promise<Date[]>;
}

/** Used by HTTP tests so the suite stays DB-free. */
export class EmptyBookedSlotReader implements IBookedSlotReader {
  public async findBookedStartsAt(_from: Date, _to: Date): Promise<Date[]> {
    return [];
  }
}
