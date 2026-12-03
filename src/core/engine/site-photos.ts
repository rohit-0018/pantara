// Real photographs for a website Pantara AI makes (owner 2026-12-02; ported from the design-brief wip, client call 2026-11-29, 28:20): each photograph
// slot the model wrote becomes a generated photograph embedded as data, in the brand's colours; one that cannot be made becomes a plain brand-colour plane.
import { makeImage, type Aspect, type ImageRef } from "./images";
import { loadSharp } from "../files";
import { log } from "../log";
import { stripKit } from "./site-craft";
import { stock, stockQueries, type StockPhoto, type StockPort } from "../ports/stock";
import type { Fits } from "./photo-fit";

const SLOT = /<img\b[^>]*\{\{\s*photo\s*:\s*([^}]{3,200})\}\}[^>]*>/gi;
/** At most this many photographs on one site: each costs about $0.035 (design/14 ADR-021); 8 for a showcase (owner 2026-12-03). */
export const MAX_PHOTOS = 8;
/** A page with a k-colours switcher: one photograph per colour (owner 2026-12-03). */
export const MAX_COLOUR_PHOTOS = 12;
const ASPECTS: Record<string, Aspect> = { "1/1": "1:1", "4/5": "4:5", "16/9": "16:9", "3/2": "3:2" };
const clean = (s: string) => s.replace(/[{}"<>&]/g, "").trim();
// owner 2026-12-02 (page weight, 908 KB served against 250 KB): full-width 1280 px, cards about 800 px, a photo capped at 110 KB, a page at 450 KB
const WIDTH: Record<Aspect, number> = { "1:1": 800, "4:5": 720, "16:9": 1280, "3:2": 960, "9:16": 600 };
export const PHOTO_MAX_BYTES = 110_000;
export const PAGE_PHOTO_BYTES = 900_000;
// owner 2026-12-03: with no sharp a photo is kept as the model sent it (about 150 KB JPEG), the total held so the page stays under HTML_MAX once base64
export const RAW_PHOTO_BYTES = 350_000;
export const RAW_PAGE_BYTES = 1_300_000;

/** The slot's proportions, read from the --k-ar just before it (a k-shot), else 4:5 for the film's photo and 3:2. */
const aspectAt = (html: string, at: number, from: number): Aspect => {
  const before = html.slice(Math.max(from, at - 240), at);
  const ar = [...before.matchAll(/--k-ar:\s*(\d+\/\d+)/g)].pop()?.[1];
  return (ar && ASPECTS[ar]) || (/k-photo/.test(before) ? "4:5" : "3:2");
};
const labelled = (tag: string, ask: string) => `<span class="k-ph">${clean(/\balt="([^"]*)"/i.exec(tag)?.[1] || ask)}</span>`;
// owner 2026-12-02 (premium review): a failed photo is a quiet plane, not a labelled box that pushes the CTA down on a phone
const plane = (before: string) => `<span class="k-ph" aria-hidden="true" style="background:var(${/k-photo/.test(before) ? "--k-room-2" : "--k-tint"})"></span>`;

/** How many photograph slots a page holds. */
export const photoSlots = (html: string): number => html.match(SLOT)?.length ?? 0;
// owner 2026-12-03 (a car showroom drawn in CSS): a business that shows or sells physical things needs photographs
const SEEN = /\b(cars?|vehicles?|automotive|motors?|showrooms?|dealers?(hip)?|bikes?|boats?|yachts?|food|restaurants?|caf[eé]s?|coffee|bak(ery|eries)|kitchens?|menus?|dishes|wines?|bars?|hotels?|rooms?|resorts?|villas?|homes?|propert(y|ies)|real estate|interiors?|furniture|fashion|cloth(es|ing)|jewel(le)?ry|watches|shops?|stores?|boutiques?|products?|salons?|spas?|gyms?|florists?|flowers|gardens?|travel|tours?|venues?|weddings?|craft|studios?|workshops?|builders?|construction)\b/i;
export const showsThings = (text: string): boolean => SEEN.test(text);
export const PHOTO_ASK = "Add photograph slots: this business shows physical things, so the page needs real photographs, never shapes drawn in CSS. Give the first screen a photograph (the k-film-mark k-photo slot or a k-shot), and one k-shot per item the page shows (each product's or room's own view, e.g. a car's exterior and its interior), each with one specific line of what it shows; up to 8. Keep everything else as it is.";

/** Every slot as a labelled panel: a draft while it streams, and a site made with no picture model. */
export const photoFallbacks = (html: string): string => html.replace(SLOT, (tag, ask: string) => labelled(tag, ask));

type Maker = typeof makeImage;
type Webp = { resize(o: object): { webp(o: object): { toBuffer(): Promise<Buffer> } } };

const RATIO: Record<Aspect, number> = { "1:1": 1, "4:5": 0.8, "16:9": 16 / 9, "3:2": 1.5, "9:16": 0.5625 };
const LICENCE = { cc0: "CC0", pdm: "public domain" } as const;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
/** owner 2026-12-03: every Openverse photo used is credited in plain text in the footer, added to a line already there on a change. */
export function withCredits(html: string, used: StockPhoto[]): string {
  if (!used.length) return html;
  const line = esc(used.map((c) => `“${c.title}” by ${c.creator} (${LICENCE[c.license]}, ${host(c.sourceUrl)})`).join("; "));
  if (/<p class="k-muted k-credits">[^<]*<\/p>/.test(html)) return html.replace(/(<p class="k-muted k-credits">[^<]*)(<\/p>)/, (_, a: string, b: string) => `${a}; ${line}${b}`);
  const p = `<p class="k-muted k-credits">Photo credits: ${line}</p>`;
  const at = html.lastIndexOf("</footer>");
  if (at >= 0) return html.slice(0, at) + p + html.slice(at);
  const body = html.lastIndexOf("</body>");
  return body >= 0 ? html.slice(0, body) + p + html.slice(body) : html + p;
}

// owner 2026-12-03 (a car page with 45 slots, 37 left blank): a colour or finish sample is a CSS chip, never a photo
const SWATCH = /\b(swatch(es)?|(colou?r|paint|finish|trim|fabric|leather) (sample|chip)s?)\b/i;
const COLOURS: Record<string, string> = { black: "#121417", midnight: "#12151c", graphite: "#2b323d", charcoal: "#33363b", grey: "#8a9099", gray: "#8a9099", silver: "#b8c0cc", white: "#f2f3f5", pearl: "#eceff3", ivory: "#f4efe3", cream: "#efe6d2", beige: "#d9c8a9", sand: "#d6c39b", tan: "#c19a6b", brown: "#6b4a33", saddle: "#8b5a2b", cognac: "#9a4f22", champagne: "#c8a24a", gold: "#c8a24a", bronze: "#8c6239", copper: "#b06a3b", red: "#b3242c", burgundy: "#6d1f2c", orange: "#d9692b", yellow: "#e2b93b", green: "#2f6b4f", olive: "#6b6b3a", teal: "#1f6f73", blue: "#2a5aa8", navy: "#1c2a4a", purple: "#5b3a7a" };
const INTERIOR = /\b(interior|inside|cabin|cockpit|seats?|dashboard|room|lounge)\b/i;
const altOf = (tag: string) => /\balt="([^"]*)"/i.exec(tag)?.[1] ?? "";
const chip = (tag: string, ask: string) => {
  const label = clean(altOf(tag) || ask).slice(0, 80);
  const hex = label.toLowerCase().split(/[^a-z]+/).map((w) => COLOURS[w]).find(Boolean);
  return `<span class="k-chip" role="img" aria-label="${label}" title="${label}" style="display:block;width:100%;height:100%;min-height:1.5em;border-radius:999px;background:${hex ?? "var(--c,var(--k-tint))"}"></span>`;
};

