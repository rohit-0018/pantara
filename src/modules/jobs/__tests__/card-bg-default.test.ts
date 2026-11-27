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

describe("the pictures in three tiers (user 2026-11-27: \"standard, default, premium\"; later: \"leave it as just a gradient, maybe like 3 color gradient\")", () => {
  it("Standard is eight gradients of three colours each, 25 to 32; Premium is the animated, video and photo sets", () => {
    // @spec §A job · the card (Kirill 2026-11-27: "for the brick designs, the bland ones look bad")
    expect(CARD_BG_TIERS.map((t) => t.tier)).toEqual(["Standard", "Premium"]);
    expect(CARD_BG_TIERS[0].groups.map((g) => g.kind)).toEqual(["gradient"]);
    expect(CARD_BG_TIERS[1].groups.map((g) => g.kind)).toEqual(["shader", "video", "photo"]);
    const grads = CARD_BGS.filter((b) => b.kind === "gradient");
    expect(grads.map((b) => [b.id, b.name])).toEqual([[25, "Sunset"], [26, "Lagoon"], [27, "Citrus"], [28, "Nebula"], [29, "Meadow"], [30, "Ember"], [31, "Berry"], [32, "Arctic"]]);
    const hue = { solid: "#5f7392", deep: "#3a475a" };
    const paints = new Set<string>();
    for (const b of grads) {
      if (b.kind !== "gradient") continue;
      // three colours, corner to corner, nothing else: no glow, no picture
      const m = /^linear-gradient\(135deg, (#[0-9a-f]{6}) 0%, (#[0-9a-f]{6}) 50%, (#[0-9a-f]{6}) 100%\)$/.exec(b.paint);
      expect(m, b.name).toBeTruthy();
      expect(new Set(m!.slice(1)).size).toBe(3);
      expect([b.solid, b.deep]).toEqual([m![2], m![3]]); // what the card fades into: its middle and last colours
      paints.add(b.paint);
      const ground = cardGround(b.id, hue);
      expect(ground.backgroundImage).toBe(`linear-gradient(180deg, transparent 50%, rgba(13, 8, 23, 0.7) 100%), ${b.paint}`); // the title's shade over it
      expect(String(ground.backgroundImage)).not.toContain(hue.solid); // its own colours, not the field's
      expect(cardThumb(b.id, hue)).toEqual(ground); // the thumbnails and the settled mini cards carry a title, so the shade too
      expect(cardThumb(b.id, hue, null, { foot: false })).toEqual({ backgroundImage: b.paint }); // the picker's swatch: no title, no shade
    }
    expect(paints.size).toBe(8); // eight different gradients
    expect(Math.max(...CARD_BGS.map((b) => b.id))).toBeLessThanOrEqual(40); // jobs.card_bg holds 1 to 40 (0096)
  });
});
