// Free edits to a Pantara AI drawing (client feedback 2026-11-08): rename and recolour the sanitised SVG, and derive its black-and-white and
// on-dark versions. Pure string edits on sanitiseSvg's own output (every value is name="value"); the server sanitises again before it keeps one.

import { twoTone, OPEN_TAG, attrOf, PAINT, isGround, boxOf, sound, inside, paint, type Box } from "@/core/engine/svg-ink";
const COLOUR_ATTR = /\b(fill|stroke|stop-color)="(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})"/g;
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const normHex = (h: string) => { const x = h.toLowerCase(); return x.length === 4 ? `#${x[1]}${x[1]}${x[2]}${x[2]}${x[3]}${x[3]}` : x; };

/** Every hex colour the drawing uses, in first-seen order. */
export function coloursOf(svg: string): string[] {
  return [...new Set([...svg.matchAll(COLOUR_ATTR)].map((m) => normHex(m[2]!)))];
}

/** Each colour in `map` (old hex → new hex) replaced wherever it is a fill, stroke or stop colour. */
export function recolour(svg: string, map: Record<string, string>): string {
  const m = Object.fromEntries(Object.entries(map).map(([a, b]) => [normHex(a), normHex(b)]));
  return svg.replace(COLOUR_ATTR, (all, attr: string, hex: string) => (m[normHex(hex)] ? `${attr}="${m[normHex(hex)]}"` : all));
}

/** The text of <text id="…"> (its tspans folded into one line), replaced. A drawing with no tagline gets one, centred along its foot;
 *  one with no name slot keeps its words. */
export function setText(svg: string, id: "name" | "tagline", text: string): string {
  const re = new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*>)([\\s\\S]*?)(</text>)`);
  if (re.test(svg)) return svg.replace(re, (_, open: string, __: string, close: string) => `${open}${esc(text)}${close}`);
  if (id !== "tagline" || !text || !/<\/svg>\s*$/.test(svg)) return svg;
  const vb = /viewBox="([\d.-]+)[ ,]+([\d.-]+)[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(svg);
  const [x, y, w, h] = vb ? vb.slice(1).map(Number) as [number, number, number, number] : [0, 0, 100, 100];
  const ink = coloursOf(svg).find((c) => lum(c) < 0.4) ?? "#111111";
  const slot = `<text id="tagline" x="${round(x + w / 2)}" y="${round(y + h * 0.95)}" text-anchor="middle" font-size="${round(h * 0.06)}" fill="${ink}">${esc(text)}</text>`;
  return svg.replace(/<\/svg>\s*$/, `${slot}</svg>`);
}
const round = (n: number) => Math.round(n * 10) / 10;

export function textOf(svg: string, id: "name" | "tagline"): string | null {
  const m = new RegExp(`<text\\b[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)</text>`).exec(svg);
  return m ? m[1]!.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim() : null;
}

const lum = (hex: string) => { const n = parseInt(normHex(hex).slice(1), 16); const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };

/** Black and white: a white ground, the mark in solid black, cut-outs white. */
export const blackWhite = (svg: string) => twoTone(svg, "#ffffff", "#000000");

/** On a dark ground: the ground near-black, the mark white, cut-outs the ground's colour. */
export const onDark = (svg: string) => twoTone(svg, "#16121a", "#ffffff");

/** A data URL the browser can show in an <img> or draw on a canvas; never markup in the page. */
export function svgUrl(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/svg+xml;base64,${btoa(bin)}`;
}

/** For a website (owner 2026-12-03: "it sits in a square on top"): the ground dropped, dark inks lifted for the page's dark grounds, cropped to what is drawn. */
const TEXT_EL = /<text\b((?:\s+[\w:-]+="[^"]*")*)\s*>([\s\S]*?)<\/text>/g;
/** Where each line of words sits, estimated from its size, place and anchor. */
function textBoxes(svg: string): Box[] {
  const out: Box[] = [];
  for (const t of svg.matchAll(TEXT_EL)) {
    const a = t[1]!, fs = Number(attrOf(a, "font-size") ?? 16), x = Number(attrOf(a, "x") ?? 0), y = Number(attrOf(a, "y") ?? 0);
    const w = t[2]!.replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "&").trim().length * (fs * 0.7 + (Number(attrOf(a, "letter-spacing") ?? 0) || 0));
    const anchor = attrOf(a, "text-anchor");
    if ([fs, x, y, w].every(Number.isFinite)) out.push({ x: anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x, y: y - fs * 0.85, w, h: fs * 1.1 });
  }
  return out;
}
const SHAPES = new Set(["rect", "line", "path", "circle", "ellipse", "polygon", "polyline"]);
const shapeBox = (name: string, attrs: string): Box | null => {
  if (name !== "line") return boxOf(name, attrs);
  const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((k) => Number(attrOf(attrs, k) ?? 0));
  return { x: Math.min(x1!, x2!), y: Math.min(y1!, y2!), w: Math.abs(x2! - x1!), h: Math.abs(y2! - y1!) };
};

