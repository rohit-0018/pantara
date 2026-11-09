// A model SVG rebuilt from an allowlist; shown only as an <img> data URL, so this is the second wall (client call 2026-11-07).

const ELEMENTS = new Set(["svg", "g", "defs", "title", "desc", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "linearGradient", "radialGradient", "stop", "clipPath", "mask", "symbol", "use"]);
const ATTRS = new Set([
  "xmlns", "id", "viewBox", "width", "height", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "fx", "fy", "d", "points", "dx", "dy", "rotate",
  "fill", "fill-opacity", "fill-rule", "clip-rule", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "stroke-opacity", "stroke-miterlimit",
  "opacity", "transform", "offset", "stop-color", "stop-opacity", "gradientUnits", "gradientTransform", "spreadMethod", "clipPathUnits", "maskUnits", "clip-path", "mask",
  "font-family", "font-size", "font-weight", "font-style", "text-anchor", "dominant-baseline", "letter-spacing", "textLength", "preserveAspectRatio", "href", "xlink:href", "xmlns:xlink",
]);
const SVG_NS = "http://www.w3.org/2000/svg";
export const SVG_MAX = 60_000;

const TAG = /<(\/?)([A-Za-z][\w:.-]*)((?:\s+[A-Za-z_:][\w:.-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
const ATTR = /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const ENTITY = /&(?!(?:amp|lt|gt|quot|apos|#\d{1,6}|#x[0-9a-fA-F]{1,6});)/g;

const escAttr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escText = (v: string) => v.replace(ENTITY, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A value is kept only when it can point at nothing outside the drawing: links to #ids, url(#id) and no scheme or entity at all. */
function safeValue(name: string, value: string): boolean {
  if (/&|\\|[\u0000-\u001f]/.test(value)) return false; // entities and escapes could spell a scheme past the checks below
  if (name === "href" || name === "xlink:href") return /^#[\w-]+$/.test(value);
  if (name === "xmlns") return value === SVG_NS;
  if (name === "xmlns:xlink") return value === "http://www.w3.org/1999/xlink";
  if (/url\s*\(/i.test(value)) return /^\s*url\(\s*#[\w-]+\s*\)\s*$/i.test(value);
  return !/javascript:|data:|expression\s*\(|@import/i.test(value);
}

/** Pure: the model's SVG → a safe SVG string, or null when it is not one well-formed <svg> of allowed parts. */
export function sanitiseSvg(input: string | null | undefined): string | null {
  if (!input) return null;
  let src = input.trim().replace(/^<\?xml[^>]*\?>\s*/i, "").replace(/<!--[\s\S]*?-->/g, "");
  if (src.length > SVG_MAX || /<!|<\?/.test(src)) return null; // doctype, entities, CDATA, processing instructions: never needed for a mark
  src = src.trim();
  const out: string[] = [];
  const open: string[] = [];
  let skipping = 0; // depth inside a dropped element: its whole subtree goes with it
  let i = 0;
  while (i < src.length) {
    if (src[i] !== "<") {
      const next = src.indexOf("<", i);
      const text = src.slice(i, next < 0 ? src.length : next);
      if (/>/.test(text)) return null;
      if (!skipping && open.length) out.push(escText(text));
      else if (!open.length && text.trim()) return null; // text outside the root
      i = next < 0 ? src.length : next;
      continue;
    }
    TAG.lastIndex = i;
    const m = TAG.exec(src);
    if (!m) return null;
    i = TAG.lastIndex;
    const [, close, name, attrs, self] = m as unknown as [string, string, string, string, string];
    if (close) {
      if (self || attrs.trim() || open[open.length - 1] !== name) return null;
      open.pop();
      if (skipping) { skipping--; continue; }
      out.push(`</${name}>`);
      continue;
    }
    if (!open.length && (name !== "svg" || out.length)) return null; // one root, and it is an <svg>
    const allowed = !skipping && ELEMENTS.has(name);
    if (!self) open.push(name);
    if (!allowed) { if (!self) skipping++; continue; }
    const kept: string[] = [];
    for (const a of attrs.matchAll(ATTR)) {
      const key = a[1]!; const value = a[2] ?? a[3] ?? "";
      if (!ATTRS.has(key) || !safeValue(key, value)) continue;
      if (key === "xmlns") continue; // written once on the root below
      kept.push(`${key}="${escAttr(value)}"`);
    }
    if (name === "svg" && open.length === (self ? 0 : 1)) kept.unshift(`xmlns="${SVG_NS}"`);
    out.push(`<${name}${kept.length ? ` ${kept.join(" ")}` : ""}${self ? "/" : ""}>`);
  }
  if (open.length || !out.length) return null;
  return out.join("");
}

/** The drawing as an image source: a data URL, never markup in the page. */
export const svgDataUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
