/**
 * Null IBookedSlotReader: no booked slots.
 * Used by composition root / DB-free slot HTTP tests.
 */

import type { IBookedSlotReader } from "../../application/booked-slot-reader.js";

export class EmptyBookedSlotReader implements IBookedSlotReader {
  public async findBookedStartsAt(_from: Date, _to: Date): Promise<Date[]> {
    return [];
  }
}