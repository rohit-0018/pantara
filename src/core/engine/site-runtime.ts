// The one script a website piece may run (Rohit 2026-12-02: JavaScript is allowed "on the client side only"): Pantara's own fixed runtime, added when a page
// is served or downloaded, never stored, and allowed by its hash alone. The model writes no script; the sanitiser still drops every one.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE_SANDBOX } from "./sandbox";
import { withKit, withPress, withEdge } from "./site-craft";
import { svgDataUrl } from "./svg";
import { bestInk, hexOf, inner, mix, reads, roomFix, tokenOf, type Rgb } from "./logo-contrast";
import { twoTone } from "./svg-ink";

/** The runtime's exact bytes. */
export const SITE_RUNTIME = readFileSync(join(process.cwd(), "src/core/engine/site-runtime/runtime.js"), "utf8");
/** The one hash that every policy lists: the header, the page's meta tag and the routes. */
export const RUNTIME_HASH = `'sha256-${createHash("sha256").update(SITE_RUNTIME, "utf8").digest("base64")}'`;

const POLICY = "img-src data:; style-src 'unsafe-inline'; font-src data:; form-action 'none'; connect-src 'none'; base-uri 'none'";
/** The page's own policy once the runtime is in it: nothing loads, nothing but the runtime runs. */
export const RUNTIME_META_CSP = `default-src 'none'; script-src ${RUNTIME_HASH}; ${POLICY}`;
/** The header policy of a served preview: the same, sandboxed with scripts only (no same origin, no forms, no top navigation, no popups). */
export const RUNTIME_HEADER_CSP = `default-src 'none'; script-src ${RUNTIME_HASH}; ${POLICY}; sandbox ${SITE_SANDBOX}; frame-ancestors 'self'`;

