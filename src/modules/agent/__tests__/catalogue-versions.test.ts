// "How many copies should I make?" (call 2026-11-26, 17:39): the member's number of directions, read from their words.
import { describe, it, expect } from "vitest";
import { versionsSaid } from "../catalogue";

describe("versionsSaid", () => {
  it("reads the number of directions the member asked for, 1 to 5", () => {
    // @spec design/calls/2026-11-26-call-transcript 17:39
    expect(versionsSaid("5 directions, modern and clean")).toBe(5);
    expect(versionsSaid("three versions please")).toBe(3);
    expect(versionsSaid("just one logo")).toBe(1);
    expect(versionsSaid("1 direction (fastest)")).toBe(1);
    expect(versionsSaid("make it modern")).toBeNull();
    expect(versionsSaid("8 directions")).toBeNull();
  });
});
