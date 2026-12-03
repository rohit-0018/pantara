// Screenshots of a finished Studio website for its self-check (ADR-027): raw HTML in, PNG tiles at 1440 and 390 out, under reduced motion so no GPU is needed.
// SITE_SHOTS=off|local|cloudflare|service; tests use the fake (setShotsForTests). The production choice is Rohit's (design/14 ADR-027).
import { createRequire } from "node:module";
import { join } from "node:path";
import { env } from "../env";
import { log } from "../log";

export type Viewport = "desktop" | "phone";
export type Shot = { viewport: Viewport; /** share of the page's height the tile starts at */ at: number; png: Buffer };
/** `measure`: a function body run in the page at each viewport; what it returns comes back as that viewport's facts. */
export type Taken = { shots: Shot[]; facts: Partial<Record<Viewport, unknown>> };
export interface ShotPort { name: string; take(html: string, o?: { measure?: string }): Promise<Taken | null> }

export const VIEWPORTS: Record<Viewport, { width: number; height: number; dpr: number }> = { desktop: { width: 1440, height: 900, dpr: 1 }, phone: { width: 390, height: 844, dpr: 2 } };
export const TILES = [0, 0.4, 0.75];
const SHOT_TIMEOUT_MS = 30_000;

type Pw = { chromium: { launch(o: object): Promise<{ newContext(o: object): Promise<PwContext>; close(): Promise<void> }> } };
type PwPage = { route(u: string, f: (r: { abort(): Promise<void>; continue(): Promise<void>; request(): { url(): string } }) => Promise<void>): Promise<void>; setContent(h: string, o: object): Promise<void>; evaluate<T>(f: string | ((a: unknown) => T), a?: unknown): Promise<T>; screenshot(o: object): Promise<Buffer> };
type PwContext = { newPage(): Promise<PwPage>; close(): Promise<void> };

// never a static import: playwright is a devDependency and the production build must not need it
function loadPlaywright(): Pw | null {
  try { return createRequire(join(process.cwd(), "package.json"))("@playwright/test") as Pw; } catch { return null; }
}

/** This machine's Playwright Chromium: one launch a site, every request but data: refused. */
export function localShots(load: () => Pw | null = loadPlaywright): ShotPort {
  return {
    name: "local",
    async take(html, o = {}) {
      const pw = load();
      if (!pw) { log.warn("SITE_SHOTS=local but playwright is not installed: no screenshots"); return null; }
      const browser = await pw.chromium.launch({ headless: true });
      const timer = setTimeout(() => { void browser.close().catch(() => {}); }, SHOT_TIMEOUT_MS);
      try {
        const shots: Shot[] = []; const facts: Taken["facts"] = {};
        for (const [viewport, v] of Object.entries(VIEWPORTS) as [Viewport, (typeof VIEWPORTS)[Viewport]][]) {
          const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.dpr, reducedMotion: "reduce", javaScriptEnabled: true });
          const page = await ctx.newPage();
          await page.route("**/*", (r) => (r.request().url().startsWith("data:") ? r.continue() : r.abort()));
          await page.setContent(html, { waitUntil: "load", timeout: SHOT_TIMEOUT_MS });
          await page.evaluate("document.fonts.ready.then(() => true)");
          if (o.measure) facts[viewport] = await page.evaluate(`(() => { ${o.measure} })()`);
          const height = await page.evaluate<number>("document.documentElement.scrollHeight");
          for (const at of TILES) {
            const y = Math.max(0, Math.min(Math.round(height * at), height - v.height));
            if (shots.some((s) => s.viewport === viewport && Math.round(height * s.at) === y)) continue;
            shots.push({ viewport, at, png: await page.screenshot({ type: "png", fullPage: true, clip: { x: 0, y, width: v.width, height: Math.min(v.height, height) } }) });
          }
          await ctx.close();
        }
        return { shots, facts };
      } finally { clearTimeout(timer); await browser.close().catch(() => {}); }
    },
  };
}

// the hosted options wait on Rohit's decision (ADR-027): until one is built there is no port, so the page keeps the blind pass
const notYet = (name: string): null => { log.warn({ adapter: name }, "site screenshots: this adapter is not built yet (ADR-027)"); return null; };

let override: ShotPort | null | undefined;
/** The screenshot source, or null when SITE_SHOTS=off. */
export function shots(): ShotPort | null {
  if (override !== undefined) return override;
  const a = env().SITE_SHOTS;
  return a === "off" ? null : a === "local" ? localShots() : notYet(a);
}
export function setShotsForTests(p: ShotPort | null | undefined) { override = p; }