/** A physical-things page whose first screen has no photograph gets one: the film's mark becomes the k-photo slot (owner 2026-12-03, a car showroom whose hero was its logo). */
export function heroPhoto(html: string, ask: string): string {
  const film = /<header\b[^>]*\bk-film\b[^>]*>/i.exec(html);
  if (!film) return html;
  const end = html.indexOf("</header>", film.index);
  const head = html.slice(film.index, end < 0 ? undefined : end);
  if (head.search(SLOT) >= 0) return html;
  const img = `<img src="{{photo: ${clean(ask).slice(0, 180)}}}" alt="">`;
  const mark = /<span class="k-film-mark">[\s\S]*?<\/span>/.exec(head);
  const at = film.index + (mark ? mark.index : film[0].length);
  return html.slice(0, at) + `<span class="k-film-mark k-photo">${img}</span>` + html.slice(at + (mark ? mark[0].length : 0));
}

// owner 2026-12-03 (a car drawn in CSS boxes): five or more empty elements in a row, or an inline SVG of shapes, is a drawing
export const drawsThings = (html: string): boolean => /(?:<(div|span)\b(?![^>]*\bk-ph\b)[^>]*>\s*<\/\1>\s*){5,}/i.test(html) || [...html.matchAll(/<svg\b[\s\S]*?<\/svg>/gi)].some((m) => (m[0].match(/<(path|rect|circle|ellipse|polygon|line)\b/gi)?.length ?? 0) >= 6);
export const DRAW_ASK = "Replace every product drawn with CSS boxes, shapes or SVG (a car's body, wheels or cabin, a 3D view, any object) with photograph slots: a k-shot per view, each one specific line of what it shows; for a colour choice use k-colours with one photograph per colour. Remove the CSS that drew them. Keep everything else as it is.";

