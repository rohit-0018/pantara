// Page plans (owner 2026-12-03, design/14-decisions.md ADR-026): a site's brief names its sections from the kit's layouts, picked by business kind,
// with variants seeded by the company name so a remake keeps its plan and two cafés differ.

type Variant = { photos: boolean; ar: string; ar2: string; even: boolean; flip: boolean; raised: boolean; bleedFirst: boolean; four: boolean };
type Step = "hero" | "statement" | "band" | "gallery" | "pin" | "split" | "cards" | "list" | "facts" | "foot";
type Moment = "gallery" | "parallax" | "reveal" | "pin";

const IMG = (ar: string) => `<figure class="k-shot" style="--k-ar:${ar}">photo slot</figure>`;

const CONTRACT: Record<Step, (v: Variant, n: number) => string> = {
  hero: (v) => v.bleedFirst
    ? `Hero bleed, right after k-nav: <header class="k-hero"><figure class="k-shot">photo slot: the place, wide</figure><div><h1 class="k-d1 k-rise">…</h1><p class="k-lead">…</p><div>buttons</div></div></header>`
    : `Hero split: the kit's k-film with a photograph in its mark, <span class="k-film-mark k-photo"><img src="{{photo: the product}}" alt="…"></span>`,
  statement: () => "Hero statement: the kit's k-open, no photograph",
  band: () => `Photo band, a direct child of k-flow: <figure class="k-shot k-bleed" style="--k-ar:21/9">photo slot<figcaption>short caption</figcaption></figure>`,
  gallery: (v) => `Gallery, the main scroll moment, in k-flow: <section class="k-sec k-gallery"><div class="k-head">…</div><ul><li>${IMG(v.ar2)}<p>caption</p></li>…</ul></section>, 3 photos`,
  pin: () => "Pinned story, the main scroll moment: the kit's k-pin over 3 to 5 real steps the brief gives; none given, a k-room with one k-fill statement",
  split: (v, n) => `Feature split, two children: <section class="k-sec k-split${v.even ? " k-even" : ""}${v.flip !== (n % 2 === 1) ? " k-flip" : ""}">${v.photos ? IMG(v.ar2) : '<div class="k-tint">one key figure</div>'}<div><p class="k-eyebrow">…</p><h2 class="k-d2">…</h2><p>…</p></div></section>${v.photos ? "; nothing to show: a k-tint div with a key figure in its place" : ""}`,
  cards: (v) => `Product cards: <section class="k-sec"><div class="k-head">…</div><ul class="k-cards"><li${v.raised ? ' class="k-surface"' : ""}>${v.photos ? IMG(v.ar) : ""}<h3>Name</h3><p>One line</p><p class="k-price">price and what it buys</p><a class="k-btn">…</a></li></ul></section>, ${v.four ? "4" : "3"} cards, same parts, same order, ${v.photos ? "photos on all or none" : "no photos"}`,
  list: () => `Price list: <section class="k-sec k-list"><div class="k-head">…</div><div class="k-row"><h3>Name</h3><p>Detail</p><p class="k-price">€4</p></div>… one row per item</section>`,
  facts: () => `Facts strip: <dl class="k-sec k-facts"><div><dt>Since</dt><dd>1998</dd></div>…</dl>, 3 or 4 facts the brief states, never invented`,
  foot: () => `Footer, after main: <footer class="k-foot"><div>name, one line</div><nav aria-label="Footer">links</nav><div>address, tel:, mailto:</div><dl class="k-dl">hours</dl><p class="k-legal">© year Name</p></footer>`,
};

