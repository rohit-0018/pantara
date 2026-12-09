import { describe, it, expect } from "vitest";
import { publicCode } from "@/core/ids";
import { defaultDesignOf, DEFAULT_DESIGNS, cardGround, cardThumb, CARD_BGS, CARD_BG_TIERS } from "../ui/card-bg";
import { readFileSync } from "node:fs";
import path from "node:path";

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
  it("Standard is twelve flat Pantara colours, 25 to 32 and 57 to 60, an animal drawn in Pantara's shape standing on each; Premium is the animated, GIF, video and photo sets", () => {
    // @spec §A job · the card (Kirill 2026-11-27: "for the brick designs, the bland ones look bad"; user 2026-12-01: "make these flat colors, not
    // gradients, try to use pantara colors"; "the animals should be pretty much something like pantara ... unique photos specific to pantara")
    expect(CARD_BG_TIERS.map((t) => t.tier)).toEqual(["Standard", "Premium"]);
    expect(CARD_BG_TIERS[0].groups.map((g) => g.kind)).toEqual(["figure"]);
    expect(CARD_BG_TIERS[1].groups.map((g) => [g.kind, g.label])).toEqual([["shader", "Animated"], ["gif", "GIFs"], ["video", "Video"], ["photo", "Photo"]]);
    const figs = CARD_BGS.filter((b) => b.kind === "figure");
    expect(figs.map((b) => [b.id, b.name])).toEqual([[25, "Elephant"], [26, "Flamingo"], [27, "Whale"], [28, "Bee"], [29, "Butterfly"], [30, "Turtle"], [31, "Dragon"], [32, "Tiger"],
      [57, "Owl"], [58, "Crab"], [59, "Ladybird"], [60, "Snail"]]); // 2026-12-08: four more with the mark as the body, after Tiger, so two rows of six
    const hue = { solid: "#5f7392", deep: "#3a475a" };
    const grounds = new Set<string>();
    for (const b of figs) {
      if (b.kind !== "figure") continue;
      // one flat colour of Pantara's own, the card fading into that same colour, and our own drawing of the animal standing on it
      expect(PANTARA, b.name).toContain(b.ground);
      expect([b.solid, b.deep]).toEqual([b.ground, b.ground]);
      expect(b.art).toBe(`/card-bg/art/${b.name.toLowerCase()}.svg`);
      expect(contrast(b.ground, "#ffffff"), b.name).toBeGreaterThanOrEqual(3); // the card's white title reads on it with no shade at its foot
      grounds.add(b.ground);
      const ground = cardGround(b.id, hue);
      // the figure a little above the middle on its flat colour: no gradient, no shade
      expect(ground).toEqual({ backgroundColor: b.ground, backgroundImage: `url(${b.art})`, backgroundSize: "auto 46%", backgroundPosition: "50% 40%", backgroundRepeat: "no-repeat" });
      expect(cardThumb(b.id, hue)).toEqual(ground); // the thumbnails and the settled mini cards
      // the picker's swatch: no title, the figure larger and in the middle
      expect(cardThumb(b.id, hue, null, { foot: false })).toMatchObject({ backgroundColor: b.ground, backgroundImage: `url(${b.art})`, backgroundSize: "auto 62%", backgroundPosition: "50% 50%" });
      // the drawing is flat too: rounded rectangles and one flat shadow, no gradient and no picture inside it
      const svg = readFileSync(path.resolve(__dirname, "../../../../public", b.art.slice(1)), "utf8");
      expect(svg, b.name).not.toMatch(/Gradient|<image|filter=/);
      expect(svg.match(/<rect /g)?.length ?? 0, b.name).toBeGreaterThan(8);
    }
    expect(grounds.size).toBe(12); // twelve different colours
    expect(Math.max(...CARD_BGS.map((b) => b.id))).toBeLessThanOrEqual(60); // the form takes 1 to 60; jobs.card_bg holds 1 to 56 (0123) until a migration raises it (pending the user's OK)
  });

  it("the GIFs, 33 to 44, are popular ones shown from GIPHY, never copied here: its video of each, over its still, on the colour at its foot", () => {
    // @spec §A job · the card (Kirill 2026-11-27: "add mean and funny ones, animated trolls gifs"; user 2026-11-28: "actual popular gifs ... funny and also mean"; client 2026-11-30: "each group two rows of six")
    const gifs = CARD_BGS.filter((b) => b.kind === "gif");
    expect(gifs.map((b) => [b.id, b.name])).toEqual([[33, "Laughing Leo"], [34, "Kermit's tea"], [35, "Elmo on fire"], [36, "Michael Scott"], [37, "This is fine"], [38, "Idiot sandwich"], [39, "Crying Jordan"], [40, "Rickroll"], [41, "Blinking guy"], [42, "Mocking SpongeBob"], [43, "Side eye Chloe"], [44, "Picard facepalm"]]);
    for (const b of gifs) {
      if (b.kind !== "gif") continue;
      const m = /^https:\/\/media\.giphy\.com\/media\/([A-Za-z0-9]+)\/giphy\.mp4$/.exec(b.src);
      expect(m, b.name).toBeTruthy();
      expect([b.poster, b.sm]).toEqual([`https://media.giphy.com/media/${m![1]}/480w_s.jpg`, `https://media.giphy.com/media/${m![1]}/480w_s.jpg`]);
      expect(cardThumb(b.id, { solid: "#000000", deep: "#000000" })).toMatchObject({ backgroundImage: expect.stringMatching(new RegExp(`^url\\(${b.sm.replace(/[./]/g, "\\$&")}\\), `)), backgroundSize: "cover" });
    }
    expect(new Set(gifs.map((b) => b.kind === "gif" && b.src)).size).toBe(12);
  });
});

// Pantara's own colours a Standard ground may take (globals.css: persimmon, ink violet, House's violet, the confirm green's and the teal's
// deep steps, gold, rose and slate; since 2026-12-08 the legal field's navy, the protocol blue, the growth field's deep olive and the
// research magenta)
const PANTARA = ["#ff4d2e", "#160c27", "#5b40a8", "#0a6e40", "#09625e", "#b08514", "#e02b54", "#5f7392", "#27408b", "#2f6fed", "#4a760f", "#cc2ba8"];
const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
