// npm run bench:sites — the fixed Studio website benchmark (scripts/site-bench/README.md). On demand only: it spends model credit.
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser } from "playwright";
import { loadEnvFiles } from "../../src/core/env-files";
import { cardSpread, combine, compare, lowestOf, ratingSchema, report, scoreOf, type Box, type BriefResult, type Rating, type Rubric, type Summary } from "./lib";

loadEnvFiles();
const { env } = await import("../../src/core/env");
const { anthropic, billedInput } = await import("../../src/core/engine/anthropic");
const { workWithClaude } = await import("../../src/core/engine/work");
const { sanitiseHtml, PREVIEW_CSP } = await import("../../src/core/engine/html");
const { withKit, withPress, withGround, groundFor, POLISH_ASK } = await import("../../src/core/engine/site-craft");
const { withRuntime, withLogo, LOGO_SLOT } = await import("../../src/core/engine/site-runtime");
const { layerFor } = await import("../../src/core/engine/design-refs");
const { fillPhotos, photoFallbacks, photoSlots, showsThings, drawsThings, PHOTO_ASK, DRAW_ASK } = await import("../../src/core/engine/site-photos");
const { makeImage } = await import("../../src/core/engine/images");
const { photoFits } = await import("../../src/core/engine/photo-fit");

const HERE = new URL(".", import.meta.url).pathname;
const { values: a } = parseArgs({ options: {
  "rate-only": { type: "string" }, only: { type: "string" }, model: { type: "string" }, passes: { type: "string", default: "2" },
  out: { type: "string" }, baseline: { type: "string", default: join(HERE, "baseline.json") }, "save-baseline": { type: "boolean" }, photos: { type: "boolean" },
} });
type Brief = { id: string; company: string; objective: string; title: string; venture: string; criteria: string[] };
const briefs = (JSON.parse(readFileSync(join(HERE, "briefs.json"), "utf8")) as Brief[]).filter((b) => !a.only || a.only.split(",").includes(b.id));
const rubric = JSON.parse(readFileSync(join(HERE, "rubric.json"), "utf8")) as Rubric;
const raterModel = a.model ?? env().ENGINE_MODEL_CHEAP;
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const OUT = resolve(a.out ?? join("out", "site-bench", stamp));
mkdirSync(OUT, { recursive: true });
const spend = { in: 0, out: 0 };
const tally = (u?: { inputTokens: number; outputTokens: number }) => { spend.in += u?.inputTokens ?? 0; spend.out += u?.outputTokens ?? 0; };

