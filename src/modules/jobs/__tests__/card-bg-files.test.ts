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
  it("1 to 60, each once: twelve animated, twelve videos, twelve photos, twelve flat colours with a figure each, twelve GIFs", () => {
    // @spec §A job · the card (Kirill 2026-11-27: "the swirl, haze and beams look unclear. Look at chrome, that is clean"; "add mean and funny ones"; client 2026-11-30: "each group two rows of six")
    // every number the form takes, listed in the picker's order (57 to 60, the Standard animals of 2026-12-08, sit after Tiger); jobs.card_bg takes 1 to 56 (0123) until a migration raises it
    expect(CARD_BGS.map((b) => b.id).sort((a, b) => a - b)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
    expect(new Set(CARD_BGS.map((b) => b.name)).size).toBe(60);
    const count = (k: string) => CARD_BGS.filter((b) => b.kind === k).length;
    expect([count("shader"), count("video"), count("photo"), count("figure"), count("gif")]).toEqual([12, 12, 12, 12, 12]);
  });

  it("6, 18 and 19 are Mosaic, Ferrofluid and Light pillar now, React Bits' own; Pearl, Drape and Glass, and Swirl, Haze and Beams before them, are gone", () => {
    // user 2026-11-28: "in premium replace drape pearl and glass with something better, it needs to be super good, use reactbits if wanted"
    for (const [id, name, look, file] of [[6, "Mosaic", "HoloMosaic", "mosaic"], [18, "Ferrofluid", "Ferrofluid", "ferrofluid"], [19, "Light pillar", "LightPillar", "light-pillar"]] as const) {
      const b = cardBgOf(id);
      expect(b?.kind === "shader" && [b.name, b.look]).toEqual([name, look]);
      expect(b?.sm).toMatch(new RegExp(`^/card-bg/${file}-sm\\.jpg\\?v=\\d+$`));
    }
    expect(CARD_BGS.some((b) => /^(Swirl|Haze|Beams|Pearl|Drape|Glass)$/.test(b.name))).toBe(false);
  });
});

describe("every file a card points at is on disk", () => {
  it("each still, poster, video, photo and figure exists and is not empty; a figure has no still; a GIF is GIPHY's, not a file here", () => {
    expect(CARD_BGS.filter((b) => b.kind === "figure").map((b) => b.sm)).toEqual(Array(12).fill(""));
    const files = CARD_BGS.flatMap((b) => (b.kind === "figure" ? [b.art] : b.kind === "gif" ? [] : [b.sm, ...(b.kind === "video" ? [b.src, b.poster] : b.kind === "photo" ? [b.src] : [])]));
    expect(files.length).toBe(36 + 12 * 2 + 12 + 12); // the stills, each video's file and poster, each photo, each figure
    for (const f of files) {
      expect(existsSync(onDisk(f)), f).toBe(true);
      expect(statSync(onDisk(f)).size, f).toBeGreaterThan(400);
    }
  });
});

describe("the three from React Bits (user 2026-11-28: \"it needs to be super good, use reactbits\")", () => {
  it("are vendored as upstream ships them, with the house's header, and drawn on a card with no intro, nothing following the pointer and no click effect", () => {
    const motion = readFileSync(path.join(process.cwd(), "src/modules/jobs/ui/card-bg/CardMotion.tsx"), "utf8");
    for (const look of ["HoloMosaic", "Ferrofluid", "LightPillar"]) {
      const file = path.join(process.cwd(), `src/ui/reactbits/${look}.tsx`);
      expect(readFileSync(file, "utf8").startsWith(`// @ts-nocheck: vendored from React Bits (${look}, reactbits.dev`), look).toBe(true);
      const line = new RegExp(`\\n  ${look}: \\(t(, dpr)?\\) => <${look} ([^\\n]*)/>,`).exec(motion)?.[2];
      expect(line, look).toBeTruthy();
      expect(line).toContain("intro={false}");
      expect(line).toMatch(/(mouseInteraction|interactive)=\{false\}/);
      if (look !== "HoloMosaic") expect(line).toContain("clickPulse={false}");
      else expect(line).toContain("flipOnClick={false}");
    }
    // the old three are gone, Glass's program and the gloss it alone used with them
    expect(motion).not.toMatch(/\n {2}(Pearl|Drape|Glass): /);
    const src = readFileSync(SHADERS, "utf8");
    expect(src).not.toMatch(/\n {2}(glass|pearl|drape|swirl|haze|beams): /);
    expect(src).not.toContain("const GLOSS");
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
    for (const b of CARD_BGS.filter((x) => x.kind === "figure")) {
      const at = html.indexOf(`value="${b.id}"`);
      const swatch = html.slice(at, html.indexOf("</label>", at));
      expect(swatch, b.name).toContain(`>${b.name}<`);
      expect(swatch).toContain(`background-image:url(${b.kind === "figure" && b.art})`); // its figure, standing on its flat colour
      expect(swatch).toContain(`background-color:${b.kind === "figure" && b.ground}`);
      expect(swatch).not.toContain("gradient"); // flat, no shade
    }
    expect((html.match(/<input [^>]*>/g) ?? []).filter((i) => i.includes('checked=""')).map((i) => /value="(\d*)"/.exec(i)?.[1])).toEqual(["26"]);
  });

  it("marks every Premium picture with House's crown in its top right corner, the word left out, and no Standard one; no GIPHY line under the GIFs", () => {
    // @spec §Posting · 5 (Kirill 2026-11-27: "premium in top right every card"; user 2026-11-28: "just the crown, remove the word premium")
    const html = renderToStaticMarkup(createElement(CardBgPicker, { value: "" }));
    const swatchOf = (id: number | string) => { const at = html.indexOf(`value="${id}"`); return html.slice(at, html.indexOf("</label>", at)); };
    for (const b of CARD_BGS) {
      const premium = b.kind !== "figure";
      const badge = /<span class="house-badge absolute top-1\.5 right-1\.5[^"]*">(.*?)<\/span>/.exec(swatchOf(b.id));
      expect(!!badge, b.name).toBe(premium);
      if (badge) expect(badge[1]).toMatch(/^<svg[\s\S]*<\/svg>$/); // the crown alone, no word
      expect(swatchOf(b.id).includes('<span class="sr-only">, Premium</span>'), b.name).toBe(premium); // a screen reader still hears it
    }
    expect(swatchOf("")).not.toContain("house-badge");
    expect(html).toContain(">GIFs<");
    expect(html).not.toContain(">Funny<");
    expect(html).not.toMatch(/Powered by GIPHY/); // the user 2026-12-01: "it shouldn't say powered by GIPHY, remove it"
  });
});
