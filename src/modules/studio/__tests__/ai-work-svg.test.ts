// Pantara AI's drawings are rebuilt from an allowlist before they are stored (client call 2026-11-07, P12): no payload survives.
import { describe, it, expect } from "vitest";
import { roomForWords, sanitiseSvg, svgDataUrl } from "@/core/engine/svg";
import { splitWork, workSystem, moreDirections, brief } from "@/core/engine/work";
import { isVisual, aiRowOf } from "../ai-work";
import { barLogo, markOf, onPage, smallSizeCheck } from "../svg-edit";

const MARK = `<svg viewBox="0 0 100 100" width="100" height="100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f60"/><stop offset="1" stop-color="#222"/></linearGradient></defs><circle cx="50" cy="50" r="40" fill="url(#g)"/><text x="50" y="55" text-anchor="middle" font-size="12">Bean &amp; Co</text></svg>`;

describe("sanitiseSvg", () => {
  it("keeps a plain mark: shapes, gradients, text and a link to its own gradient", () => {
    const out = sanitiseSvg(MARK)!;
    expect(out).toContain(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"`);
    expect(out).toContain(`fill="url(#g)"`);
    expect(out).toContain("Bean &amp; Co");
    expect(sanitiseSvg(out)).toBe(out); // stable: a stored drawing sanitises to itself
  });

  it.each([
    ["script element", `<svg><script>alert(1)</script><rect width="1" height="1"/></svg>`],
    ["onload attribute", `<svg onload="alert(1)"><rect width="1" height="1"/></svg>`],
    ["onclick on a shape", `<svg><rect onclick="alert(1)" width="1" height="1"/></svg>`],
    ["foreignObject html", `<svg><foreignObject><div xmlns="http://www.w3.org/1999/xhtml"><img src="x" onerror="alert(1)"/></div></foreignObject></svg>`],
    ["javascript href", `<svg><a href="javascript:alert(1)"><rect width="1" height="1"/></a></svg>`],
    ["external use", `<svg><use href="https://evil.example/x.svg#a"/></svg>`],
    ["xlink external", `<svg><use xlink:href="data:image/svg+xml;base64,PHN2Zz4="/></svg>`],
    ["external url() fill", `<svg><rect fill="url(https://evil.example/t.png)" width="1" height="1"/></svg>`],
    ["style element", `<svg><style>@import url(https://evil.example/a.css)</style></svg>`],
    ["style attribute", `<svg><rect style="fill:url(https://evil.example/a)" width="1" height="1"/></svg>`],
    ["image element", `<svg><image href="https://evil.example/a.png"/></svg>`],
    ["animate set", `<svg><rect width="1" height="1"><set attributeName="onclick" to="alert(1)"/></rect></svg>`],
    ["entity spelling a scheme", `<svg><use href="&#106;avascript:alert(1)"/></svg>`],
  ])("strips %s", (_, payload) => {
    const out = sanitiseSvg(payload) ?? "";
    expect(out).not.toMatch(/script|onload|onclick|onerror|foreignObject|javascript|evil\.example|data:|<style|<image|<set|<a\b|style=/i);
  });

  it("drops a whole drawing it cannot read, rather than guessing", () => {
    expect(sanitiseSvg(`<!DOCTYPE svg [<!ENTITY x "y">]><svg>&x;</svg>`)).toBeNull();
    expect(sanitiseSvg(`<svg><rect width="1"></svg>`)).toBeNull(); // unclosed
    expect(sanitiseSvg(`<div><svg/></div>`)).toBeNull(); // root is not svg
    expect(sanitiseSvg(`<svg/><svg/>`)).toBeNull(); // two roots
    expect(sanitiseSvg(`<svg><![CDATA[<script>alert(1)</script>]]></svg>`)).toBeNull();
    expect(sanitiseSvg(`<svg>${"<g>".repeat(20000)}</svg>`)).toBeNull(); // over the size ceiling
    expect(sanitiseSvg("")).toBeNull();
  });

  it("is shown as a data URL, never as markup", () => {
    expect(svgDataUrl("<svg/>")).toBe(`data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}`);
  });
});

describe("splitWork", () => {
  it("takes the title from the first heading and the drawing out of its fence", () => {
    const out = splitWork(`# Bean & Co mark\n\nA warm round mark.\n\n\`\`\`svg\n${MARK}\n\`\`\`\n\nUse it on cups.`, "Logo", true);
    expect(out.title).toBe("Bean & Co mark");
    expect(out.body).toBe("A warm round mark.\n\n\n\nUse it on cups.");
    expect(out.svg).toContain("<circle");
  });
  it("says so when the drawing could not be kept", () => {
    const out = splitWork("# Mark\n\nText.\n\n```svg\n<div>not svg</div>\n```", "Logo", true);
    expect(out.svg).toBeNull();
    expect(out.body).toMatch(/could not be shown safely/);
  });
});

describe("what a row is", () => {
  it("reads a row's AI marking loosely and knows a visual piece", () => {
    const rows = [{ seq: 1, fieldId: "DS", title: "Brand identity", by: "ai", ai: { can: true, kind: "brand", what: "A logo and colours" } }, { seq: 2, fieldId: "RS", title: "Market research report", ai: { kind: "research", what: null } }, { seq: 3, fieldId: "DS", title: "Plumbing", ai: { can: false } }, { seq: 4, fieldId: "FE", title: "Shop website", by: "ai", ai: { can: true } }];
    expect(aiRowOf(rows, 1)).toMatchObject({ by: "ai", ai: { what: "A logo and colours" } });
    expect(aiRowOf(rows, 2)).toMatchObject({ by: "market" });
    expect(aiRowOf(rows, 3)!.ai).toBeNull();
    expect(aiRowOf(rows, 4)!.ai).toMatchObject({ kind: "website preview", mode: "preview" }); // a website is built on the market; Pantara AI only previews it (2026-11-08)
    expect(aiRowOf(rows, 9)).toBeNull();
    expect(isVisual(aiRowOf(rows, 1)!)).toBe(true);
    expect(isVisual(aiRowOf(rows, 2)!)).toBe(false);
    expect(isVisual({ title: "Marketing plan", ai: null })).toBe(false);
  });
});

describe("free edits to a drawing (client feedback 2026-11-08)", () => {
  const LOGO = sanitiseSvg(`<svg viewBox="0 0 100 60"><rect width="100" height="60" fill="#F7F1E8"/><circle cx="20" cy="30" r="12" fill="#c2410c" stroke="#1F2937"/><text id="name" x="40" y="34" fill="#1f2937">Bean <tspan>&amp; Co</tspan></text><text id="tagline" x="40" y="48" fill="#c2410c">Roasted here</text></svg>`)!;
  it("reads and replaces the name and tagline, escaped", async () => {
    const { textOf, setText } = await import("../svg-edit");
    expect(textOf(LOGO, "name")).toBe("Bean & Co");
    const out = setText(setText(LOGO, "name", "Kiln <Coffee>"), "tagline", "Since 2026");
    expect(textOf(out, "name")).toBe("Kiln <Coffee>");
    expect(out).toContain("Kiln &lt;Coffee&gt;");
    expect(sanitiseSvg(out)).toBe(out);
  });
  it("gives a drawing with no tagline a slot along its foot", async () => {
    const { setText, textOf } = await import("../svg-edit");
    const bare = sanitiseSvg(`<svg viewBox="0 0 200 100"><rect width="200" height="100" fill="#ffffff"/><text id="name" x="10" y="50" fill="#1f2937">Kiln</text></svg>`)!;
    expect(textOf(bare, "tagline")).toBeNull();
    const out = setText(bare, "tagline", "Roasted here");
    expect(textOf(out, "tagline")).toBe("Roasted here");
    expect(out).toContain('<text id="tagline" x="100" y="95" text-anchor="middle" font-size="6" fill="#1f2937">');
    expect(sanitiseSvg(out)).toBe(out);
    expect(setText(bare, "tagline", "")).toBe(bare);
  });
  it("recolours every use of a colour, whatever its case, and derives black-and-white and on-dark", async () => {
    const { coloursOf, recolour, blackWhite, onDark } = await import("../svg-edit");
    expect(coloursOf(LOGO)).toEqual(["#f7f1e8", "#c2410c", "#1f2937"]);
    const out = recolour(LOGO, { "#1F2937": "#0b3d91" });
    expect(coloursOf(out)).toEqual(["#f7f1e8", "#c2410c", "#0b3d91"]);
    expect(coloursOf(blackWhite(LOGO))).toEqual(["#ffffff", "#000000"]);
    expect(coloursOf(onDark(LOGO))).toEqual(["#16121a", "#ffffff"]);
  });
});

describe("black-and-white and on-dark versions (user report 2026-11-08)", () => {
  // Kestrel Roasters v5: the cream ground recoloured dark green, a roundel, a light bean on it, dark words and a light tagline
  const KESTREL = sanitiseSvg(`<svg viewBox="0 0 200 80"><rect width="200" height="80" fill="#1f6f5c"/><circle cx="40" cy="40" r="28" fill="#c2410c"/><path d="M30 40 Q40 20 50 40 Q40 60 30 40Z" fill="#f7f1e8"/><text id="name" x="80" y="42" fill="#1f2937">Kestrel Roasters</text><text id="tagline" x="80" y="62" fill="#f7f1e8">Roasted on Old Street</text></svg>`)!;
  const fills = (svg: string) => [...svg.matchAll(/<(\w+)\b[^>]*?\sfill="([^"]+)"/g)].map((m) => `${m[1]} ${m[2]}`);
  it("black and white is one ink: a white ground, the roundel and every word black, the bean cut out white", async () => {
    const { blackWhite } = await import("../svg-edit");
    expect(fills(blackWhite(KESTREL))).toEqual(["rect #ffffff", "circle #000000", "path #ffffff", "text #000000", "text #000000"]);
  });
  it("on dark: a near-black ground, the mark white, the bean the ground's colour", async () => {
    const { onDark } = await import("../svg-edit");
    expect(fills(onDark(KESTREL))).toEqual(["rect #16121a", "circle #ffffff", "path #16121a", "text #ffffff", "text #ffffff"]);
  });
  it("no word is ever the ground's colour, in any version, whatever the palette", async () => {
    const { blackWhite, onDark, recolour } = await import("../svg-edit");
    for (const svg of [KESTREL, recolour(KESTREL, { "#1f6f5c": "#f7f1e8" }), recolour(KESTREL, { "#1f2937": "#1f6f5c", "#f7f1e8": "#1f6f5c" })]) {
      for (const v of [blackWhite(svg), onDark(svg)]) {
        const f = fills(v); const ground = f[0]!.split(" ")[1];
        expect(f.filter((x) => x.startsWith("text ")).every((x) => x.split(" ")[1] !== ground), v).toBe(true);
      }
    }
  });
  it("finds the ground by id first, and a drawing with none keeps its marks inked", async () => {
    const { blackWhite } = await import("../svg-edit");
    const byId = sanitiseSvg(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="10" fill="#333333"/><rect id="bg" x="0" y="0" width="10" height="10" fill="#abcdef"/></svg>`)!;
    expect(fills(blackWhite(byId))).toEqual(["circle #000000", "rect #ffffff"]);
    const bare = sanitiseSvg(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#eeeeee"/><text x="50" y="50">K</text></svg>`)!;
    expect(fills(blackWhite(bare))).toEqual(["circle #000000", "text #ffffff"]); // a text with no fill is given one, never its surface's
  });
  // @spec user report 2026-11-29: BarkBit, ears behind a badge, a face on it, a two-colour name
  it("keeps a badge, the face on it and the eyes on the face, and the whole name in one ink", async () => {
    const { blackWhite, onDark } = await import("../svg-edit");
    const dog = sanitiseSvg(`<svg viewBox="0 0 640 360"><rect id="bg" width="640" height="360" fill="#FFF4DC"/><path d="M88 110 C60 120 52 190 78 215 C102 205 112 160 112 130 Z" fill="#5B3A29"/><circle cx="150" cy="180" r="110" fill="#FF8A1F"/><ellipse cx="150" cy="185" rx="56" ry="60" fill="#FFF4DC"/><circle cx="128" cy="172" r="8" fill="#1B1B2F"/><circle cx="131" cy="169" r="2.5" fill="#ffffff"/><text id="name" x="290" y="195" fill="#5B3A29">Bark<tspan fill="#FF8A1F">Bit</tspan></text></svg>`)!;
    expect(fills(blackWhite(dog))).toEqual(["rect #ffffff", "path #000000", "circle #000000", "ellipse #ffffff", "circle #000000", "circle #ffffff", "text #000000", "tspan #000000"]);
    expect(fills(onDark(dog))).toEqual(["rect #16121a", "path #ffffff", "circle #ffffff", "ellipse #16121a", "circle #ffffff", "circle #16121a", "text #ffffff", "tspan #ffffff"]);
  });
});

describe("sizing a change without a model", () => {
  it("is a remake, a bigger change, or a small tweak", async () => {
    const { sizeByRules } = await import("@/core/engine/work");
    expect(sizeByRules("Start over with a completely different concept").size).toBe("remake");
    expect(sizeByRules("Make the shape of the mark rounder").size).toBe("big");
    expect(sizeByRules("Make the orange a bit warmer").size).toBe("small");
  });
  it("keeps the other directions when the json block is broken (owner 2026-12-03)", () => {
    const out = splitWork("# Kiln\n\n```json\n{not json\n```\n\n```svg\n<svg viewBox=\"0 0 1 1\"><rect id=\"a\"/></svg>\n```\n\n```svg\n<svg viewBox=\"0 0 1 1\"><circle r=\"1\"/></svg>\n```", "Logo", true);
    expect(out.meta?.name).toBe("Kiln");
    expect(out.meta?.concepts).toHaveLength(1);
  });
  it("keeps the other directions drawn with a new logo, each sanitised, out of the body (user 2026-11-26)", () => {
    const meta = '```json\n{"name":"Kiln","working":false,"tagline":null,"palette":[],"type":null}\n```';
    const out = splitWork(`# Kiln\n\n${meta}\n\nWarm.\n\n\`\`\`svg\n<svg viewBox="0 0 1 1"><rect id="a"/></svg>\n\`\`\`\n\n\`\`\`svg\n<svg viewBox="0 0 1 1"><circle r="1" onclick="x()"/></svg>\n\`\`\`\n\n\`\`\`svg\n<div>no</div>\n\`\`\``, "Logo", true);
    expect(out.svg).toContain('id="a"');
    expect(out.meta?.concepts).toHaveLength(1);
    expect(out.meta?.concepts?.[0]).toContain("<circle");
    expect(out.meta?.concepts?.[0]).not.toContain("onclick");
    expect(out.body).toBe("Warm.");
    expect(workSystem(true, false, false, false, undefined, true)).toContain("two more ```svg");
    expect(workSystem(true, false)).not.toContain("two more ```svg");
    // "how many copies should I make?" (call 2026-11-26, 17:39): the member's number of directions, three when not said
    expect(workSystem(true, false, false, false, undefined, moreDirections(5))).toContain("four more ```svg fenced blocks");
    expect(workSystem(true, false, false, false, undefined, moreDirections(1))).not.toMatch(/more ```svg/);
    expect(moreDirections(undefined)).toBe(2); expect(moreDirections(9)).toBe(4);
  });

  it("reads the parts block of a visual piece", () => {
    const out = splitWork('# Kiln mark\n\n```json\n{"name":"Kiln","working":true,"tagline":null,"palette":[{"name":"Ember","hex":"#C2410C"}],"type":{"heading":"Fraunces","body":"Inter"}}\n```\n\n## The idea\nWarm.', "Logo", true);
    expect(out.meta).toEqual({ name: "Kiln", working: true, tagline: null, palette: [{ name: "Ember", hex: "#c2410c" }], type: { heading: "Fraunces", body: "Inter" } });
    expect(out.body).toBe("## The idea\nWarm.");
  });
});

describe("a logo on the page (owner 2026-12-03: no tile)", () => {
  it("drops its full-bleed ground and lightens dark inks for a dark page, but a mark that would turn all one colour keeps its own (QA 2026-12-03)", () => {
    const lit = onPage(`<svg viewBox="0 0 100 100"><rect id="bg" x="0" y="0" width="100" height="100" fill="#ffffff"/><circle cx="50" cy="50" r="20" fill="#1a1a1a"/><path d="M45 40 L55 40 L50 60 Z" fill="#e07a2f"/></svg>`);
    expect(lit).not.toContain('id="bg"');
    expect(lit).toContain('fill="#f5f3ef"');
    expect(lit).toContain('fill="#e07a2f"');
    const disc = onPage(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#2b1a12"/><path d="M45 30 L55 30 L50 60 Z" fill="#5a1d0e"/></svg>`);
    expect(disc).toContain('fill="#2b1a12"');
    expect(disc).toContain('fill="#5a1d0e"');
  });
});

describe("the mark for a small place (the bar), with the name set beside it in words", () => {
  it("drops the words and the underline or rule in their band, and keeps the symbol (QA 2026-12-03: Spoke & Chain's underline showed as a dash)", () => {
    const logo = `<svg viewBox="0 0 760 400"><rect id="bg" x="0" y="0" width="760" height="400" fill="#f4ecd8"/><circle cx="150" cy="170" r="90" fill="none" stroke="#1f2a30" stroke-width="12"/><g stroke="#8a9399"><line x1="150" y1="170" x2="240" y2="170"/><line x1="150" y1="170" x2="150" y2="80"/></g><circle cx="150" cy="170" r="16" fill="#d9622b"/><rect x="290" y="206" width="300" height="4" fill="#1f2a30"/><text x="290" y="190" font-size="56">SPOKE &amp; CHAIN</text><text x="290" y="246" font-size="22">Fixed right. Ridden sooner.</text></svg>`;
    const mark = markOf(logo)!;
    expect(mark).not.toMatch(/<text|SPOKE/);
    expect(mark).not.toContain('<rect x="290" y="206"');
    expect(mark).toContain('<circle cx="150" cy="170" r="90"');
    expect(mark).toContain('<line x1="150" y1="170" x2="240" y2="170"/>');
  });
  it("keeps a symbol stacked above centred words, gives none for a wordmark alone, and a logo with no words is its own mark", () => {
    const stacked = `<svg viewBox="0 0 400 400"><path d="M150 60 L250 60 L200 160 Z" fill="#d9622b"/><text x="200" y="260" font-size="48" text-anchor="middle">EMBER</text><rect x="120" y="275" width="160" height="3"/></svg>`;
    const mark = markOf(stacked)!;
    expect(mark).toContain("<path");
    expect(mark).not.toMatch(/<text|<rect/);
    expect(markOf(`<svg viewBox="0 0 400 100"><text x="10" y="60" font-size="48">EMBER</text><rect x="10" y="70" width="200" height="3"/></svg>`)).toBeNull();
    const plain = `<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>`;
    expect(markOf(plain)).toBe(plain);
  });
});

describe("what a website's bar shows (owner 2026-12-03: the underline belongs under the name)", () => {
  const row = `<svg viewBox="0 0 760 400"><rect id="bg" x="0" y="0" width="760" height="400" fill="#f4ecd8"/><circle cx="150" cy="170" r="90" fill="none" stroke="#1f2a30" stroke-width="12"/><circle cx="150" cy="170" r="16" fill="#d9622b"/><rect x="290" y="206" width="300" height="4" fill="#1f2a30"/><text x="290" y="190" font-size="56">SPOKE &amp; CHAIN</text><text x="290" y="246" font-size="22">Fixed right. Ridden sooner.</text></svg>`;
  it("keeps a row logo's symbol, name and its underline, and drops only the tagline", () => {
    const bar = barLogo(row)!;
    expect(bar.named).toBe(true);
    expect(bar.svg).toContain("SPOKE &amp; CHAIN");
    expect(bar.svg).toContain('<rect x="290" y="206"');
    expect(bar.svg).not.toContain("Ridden sooner");
  });
  it("gives a stacked logo's symbol, the name to be set in words beside it", () => {
    const bar = barLogo(`<svg viewBox="0 0 400 400"><path d="M150 60 L250 60 L200 160 Z" fill="#d9622b"/><text x="200" y="260" font-size="48" text-anchor="middle">EMBER</text></svg>`)!;
    expect(bar.named).toBe(false);
    expect(bar.svg).not.toContain("EMBER");
  });
});

describe("a distinct mark with the name beside it (owner 2026-12-03: \"generic flame in a circle\")", () => {
  const ROW = `<svg viewBox="0 0 300 100"><rect id="bg" x="0" y="0" width="300" height="100" fill="#f4ecd8"/><rect x="10" y="10" width="80" height="80" fill="#1f2a30"/><path d="M40 30 L60 30 L60 70 L40 70 Z" fill="#d9622b"/><text id="name" x="110" y="62" font-size="36">KILN</text><text id="tagline" x="110" y="84" font-size="12">Fired slow.</text></svg>`;
  it("asks for an idea, a grid, few shapes and colours, a ban list and the name set beside the mark, first and on a redraw", () => {
    for (const sys of [workSystem(true, false), brief({ redraw: { meta: null, body: "guide" } } as Parameters<typeof brief>[0])]) {
      expect(sys).toMatch(/8-unit grid/);
      expect(sys).toMatch(/at most 3 shapes and 2 colours/);
      expect(sys).toMatch(/32 px/);
      expect(sys).toMatch(/negative space/);
      for (const c of ["flame", "leaf", "swoosh", "globe", "lightbulb", "gear", "house", "cup with steam", "circle badge"]) expect(sys).toContain(c);
      expect(sys).toContain('<text id="name">');
      expect(sys).toMatch(/never on, inside or over a shape/);
      expect(sys).toContain('<text id="tagline">');
    }
  });
  it("passes a clean row logo, whose bar keeps the name", () => {
    expect(smallSizeCheck(ROW)).toEqual({ ok: true, reasons: [] });
    expect(barLogo(ROW)!.named).toBe(true);
  });
  it("fails a hairline, a busy mark and the name in a badge; a wordmark alone passes", () => {
    const thin = smallSizeCheck(ROW.replace('<path d="M40 30', '<path stroke="#111111" stroke-width="0.5" d="M40 30'));
    expect(thin.ok).toBe(false); expect(thin.reasons.join()).toMatch(/line under 1 px/);
    const dots = Array.from({ length: 6 }, (_, i) => `<circle cx="${15 + i * 14}" cy="50" r="6" fill="#1f2a30"/>`).join("");
    expect(smallSizeCheck(ROW.replace(/<rect x="10"[^>]*\/><path[^>]*\/>/, dots)).reasons.join()).toMatch(/busy: 6 shapes/);
    expect(smallSizeCheck(ROW.replace('<path d="M40 30 L60 30 L60 70 L40 70 Z"', '<path d="M40 30 L40.5 30 L40.5 70 L40 70 Z"')).reasons.join()).toMatch(/part under 1 px/);
    const badge = smallSizeCheck(MARK);
    expect(badge.ok).toBe(false); expect(badge.reasons.join()).toMatch(/inside a shape/);
    expect(smallSizeCheck(`<svg viewBox="0 0 400 100"><text id="name" x="10" y="60" font-size="48">KILN</text></svg>`)).toEqual({ ok: true, reasons: [] });
  });

  it("a name that runs past its frame widens the frame and its ground, never squashing the words (QA 2026-12-03: Hearth & Crumb lost its b)", () => {
    const cut = `<svg viewBox="0 0 720 240"><rect id="bg" width="720" height="240" fill="#f6ecdc"/><path fill="#7a3e1d" d="M20 40h100v100H20z"/><text id="name" x="150" y="112" font-size="66" letter-spacing="1">Hearth &amp; Crumb</text></svg>`;
    const out = roomForWords(cut);
    const w = Number(/viewBox="0 0 ([\d.]+) 240"/.exec(out)?.[1]);
    expect(w).toBeGreaterThan(150 + 14 * 66 * 0.6);
    expect(out).toContain(`<rect id="bg" x="0" width="${w}" height="240" fill="#f6ecdc"/>`);
    expect(out).toContain('font-size="66"');
    const fits = `<svg viewBox="0 0 720 240"><text id="name" x="150" y="112" font-size="40">Kiln</text></svg>`;
    expect(roomForWords(fits)).toBe(fits);
    expect(splitWork("```svg\n" + cut + "\n```", "Logo", true).svg).toContain(`width="${w}"`);
  });
});