// the harness's stand-in logo: a slab in the page's accent, never Pantara's mark
const standIn = (html: string) => {
  const accent = /--k-accent:\s*(oklch\([^)]*\)|#[0-9a-f]{3,8})/i.exec(html)?.[1] ?? "#555";
  return `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="8" y="8" width="84" height="84" rx="22" fill="${accent}"/><circle cx="38" cy="50" r="16" fill="#fff"/><rect x="58" y="30" width="16" height="40" rx="8" fill="#fff"/></svg>`).toString("base64")}`;
};

/** The make path of modules/studio/jobs.ts for a first site, minus the database: work, polish, photo slots, photos, logo, kit. */
async function make(b: Brief): Promise<string | null> {
  const req = { objective: b.objective, title: b.title, what: "A finished one-page website, ready to publish", scope: null, criteria: b.criteria, visual: false, site: "website" as const,
    company: b.company, project: null, venture: b.venture, ...(env().ENGINE_MODEL_SITE ? { model: env().ENGINE_MODEL_SITE } : {}) };
  const r = await workWithClaude(req); tally(r.usage);
  if (r.outcome !== "answered" || !r.html) { console.error(`${b.id}: no page (${r.outcome === "answered" ? "no html" : r.reason})`); return null; }
  const again = async (ask: string, page: string) => { const x = await workWithClaude({ ...req, change: { ask, size: "big", body: r.body, svg: null, meta: r.meta ?? null, html: page } }); tally(x.usage); return x.outcome === "answered" ? x.html ?? null : null; };
  let page = r.html;
  if (env().SITE_POLISH !== "off") { const next = await again(POLISH_ASK, page); if (next && next.length > page.length * 0.6 && sanitiseHtml(next)) page = next; }
  const drawn = drawsThings(page), had = photoSlots(page);
  if ((had < 2 || drawn) && showsThings(`${b.objective} ${b.title}`)) { const next = await again(drawn ? DRAW_ASK : PHOTO_ASK, page); if (next && (photoSlots(next) > had || (drawn && !drawsThings(next)))) page = next; }
  page = a.photos ? (await fillPhotos(page, { business: b.company, subject: `${b.objective}. ${b.title}`, colours: [] }, makeImage, undefined, undefined, photoFits)).html : photoFallbacks(page);
  const ground = layerFor(`${b.objective} ${b.venture}`, b.company)?.ground ?? groundFor(b.company);
  return withKit(sanitiseHtml(withLogo(withGround(withPress(page, b.company), ground), standIn(page), null)));
}

/** A stored page (studio_ai_works.html) is served as is; a raw model page goes through photo fallbacks, logo and kit first. */
const asStored = (html: string) => (/\{\{\s*(logo|photo)/.test(html) ? withKit(sanitiseHtml(withLogo(photoFallbacks(html), standIn(html), null)))
  : html.includes(LOGO_SLOT) ? withLogo(html, standIn(html), null)! : html); // a page stored since 2026-12-03 takes its logo when served

const FACTS = () => {
  const de = document.documentElement, parents: Element[] = [];
  const boxes = [...document.querySelectorAll(".k-surface, [class*='card'], .k-grid > *")].map((el) => {
    const r = el.getBoundingClientRect(), p = el.parentElement!;
    if (!parents.includes(p)) parents.push(p);
    return { group: `p${parents.indexOf(p)}`, top: Math.round(r.top + scrollY), h: Math.round(r.height) };
  });
  return { overflow: de.scrollWidth > de.clientWidth + 1, docHeight: de.scrollHeight, boxes, photoStandIns: document.querySelectorAll(".k-ph").length, images: document.images.length, h1: document.querySelectorAll("h1").length };
};

async function shoot(browser: Browser, served: string, dir: string) {
  const tiles: { label: string; jpg: Buffer }[] = []; const facts: Record<string, unknown> = {};
  for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]] as const) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.route("http://site.test/**", (r) => r.fulfill({ status: 200, body: served, headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": PREVIEW_CSP } }));
    await page.goto("http://site.test/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += Math.round(h * 0.8)) { await page.evaluate((t) => scrollTo(0, t), y); await page.waitForTimeout(120); } // one-shot entrances fire before the tiles
    for (const [label, y] of [["top", 0], ["middle", Math.max(0, (H - h) / 2)], ["end", Math.max(0, H - h)]] as const) {
      await page.evaluate((t) => scrollTo(0, t), y); await page.waitForTimeout(label === "top" ? 1800 : 900);
      const jpg = await page.screenshot({ type: "jpeg", quality: 72 });
      writeFileSync(join(dir, `${w}-${label}.jpg`), jpg); tiles.push({ label: `${w}px ${label}`, jpg });
    }
    const f = await page.evaluate(FACTS);
    facts[`overflow${w}`] = f.overflow; facts[`cardSpread${w}`] = cardSpread(f.boxes as Box[]);
    if (w === 1440) Object.assign(facts, { docHeight1440: f.docHeight, photoStandIns: f.photoStandIns, images: f.images, h1Count: f.h1 });
    await ctx.close();
  }
  return { tiles, facts };
}

const SYSTEM = "You are a strict studio art director rating a small business's website from screenshots: three at 1440px wide (top, middle, end) and three at 390px (phone). Score every rubric item 1 (meets the check), 0.5 (partly) or 0 (fails), each with one line of evidence naming what you see. The facts were measured in code and are true; where an item cites a fact, follow it. Judge only what the screenshots and facts show; be hard to please. Then list up to six concrete fixes, most important first.";

async function rate(brief: Brief | undefined, facts: unknown, tiles: { label: string; jpg: Buffer }[]): Promise<Rating> {
  const text = [`The brief: ${brief ? `${brief.company}. ${brief.objective}\n${brief.venture}` : "not given; judge relevance by the business the page itself presents."}`, `Measured facts: ${JSON.stringify(facts)}`,
    `Rubric:\n${rubric.items.map((i) => `- ${i.id}: ${i.check}`).join("\n")}\nGates (fail = true caps the score):\n${rubric.gates.map((g) => `- ${g.id}: ${g.check}`).join("\n")}`].join("\n\n");
  const content = [...tiles.flatMap((t) => [{ type: "text", text: t.label }, { type: "image", source: { type: "base64", media_type: "image/jpeg", data: t.jpg.toString("base64") } }]), { type: "text", text }];
  const res = await anthropic({ model: raterModel, max_tokens: 4000, temperature: 0, output_config: { format: { type: "json_schema", schema: ratingSchema(rubric) } }, system: SYSTEM, messages: [{ role: "user", content }] }, undefined, { background: true });
  if (!res.ok) throw new Error(`rater ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: Parameters<typeof billedInput>[0] & { output_tokens?: number } };
  tally({ inputTokens: billedInput(body.usage), outputTokens: body.usage?.output_tokens ?? 0 });
  const raw = (body.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
  return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as Rating;
}

