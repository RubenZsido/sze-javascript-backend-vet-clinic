import type { IBookedSlotReader } from "../../application/booked-slot-reader.js";

// Null adapter: no booked slots (composition root / DB-free slot tests).
export class EmptyBookedSlotReader implements IBookedSlotReader {
  public async findBookedStartsAt(_from: Date, _to: Date): Promise<Date[]> {
    return [];
  }
}
