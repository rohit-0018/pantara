// Real photographs for a website piece (owner 2026-12-02): slots are filled through the image port, a failure keeps a labelled panel, and a page
// that goes back to the model on a change keeps its pictures.
import { describe, it, expect, vi } from "vitest";
import { setSharpForTests } from "../../files";
import { fillPhotos, forModel, photoFallbacks, MAX_PHOTOS } from "../site-photos";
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

  it("makes four at most and planes the rest", async () => {
    const make = vi.fn(async () => made());
    const out = await fillPhotos(Array.from({ length: 6 }, (_, i) => slot(`thing ${i}`)).join(""), about, make);
    expect(MAX_PHOTOS).toBe(4);
    expect(make).toHaveBeenCalledTimes(4);
    expect(out.html.match(/<span class="k-ph" aria-hidden="true"/g)).toHaveLength(2);
  });

  it("puts the dark plane in the film's photo slot", async () => {
    const out = await fillPhotos(`<span class="k-film-mark k-photo"><img src="{{photo: the roastery}}" alt="r"></span>`, about, async () => ({ outcome: "error", reason: "refused" }));
    expect(out.html).toContain("var(--k-room-2)");
  });

  it("labels every slot of a draft", () => {
    expect(photoFallbacks(slot("the beans"))).toContain('<span class="k-ph">the beans</span>');
  });

  it("holds a page with four embedded photographs under HTML_MAX, after sanitising", async () => {
    setSharpForTests(null); // kept as sent, so the page is as large as it can be
    const big = Buffer.concat([PNG, Buffer.alloc(300_000, 7)]);
    const make = async () => ({ ...made(), images: [{ mediaType: "image/png" as const, bytes: big }] });
    const out = await fillPhotos(`<style>p{margin:0}</style>${Array.from({ length: 4 }, (_, i) => slot(`x ${i}`)).join("")}<p>hi</p>`, about, make);
    expect(out.html.length).toBeGreaterThan(200_000);
    expect(out.html.length).toBeLessThan(HTML_MAX);
    expect(sanitiseHtml(out.html)).toContain("data:image/");
    expect(HTML_MAX).toBe(2_000_000);
    setSharpForTests(undefined);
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