const pages: { id: string; html: string | null }[] = a["rate-only"]
  ? readdirSync(a["rate-only"]).filter((f) => /\.html?$/.test(f)).map((f) => ({ id: basename(f).replace(/\.html?$/, ""), html: asStored(readFileSync(join(a["rate-only"]!, f), "utf8")) }))
  : [];
if (!a["rate-only"]) for (const b of briefs) { console.log(`making ${b.id}…`); pages.push({ id: b.id, html: await make(b) }); }

const browser = await chromium.launch();
const results: BriefResult[] = [];
try {
  for (const p of pages) {
    const dir = join(OUT, p.id); mkdirSync(dir, { recursive: true });
    if (!p.html) { results.push({ id: p.id, score: 0, passes: [], disagree: false, items: {}, gatesFailed: ["no page"], fixes: ["The engine made no page."], facts: null }); continue; }
    writeFileSync(join(dir, "stored.html"), p.html);
    const { tiles, facts } = await shoot(browser, withRuntime(p.html), dir);
    const ratings = await Promise.all(Array.from({ length: Math.max(1, Number(a.passes)) }, () => rate(briefs.find((b) => b.id === p.id), facts, tiles)));
    ratings.forEach((r, i) => writeFileSync(join(dir, `rating-${i + 1}.json`), JSON.stringify(r, null, 2)));
    const passes = ratings.map((r) => scoreOf(rubric, r));
    const items = Object.fromEntries(rubric.items.map((i) => [i.id, Math.round((ratings.reduce((t, r) => t + (Number(r.items?.[i.id]?.score) || 0), 0) / ratings.length) * 100) / 100]));
    results.push({ id: p.id, ...combine(passes), passes, items, gatesFailed: rubric.gates.filter((g) => ratings.some((r) => r.gates?.[g.id]?.fail)).map((g) => g.id), fixes: ratings[0]?.fixes ?? [], facts });
    console.log(`${p.id}: ${passes.join(" / ")}`);
  }
} finally { await browser.close(); }

const summary: Summary & { tokens: typeof spend } = { at: new Date().toISOString(), model: raterModel, briefs: results, lowest: lowestOf(results), tokens: spend };
const baseline = existsSync(a.baseline!) ? (JSON.parse(readFileSync(a.baseline!, "utf8")) as Summary) : null;
const cmp = compare(summary, baseline);
writeFileSync(join(OUT, "summary.json"), JSON.stringify({ ...summary, baseline: cmp }, null, 2));
writeFileSync(join(OUT, "report.md"), `${report(summary, rubric, cmp)}\n\nTokens (billed input / output): ${spend.in} / ${spend.out}.\n`);
if (a["save-baseline"]) writeFileSync(a.baseline!, JSON.stringify(summary, null, 2));
console.log(`${cmp.line}\nreport: ${join(OUT, "report.md")}`);
process.exit(cmp.fail ? 1 : 0);