/** The page's name for the tab and for assistive tech (the sanitiser drops <title>): its h1, else its logo's alt, else its first words. */
function pageTitle(html: string): string {
  const body = html.slice(html.indexOf("<body"));
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(body)?.[1] ?? /<img\b[^>]*\balt="([^"]+)"/i.exec(body)?.[1] ?? body;
  const text = h1.replace(/<[^>]+>/g, " ").replace(/&(?:amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/gi, " ").replace(/\s+/g, " ").trim().slice(0, 70);
  return (text || "Website").replace(/[<>&"]/g, "");
}
const META = /<meta http-equiv="Content-Security-Policy" content="[^"]*">/;

/** Pure: a stored page as it is served: the runtime before </body>, the meta policy with its hash, and the opening film's words held until it plays (with a 6 s failsafe in the kit, and shown at once with no script). */
export function withRuntime(html: string): string {
  if (!html.includes("</body>") || !META.test(html)) return html;
  let out = html.replace(META, `<meta http-equiv="Content-Security-Policy" content="${RUNTIME_META_CSP}">`);
  if (/class="[^"]*\bk-film-mark\b/.test(out)) {
    out = out.replace(/(<[a-z0-9]+\b[^>]*\bclass=")([^"]*\bk-film\b[^"]*)"/, (_, a: string, c: string) => `${a}${c} k-film-pre"`);
    out = out.replace("</head>", `<noscript><style>.k-film-pre>*{visibility:visible!important;animation:none!important}</style></noscript></head>`);
  }
  if (!/<title\b/i.test(out)) out = out.replace("</head>", () => `<title>${pageTitle(out)}</title></head>`);
  return out.replace("</body>", () => `<script>${SITE_RUNTIME}</script></body>`);
}

/** The brand's current drawing for a page's logo slots: the whole logo, the bar's own cut of it and the name set beside a mark. */
export type SiteLogo = { logo: string; mark: { src: string; named: boolean; light?: string } | null; name: string | null };

// the sanitiser keeps only data images, so a stored page holds its logo slot as this ("{{logo}}" in base64) until served (owner 2026-12-03)
export const LOGO_SLOT = "data:image/svg+xml;base64,e3tsb2dvfX0=";
/** A made page as stored: its logo slots kept for the serve, every other {{placeholder}} in words. */
export const logoSlot = (html: string | null) => html && words(html, true).replaceAll("{{logo}}", LOGO_SLOT);

/** The {{logo}} the preview was told to leave filled with the brand's drawing, or the image dropped when there is none yet. */
// a made logo is always in the bar, even when the page wrote the name alone (live Studio QA 2026-12-03)
const inBar = (html: string) => html.replace(/(<a\b[^>]*\bclass="[^"]*\bk-nav-brand\b[^"]*"[^>]*>)(?!\s*<img)/i, '$1<img src="{{logo}}" alt="">');
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// a whole lockup is unreadable at bar size: the bar takes the mark alone with the name as live text (reviewers, rounds 3–9, 2026-12-03)
// a logo in a row is the bar's whole brand (its name drawn in it); a stacked one gives its mark and the name in words (owner 2026-12-03)
const markInBar = (html: string, name: string, named: boolean, light?: string) => html.replace(/(<a\b[^>]*\bclass="[^"]*\bk-nav-brand\b[^"]*"[^>]*>)([\s\S]*?)(<\/a>)/i, (_, open: string, inner: string, close: string) => {
  const lit = light ? `<img class="${named ? "k-brand-row " : ""}k-brand-light" src="${light}" alt="">` : "";
  if (named) return `${open}<img class="k-brand-row" src="{{mark}}" alt="${esc(name)}">${lit}${close}`;
  const own = inner.replace(/src="\{\{logo\}\}"/, 'src="{{mark}}" alt=""').replace(/(src="\{\{mark\}\}" alt="")\s+alt="[^"]*"/, "$1");
  return `${open}${lit ? own.replace(/(<img\b[^>]*src="\{\{mark\}\}"[^>]*>)/, `$1${lit}`) : own}${own.replace(/<img\b[^>]*>/gi, "").trim() ? "" : `<span>${esc(name)}</span>`}${close}`;
});
export const withLogo = (html: string | null, logo: string | null, mark?: { src: string; name: string; named?: boolean; light?: string } | null) => {
  if (!html) return html;
  html = html.replaceAll(LOGO_SLOT, "{{logo}}");
  if (!logo) return words(html.replace(/<img\b[^>]*\{\{logo\}\}[^>]*>/gi, ""));
  const barred = inBar(html);
  return words((mark ? markInBar(barred, mark.name, !!mark.named, mark.light).replaceAll("{{mark}}", mark.src) : barred).replaceAll("{{logo}}", logo));
};
/** Any other {{placeholder}} the model left read as words ("{{address}}" → "your address"), never as braces on the page (QA 2026-11-08). */
const words = (html: string, keepLogo = false) => html.replace(/\{\{\s*([A-Za-z][\w .-]{0,30}?)\s*\}\}/g, (_, k: string) => keepLogo && /^(logo|mark)$/.test(k) ? `{{${k}}}` : `your ${k.replace(/[_.-]+/g, " ").toLowerCase()}`).replace(/\{\{(?!(?:logo|mark)\}\})[^}]*\}\}/g, "");

