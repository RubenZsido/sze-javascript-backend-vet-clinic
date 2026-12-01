import { afterEach, vi } from "vitest";

// Each test owns its clock; fake timers must never leak into another test.
afterEach(() => {
  vi.useRealTimers();
});
