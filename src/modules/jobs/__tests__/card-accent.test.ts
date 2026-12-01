// Every card picture tints a card's plain parts with a colour of its own (client 2026-12-01: "why is there a card colour only on animated,
// colour should be on every card, and the same colour on the Market"): its accent, read from the picture, never the near black at a video's,
// GIF's or photo's foot; the Market's card and Post a job's preview both draw it.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { CARD_BGS, cardAccent, cardTint } from "../ui/card-bg";

const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return (Math.max(r!, g!, b!) + Math.min(r!, g!, b!)) / 2; };
const read = (f: string) => readFileSync(path.resolve(__dirname, "..", f), "utf8");

describe("a card's colour (client 2026-12-01)", () => {
  it("every picture has an accent with colour in it, a moving picture's its own solid, a Standard figure's its ground or the ground's brighter step", () => {
    for (const b of CARD_BGS) {
      expect(b.accent, b.name).toMatch(/^#[0-9a-f]{6}$/);
      expect(light(b.accent), b.name).toBeGreaterThan(0.3); // never the dark at the foot (Picard's foot is #1f0c09)
      if (b.kind === "shader") expect(b.accent, b.name).toBe(b.solid);
    }
    expect(cardAccent(44, { solid: "#7c3aed" })).toBe("#a84438");
    expect(cardAccent(null, { solid: "#7c3aed" })).toBe("#7c3aed"); // no picture: the field's own colour
    expect(cardTint("#a84438")).toBe("color-mix(in srgb, #a84438 10%, var(--color-surface))");
  });
  it("the Market's card and Post a job's preview tint with it", () => {
    expect(read("ui/market/JobPost.tsx")).toMatch(/background: cardTint\(cardAccent\(j\.card_bg, hue\)\)/);
    expect(read("ui/post/CardPreview.tsx")).toMatch(/const tint = cardAccent\(live\.cardBg \|\| null, field\?\.hue \?\? PREVIEW_HUE\);/);
  });
});
