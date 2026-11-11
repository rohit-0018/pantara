import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { themed, themedHue } from "../themed";
import { themeOf } from "../theme";

const css = readFileSync(path.resolve(__dirname, "../../app/globals.css"), "utf8");
const pairs = [...css.matchAll(/--color-([a-z0-9-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/g)].map(([, name, light, dark]) => ({ name: name!, light: light!, dark: dark! }));
const byName = new Map(pairs.map((p) => [p.name, p]));

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi! + 0.05) / (lo! + 0.05); };

describe("the theme", () => {
  it("is light unless the cookie says dark or system", () => {
    expect(themeOf("dark")).toBe("dark");
    expect(themeOf("system")).toBe("system");
    expect(themeOf("light")).toBe("light");
    expect(themeOf(undefined)).toBe("light");
    expect(themeOf("<script>")).toBe("light");
  });

  it("maps every stored room and deep to a token with that same light value, so light mode is unchanged", () => {
    const rooms = pairs.filter((p) => /-(room|deep)$/.test(p.name));
    expect(rooms.length).toBeGreaterThan(30);
    for (const p of rooms) {
      const token = /^var\(--color-([a-z0-9-]+)\)$/.exec(themed(p.light))?.[1];
      expect(token, p.name).toBeDefined();
      expect(byName.get(token!)?.light, p.name).toBe(p.light);
    }
    expect(themed("#ff4d2e")).toBe("#ff4d2e"); // a solid stays itself
    expect(themedHue({ solid: "#2f6fed", room: "#E4ECFD", deep: "#1a3f8f" })).toEqual({ solid: "#2f6fed", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" });
  });

  it("keeps every dark ink readable: a deep on its own room and on a card, and the quiet ink on every ground", () => {
    for (const p of pairs.filter((x) => x.name.endsWith("-deep") && byName.has(x.name.replace(/-deep$/, "-room")))) {
      expect(contrast(p.dark, byName.get(p.name.replace(/-deep$/, "-room"))!.dark), p.name).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.dark, byName.get("surface")!.dark), p.name).toBeGreaterThanOrEqual(4.5);
    }
    for (const ground of ["paper", "surface", "sunk", "brand-soft"]) {
      expect(contrast(byName.get("ink-3")!.dark, byName.get(ground)!.dark), ground).toBeGreaterThanOrEqual(4.5);
      expect(contrast(byName.get("brand-ink")!.dark, byName.get(ground)!.dark), ground).toBeGreaterThanOrEqual(4.5);
    }
  });
});
