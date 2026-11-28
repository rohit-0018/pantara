// Alerts only on real moves (GEO spec §16.5, §28, §42).
import { describe, it, expect } from "vitest";
import { alertsOf, type Snap } from "../ai-alerts";

const f = (value: number, den = 10) => ({ value, num: Math.round(value * den), den, type: "measured" });
const names = { "brand:g": "Grind" };

describe("alerts", () => {
  it("speaks of a move past the minimum and the volatility, with enough answers; a rival surging is a warning", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §16.5, §28
    const before: Snap = { visibility: f(0.6), own_citation: f(0.4), "brand:g": f(0.2) };
    const after: Snap = { visibility: f(0.3), own_citation: f(0.1), "brand:g": f(0.6) };
    const a = alertsOf(before, after, { volatility: 0.1, completion: 1, names });
    expect(a.map((x) => [x.key, x.severity])).toEqual([["visibility", "warning"], ["own_citation", "warning"], ["brand:g", "warning"]]);
    expect(a[0]!.says).toBe("Named in 30% of answers, down from 60%.");
  });

  it("stays quiet within the volatility, on a small sample, and when many asks failed (an outage)", () => {
    const before: Snap = { visibility: f(0.6) }, after: Snap = { visibility: f(0.4) };
    expect(alertsOf(before, after, { volatility: 0.3, completion: 1, names })).toEqual([]); // ±30 normal: 20 points is noise
    expect(alertsOf({ visibility: f(0.6, 4) }, { visibility: f(0.2, 4) }, { volatility: null, completion: 1, names })).toEqual([]); // 4 answers
    expect(alertsOf(before, { visibility: f(0.1) }, { volatility: null, completion: 0.5, names })).toEqual([]); // half the asks failed
  });
});
