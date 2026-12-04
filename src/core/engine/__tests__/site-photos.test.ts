// Real photographs for a website piece (owner 2026-12-02): slots are filled through the image port, a failure keeps a labelled panel, and a page
// that goes back to the model on a change keeps its pictures.
import { describe, it, expect, vi } from "vitest";
import { setSharpForTests } from "../../files";
import { fillPhotos, fillEmptyShots, forModel, heroPhoto, withCredits, drawsThings, MAX_COLOUR_PHOTOS, photoFallbacks, photoSlots, showsThings, MAX_PHOTOS, PHOTO_MAX_BYTES, PAGE_PHOTO_BYTES, RAW_PHOTO_BYTES, RAW_PAGE_BYTES } from "../site-photos";
import { sanitiseHtml, HTML_MAX } from "../html";
import { withKit } from "../site-craft";
import type { ImageRequest, ImageResult } from "../images";

// a 1x1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const made = (costUsd: number | null = 0.035): ImageResult => ({ outcome: "made", images: [{ mediaType: "image/png", bytes: PNG }], costUsd, model: "m" });
const slot = (what: string, ar = "3/2") => `<figure class="k-shot" style="--k-ar:${ar}"><img src="{{photo: ${what}}}" alt="${what}"></figure>`;
const about = { business: "Ferrow Coffee", subject: "A roastery in Manchester", colours: ["#1f7a5c", "#f2efe6"] };