// pages made before 2026-12-03 have their logo baked in: the bar's and the opening's drawings go back to slots so they take today's logo
const unbaked = (html: string) => html
  .replace(/(<a\b[^>]*\bclass="[^"]*\bk-nav-brand\b[^"]*"[^>]*>)([\s\S]*?)(<\/a>)/i, (_, open: string, inner: string, close: string) =>
    `${open}${inner.replace(/<img\b[^>]*>/gi, (img) => img.replace(/\ssrc="data:image\/svg\+xml;base64,[^"]*"/i, ' src="{{logo}}"').replace(/\sclass="k-brand-row"/, ""))}${close}`)
  .replace(/(<[a-z]+\b[^>]*\bclass="([^"]*\bk-film-mark\b[^"]*)"[^>]*>\s*<img\b[^>]*?\ssrc=")data:image\/svg\+xml;base64,[^"]*"/gi, (all, a: string, cls: string) => (/\bk-photo\b/.test(cls) ? all : `${a}{{logo}}"`));

const SVG_URL = "data:image/svg+xml;base64,";
const svgOf = (url: string) => (url.startsWith(SVG_URL) ? Buffer.from(url.slice(SVG_URL.length), "base64").toString("utf8") : null);
/** The mark in one ink with its cut-outs in the bar's colour, so a letter cut from a disc still shows (owner 2026-12-05: the logo read as a blob). */
const inkOn = (svg: string, bar: Rgb, ink: Rgb) => twoTone(svg, hexOf(bar), hexOf(ink));
const KEEP_APART = 1.5;
/** The bar's marks checked against the page's own bar colours: a dark-green logo on a brown bar turns one ink, never unreadable (owner 2026-12-03). */
export function barMarks(html: string, mark: NonNullable<SiteLogo["mark"]>, roomNow?: Rgb | null): NonNullable<SiteLogo["mark"]> {
  const room = roomNow ?? tokenOf(html, "--k-room"), ground = tokenOf(html, "--k-ground"), ink = tokenOf(html, "--k-ink"), dark = svgOf(mark.src);
  if (!room || !ground || !ink || !dark) return mark;
  const own = (mark.light && svgOf(mark.light)) || dark;
  // a version whose own colours have run together is rebuilt from the one that keeps them apart
  const whole = (svg: string) => inner(svg) >= KEEP_APART;
  const from = (svg: string) => (whole(svg) ? svg : [dark, own].sort((x, y) => inner(y) - inner(x))[0]!);
  return { ...mark,
    src: reads(dark, room) && whole(dark) ? mark.src : svgDataUrl(inkOn(from(dark), room, bestInk(room, ground, ink))),
    light: reads(own, ground) && whole(own) ? svgDataUrl(own) : svgDataUrl(inkOn(from(own), ground, bestInk(ground, ink, room))) };
}

/** The opening's logo checked against the dark room it sits on and the accent glow behind it (owner 2026-12-03). */
export function heroLogo(html: string, logo: string, roomNow?: Rgb | null): string {
  const room = roomNow ?? tokenOf(html, "--k-room"), ground = tokenOf(html, "--k-ground"), ink = tokenOf(html, "--k-ink"), accent = tokenOf(html, "--k-accent"), svg = svgOf(logo);
  if (!room || !ground || !ink || !svg) return logo;
  const glow = accent ? mix(accent, room, 0.34) : room;
  if (reads(svg, room) && reads(svg, glow)) return logo;
  const one = bestInk(room, ground, ink);
  return svgDataUrl(inkOn(svg, room, reads(inkOn(svg, room, one), glow) ? one : bestInk(glow, ground, ink)));
}

/** Pure: a stored page as served or downloaded: the brand's current logo in its slots, today's kit, and the runtime unless it is the still page. */
export function servedSite(html: string, logo: SiteLogo | null, o: { still?: boolean } = {}): string {
  // a logo with no bar version of its own gets the bar's checked pair too, never the filter that turns its colours over
  const fix = roomFix(html), room = fix?.room ?? null;
  const own = logo?.mark ?? (logo?.name ? { src: logo.logo, named: true } : null);
  const mark = own ? barMarks(html, own, room) : null;
  html = html.replace(/(<\/a>)\s*(?:[·•|/–—]|&middot;|&bull;|&#183;)\s*(?=<a\b)/g, "$1 "); // "A · B" between links: the kit stacks or spaces them, a lone dot was left on a line (client 2026-12-05)
  const brand = logo?.name ?? /<title>([^<]{1,80})<\/title>/i.exec(html)?.[1]?.split(/[|·–—-]/)[0]?.trim() ?? "";
  const page = withKit(withLogo(withEdge(withPress(logo ? unbaked(html) : html, brand), brand), logo ? heroLogo(html, logo.logo, room) : null, mark && logo?.name ? { ...mark, name: logo.name } : null), o)!;
  const fixed = fix ? page.replace(/<\/style>(?![\s\S]*<\/style>)/, `${fix.css}</style>`) : page;
  return o.still ? fixed : withRuntime(fixed);
}
