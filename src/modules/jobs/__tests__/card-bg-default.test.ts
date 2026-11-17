import { describe, it, expect } from "vitest";
import { publicCode } from "@/core/ids";
import { defaultDesignOf, DEFAULT_DESIGNS, cardGround } from "../ui/card-bg";

describe("the default's three designs", () => {
  it("follow the job's code: jobs posted one after another cycle through all three, and a code always gives the same one", () => {
    // @spec §A job · the card (hamilton/uiexperiment, 2026-11-17: three plain defaults for the free plan)
    for (const start of [1n, 30n, 1023n, 32_767n]) {
      const run = [0n, 1n, 2n].map((i) => defaultDesignOf(publicCode("J", "DS", start + i)));
      expect(new Set(run).size, `from ${start}`).toBe(3);
    }
    const code = publicCode("J", "FE", 4242n);
    expect(defaultDesignOf(code)).toBe(defaultDesignOf(code.toLowerCase()));
    expect(defaultDesignOf(code)).toBe(Number(4242n % 3n));
  });

  it("is the first design with no code (Post a job's preview, the picker) or anything that is not a code", () => {
    for (const c of [undefined, null, "", "J-DS", "J-DS0OOI1", "not a code"]) expect(defaultDesignOf(c), String(c)).toBe(0);
  });

  it("draws a card with no picture in its field's colour in that design, and a template in its own whatever the code", () => {
    const hue = { solid: "#ff9159", deep: "#a3522b" };
    const grounds = [0n, 1n, 2n].map((i) => String(cardGround(null, hue, publicCode("J", "DS", 9n + i)).backgroundImage));
    expect(new Set(grounds).size).toBe(3);
    for (const g of grounds) expect(g).toContain(hue.solid);
    expect(DEFAULT_DESIGNS.map((d) => d.name)).toEqual(["Glow", "Fade", "Spot"]);
    const silk = String(cardGround(2, hue, publicCode("J", "DS", 10n)).backgroundImage);
    expect(silk).not.toContain(hue.solid);
    expect(silk).toBe(String(cardGround(2, hue, publicCode("J", "DS", 11n)).backgroundImage));
  });
});