describe("fillPhotos", () => {
  it("makes each slot through the image port, in the brand's colours and the slot's proportions, and embeds it", async () => {
    const calls: ImageRequest[] = [];
    const make = vi.fn(async (r: ImageRequest) => { calls.push(r); return made(); });
    const out = await fillPhotos(`<main>${slot("a bag of beans", "4/5")}${slot("a cup on a counter", "16/9")}</main>`, about, make);
    expect(out.made).toBe(2);
    expect(out.costUsd).toBeCloseTo(0.07);
    expect(calls.map((c) => c.aspect)).toEqual(["4:5", "16:9"]);
    expect(calls[0]!.prompt).toContain("Ferrow Coffee");
    expect(calls[0]!.prompt).toContain("#1f7a5c");
    expect(calls[0]!.prompt).toContain("a bag of beans");
    expect(out.html).not.toContain("{{photo");
    expect(out.html.match(/src="data:image\/(?:webp|png);base64,/g)).toHaveLength(2);
  });

  it("asks for an everyday camera, real wear, a mix of framings and the place's own cues (owner 2026-12-03)", async () => {
    const asks: string[] = [];
    await fillPhotos(`<main>${slot("the roaster at work")}${slot("the shop front")}</main>`, { ...about, place: "Ancoats, Manchester" }, async (r) => { asks.push(r.prompt); return made(); }, undefined, null);
    expect(asks[0]).toContain("35mm lens, f/4");
    expect(asks[0]).toContain("natural film grain");
    expect(asks[0]).toContain("chipped rim");
    expect(asks[0]).toContain("Ancoats, Manchester");
    expect(asks[0]).toContain("no faces in close-up");
    expect(asks[0]).toContain("No watermark");
    expect(asks[0]).not.toContain("shallow depth of field");
    expect(asks[0]).not.toBe(asks[1]!.replace("the shop front", "the roaster at work"));
    const plain: string[] = [];
    await fillPhotos(slot("a cup"), about, async (r) => { plain.push(r.prompt); return made(); }, undefined, null);
    expect(plain[0]).not.toContain(" It is in ");
  });

  it("puts the brand's logo on packaging shots only, by reference image; with none, the packaging stays plain (owner 2026-12-03)", async () => {
    const logo = `data:image/png;base64,${PNG.toString("base64")}`;
    const calls: ImageRequest[] = [];
    await fillPhotos(`<main>${slot("a kraft bag of beans")}${slot("the shop front")}</main>`, { ...about, logo }, async (r) => { calls.push(r); return made(); }, undefined, null);
    const bag = calls.find((c) => c.prompt.includes("kraft bag"))!, shop = calls.find((c) => c.prompt.includes("shop front"))!;
    expect(bag.refs).toEqual([{ mediaType: "image/png", data: PNG.toString("base64") }]);
    expect(bag.prompt).toContain("exact mark from the reference image");
    expect(shop.refs).toBeUndefined();
    expect(shop.prompt).toContain("No text, no words, no logos.");
    const bare: ImageRequest[] = [];
    await fillPhotos(slot("a kraft bag of beans"), about, async (r) => { bare.push(r); return made(); }, undefined, null);
    expect(bare[0]!.refs).toBeUndefined();
    expect(bare[0]!.prompt).toContain("no text on packaging");
    setSharpForTests(null); // an SVG logo with nothing to rasterise it: plain packaging, never a refused reference
    const svg: ImageRequest[] = [];
    await fillPhotos(slot("a kraft bag of beans"), { ...about, logo: `data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}` }, async (r) => { svg.push(r); return made(); }, undefined, null);
    setSharpForTests(undefined);
    expect(svg[0]!.refs).toBeUndefined();
    expect(svg[0]!.prompt).toContain("no text on packaging");
  });

  it("reads the film's photo as 4:5 and a plain slot as 3:2", async () => {
    const calls: ImageRequest[] = [];
    await fillPhotos(`<span class="k-film-mark k-photo"><img src="{{photo: the roastery}}" alt="r"></span><p>x</p><img src="{{photo: a cup}}" alt="c">`, about, async (r) => { calls.push(r); return made(); });
    expect(calls.map((c) => c.aspect)).toEqual(["4:5", "3:2"]);
  });

  it("keeps an unlabelled brand-colour plane, never an empty box, for a photograph that fails, is refused or has no picture model", async () => {
    const html = `${slot("the beans")}${slot("a cup")}${slot("the bag")}`;
    const results: (ImageResult | "throws")[] = [{ outcome: "error", reason: "refused" }, "throws", { outcome: "error", reason: "no-model" }];
    let i = 0;
    const out = await fillPhotos(html, about, async () => { const r = results[i++]!; if (r === "throws") throw new Error("boom"); return r; });
    expect(out.made).toBe(0);
    expect(out.html.match(/<span class="k-ph" aria-hidden="true" style="background:var\(--k-tint\)"><\/span>/g)).toHaveLength(3);
    expect(out.html).not.toContain("the beans");
    expect(out.html).not.toMatch(/<img\b[^>]*\{\{/);
    expect(sanitiseHtml(`<p>x</p>${out.html}`)).toContain('class="k-ph" aria-hidden="true"');
  });

  it("makes eight at most for a showcase and removes the rest with their figures, never a blank plane (owner 2026-12-03)", async () => {
    const make = vi.fn(async () => made());
    const out = await fillPhotos(Array.from({ length: 10 }, (_, i) => slot(`thing ${i}`)).join(""), about, make);
    expect(MAX_PHOTOS).toBe(8);
    expect(make).toHaveBeenCalledTimes(8);
    expect(out.made).toBe(8);
    expect(out.html).not.toContain("k-ph");
    expect(out.html.match(/<figure/g)).toHaveLength(8);
  });

  // @spec owner 2026-12-03: a car page of 45 slots kept 8 and left 37 blank
  it("ranks the first screen, then each item's first view, then its interior, before the rest", async () => {
    const car = (n: number) => `<section id="c${n}"><div class="l-ex">${slot(`car ${n} front`)}${slot(`car ${n} side`)}</div><div class="l-in">${slot(`car ${n} interior`)}</div></section>`;
    const html = `<header class="k-film"><span class="k-film-mark k-photo"><img src="{{photo: the showroom}}" alt="s"></span></header>${[1, 2, 3, 4, 5].map(car).join("")}`;
    const asks: string[] = [];
    const out = await fillPhotos(html, about, async (r) => { asks.push(r.prompt); return made(); });
    const got = asks.map((p) => /: (the showroom|car \d \w+)\./.exec(p)![1]).sort();
    expect(got).toEqual(["car 1 front", "car 1 interior", "car 2 front", "car 2 interior", "car 3 front", "car 4 front", "car 5 front", "the showroom"].sort());
    expect(out.html).not.toContain("side");
    expect(out.html).toContain('alt="car 4 front"');
  });

  it("turns a colour sample into a CSS chip with its colour and label, never a photo", async () => {
    const make = vi.fn(async () => made());
    const out = await fillPhotos(`<label class="swp">${slot("the swatch", "1/1").replace(`alt="the swatch"`, `alt="Paint sample, Midnight Black"`)}</label>${slot("a cup")}`, about, make);
    expect(make).toHaveBeenCalledTimes(1);
    expect(out.html).toMatch(/<span class="k-chip" role="img" aria-label="Paint sample, Midnight Black"[^>]*background:#12151c/);
    expect(sanitiseHtml(`<p>x</p>${out.html}`)).toContain('aria-label="Paint sample, Midnight Black"');
  });

  it("switches colours with photos: one generated shot per colour of the same product, up to twelve, a missing one's chip removed (owner 2026-12-03)", async () => {
    const group = (n: number) => `<section><div class="k-colours"><input type="radio" name="c${n}" id="c${n}a" checked><label for="c${n}a" style="--c:#111">Black</label><input type="radio" name="c${n}" id="c${n}b"><label for="c${n}b" style="--c:#eee">White</label><input type="radio" name="c${n}" id="c${n}c"><label for="c${n}c" style="--c:#b22">Red</label>${["black", "white", "red"].map((c) => `<figure class="k-shot k-colour-shot"><img src="{{photo: the same coupé ${n} in ${c}, three-quarter front}}" alt="${c}"></figure>`).join("")}</div>${slot(`coupé ${n} interior`)}</section>`;
    const found = { name: "fake", search: vi.fn(async (_q: string) => []) };
    const prompts: string[] = [];
    const out = await fillPhotos([1, 2, 3, 4, 5].map(group).join(""), about, async (r) => { prompts.push(r.prompt); return r.prompt.includes("coupé 1 in black") ? { outcome: "error", reason: "refused" } : made(); }, undefined, found);
    expect(prompts).toHaveLength(MAX_COLOUR_PHOTOS);
    expect(prompts.filter((p) => p.includes("interior"))).toHaveLength(5);
    expect(prompts.find((p) => p.includes("coupé 1 in red"))).toContain("the same model, angle, framing, setting and light");
    expect(found.search.mock.calls.every(([q]) => !/black|white|red/.test(q))).toBe(true);
    expect(out.html).not.toContain("k-ph");
    expect(out.html).not.toContain('id="c1a"');
    expect(out.html).toContain('<input checked type="radio" name="c1" id="c1b">');
    expect(out.html).toContain('id="c1c"');
    expect(out.html).not.toContain('id="c2b"');
    expect(out.html.match(/k-colour-shot/g)).toHaveLength(6);
    const safe = sanitiseHtml(`<p>x</p>${out.html}`)!;
    expect(safe).toMatch(/<input[^>]*type="radio"[^>]*id="c1b"/);
    expect(safe).toContain('<label for="c2a" style="--c:#111">Black</label>');
  });

  it("keeps every pinned-story photo ahead of a section's later shots when the cap bites (QA 2026-12-03)", async () => {
    const slides = ["green beans", "the roaster", "resting bags", "sealing a bag"].map((w) => `<span class="k-pin-slide"><img src="{{photo: ${w}}}" alt="${w}"><b>${w}</b></span>`).join("");
    const extra = Array.from({ length: 6 }, (_, i) => slot(`table shot ${i}`)).join("");
    const asked: string[] = [];
    await fillPhotos(`<section>${slot("the hero cup")}${extra}</section><section class="k-pin"><div class="k-pin-panel">${slides}</div></section>`, about, async (r) => { asked.push(r.prompt); return made(); });
    for (const w of ["green beans", "the roaster", "resting bags", "sealing a bag"]) expect(asked.some((p) => p.includes(w))).toBe(true);
  });

  it("keeps a set of cards whole when the cap bites, dropping a lone photo elsewhere instead (QA 2026-12-03: one bike card of six had no photo)", async () => {
    const card = (w: string) => `<div class="card">${slot(w)}<h3>${w}</h3></div>`;
    const lone = (w: string) => `<section><h2>${w}</h2>${slot(w)}</section>`;
    const html = `<section>${slot("the shop front")}</section><section>${["city bike", "single-speed bike", "gravel bike", "road bike", "kids bike", "folding bike"].map(card).join("")}</section>${lone("a wheel being trued")}${lone("the repair stand under the arch")}`;
    const asked: string[] = [];
    await fillPhotos(html, about, async (r) => { asked.push(r.prompt); return made(); });
    expect(asked).toHaveLength(MAX_PHOTOS);
    expect(asked.some((p) => p.includes("folding bike"))).toBe(true);
    expect(asked.some((p) => p.includes("repair stand under the arch"))).toBe(false);
  });

  it("never cuts a set of cards partway: when the sets alone pass the cap, a set loses its photos together (owner 2026-12-03)", async () => {
    const card = (w: string) => `<div class="card">${slot(w)}<h3>${w}</h3></div>`;
    const set = (n: string, k: number) => `<section>${Array.from({ length: k }, (_, i) => card(`${n} ${i + 1}`)).join("")}</section>`;
    const asked: string[] = [];
    const out = await fillPhotos(`<section>${slot("the shop front")}</section>${set("bike", 5)}${set("helmet", 4)}`, about, async (r) => { asked.push(r.prompt); return made(); });
    const helmets = asked.filter((p) => p.includes("helmet")).length, bikes = asked.filter((p) => p.includes("bike")).length;
    expect([0, 4]).toContain(helmets);
    expect([0, 5]).toContain(bikes);
    expect(out.html).not.toContain("{{photo");
  });

  it("gives an empty photo frame a slot named from the heading before it (QA 2026-12-03: a blank 16:9 band)", () => {
    expect(fillEmptyShots(`<h2>Follow the smell of roasting</h2><figure class="k-band-photo"><div class="k-shot" style="--k-ar:16/9"></div></figure>`))
      .toBe(`<h2>Follow the smell of roasting</h2><figure class="k-band-photo"><div class="k-shot" style="--k-ar:16/9"><img src="{{photo: Follow the smell of roasting}}" alt="Follow the smell of roasting"></div></figure>`);
    expect(fillEmptyShots(`<figure class="k-shot"><img src="{{photo: a cup}}" alt="a"></figure>`)).toBe(`<figure class="k-shot"><img src="{{photo: a cup}}" alt="a"></figure>`);
  });

  it("reads a product drawn in CSS boxes or SVG shapes, not a page of text", () => {
    expect(drawsThings(`<div class="car"><span class="bd"></span><span class="wh w1"></span><span class="wh w2"></span><span class="gl"></span><span class="hl"></span></div>`)).toBe(true);
    expect(drawsThings(`<svg viewBox="0 0 9 9">${"<rect/>".repeat(6)}</svg>`)).toBe(true);
    expect(drawsThings(`<p>Hi</p>${slot("a cup")}<span class="k-ph" aria-hidden="true"></span><span class="k-ph" aria-hidden="true"></span><span class="k-ph" aria-hidden="true"></span><span class="k-ph" aria-hidden="true"></span><span class="k-ph" aria-hidden="true"></span>`)).toBe(false);
  });

  it("gives a physical-things hero a photograph in place of the logo mark", async () => {
    const html = `<header class="k-film"><span class="k-film-mark"><img src="{{logo}}" alt=""></span><h1>Hi</h1></header><main>${slot("a cup")}</main>`;
    expect(heroPhoto(html, "a luxury car showroom")).toContain('<span class="k-film-mark k-photo"><img src="{{photo: a luxury car showroom}}" alt=""></span><h1>');
    const out = await fillPhotos(html, { ...about, subject: "A luxury car showroom" }, async () => made());
    expect(out.made).toBe(2);
    expect(out.html).not.toContain("{{logo}}");
    expect(heroPhoto(`<header class="k-film"><span class="k-film-mark k-photo"><img src="{{photo: x y z}}" alt=""></span></header>`, "q")).not.toContain("{{photo: q");
  });

  it("searches stock on what the business is, never on its brand name (QA 2026-12-03: Ember & Oak found corn on embers)", async () => {
    const asked: string[] = [];
    const found = { name: "fake", search: vi.fn(async (q: string, o?: { topic?: string }) => { asked.push(q, o?.topic ?? ""); return []; }) };
    await fillPhotos(`<main>${slot("Ember & Oak bags of coffee on a table")}</main>`, { ...about, business: "Ember & Oak", subject: "Ember & Oak website. A specialty coffee roastery" }, async () => made(), undefined, found);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.join(" ")).not.toMatch(/ember|oak/i);
    expect(asked.join(" ")).toContain("coffee");
  });

  it("skips an Openverse photo the look check says does not show its slot, and takes the next one", async () => {
    const pd = (title: string) => ({ bytes: PNG, mediaType: "image/png" as const, width: 1200, height: 800, title, creator: "Ana", license: "cc0" as const, sourceUrl: `https://commons.example/${title}` });
    const found = { name: "fake", search: vi.fn(async (_q: string) => [pd("corn"), pd("beans")]) };
    const looked: string[] = [];
    const out = await fillPhotos(`<main>${slot("roasted beans in a scoop")}</main><footer></footer>`, about, async () => made(), undefined, found, async (p) => { looked.push((p as unknown as { title: string }).title); return (p as unknown as { title: string }).title === "beans"; });
    expect(looked).toEqual(["corn", "beans"]);
    expect(out.stock.map((p) => p.title)).toEqual(["beans"]);
  });

  it("takes an Openverse photo first, then the generated one, and credits each used photo in the footer", async () => {
    const make = vi.fn(async (_r: { prompt: string }) => made());
    const pd = { bytes: PNG, mediaType: "image/png" as const, width: 1200, height: 800, title: "Beans <roasted>", creator: "Ana", license: "pdm" as const, sourceUrl: "https://commons.example/b" };
    const found = { name: "fake", search: vi.fn(async (q: string) => (q.includes("beans") ? [pd] : [])) };
    const out = await fillPhotos(`<main>${slot("roasted beans in a scoop")}${slot("a quiet corner")}</main><footer><p>Hi</p></footer>`, about, make, undefined, found);
    expect(out.made).toBe(2);
    expect(make).toHaveBeenCalledTimes(1);
    expect(make.mock.calls[0]![0].prompt).toContain("a quiet corner");
    expect(out.stock).toEqual([pd]);
    expect(out.html).toContain('<p class="k-muted k-credits">Photo credits: “Beans &lt;roasted&gt;” by Ana (public domain, commons.example)</p></footer>');
    expect(withCredits(out.html, [{ ...pd, title: "Cup", license: "cc0" }])).toContain("commons.example); “Cup” by Ana (CC0, commons.example)</p>");
  });

  it("puts the dark plane in the film's photo slot", async () => {
    const out = await fillPhotos(`<span class="k-film-mark k-photo"><img src="{{photo: the roastery}}" alt="r"></span>`, about, async () => ({ outcome: "error", reason: "refused" }));
    expect(out.html).toContain("var(--k-room-2)");
  });

  it("labels every slot of a draft", () => {
    expect(photoFallbacks(slot("the beans"))).toContain('<span class="k-ph">the beans</span>');
  });

  it("holds a page with eight raw photographs at their caps under HTML_MAX, after sanitising", async () => {
    setSharpForTests(null); // kept as sent, so the page is as large as it can be
    const big = Buffer.concat([PNG, Buffer.alloc(RAW_PHOTO_BYTES - 200, 7)]);
    const make = async () => ({ ...made(), images: [{ mediaType: "image/png" as const, bytes: big }] });
    const out = await fillPhotos(`<style>p{margin:0}</style>${Array.from({ length: 8 }, (_, i) => slot(`x ${i}`)).join("")}<p>hi</p>`, about, make);
    expect(out.made).toBe(Math.floor(RAW_PAGE_BYTES / big.length));
    expect(out.html.length).toBeGreaterThan(1_000_000);
    expect(out.html.length).toBeLessThan(HTML_MAX);
    expect(sanitiseHtml(out.html)).toContain("data:image/");
    expect(HTML_MAX).toBe(2_000_000);
    setSharpForTests(undefined);
  });

  it("keeps a raw photo with no sharp up to its own cap, drops one over it to a plane, and one past the page total", async () => {
    setSharpForTests(null);
    const pic = (n: number) => Buffer.concat([PNG, Buffer.alloc(n, 7)]);
    const sizes = [RAW_PHOTO_BYTES + 1, 160_000, 160_000];
    let i = 0;
    const make = async () => ({ ...made(), images: [{ mediaType: "image/jpeg" as const, bytes: pic(sizes[i++]!) }] });
    const html = sizes.map((_, n) => slot(`y ${n}`)).join("");
    const out = await fillPhotos(html, about, make, 250_000);
    expect(out.made).toBe(1);
    expect(out.bytes).toBeGreaterThan(PHOTO_MAX_BYTES);
    expect(out.html).toContain("data:image/jpeg;base64,");
    expect(out.html.match(/k-ph" aria-hidden/g)).toHaveLength(2);
    expect(PAGE_PHOTO_BYTES).toBeGreaterThanOrEqual(PHOTO_MAX_BYTES * MAX_PHOTOS);
    expect(RAW_PAGE_BYTES * 4 / 3).toBeLessThan(HTML_MAX - 200_000);
    setSharpForTests(undefined);
  });
});

describe("photoSlots and showsThings (owner 2026-12-03)", () => {
  it("counts slots and reads a business with physical things from its brief", () => {
    expect(photoSlots(`<main>${slot("a car")}<span class="k-film-mark k-photo"><img src="{{photo: the showroom}}" alt="s"></span><img src="{{logo}}"></main>`)).toBe(2);
    expect(photoSlots("<p>none</p>")).toBe(0);
    expect(showsThings("A luxury car showroom in Dubai")).toBe(true);
    expect(showsThings("Website for a bakery")).toBe(true);
    expect(showsThings("Payroll software for accountants")).toBe(false);
  });
});

describe("forModel", () => {
  it("swaps pictures and the kit for short tokens and puts the pictures back", async () => {
    const filled = (await fillPhotos(`<style>p{margin:0}</style>${slot("the beans")}<p>x</p>`, about, async () => made())).html;
    const stored = withKit(sanitiseHtml(filled))!;
    const seen = forModel(stored);
    expect(seen.html).not.toContain("base64");
    expect(seen.html).not.toContain("/*k:v1*/");
    expect(seen.html).toContain("{{kept:0}}");
    expect(seen.html.length).toBeLessThan(stored.length / 4);
    const edited = seen.html.replace("<p>x</p>", "<p>changed</p>");
    const back = seen.restore(edited);
    expect(back).toContain("<p>changed</p>");
    expect(back).toContain("data:image/");
    expect(forModel(back).html).toBe(edited);
    expect(seen.restore("{{kept:9}}")).toBe("{{kept:9}}");
  });
});
