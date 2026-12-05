/** Reads booked appointment starts for free-slot filtering. */
export interface BookedSlotReader {
  findBookedStartsAt(from: Date, to: Date): Promise<Date[]>;
}

/** Used by HTTP tests so the suite stays DB-free. */
export class EmptyBookedSlotReader implements BookedSlotReader {
  public async findBookedStartsAt(_from: Date, _to: Date): Promise<Date[]> {
    return [];
  }
}
