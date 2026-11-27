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

describe("the pictures in three tiers (user 2026-11-27: \"standard, default, premium\"; Kirill 2026-11-27: \"make them a flat colour with image on them\")", () => {
  it("Standard is eight flat designs, 25 to 32, each one flat colour under its own drawing; Premium is the animated, video and photo sets", () => {
    // @spec §A job · the card (Kirill 2026-11-27: "for the brick designs, the bland ones look bad")
    expect(CARD_BG_TIERS.map((t) => t.tier)).toEqual(["Standard", "Premium"]);
    expect(CARD_BG_TIERS[0].groups.map((g) => g.kind)).toEqual(["flat"]);
    expect(CARD_BG_TIERS[1].groups.map((g) => g.kind)).toEqual(["shader", "video", "photo"]);
    const flats = CARD_BGS.filter((b) => b.kind === "flat");
    expect(flats.map((b) => [b.id, b.name])).toEqual([[25, "Parcel"], [26, "Gear"], [27, "Lightbulb"], [28, "Chat"], [29, "Leaf"], [30, "Shield"], [31, "Chart"], [32, "Tower"]]);
    expect(new Set(flats.map((b) => b.solid)).size).toBe(8); // eight colours, one each
    const hue = { solid: "#5f7392", deep: "#3a475a" };
    for (const b of flats) {
      const ground = cardGround(b.id, hue);
      expect(ground.backgroundColor).toBe(b.solid); // the flat colour paints at once, before the drawing arrives
      expect(String(ground.backgroundImage)).toMatch(new RegExp(`^linear-gradient\\(180deg, transparent 50%, rgba\\(13, 8, 23, 0\\.7\\) 100%\\), url\\(/card-bg/flat/${b.name.toLowerCase()}\\.svg\\?v=\\d+\\)$`));
      expect(ground.backgroundSize).toBe("100% 100%, auto 100%"); // the drawing fits the card's height ...
      expect(ground.backgroundPosition).toBe("0 0, right top"); // ... from the top right, so a wider card shows more colour at the left
      expect(ground.backgroundRepeat).toBe("no-repeat");
      expect(String(ground.backgroundImage)).not.toContain(hue.solid); // its own colour, not the field's
      expect(cardThumb(b.id, hue)).toEqual(ground); // the thumbnails and the settled mini cards carry a title, so the shade too
      const bare = cardThumb(b.id, hue, null, { foot: false }); // the picker's swatch: no title, no shade
      expect(bare.backgroundImage).toBe(`url(${b.sm})`);
      expect(bare.backgroundColor).toBe(b.solid);
    }
    expect(Math.max(...CARD_BGS.map((b) => b.id))).toBeLessThanOrEqual(40); // jobs.card_bg holds 1 to 40 (0096)
  });
});
