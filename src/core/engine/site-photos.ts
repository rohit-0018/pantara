// Real photographs for a website Pantara AI makes (owner 2026-12-02; ported from the design-brief wip, client call 2026-11-29, 28:20): each photograph
// slot the model wrote becomes a generated photograph embedded as data, in the brand's colours; one that cannot be made becomes a plain brand-colour plane.
import { makeImage, type Aspect } from "./images";
import { loadSharp } from "../files";
import { log } from "../log";
import { stripKit } from "./site-craft";

const SLOT = /<img\b[^>]*\{\{\s*photo\s*:\s*([^}]{3,200})\}\}[^>]*>/gi;
/** At most this many photographs on one site: each costs about $0.035 (design/14 ADR-021). */
export const MAX_PHOTOS = 4;
const ASPECTS: Record<string, Aspect> = { "1/1": "1:1", "4/5": "4:5", "16/9": "16:9", "3/2": "3:2" };
const clean = (s: string) => s.replace(/[{}"<>&]/g, "").trim();
const WIDTH: Record<Aspect, number> = { "1:1": 1000, "4:5": 900, "16:9": 1600, "3:2": 1200, "9:16": 700 };

/** The slot's proportions, read from the --k-ar just before it (a k-shot), else 4:5 for the film's photo and 3:2. */
const aspectAt = (html: string, at: number, from: number): Aspect => {
  const before = html.slice(Math.max(from, at - 240), at);
  const ar = [...before.matchAll(/--k-ar:\s*(\d+\/\d+)/g)].pop()?.[1];
  return (ar && ASPECTS[ar]) || (/k-photo/.test(before) ? "4:5" : "3:2");
};
const labelled = (tag: string, ask: string) => `<span class="k-ph">${clean(/\balt="([^"]*)"/i.exec(tag)?.[1] || ask)}</span>`;
// owner 2026-12-02 (premium review): a failed photo is a quiet plane, not a labelled box that pushes the CTA down on a phone
const plane = (before: string) => `<span class="k-ph" aria-hidden="true" style="background:var(${/k-photo/.test(before) ? "--k-room-2" : "--k-tint"})"></span>`;

/** Every slot as a labelled panel: a draft while it streams, and a site made with no picture model. */
export const photoFallbacks = (html: string): string => html.replace(SLOT, (tag, ask: string) => labelled(tag, ask));

type Maker = typeof makeImage;
type Webp = { resize(o: object): { webp(o: object): { toBuffer(): Promise<Buffer> } } };

/** Each photograph slot is made (four at most, together) and embedded; a slot whose photograph is refused or fails keeps a brand-colour plane, never an empty box. */
export async function fillPhotos(html: string, about: { business: string; subject: string; colours: string[] }, make: Maker = makeImage): Promise<{ html: string; made: number; costUsd: number }> {
  let from = 0;
  const slots = [...html.matchAll(SLOT)].map((m) => { const s = { ask: clean(m[1]!), aspect: aspectAt(html, m.index!, from) }; from = m.index! + m[0].length; return s; });
  const sharp = loadSharp() as unknown as ((b: Buffer) => Webp) | null;
  let costUsd = 0;
  const colours = about.colours.length ? `The palette is ${about.colours.slice(0, 5).join(", ")}: surfaces, props and light echo these hues, with no colour cast.` : "True, natural colours.";
  const made = await Promise.all(slots.slice(0, MAX_PHOTOS).map(async (s) => {
    const prompt = `A real photograph for the website of ${about.business} (${clean(about.subject).slice(0, 240)}): ${s.ask}. ${colours} A mood that suits this business: honest, warm, unstaged. Natural light, shallow depth of field, shot on a full-frame camera. No text, no words, no logos, no watermark, no faces in close-up.`;
    const r = await make({ prompt, aspect: s.aspect }).catch((e) => { log.warn({ err: String(e) }, "site photo failed"); return null; });
    if (!r || r.outcome !== "made") { log.warn({ outcome: r?.outcome, reason: r && "reason" in r ? r.reason : null }, "site photo not made"); return null; }
    costUsd += r.costUsd ?? 0;
    const img = r.images[0]!;
    const small = sharp ? await Promise.resolve().then(() => sharp(img.bytes).resize({ width: WIDTH[s.aspect], withoutEnlargement: true }).webp({ quality: 68 }).toBuffer()).catch(() => null) : null;
    return small ? `data:image/webp;base64,${small.toString("base64")}` : `data:${img.mediaType};base64,${img.bytes.toString("base64")}`;
  }));
  let k = 0;
  const out = html.replace(SLOT, (tag, ask: string, at: number) => {
    const src = k < made.length ? made[k++] : null;
    return src ? tag.replace(/\{\{\s*photo\s*:[^}]*\}\}/i, src) : plane(html.slice(Math.max(0, at - 240), at));
  });
  return { html: out, made: made.filter(Boolean).length, costUsd };
}

/** A finished page as the model may read it again on a change: the kit and every embedded picture become short tokens, so it fits; `restore` puts the pictures back. */
export function forModel(html: string): { html: string; restore: (back: string) => string } {
  const kept: string[] = [];
  const short = stripKit(html).replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g, (d) => `{{kept:${kept.push(d) - 1}}}`);
  return { html: short, restore: (back) => back.replace(/\{\{kept:(\d+)\}\}/g, (all, n: string) => kept[Number(n)] ?? all) };
}