/** The logo less the words `drop` picks, and less any shape in those words' band: an underline or a rule that belongs to them. */
function withoutWords(svg: string, drop: (fontSize: number, biggest: number) => boolean): { svg: string; shapes: number } {
  const all = [...svg.matchAll(TEXT_EL)].map((t) => ({ el: t[0], fs: Number(attrOf(t[1]!, "font-size") ?? 16), box: textBoxes(t[0])[0] }));
  const big = Math.max(0, ...all.map((t) => t.fs));
  const gone = all.filter((t) => drop(t.fs, big));
  const bands = gone.flatMap((t) => (t.box ? [{ x: t.box.x, x2: t.box.x + t.box.w, y: t.box.y - t.box.h * 0.5, y2: t.box.y + t.box.h * 1.5, fs: t.box.h }] : []));
  const inBand = (b: Box) => bands.some((n) => b.y + b.h / 2 >= n.y && b.y + b.h / 2 <= n.y2 && b.x < n.x2 && b.x + b.w > n.x
    && (b.h <= n.fs * 0.25 || (b.w <= (n.x2 - n.x) * 1.1 && b.x + b.w / 2 >= n.x && b.x + b.w / 2 <= n.x2)));
  let shapes = 0, out = svg;
  for (const t of gone) out = out.replace(t.el, "");
  out = out.replace(OPEN_TAG, (tag, name: string, attrs: string, self: string) => {
    if (!SHAPES.has(name)) return tag;
    const b = shapeBox(name, attrs);
    if (self && sound(b) && inBand(b)) return "";
    if (!/\bid="bg"/.test(attrs)) shapes++;
    return tag;
  });
  return { svg: out, shapes };
}

/** The logo's symbol alone, for a small place where the name is set beside it in words: its words go, and so does any shape in the
 *  words' band (QA 2026-12-03: an underline showed as a dash before the name). Null when only words would be left; a logo with no
 *  words is its own mark. */
export function markOf(svg: string): string | null {
  if (!textBoxes(svg).length) return /<text\b/.test(svg) ? null : svg;
  const r = withoutWords(svg, () => true);
  return r.shapes ? r.svg : null;
}

/** A name drawn over a rule is set to the rule's length: an image cannot load the logo's font, and the fallback ran the name past its
 *  underline (owner 2026-12-03, Spoke & Chain). */
function fitToRule(svg: string): string {
  const rules = [...svg.matchAll(OPEN_TAG)].flatMap((m) => {
    if (!SHAPES.has(m[1]!)) return [];
    const b = shapeBox(m[1]!, m[2]!);
    return sound(b) && b.w > 0 && b.h <= b.w * 0.05 ? [b] : [];
  });
  return svg.replace(TEXT_EL, (el, attrs: string) => {
    const box = textBoxes(el)[0];
    if (!box || /\stextLength=/.test(attrs)) return el;
    const under = rules.find((r) => r.y >= box.y + box.h * 0.6 && r.y <= box.y + box.h * 1.6 && Math.abs(r.x - box.x) <= box.h * 0.5);
    return under ? el.replace(/^<text\b/, `<text textLength="${+under.w.toFixed(1)}" lengthAdjust="spacingAndGlyphs"`) : el;
  });
}

/** What a website's bar shows (owner 2026-12-03: the name's underline is part of the design): a logo laid out in a row keeps its symbol,
 *  name and their rules, dropping only the small words (a tagline), so it reads at bar height; a stacked or square one gives its symbol,
 *  and the bar sets the name beside it in words (`named` false). */
export function barLogo(svg: string): { svg: string; named: boolean } | null {
  if (!textBoxes(svg).length) return /<text\b/.test(svg) ? null : { svg, named: false };
  const row = fitToRule(withoutWords(svg, (fs, big) => fs < big * 0.6).svg);
  const vb = /viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(onPage(row));
  if (vb && Number(vb[1]) / Number(vb[2]) >= 1.8) return { svg: row, named: true };
  const mark = markOf(svg);
  return mark ? { svg: mark, named: false } : null;
}