const RECIPES: { kind: string; match: RegExp; steps: Step[]; heroes: boolean[]; moments: Moment[] }[] = [
  { kind: "food", match: /\b(caf[eé]s?|coffee|espresso|roast(er|ery)|bakery|bakeries|bakers?|patisserie|pastry|tea ?room|juice|bistro|restaurants?|eatery|diner|pizzeria|deli|brewery|bar|pub)(?!\w)/i, steps: ["hero", "cards", "band", "list", "split", "facts", "foot"], heroes: [true, false], moments: ["gallery", "parallax"] },
  { kind: "rooms", match: /\b(hotels?|resorts?|lodges?|guest ?house|inns?|villas?|apartments?|hostels?|retreats?|venues?)\b/i, steps: ["hero", "split", "band", "cards", "facts", "foot"], heroes: [true], moments: ["gallery", "parallax"] },
  { kind: "firm", match: /\b(saas|software|apps?|platform|api|startup|automation|analytics|crm|cloud|tech|fintech|finance|financial|bank(ing)?|accountants?|accounting|bookkeeping|tax|wealth|insurance|law|lawyers?|legal|solicitors?|attorneys?|consult(ing|ancy|ants?)|advisory)\b/i, steps: ["statement", "facts", "split", "pin", "cards", "foot"], heroes: [], moments: ["pin"] },
  { kind: "service", match: /\b(spa|wellness|yoga|pilates|massage|salons?|barbers?|beauty|skin ?care|nails?|clinics?|dental|dentists?|physio(therapy)?|therap(y|ists?)|tattoo|repairs?|cleaning|gym|fitness|classes)\b/i, steps: ["hero", "list", "split", "band", "split", "facts", "foot"], heroes: [true, false], moments: ["parallax", "gallery"] },
  { kind: "shop", match: /\b(shops?|stores?|boutique|florists?|bookshop|bikes?|cycles?|pottery|ceramics?|jewell?ery|fashion|apparel|clothing|furniture|makers?|goods|cars?|motors?)\b/i, steps: ["hero", "cards", "split", "band", "facts", "foot"], heroes: [false, true], moments: ["reveal", "parallax"] },
];
const DEFAULT = { kind: "default", steps: ["hero", "split", "cards", "facts", "split", "foot"] as Step[], heroes: [false, true], moments: ["reveal"] as Moment[] };

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** The page plan for a site: one recipe by business kind, its variants by the seed (the company name). */
export function planFor(brief: string, seed = brief): { kind: string; steps: Step[]; moment: Moment; photos: number; text: string } {
  const r = RECIPES.find((x) => x.match.test(brief)) ?? DEFAULT;
  const h = hash(seed);
  const bit = (i: number) => ((h >>> i) & 1) === 1;
  const [ar, ar2] = bit(0) ? ["3/2", "4/5"] : ["1/1", "16/9"];
  const v: Variant = { photos: r.kind !== "firm", ar, ar2, even: bit(1), flip: bit(2), raised: bit(3), bleedFirst: r.heroes.length ? r.heroes[(h >>> 4) % r.heroes.length]! : false, four: r.kind === "shop" && bit(5) };
  const moment = r.moments[(h >>> 6) % r.moments.length]!;
  const steps = r.steps.map((s): Step => (s === "band" && moment === "gallery" ? "gallery" : s));
  let splits = 0;
  const lines = steps.map((s, i) => `${i + 1}. ${s === "split" && splits ? `Feature split again, ${v.flip === (splits++ % 2 === 1) ? "without" : "with"} k-flip` : CONTRACT[s](v, s === "split" ? splits++ : 0)}`);
  const main = moment === "parallax" ? `\nMain scroll moment: k-parallax on the photo band (${steps.indexOf("band") + 1}).` : moment === "reveal" ? `\nMain scroll moment: k-reveal on the last feature split's photo (${steps.lastIndexOf("split") + 1}).` : "";
  const text = `Page plan: these sections, in this order, from the kit's layouts. Leave out a layout whose content the brief does not give; at most 8 photo slots in all. Section header: <div class="k-head"><p class="k-eyebrow">…</p><h2 class="k-d2">…</h2><p class="k-lead">optional</p></div>.\n${lines.join("\n")}${main}`;
  const photos = v.photos ? steps.reduce((n, s) => n + (s === "cards" ? (v.four ? 4 : 3) : s === "gallery" ? 3 : s === "statement" || s === "list" || s === "facts" || s === "foot" || s === "pin" ? 0 : 1), 0) : 0;
  return { kind: r.kind, steps, moment, photos, text };
}
