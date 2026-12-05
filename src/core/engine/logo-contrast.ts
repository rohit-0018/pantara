// A logo in a website's bar reads against the bar it sits on: its colours where every one clears 3:1 (WCAG 1.4.11), else one ink (owner 2026-12-03).

export type Rgb = [number, number, number];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const toSrgb = (c: number) => clamp(c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** A CSS colour as sRGB 0–1: #rgb, #rrggbb or oklch(L C H) with L as a % or 0–1; null for anything else. */
export function parseColour(css: string): Rgb | null {
  const v = css.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v)?.[1];
  if (hex) { const h = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb; }
  const ok = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/[^)]*)?\)$/.exec(v);
  if (!ok) return null;
  const L = Number(ok[1]) / (ok[2] ? 100 : 1), C = Number(ok[3]), h = (Number(ok[4]) * Math.PI) / 180;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(toSrgb) as Rgb;
}

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]: Rgb) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contrast = (x: Rgb, y: Rgb) => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p) as [number, number]; return (a + 0.05) / (b + 0.05); };
export const hexOf = (c: Rgb) => `#${c.map((n) => Math.round(clamp(n) * 255).toString(16).padStart(2, "0")).join("")}`;

const INK = /\b(fill|stroke|stop-color)="(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})"/g;
/** Whether the logo's main colours (its words' and the one it paints most with) clear 3:1 against the bar; a small accent may be quieter. */
export function reads(svg: string, bar: Rgb): boolean {
  const inks = [...svg.matchAll(INK)].map((m) => m[2]!.toLowerCase());
  if (!inks.length) return true;
  const count = new Map<string, number>(); for (const i of inks) count.set(i, (count.get(i) ?? 0) + 1);
  const most = [...count].sort((x, y) => y[1] - x[1])[0]![0];
  const words = [...svg.matchAll(/<text\b[^>]*\bfill="(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})"/g)].map((m) => m[1]!.toLowerCase());
  // a colour that does not parse (#abcd survives sanitiseSvg) is skipped, never a throw on the public site route
  return [most, ...words].every((i) => { const c = parseColour(i); return !c || contrast(c, bar) >= 3; });
}
/** How far apart the drawing's own colours are: its main ink against the furthest other one (Infinity for one colour); near 1, its cut-outs vanish (owner 2026-12-05). */
export function inner(svg: string): number {
  const inks = [...new Set([...svg.matchAll(INK)].map((m) => m[2]!.toLowerCase()))].map(parseColour).filter((c): c is Rgb => !!c);
  if (inks.length < 2) return Infinity;
  const count = new Map<string, number>(); for (const m of svg.matchAll(INK)) count.set(m[2]!.toLowerCase(), (count.get(m[2]!.toLowerCase()) ?? 0) + 1);
  const main = parseColour([...count].sort((x, y) => y[1] - x[1])[0]![0]);
  return main ? Math.max(...inks.map((c) => contrast(c, main))) : Infinity;
}
/** Of the page's own colours, the one that reads best on the bar; white or black when none reaches 3:1. */
export function bestInk(bar: Rgb, ...own: Rgb[]): Rgb {
  const best = [...own].sort((x, y) => contrast(y, bar) - contrast(x, bar))[0];
  if (best && contrast(best, bar) >= 3) return best;
  return contrast([1, 1, 1], bar) >= contrast([0, 0, 0], bar) ? [1, 1, 1] : [0, 0, 0];
}
/** Two colours mixed, `k` of the first. */
export const mix = (x: Rgb, y: Rgb, k: number): Rgb => [0, 1, 2].map((i) => x[i]! * k + y[i]! * (1 - k)) as Rgb;
/** The drawing in one ink. */
export const oneInk = (svg: string, ink: Rgb) => svg.replace(INK, (_, k: string) => `${k}="${hexOf(ink)}"`);

/** A page's own value for a kit colour token (the first literal one), as sRGB. */
export function tokenOf(html: string, name: "--k-ground" | "--k-room" | "--k-room-2" | "--k-ink" | "--k-accent" | "--k-on-accent"): Rgb | null {
  for (const m of html.matchAll(new RegExp(`${name}:\\s*([^;}]+)`, "g"))) { const c = parseColour(m[1]!); if (c) return c; }
  return null;
}

/** The kit writes words in the ground colour on its dark rooms: a room the page made too light is darkened until they clear 4.5:1 (owner 2026-12-03). */
export function roomFix(html: string): { css: string; room: Rgb | null } | null {
  const ground = tokenOf(html, "--k-ground");
  if (!ground) return null;
  let room: Rgb | null = null;
  const set = (["--k-room", "--k-room-2"] as const).flatMap((name) => {
    const was = tokenOf(html, name);
    if (!was || contrast(ground, was) >= 4.5 || lum(was) > lum(ground)) return [];
    let k = 1; while (k > 0 && contrast(ground, mix(was, [0, 0, 0], k)) < 4.5) k -= 0.05;
    const now = mix(was, [0, 0, 0], Math.max(0, k));
    if (name === "--k-room") room = now;
    return [`${name}:${hexOf(now)}!important`];
  });
  // a button's words on a mid-tone accent take black or white, whichever reads (audit 2026-12-03: 4.02 on orange)
  const accent = tokenOf(html, "--k-accent"), on = tokenOf(html, "--k-on-accent");
  if (accent && on && contrast(on, accent) < 4.5) set.push(`--k-on-accent:${hexOf(bestInk(accent))}!important`);
  return set.length ? { css: `:root,.k-page{${set.join(";")}}`, room } : null;
}
