// The empty Studio's box (client calls 2026-11-21 01:07:21 and 2026-11-24 01:01:31): the suggestions follow the words, the ring reads the meter.
import { describe, it, expect } from "vitest";
import { rankOpenings } from "../openings-rank";
import { meterOf, ringWords } from "../context";

const pool = [{ label: "Open a cafe in Shoreditch" }, { label: "Launch a meme coin" }, { label: "Start a bakery and a cafe" }, { label: "Plan a wedding" }];

describe("suggestions follow what is typed", () => {
  it("keeps the order with nothing typed", () => { expect(rankOpenings(pool, "  ")).toBe(pool); });
  it("puts the matches first, the rest in their order", () => {
    expect(rankOpenings(pool, "caf").map((o) => o.label)).toEqual(["Open a cafe in Shoreditch", "Start a bakery and a cafe", "Launch a meme coin", "Plan a wedding"]);
    expect(rankOpenings(pool, "bakery cafe")[0]!.label).toBe("Start a bakery and a cafe");
  });
});

describe("the context ring", () => {
  it("reads the share of the window, at least 1% once anything is used", () => {
    expect(ringWords(meterOf(0, "x", 0)).percent).toBe(0);
    expect(ringWords(meterOf(40, "x", 0)).percent).toBe(1);
    expect(ringWords(meterOf(256_000, "gpt-x", 0)).percent).toBe(50); // 64k of a 128k window
    expect(ringWords(meterOf(1e9, "x", 0)).percent).toBe(100);
  });
  it("says that older turns are summarised and project facts kept", () => { expect(ringWords(meterOf(4000, "x", 3)).line).toMatch(/older turns are summarised.*project facts are kept/); });
});
