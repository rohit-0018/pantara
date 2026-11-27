import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CARD_BGS, cardBgOf } from "../ui/card-bg";
import { CardBgPicker } from "../ui/post/CardBgPicker";

const PUBLIC = path.join(process.cwd(), "public");
const onDisk = (url: string) => path.join(PUBLIC, url.split("?")[0]!);
const SHADERS = path.join(process.cwd(), "src/ui/fx/CardShaders.tsx");

describe("the card pictures as named, numbered and kinded (Kirill 2026-11-27)", () => {
  it("1 to 32, each once: twelve animated, six videos, six photos, eight flat designs", () => {
    // @spec §A job · the card (Kirill 2026-11-27: "the swirl, haze and beams look unclear. Look at chrome, that is clean")
    expect(CARD_BGS.map((b) => b.id)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    expect(new Set(CARD_BGS.map((b) => b.name)).size).toBe(32);
    const count = (k: string) => CARD_BGS.filter((b) => b.kind === k).length;
    expect([count("shader"), count("video"), count("photo"), count("flat")]).toEqual([12, 6, 6, 8]);
  });

  it("6, 18 and 19 are Pearl, Drape and Glass now, drawn by our own programs; Swirl, Haze and Beams are gone", () => {
    for (const [id, name] of [[6, "Pearl"], [18, "Drape"], [19, "Glass"]] as const) {
      const b = cardBgOf(id);
      expect(b?.kind === "shader" && [b.name, b.look]).toEqual([name, name]);
      expect(b?.sm).toMatch(new RegExp(`^/card-bg/${name.toLowerCase()}-sm\\.jpg\\?v=\\d+$`));
    }
    expect(CARD_BGS.some((b) => /^(Swirl|Haze|Beams)$/.test(b.name))).toBe(false);
  });
});

describe("every file a card points at is on disk", () => {
  it("each still, poster, video, photo and drawing exists and is not empty", () => {
    const files = CARD_BGS.flatMap((b) => [b.sm, ...(b.kind === "video" ? [b.src, b.poster] : b.kind === "photo" ? [b.src] : [])]);
    expect(files.length).toBe(32 + 6 * 2 + 6);
    for (const f of files) {
      expect(existsSync(onDisk(f)), f).toBe(true);
      expect(statSync(onDisk(f)).size, f).toBeGreaterThan(400);
    }
  });
});

/** The y of every point a white shape in the drawing reaches (rect, circle, polyline, and the end points and control points of a path). */
function whiteYs(svg: string): number[] {
  const ys: number[] = [];
  for (const el of svg.match(/<(rect|circle|polyline|path)\b[^>]*>/g) ?? []) {
    if (!/(fill|stroke)="#ffffff"/i.test(el)) continue;
    const a = (n: string) => Number(new RegExp(`\\s${n}="([^"]+)"`).exec(el)?.[1] ?? NaN);
    if (el.startsWith("<rect")) ys.push(a("y") + a("height"));
    else if (el.startsWith("<circle")) ys.push(a("cy") + a("r"));
    else if (el.startsWith("<polyline")) ys.push(...(/points="([^"]+)"/.exec(el)![1]!.trim().split(/\s+/).map((p) => Number(p.split(",")[1]) + a("stroke-width") / 2)));
    else {
      // a path: M/L take a pair, C three, Q two; an arc's last two numbers are where it ends
      const d = /\sd="([^"]+)"/.exec(el)![1]!;
      for (const [, cmd, args] of d.matchAll(/([MLCQAZ])([^MLCQAZ]*)/g)) {
        const n = (args!.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        if (cmd === "A") ys.push(n[6]!);
        else for (let i = 1; i < n.length; i += 2) ys.push(n[i]!);
      }
    }
  }
  return ys;
}
const luma = (hex: string) => [0.299, 0.587, 0.114].reduce((s, w, i) => s + w * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16), 0);