export function onPage(svg: string, lift = true): string {
  const vbm = /viewBox="([\d.-]+)[ ,]+([\d.-]+)[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(svg);
  const vb: Box = vbm ? { x: Number(vbm[1]), y: Number(vbm[2]), w: Number(vbm[3]), h: Number(vbm[4]) } : { x: 0, y: 0, w: 100, h: 100 };
  let grounded = false;
  let out = svg.replace(OPEN_TAG, (tag, name: string, attrs: string, self: string) => {
    if (grounded || name === "svg" || !isGround(name, attrs, vb)) return tag;
    grounded = true;
    return self ? "" : `<${name}${paint(attrs, "none")}>`;
  });
  const light = recolour(out, Object.fromEntries(coloursOf(out).filter((c) => lum(c) < 0.35).map((c) => [c, "#f5f3ef"])));
  if (lift && (coloursOf(light).length > 1 || coloursOf(out).length < 2)) out = light; // a mark whose every colour would turn the same cream keeps its own (QA 2026-12-03: a flame vanished into its disc)
  if (!vbm || /\stransform="/.test(out)) return out;
  const boxes: Box[] = [];
  for (const m of out.matchAll(OPEN_TAG)) {
    const b = m[1] === "text" ? null : boxOf(m[1]!, m[2]!);
    const sw = Number(attrOf(m[2]!, "stroke-width") ?? 0) || 0;
    if (sound(b)) boxes.push({ x: b.x - sw / 2, y: b.y - sw / 2, w: b.w + sw, h: b.h + sw });
  }
  boxes.push(...textBoxes(out));
  if (!boxes.length) return out;
  const x0 = Math.max(vb.x, Math.min(...boxes.map((b) => b.x))), y0 = Math.max(vb.y, Math.min(...boxes.map((b) => b.y)));
  const x1 = Math.min(vb.x + vb.w, Math.max(...boxes.map((b) => b.x + b.w))), y1 = Math.min(vb.y + vb.h, Math.max(...boxes.map((b) => b.y + b.h)));
  const pad = Math.max(x1 - x0, y1 - y0) * 0.04;
  if (!(x1 > x0 && y1 > y0)) return out;
  return out.replace(/<svg\b[^>]*>/, (tag) => tag.replace(/\s(width|height)="[^"]*"/g, "").replace(vbm[0], `viewBox="${round(x0 - pad)} ${round(y0 - pad)} ${round(x1 - x0 + 2 * pad)} ${round(y1 - y0 + 2 * pad)}"`));
}

const BAR_PX = 32, MAX_SHAPES = 4, MAX_COLOURS = 3; // one shape and one cut-out colour over the prompt's 3 and 2 before a redraw is paid for
/** Whether the logo's mark likely reads at 32 px (owner 2026-12-03: "name unreadable at bar size"), with each reason it may not. Pure: no raster,
 *  so a gap between shapes is not measured. */
export function smallSizeCheck(svg: string): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const vbm = /viewBox="([\d.-]+)[ ,]+([\d.-]+)[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(svg);
  const vb: Box = vbm ? { x: Number(vbm[1]), y: Number(vbm[2]), w: Number(vbm[3]), h: Number(vbm[4]) } : { x: 0, y: 0, w: 100, h: 100 };
  const shapesOf = (s: string) => [...s.matchAll(OPEN_TAG)].filter((m) => SHAPES.has(m[1]!) && !isGround(m[1]!, m[2]!, vb)).map((m) => ({ name: m[1]!, attrs: m[2]!, box: shapeBox(m[1]!, m[2]!) }));
  const badges = shapesOf(svg).filter((s) => sound(s.box));
  if (textBoxes(svg).some((t) => badges.some((b) => inside(b.box!, t.x + t.w / 2, t.y + t.h / 2) && b.box!.w * b.box!.h > t.w * t.h))) reasons.push("words sit inside a shape (a badge)");
  const mark = markOf(svg);
  if (!mark) return { ok: !reasons.length, reasons }; // a wordmark alone reads at any size
  const shapes = shapesOf(mark);
  if (shapes.length > MAX_SHAPES) reasons.push(`busy: ${shapes.length} shapes`);
  const colours = new Set(shapes.flatMap((s) => [...s.attrs.matchAll(PAINT)].map((p) => p[2]!).filter((c) => /^#[0-9a-fA-F]{3,6}$/.test(c)).map(normHex)));
  if (colours.size > MAX_COLOURS) reasons.push(`${colours.size} colours`);
  const boxes = shapes.map((s) => s.box).filter(sound);
  const size = boxes.length ? Math.max(Math.max(...boxes.map((b) => b.x + b.w)) - Math.min(...boxes.map((b) => b.x)), Math.max(...boxes.map((b) => b.y + b.h)) - Math.min(...boxes.map((b) => b.y))) : Math.max(vb.w, vb.h);
  const px = BAR_PX / (size || 1);
  const strokes = [...mark.matchAll(OPEN_TAG)].map((m) => attrOf(m[2]!, "stroke") !== "none" ? Number(attrOf(m[2]!, "stroke-width") ?? NaN) : NaN).filter(Number.isFinite);
  if (strokes.some((w) => w * px < 1)) reasons.push(`a line under 1 px at ${BAR_PX} px`);
  if (shapes.some((s) => s.name !== "line" && sound(s.box) && Math.min(s.box.w, s.box.h) * px < 1)) reasons.push(`a part under 1 px at ${BAR_PX} px`);
  return { ok: !reasons.length, reasons };
}
