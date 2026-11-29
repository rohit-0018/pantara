// Every screen, in a real browser (design/34 deep check): signs in as the seeded local owner (seed:local, seed:demo, seed:me), opens each
// member and public route and up to three of each detail page linked from them, at desktop and phone widths, and writes what it finds:
// page errors, console errors, failed same-site requests, broken images, sideways overflow, and words that should never show.
// Usage: BASE=http://localhost:3400 npx tsx tests/live/screens-walk.ts   (a local build over the local database; never production)
import { chromium, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3400";
if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(BASE)) throw new Error("local only");
const OUT = ".data/live/screens"; mkdirSync(OUT, { recursive: true });
const ROUTES = process.env.WALK_ONLY ? process.env.WALK_ONLY.split(",") : ["/wire", "/studio", "/studio/made", "/studio/templates", "/studio/insights", "/studio/analytics", "/projects", "/work", "/market", "/market/saved",
  "/jobs/new", "/inbox", "/inbox/requests", "/money", "/notifications", "/settings", "/premium", "/prices", "/directory", "/directory/shortlist", "/search",
  "/seo", "/seo/ai", "/seo/site", "/societies", "/societies/new", "/capital", "/promises", "/trust", "/help", "/assistant", "/record", "/start", "/verify", "/network", "/race",
  "/ops", "/ops/members", "/ops/money", "/ops/faults", "/ops/checks", "/ops/audit", "/ops/reports", "/ops/tickets", "/ops/settings"];
const DETAIL = [/^\/jobs\/[^/]+$/, /^\/projects\/[^/]+$/, /^\/record\/[^/]+$/, /^\/record\/[^/]+\/history$/, /^\/inbox\/[^/]+$/, /^\/studio\/[^/]+$/, /^\/studio\/[^/]+\/ai\/[^/]+$/,
  /^\/societies\/[^/]+$/, /^\/wire\/[^/]+$/, /^\/money\/invoices\/[^/]+$/, /^\/money\/[^/]+$/, /^\/with\/[^/]+$/, /^\/assistant\/[^/]+$/, /^\/ops\/members\/[^/]+$/, /^\/jobs\/[^/]+\/edit$/];
const BAD = [/\bNaN\b/, /\bundefined\b/, /\[object Object\]/, /Invalid Date/, /\bnull\b(?! ?[-:])/];
type Finding = { url: string; width: number; status: number; kinds: string[] };

async function visit(page: Page, url: string, width: number): Promise<{ f: Finding; links: string[] }> {
  const errs: string[] = [];
  const onErr = (e: Error) => errs.push(`pageerror: ${e.message.slice(0, 200)}`);
  const onCon = (m: import("@playwright/test").ConsoleMessage) => { if (m.type() === "error" && !/favicon|Download the React DevTools/.test(m.text())) errs.push(`console: ${m.text().slice(0, 200)}`); };
  const onRes = (r: import("@playwright/test").Response) => { const u = new URL(r.url()); if (u.origin === new URL(BASE).origin && r.status() >= 400 && !u.pathname.startsWith("/_next/static")) errs.push(`http ${r.status()} ${u.pathname}`); };
  page.on("pageerror", onErr); page.on("console", onCon); page.on("response", onRes);
  let status = 0;
  try { status = (await page.goto(BASE + url, { waitUntil: "networkidle", timeout: 45_000 }))?.status() ?? 0; } catch (e) { errs.push(`goto: ${(e as Error).message.slice(0, 120)}`); }
  await page.waitForTimeout(Number(process.env.WALK_WAIT ?? 600));
  const seen = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src && !i.src.startsWith("data:")).map((i) => i.src).slice(0, 3),
    text: document.body.innerText,
    links: [...document.querySelectorAll("a[href]")].map((a) => (a as HTMLAnchorElement).getAttribute("href")!).filter((h) => h.startsWith("/")),
    path: location.pathname,
  })).catch(() => ({ overflow: 0, broken: [], text: "", links: [], path: url }));
  page.off("pageerror", onErr); page.off("console", onCon); page.off("response", onRes);
  const kinds = [...new Set(errs)];
  if (seen.overflow > 2) kinds.push(`overflow ${seen.overflow}px`);
  for (const b of seen.broken) kinds.push(`broken image ${b.slice(0, 120)}`);
  for (const re of BAD) { const m = seen.text.match(new RegExp(`.{0,40}${re.source}.{0,40}`)); if (m) kinds.push(`text "${m[0].replace(/\s+/g, " ")}"`); }
  if (/This page could not be found|Application error|Something went wrong/i.test(seen.text)) kinds.push(`error page: ${seen.text.slice(0, 80).replace(/\s+/g, " ")}`);
  if (seen.path !== url.split("?")[0]) kinds.push(`went to ${seen.path}`);
  await page.screenshot({ path: `${OUT}/${width}${url.replace(/[/?=&]/g, "_") || "_root"}.png` });
  return { f: { url, width, status, kinds }, links: seen.links };
}

const browser = await chromium.launch();
const found: Finding[] = [];
for (const width of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 844 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/enter`);
  await page.getByLabel("Email").fill(process.env.WALK_EMAIL ?? "dev-owner@example.test");
  await page.getByLabel("Password").fill(process.env.WALK_PASSWORD ?? "");
  await page.getByRole("button", { name: /sign in|continue|enter/i }).first().click();
  await page.waitForURL((u) => !u.pathname.startsWith("/enter"), { timeout: 30_000 });
  const queue = [...ROUTES], done = new Set<string>(), perPattern = new Map<RegExp, number>();
  while (queue.length) {
    const url = queue.shift()!;
    if (done.has(url)) continue; done.add(url);
    const { f, links } = await visit(page, url, width);
    found.push(f); console.log(`${width} ${f.status} ${url} ${f.kinds.length ? "· " + f.kinds.join(" | ") : "ok"}`);
    if (width !== 1440 || process.env.WALK_ONLY) continue; // the phone walk repeats the same pages
    for (const l of links) {
      const path = l.split("#")[0]!.split("?")[0]!;
      const re = DETAIL.find((r) => r.test(path));
      if (!re || done.has(path) || queue.includes(path)) continue;
      if ((perPattern.get(re) ?? 0) >= 3) continue;
      perPattern.set(re, (perPattern.get(re) ?? 0) + 1); queue.push(path);
    }
  }
  if (width === 1440) ROUTES.splice(0, ROUTES.length, ...done);
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/findings.json`, JSON.stringify(found, null, 1));
console.log(`\n${found.length} pages, ${found.filter((f) => f.kinds.length).length} with findings`);