type Slot = { at: number; end: number; tag: string; ask: string; aspect: Aspect; swatch: boolean; rank: number; group: number; nth: number; /** the section of a set of cards */ set: string | null };
/** The slots in page order, each ranked: the first screen, then each item's first view, then its interior, then the rest. */
export function rankSlots(html: string): Slot[] {
  const film = /<header\b[^>]*\bk-film\b/i.exec(html);
  const filmEnd = film ? html.indexOf("</header>", film.index) : -1;
  let from = 0;
  const firstOf = new Map<string, number>();
  const groups = [...html.matchAll(/class="k-colours\b/g)].map((g) => g.index!);
  const nthIn = new Map<number, number>();
  // a set of cards (three or more photos in one section) keeps every photo before a lone one elsewhere: a card left bare reads broken (QA 2026-12-03: one bike of six had none)
  const itemOf = (at: number) => String((html.slice(0, at).match(/<(section|article)\b/gi) ?? []).length);
  const all = [...html.matchAll(SLOT)], titled = new Set<number>(), perItem = new Map<string, number>();
  all.forEach((m, i) => { // a card: a photo with its own title after it, before the next photo
    if (!/<h[2-4]\b/i.test(html.slice(m.index! + m[0].length, all[i + 1]?.index ?? html.length))) return;
    titled.add(m.index!); const k = itemOf(m.index!); perItem.set(k, (perItem.get(k) ?? 0) + 1);
  });
  return [...html.matchAll(SLOT)].map((m) => {
    const at = m.index!, tag = m[0], ask = clean(m[1]!), before = html.slice(Math.max(from, at - 240), at);
    const aspect = aspectAt(html, at, from); from = at + tag.length;
    const swatch = SWATCH.test(`${ask} ${altOf(tag)}`) || /\bswp\b|\bswatch/.test(before.slice(-160)) || Number(/\bwidth="(\d+)"/.exec(tag)?.[1] ?? 999) <= 96;
    const item = itemOf(at);
    const inside = INTERIOR.test(`${ask} ${altOf(tag)}`) || /\bl-in\b/.test(before.slice(-120));
    const key = `${item}:${inside ? "in" : "ex"}`;
    const first = !firstOf.has(key); if (first) firstOf.set(key, at);
    const group = /\bk-colour-shot\b[^<]*$/.test(before) ? groups.filter((g) => g < at).length - 1 : -1;
    const nth = group < 0 ? -1 : nthIn.get(group) ?? 0; if (group >= 0) nthIn.set(group, nth + 1);
    const slide = /class="[^"]*\bk-pin-slide\b[^"]*"[^<]*>\s*$/.test(before); // a pinned story with a photo on step 1 only reads as empty boxes (QA 2026-12-03)
    const set = titled.has(at) && (perItem.get(item) ?? 0) >= 3 && group < 0;
    // the first screen, then a pinned story's steps, then a set of cards, then each other item's first view, its interior, colours, the rest
    const rank = /k-photo/.test(before) || (filmEnd > at) ? 0 : slide ? 1 : set ? 1.5 : first ? (inside ? 2 : 1.7) : group >= 0 ? 3 : 4;
    return { at, end: at + tag.length, tag, ask, aspect, swatch, rank, group, nth, set: set ? item : null };
  });
}

/** Each kept photograph slot (MAX_PHOTOS, by rank) is a public-domain or CC0 Openverse photo when one matches (owner 2026-12-03), else a generated one, else a
 *  brand-colour plane; a swatch is a colour chip and a slot past the cap is removed with its figure, never a blank box. */
/** A photo frame written with no picture in it gets a slot named from the heading before it, never an empty band (QA 2026-12-03). */
export function fillEmptyShots(html: string): string {
  return html.replace(/(<(div|figure)\b[^>]*\bclass="[^"]*\bk-shot\b[^"]*"[^>]*>)\s*(<\/\2>)/gi, (all, open: string, _t: string, close: string, at: number) => {
    const heads = [...html.slice(0, at).matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)];
    const said = heads.length ? heads[heads.length - 1]![1]!.replace(/<[^>]+>/g, " ").replace(/[{}"<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 120) : "";
    return said ? `${open}<img src="{{photo: ${said}}}" alt="${said}">${close}` : all;
  });
}

// owner 2026-12-03 (research §5): a bag or box shows the brand's own mark from its logo, never text the model spells
const PACKED = /\b(packag\w*|bags?|box(es)?|bottles?|jars?|tins?|cans?|cartons?|labels?|pouch(es)?|packets?|wrappers?|sachets?|tubes?|crates?)\b/i;
const SHOTS = ["a wide shot of the whole place", "a mid-shot of hands at work", "a close detail", "a top-down view"];
/** The brand's logo as a picture the image model takes (PNG, JPEG or WebP); a drawn SVG is rasterised, and null when it cannot be. */
async function logoRef(url: string | null | undefined): Promise<ImageRef | null> {
  const m = /^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=]+)$/.exec(url ?? "");
  if (!m) return null;
  if (m[1] !== "image/svg+xml") return { mediaType: m[1]!, data: m[2]! };
  const sharp = loadSharp() as unknown as ((b: Buffer, o?: object) => { resize(o: object): { png(): { toBuffer(): Promise<Buffer> } } }) | null;
  if (!sharp) return null;
  try { return { mediaType: "image/png", data: (await sharp(Buffer.from(m[2]!, "base64"), { density: 300 }).resize({ width: 512, height: 512, fit: "inside" }).png().toBuffer()).toString("base64") }; }
  catch (e) { log.warn({ err: String(e) }, "brand logo could not be rasterised for packaging photos"); return null; }
}

export async function fillPhotos(html: string, about: { business: string; subject: string; colours: string[]; place?: string | null; logo?: string | null }, make: Maker = makeImage, budget?: number, found: StockPort | null = stock(), fits: Fits | null = null): Promise<{ html: string; made: number; costUsd: number; bytes: number; stock: StockPhoto[] }> {
  html = fillEmptyShots(html);
  if (showsThings(`${about.business} ${about.subject}`)) html = heroPhoto(html, about.subject);
  const all = rankSlots(html);
  const cap = all.some((s) => s.group >= 0) ? MAX_COLOUR_PHOTOS : MAX_PHOTOS;
  const kept = new Set(all.filter((s) => !s.swatch).sort((x, y) => x.rank - y.rank || x.at - y.at).slice(0, cap));
  // a set of cards the cap would cut partway loses its photos together: some cards with photos and some without read broken (owner 2026-12-03)
  for (const s of all) if (s.set !== null && !kept.has(s)) for (const k of [...kept]) if (k.set === s.set) kept.delete(k);
  const slots = all.filter((s) => kept.has(s));
  const sharp = loadSharp() as unknown as ((b: Buffer) => Webp) | null;
  if (!sharp && slots.length) log.warn({ slots: slots.length }, "sharp is not installed: site photographs are kept as sent; sharp would shrink them to about 110 KB each");
  const total = budget ?? (sharp ? PAGE_PHOTO_BYTES : RAW_PAGE_BYTES);
  let costUsd = 0;
  const colours = about.colours.length ? `The palette is ${about.colours.slice(0, 5).join(", ")}: surfaces, props and light echo these hues, with no colour cast.` : "True, natural colours.";
  const shrink = async (src: Buffer, mediaType: string, aspect: Aspect) => {
    const enc = (w: number, q: number) => sharp ? Promise.resolve().then(() => sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: q }).toBuffer()).catch(() => null) : Promise.resolve(null);
    let bytes: Buffer | null = await enc(WIDTH[aspect], 65);
    if (bytes && bytes.length > PHOTO_MAX_BYTES) bytes = await enc(Math.round(WIDTH[aspect] * 0.75), 45) ?? bytes;
    const mime = bytes ? "image/webp" : mediaType; bytes ??= src;
    return bytes.length > (mime === "image/webp" ? PHOTO_MAX_BYTES : RAW_PHOTO_BYTES) ? null : { mime, bytes }; // a photo over its cap is a brand plane, never a heavy page
  };
  const taken = new Set<string>();
  // the brand's own words are not what the photo shows (QA 2026-12-03: "Ember & Oak" found corn on embers and a man named Ember)
  const own = new Set(about.business.toLowerCase().split(/[^a-z0-9]+/));
  const topic = about.subject.split(/\s+/).filter((w) => !own.has(w.toLowerCase().replace(/[^a-z0-9]/g, ""))).join(" ");
  const fromStock = async (s: Slot) => {
    if (!found) return null;
    for (const q of stockQueries(s.ask.split(/\s+/).filter((w) => !own.has(w.toLowerCase().replace(/[^a-z0-9]/g, ""))).join(" "), topic)) {
      const got = await found.search(q, { aspect: RATIO[s.aspect], count: 3, topic }).catch(() => []);
      for (const p of got) {
        if (taken.has(p.sourceUrl)) continue;
        if (fits && !(await fits(p, s.ask, topic))) { log.info({ ask: s.ask, source: p.sourceUrl }, "stock photo turned down: it does not show its slot"); continue; }
        taken.add(p.sourceUrl); return p;
      }
    }
    return null;
  };
  const mark = slots.some((s) => s.group < 0 && PACKED.test(s.ask)) ? await logoRef(about.logo) : null;
  const place = about.place?.trim() ? ` It is in ${clean(about.place).slice(0, 80)}: local streets, materials and light, never a famous landmark.` : "";
  const made = await Promise.all(slots.map(async (s, i) => {
    const st = s.group >= 0 ? null : await fromStock(s); // a colour's shots must read as one product: generated together, never stock
    const fit = st && await shrink(st.bytes, st.mediaType, s.aspect);
    if (fit) { log.info({ ask: s.ask, source: st.sourceUrl, license: st.license }, "site photo from Openverse"); return { ...fit, credit: st }; }
    const same = s.group >= 0 ? " One of a set showing the same product in different colours: the same model, angle, framing, setting and light in every shot; only its colour changes, exactly as named." : "";
    const packed = s.group < 0 && PACKED.test(s.ask);
    const words = !packed ? "No text, no words, no logos." : mark ? "Print the exact mark from the reference image on the packaging as its label; copy that mark, write no other text or letters." : "Plain unbranded packaging: no text on packaging, no labels, no logos.";
    const framing = s.group >= 0 ? "" : ` Framing: ${SHOTS[i % SHOTS.length]} if that suits what it shows.`;
    const prompt = `A real photograph for the website of ${about.business} (${clean(about.subject).slice(0, 240)}): ${s.ask}.${same}${place} ${s.group >= 0 ? "True, natural colours." : colours}${framing} An everyday photo by someone who works there, honest and unstaged: 35mm lens, f/4, available light, natural film grain, handheld framing, never glossy stock. Visible wear and imperfection: a chipped rim, scuffs, flour or dust, a fingerprint on glass. ${words} No watermark, no faces in close-up.`;
    const r = await make({ prompt, aspect: s.aspect, ...(packed && mark ? { refs: [mark] } : {}) }).catch((e) => { log.warn({ err: String(e) }, "site photo failed"); return null; });
    if (!r || r.outcome !== "made") { log.warn({ outcome: r?.outcome, reason: r && "reason" in r ? r.reason : null }, "site photo not made"); return null; }
    costUsd += r.costUsd ?? 0;
    const img = r.images[0]!;
    const gen = await shrink(img.bytes, img.mediaType, s.aspect);
    return gen && { ...gen, credit: null };
  }));
  let left = total; let used = 0; const credits: StockPhoto[] = [];
  const src = new Map<Slot, string>();
  made.forEach((m, i) => { if (!m || m.bytes.length > left) return; left -= m.bytes.length; used += m.bytes.length; if (m.credit) credits.push(m.credit); src.set(slots[i]!, `data:${m.mime};base64,${m.bytes.toString("base64")}`); });
  type Edit = { a: number; b: number; put: string };
  const edits: Edit[] = [];
  const gone = new Set<string>(); // "group:nth" of a colour shot with no photograph: its chip goes too
  for (const s of all) {
    if (s.swatch) { edits.push({ a: s.at, b: s.end, put: chip(s.tag, s.ask) }); continue; }
    if (src.has(s)) { edits.push({ a: s.at, b: s.end, put: s.tag.replace(/\{\{\s*photo\s*:[^}]*\}\}/i, src.get(s)!) }); continue; }
    if (kept.has(s) && s.group < 0) { edits.push({ a: s.at, b: s.end, put: plane(html.slice(Math.max(0, s.at - 240), s.at)) }); continue; }
    // past the cap, or a colour with no photograph: the slot goes with the figure around it
    if (s.group >= 0) gone.add(`${s.group}:${s.nth}`);
    const open = /<figure\b[^>]*>\s*$/i.exec(html.slice(Math.max(0, s.at - 300), s.at)); const close = /^\s*<\/figure>/i.exec(html.slice(s.end));
    edits.push(open && close ? { a: s.at - open[0].length, b: s.end + close[0].length, put: "" } : { a: s.at, b: s.end, put: "" });
  }
  if (gone.size) {
    const starts = [...html.matchAll(/class="k-colours\b/g)].map((g) => g.index!);
    const seen = new Map<number, number>(); const lost = new Set<number>(); const firstKept = new Map<number, RegExpExecArray>();
    for (const m of html.matchAll(/<input\b[^>]*>\s*<label\b[^>]*>[^<]*<\/label>/gi)) {
      const g = starts.filter((x) => x < m.index!).length - 1; if (g < 0) continue;
      const n = seen.get(g) ?? 0; seen.set(g, n + 1);
      if (gone.has(`${g}:${n}`)) { edits.push({ a: m.index!, b: m.index! + m[0].length, put: "" }); if (/\bchecked\b/.test(m[0])) lost.add(g); }
      else if (!firstKept.has(g)) firstKept.set(g, m as RegExpExecArray);
    }
    for (const g of lost) { const m = firstKept.get(g); if (m) edits.push({ a: m.index, b: m.index + 6, put: "<input checked" }); }
  }
  edits.sort((x, y) => x.a - y.a);
  let out = ""; let cur = 0;
  for (const e of edits) { if (e.a < cur) continue; out += html.slice(cur, e.a) + e.put; cur = e.b; }
  out += html.slice(cur);
  return { html: withCredits(out, credits), made: src.size, costUsd, bytes: used, stock: credits };
}

/** A finished page as the model may read it again on a change: the kit and every embedded picture become short tokens, so it fits; `restore` puts the pictures back. */
export function forModel(html: string): { html: string; restore: (back: string) => string } {
  const kept: string[] = [];
  const short = stripKit(html).replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g, (d) => `{{kept:${kept.push(d) - 1}}}`);
  return { html: short, restore: (back) => back.replace(/\{\{kept:(\d+)\}\}/g, (all, n: string) => kept[Number(n)] ?? all) };
}
