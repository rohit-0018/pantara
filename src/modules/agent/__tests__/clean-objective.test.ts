// The plan's objective is the goal alone, never the questions and "I don't know" answers pasted after it (live Studio test, 2026-11-30).
import { describe, it, expect } from "vitest";
import { cleanObjective } from "../catalogue";

describe("cleanObjective", () => {
  it("drops the questions and the member's I-don't-know answers, keeps the goal and its facts", () => {
    expect(cleanObjective("Open a 20 seat cafe in Shoreditch, London. No alcohol. Starting from nothing. Do you have a unit to use yet? I don't know, assume what is usual and say what you assumed."))
      .toBe("Open a 20 seat cafe in Shoreditch, London. No alcohol. Starting from nothing.");
  });
  it("drops an 'Answers:' tail and I-don't-know sentences written without the question (live Studio test, 2026-11-30)", () => {
    expect(cleanObjective("I want to open a 20 seat cafe in Shoreditch, London. No alcohol. Budget £50,000. I have nothing yet: no unit, no company. Answers: I don't know whether I have a unit, so assume what is usual. I don't know what the cafe will sell, so assume what is usual."))
      .toBe("I want to open a 20 seat cafe in Shoreditch, London. No alcohol. Budget £50,000. I have nothing yet: no unit, no company.");
    expect(cleanObjective("Open a bakery. I don't know the budget, so assume what is usual.")).toBe("Open a bakery.");
  });
  it("leaves a plain goal alone, and keeps a goal asked as a question rather than emptying it", () => {
    expect(cleanObjective("Open a bakery in York")).toBe("Open a bakery in York");
    expect(cleanObjective("How do I raise money for my cafe?")).toBe("How do I raise money for my cafe?");
  });
  // @spec QA 2026-12-14 #59 · a cut project's title keeps no stray quote
  it("drops a lone quote mark, and keeps quotes that pair", () => {
    expect(cleanObjective('Start an online shop" selling my handmade candles. I have no company yet.')).toBe("Start an online shop selling my handmade candles. I have no company yet.");
    expect(cleanObjective('Open "The Bean" cafe in York')).toBe('Open "The Bean" cafe in York');
    expect(cleanObjective('He said "hi" and "bye')).toBe('He said "hi" and bye');
    expect(cleanObjective('Start an online shop" selling "Wick & Wax" candles')).toBe('Start an online shop selling "Wick & Wax" candles');
    expect(cleanObjective('"Start an online shop" selling "Wick & Wax candles')).toBe('"Start an online shop" selling Wick & Wax candles');
    expect(cleanObjective("Open “The Bean” cafe” in York")).toBe("Open “The Bean” cafe in York");
  });
});