describe("the Standard set's drawings (public/card-bg/flat): flat, a few colours, white kept off the title", () => {
  const flats = CARD_BGS.filter((b) => b.kind === "flat");
  it.each(flats.map((b) => [b.name, b] as const))("%s is a 1000 by 800 flat drawing in its own colours, white only above the card's lower part", (_name, b) => {
    const svg = readFileSync(onDisk(b.sm), "utf8");
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1000" height="800" viewBox="0 0 1000 800">/);
    // flat: no gradient, no filter, no blur, no picture, no words, nothing that moves
    expect(svg).not.toMatch(/Gradient|<filter|<image|<text|<animate|opacity|<style|<script/i);
    // its colours: its own solid (cut-outs), its deep (or a shade darker still), white and the house ink; never more than four
    const paints = new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)].map((m) => m[1]!.toLowerCase()));
    expect(paints.size, [...paints].join(" ")).toBeLessThanOrEqual(4);
    expect(paints.has("#ffffff")).toBe(true);
    for (const c of paints) expect([b.solid, b.deep, "#ffffff", "#1b1420"].includes(c) || luma(c) < luma(b.deep), `${b.name} ${c}`).toBe(true);
    // nothing white below 500 of 800: the title, the price and the foot shade sit in the lower part
    expect(Math.max(...whiteYs(svg))).toBeLessThanOrEqual(500);
    expect(Buffer.byteLength(svg)).toBeLessThan(6000);
  });
});

describe("the glossy three are clean (Kirill 2026-11-27: \"look at chrome, that is clean\")", () => {
  it("Pearl, Drape and Glass call no noise and no grain, and the old programs are gone", () => {
    const src = readFileSync(SHADERS, "utf8");
    for (const name of ["pearl", "drape", "glass"]) {
      const prog = new RegExp(`\\n  ${name}: GLOSS \\+ \`([\\s\\S]*?)\`,`).exec(src)?.[1];
      expect(prog, name).toBeTruthy();
      expect(prog).not.toMatch(/\b(hash|noise|fbm)\(/);
      expect(prog).toContain("void main()");
    }
    expect(src).not.toMatch(/\n {2}(swirl|haze|beams): /);
    expect(/const GLOSS = `([\s\S]*?)`;/.exec(src)![1]).not.toMatch(/\b(hash|noise|fbm)\(/);
  });
});

describe("the picker (Post a job, step 5)", () => {
  it("shows Default, Standard and Premium with no Free pill (any picture is House's), the eight flat designs bare, without the foot shade", () => {
    // @spec §Posting · 5 (the merged branch made card designs House only: jobs/acts/post.ts)
    const html = renderToStaticMarkup(createElement(CardBgPicker, { value: "26" }));
    expect(html).not.toMatch(/>Free</);
    const heads = [...html.matchAll(/<p class="flex items-center gap-2 text-\[14px\] font-semibold text-ink">(?:<span[^>]*>.*?<\/span>)?([A-Za-z]+)<\/p>/g)].map((m) => m[1]);
    expect(html.indexOf(">Default<")).toBeGreaterThan(-1);
    expect(heads).toEqual(["Standard", "Premium"]);
    expect(html.indexOf(">Default<")).toBeLessThan(html.indexOf(">Standard<"));
    for (const b of CARD_BGS.filter((x) => x.kind === "flat")) {
      const at = html.indexOf(`value="${b.id}"`);
      const swatch = html.slice(at, html.indexOf("</label>", at));
      expect(swatch, b.name).toContain(`>${b.name}<`);
      expect(swatch).toContain(`background-image:url(${b.sm})`);
      expect(swatch).not.toContain("linear-gradient");
    }
    expect((html.match(/<input [^>]*>/g) ?? []).filter((i) => i.includes('checked=""')).map((i) => /value="(\d*)"/.exec(i)?.[1])).toEqual(["26"]);
  });
});
