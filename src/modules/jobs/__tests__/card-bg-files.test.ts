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
  it("1 to 32, each once: twelve animated, six videos, six photos, eight gradients", () => {
    // @spec §A job · the card (Kirill 2026-11-27: "the swirl, haze and beams look unclear. Look at chrome, that is clean")
    expect(CARD_BGS.map((b) => b.id)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    expect(new Set(CARD_BGS.map((b) => b.name)).size).toBe(32);
    const count = (k: string) => CARD_BGS.filter((b) => b.kind === k).length;
    expect([count("shader"), count("video"), count("photo"), count("gradient")]).toEqual([12, 6, 6, 8]);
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
  it("each still, poster, video and photo exists and is not empty; a gradient has no file", () => {
    expect(CARD_BGS.filter((b) => b.kind === "gradient").map((b) => b.sm)).toEqual(Array(8).fill(""));
    const files = CARD_BGS.flatMap((b) => (b.kind === "gradient" ? [] : [b.sm, ...(b.kind === "video" ? [b.src, b.poster] : b.kind === "photo" ? [b.src] : [])]));
    expect(files.length).toBe(24 + 6 * 2 + 6);
    for (const f of files) {
      expect(existsSync(onDisk(f)), f).toBe(true);
      expect(statSync(onDisk(f)).size, f).toBeGreaterThan(400);
    }
  });
});

describe("the glossy ones are clean (Kirill 2026-11-27: \"look at chrome, that is clean\")", () => {
  it("Pearl and Drape run on Chrome's liquid metal; Glass calls no noise and no grain; the old programs are gone", () => {
    // user 2026-11-27: "pearl and drape are too blurry, do something that is like chrome, he likes chrome"
    expect(CARD_BGS.filter((b) => b.kind === "shader" && ["Pearl", "Drape"].includes(b.name)).map((b) => b.kind === "shader" && b.look)).toEqual(["Pearl", "Drape"]);
    const motion = readFileSync(path.join(process.cwd(), "src/modules/jobs/ui/card-bg/CardMotion.tsx"), "utf8");
    for (const look of ["Pearl", "Drape"]) expect(motion, look).toMatch(new RegExp(`\\n  ${look}: \\(t, dpr\\) => <LiquidChrome `));
    const src = readFileSync(SHADERS, "utf8");
    expect(src).not.toMatch(/\n {2}(pearl|drape): /);
    for (const name of ["glass"]) {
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
  it("shows Default, Standard and Premium with no Free pill (any picture is House's), the eight gradients bare, without the foot shade", () => {
    // @spec §Posting · 5 (the merged branch made card designs House only: jobs/acts/post.ts)
    const html = renderToStaticMarkup(createElement(CardBgPicker, { value: "26" }));
    expect(html).not.toMatch(/>Free</);
    const heads = [...html.matchAll(/<p class="flex items-center gap-2 text-\[14px\] font-semibold text-ink">(?:<span[^>]*>.*?<\/span>)?([A-Za-z]+)<\/p>/g)].map((m) => m[1]);
    expect(html.indexOf(">Default<")).toBeGreaterThan(-1);
    expect(heads).toEqual(["Standard", "Premium"]);
    expect(html.indexOf(">Default<")).toBeLessThan(html.indexOf(">Standard<"));
    for (const b of CARD_BGS.filter((x) => x.kind === "gradient")) {
      const at = html.indexOf(`value="${b.id}"`);
      const swatch = html.slice(at, html.indexOf("</label>", at));
      expect(swatch, b.name).toContain(`>${b.name}<`);
      expect(swatch).toContain(`background-image:${b.kind === "gradient" && b.paint}`);
      expect(swatch).not.toContain("transparent 50%"); // no foot shade on a swatch
    }
    expect((html.match(/<input [^>]*>/g) ?? []).filter((i) => i.includes('checked=""')).map((i) => /value="(\d*)"/.exec(i)?.[1])).toEqual(["26"]);
  });
});
