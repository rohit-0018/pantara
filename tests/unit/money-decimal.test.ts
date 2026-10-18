import { describe, it, expect } from "vitest";
import { toDecimalString, fmt } from "@/core/money";

describe("money as a plain decimal (26 Q-32)", () => {
  it("is exact for any minor amount, with two places, and a saved search reads money as every screen does", () => {
    expect(toDecimalString(125050n)).toBe("1250.50"); expect(toDecimalString("5")).toBe("0.05"); expect(toDecimalString(0)).toBe("0.00");
    expect(toDecimalString(900719925474099312n)).toBe("9007199254740993.12"); // beyond a float's integers
    expect(toDecimalString(-150n)).toBe("-1.50");
    expect(fmt("125000", "GBP")).toBe("£1,250");
  });
});
