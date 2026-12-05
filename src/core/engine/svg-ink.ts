// One drawing in two tones, its cut-outs kept (user reports 2026-11-08, 2026-11-29): shared by the logo's own versions and a website's bar.
const normHex = (h: string) => { const x = h.toLowerCase(); return x.length === 4 ? `#${x[1]}${x[1]}${x[2]}${x[2]}${x[3]}${x[3]}` : x; };
const lum = (hex: string) => { const n = parseInt(normHex(hex).slice(1), 16); const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };

export const OPEN_TAG = /<([A-Za-z][\w:-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g;
export const attrOf = (attrs: string, k: string) => new RegExp(`\\s${k}="([^"]*)"`).exec(attrs)?.[1] ?? null;
export const PAINT = /\s(fill|stroke)="([^"]*)"/g;
export type Box = { x: number; y: number; w: number; h: number };

/** The drawing's ground: id="bg" (or "background"), else the first rect covering nine tenths of the viewBox; drawings made before the
 *  prompt asked for the id have none. */
export function isGround(name: string, attrs: string, vb: Box): boolean {
  const id = attrOf(attrs, "id");
  if (id === "bg" || id === "background") return true;
  if (name !== "rect") return false;
  const len = (v: string | null, full: number) => (v === null ? 0 : v.endsWith("%") ? (Number(v.slice(0, -1)) / 100) * full : Number(v));
  return len(attrOf(attrs, "width"), vb.w) >= vb.w * 0.9 && len(attrOf(attrs, "height"), vb.h) >= vb.h * 0.9 && Math.abs(len(attrOf(attrs, "x"), vb.w) - vb.x) <= vb.w * 0.05 && Math.abs(len(attrOf(attrs, "y"), vb.h) - vb.y) <= vb.h * 0.05;
}

/** Where a circle, ellipse, rect, polygon or a path of absolute points sits (its curves' handles count); any other path's box is not worked out. */
export function boxOf(name: string, attrs: string): Box | null {
  const n = (k: string) => Number(attrOf(attrs, k) ?? NaN);
  if (name === "circle") return { x: n("cx") - n("r"), y: n("cy") - n("r"), w: 2 * n("r"), h: 2 * n("r") };
  if (name === "ellipse") return { x: n("cx") - n("rx"), y: n("cy") - n("ry"), w: 2 * n("rx"), h: 2 * n("ry") };
  if (name === "rect") return { x: n("x") || 0, y: n("y") || 0, w: n("width"), h: n("height") };
  const pts = name === "path" ? attrOf(attrs, "d") : name === "polygon" || name === "polyline" ? attrOf(attrs, "points") : null;
  if (!pts || !/^[MLCQSTZz\d\s.,-]+$/.test(pts)) return null;
  const v = (pts.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  if (v.length < 4 || v.length % 2) return null;
  const xs = v.filter((_, i) => i % 2 === 0), ys = v.filter((_, i) => i % 2 === 1);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}
export const sound = (b: Box | null): b is Box => !!b && [b.x, b.y, b.w, b.h].every(Number.isFinite);
export const inside = (b: Box, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
const CONTRAST = 0.15;

/** A one-colour version (user report 2026-11-08: dark ground and dark words both went black). The ground takes `ground`; a mark on the
 *  ground takes `ink`; a shape on another shape takes the other tone when the two differed (user report 2026-11-29: a badge drawn over
 *  the ears went the ground's colour). Words take the tone their surface does not have, so no word ends the colour of what is behind it. */
export function twoTone(svg: string, ground: string, ink: string): string {
  const vbm = /viewBox="([\d.-]+)[ ,]+([\d.-]+)[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(svg);
  const vb: Box = vbm ? { x: Number(vbm[1]), y: Number(vbm[2]), w: Number(vbm[3]), h: Number(vbm[4]) } : { x: 0, y: 0, w: 100, h: 100 };
  const stops = new Map<string, string>(); // a gradient's colour, for judging what it paints: its first stop
  for (const g of svg.matchAll(/<(?:linearGradient|radialGradient)\b[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/(?:linearGradient|radialGradient)>/g)) {
    const c = /stop-color="(#[0-9a-fA-F]{3,6})"/.exec(g[2]!)?.[1]; if (c) stops.set(g[1]!, normHex(c));
  }
  const colourOf = (v: string | null) => (!v || v === "none" ? null : /^#[0-9a-fA-F]{3,6}$/.test(v) ? normHex(v) : stops.get(/^url\(#([\w-]+)\)$/.exec(v)?.[1] ?? "") ?? null);
  let groundDone = false;
  const filled: { lum: number; box: Box; inked: boolean }[] = [];
  let before: { lum: number } | null = null;
  let word = ink;
  const under = (x: number, y: number, area = 0) => filled.findLast((f) => inside(f.box, x, y) && f.box.w * f.box.h >= area);
  return svg.replace(OPEN_TAG, (tag, name: string, attrs: string, self: string) => {
    if (name === "tspan") return `<tspan${paint(attrs, word)}${self ? "/" : ""}>`;
    if (/^(svg|defs|linearGradient|radialGradient|stop|clipPath|mask|symbol|title|desc)$/.test(name)) return tag;
    const fill = colourOf(attrOf(attrs, "fill"));
    const own = fill ?? colourOf(attrOf(attrs, "stroke"));
    if (!groundDone && isGround(name, attrs, vb)) { groundDone = true; return `<${name}${paint(attrs, ground)}${self ? "/" : ""}>`; }
    if (name === "text") {
      word = under(Number(attrOf(attrs, "x") ?? NaN), Number(attrOf(attrs, "y") ?? NaN))?.inked ? ground : ink;
      return `<text${paint(attrs, word, !attrOf(attrs, "fill"))}${self ? "/" : ""}>`;
    }
    if (!own) return tag; // a group or a shape with no paint of its own
    const l = lum(own);
    const box = boxOf(name, attrs);
    let inked: boolean;
    if (sound(box)) {
      const on = under(box.x + box.w / 2, box.y + box.h / 2, box.w * box.h);
      inked = !on || (Math.abs(l - on.lum) > CONTRAST ? !on.inked : on.inked);
      if (fill) filled.push({ lum: l, box, inked });
    } else inked = !(before && l > before.lum + CONTRAST); // a shape of no known place: a cut-out when lighter than the mark drawn just before it
    before = { lum: l };
    return `<${name}${paint(attrs, inked ? ink : ground)}${self ? "/" : ""}>`;
  });
}
/** Every fill and stroke of one element set to one colour ("none" stays none); a text with no fill of its own is given one. */
export function paint(attrs: string, colour: string, addFill = false): string {
  const out = attrs.replace(PAINT, (all, k: string, v: string) => (v === "none" ? all : ` ${k}="${colour}"`));
  return addFill ? `${out} fill="${colour}"` : out;
}
