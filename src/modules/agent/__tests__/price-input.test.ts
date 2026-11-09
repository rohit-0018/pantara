// A price box shows whole units when there are no pence (QA 2026-11-08); what is saved is unchanged.
import { describe, it, expect } from "vitest";
import { toInputString, toMinor } from "@/core/money";

describe("price as typed in a box", () => {
  it("drops .00 only, keeps pence, and reads back to the same minor units", () => {
    expect(toInputString(5000000n)).toBe("50000");
    expect(toInputString("5000050")).toBe("50000.50");
    expect(toInputString(5n)).toBe("0.05");
    for (const m of [5000000n, 5000050n, 5n]) expect(toMinor(toInputString(m))).toBe(m);
  });
});
