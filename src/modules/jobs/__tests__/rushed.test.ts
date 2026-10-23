// The post form's warning for a large job with little time (2026-10-23: a $232k pool posted due the next day).
import { describe, it, expect } from "vitest";
import { rushed } from "../ui/post/PostDesk";

describe("a large job with under a week to go is warned about, never refused", () => {
  const now = new Date("2026-10-23T12:00:00Z").getTime();
  it("warns over 10,000 with under seven days, and only then", () => {
    expect(rushed("232,342", "2026-10-24T20:44", now)).toBe(true);
    expect(rushed("9,000", "2026-10-24T20:44", now)).toBe(false);
    expect(rushed("232,342", "2026-11-20T12:00", now)).toBe(false);
    expect(rushed("232,342", "", now)).toBe(false);
  });
});
