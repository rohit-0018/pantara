import { describe, it, expect } from "vitest";
import { publicCode } from "@/core/ids";
import { defaultDesignOf, DEFAULT_DESIGNS, cardGround, cardThumb, CARD_BGS, CARD_BG_TIERS } from "../ui/card-bg";

describe("the default's six designs (three more 2026-11-27)", () => {
  it("follow the job's code: jobs posted one after another cycle through all of them, and a code always gives the same one", () => {
    // @spec §A job · the card (hamilton/uiexperiment, 2026-11-17: three plain defaults for the free plan)
    for (const start of [1n, 30n, 1023n, 32_767n]) {
      const run = [0n, 1n, 2n, 3n, 4n, 5n].map((i) => defaultDesignOf(publicCode("J", "DS", start + i)));
      expect(new Set(run).size, `from ${start}`).toBe(6);
    }
    const code = publicCode("J", "FE", 4242n);
    expect(defaultDesignOf(code)).toBe(defaultDesignOf(code.toLowerCase()));
    expect(defaultDesignOf(code)).toBe(Number(4242n % 6n));
  });

  it("is the first design with no code (Post a job's preview, the picker) or anything that is not a code", () => {
    for (const c of [undefined, null, "", "J-DS", "J-DS0OOI1", "not a code"]) expect(defaultDesignOf(c), String(c)).toBe(0);
  });

  it("draws a card with no picture in its field's colour in that design, and a template in its own whatever the code", () => {
    const hue = { solid: "#ff9159", deep: "#a3522b" };
    const grounds = [0n, 1n, 2n, 3n, 4n, 5n].map((i) => String(cardGround(null, hue, publicCode("J", "DS", 9n + i)).backgroundImage));
    expect(new Set(grounds).size).toBe(6);
    for (const g of grounds) expect(g).toContain(hue.solid);
    expect(DEFAULT_DESIGNS.map((d) => d.name)).toEqual(["Glow", "Fade", "Spot", "Halo", "Sweep", "Pool"]);
    const silk = String(cardGround(2, hue, publicCode("J", "DS", 10n)).backgroundImage);
    expect(silk).not.toContain(hue.solid);
    expect(silk).toBe(String(cardGround(2, hue, publicCode("J", "DS", 11n)).backgroundImage));
  });
});

describe("the pictures in three tiers (user 2026-11-27: \"standard, default, premium\", \"awesome gradients for free ones\")", () => {
  it("Standard is eight free gradients a poster can pick, each its own paint with no file; Premium is the moving, video and photo sets", () => {
    expect(CARD_BG_TIERS.map((t) => t.tier)).toEqual(["Standard", "Premium"]);
    expect(CARD_BG_TIERS[1].groups.map((g) => g.kind)).toEqual(["shader", "video", "photo"]);
    const free = CARD_BGS.filter((b) => b.kind === "gradient");
    expect(free.map((b) => b.id)).toEqual([25, 26, 27, 28, 29, 30, 31, 32]);
    expect(new Set(free.map((b) => (b.kind === "gradient" ? b.paint : ""))).size).toBe(8);
    const hue = { solid: "#ff9159", deep: "#a3522b" };
    for (const b of free) {
      const paint = b.kind === "gradient" ? b.paint : "";
      expect(String(cardGround(b.id, hue).backgroundImage)).toBe(paint); // the ground is the picture: nothing loads over it
      expect(String(cardThumb(b.id, hue).backgroundImage)).toBe(paint);
      expect(paint).not.toContain(hue.solid); // its own colours, not the field's
    }
    expect(Math.max(...CARD_BGS.map((b) => b.id))).toBeLessThanOrEqual(40); // jobs.card_bg holds 1 to 40 (0094)
  });
});
