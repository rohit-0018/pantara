import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const [route, y, out, w, h] = [process.argv[2], Number(process.argv[3] ?? 0), process.argv[4] ?? "shot", Number(process.argv[5] ?? 1440), Number(process.argv[6] ?? 900)];
const b = await chromium.launch(); const p = await b.newPage();
await p.setViewportSize({ width: w, height: h });
await p.goto(BASE + route, { waitUntil: "networkidle" });
await p.waitForTimeout(2600);
if (y) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(700); }
await p.screenshot({ path: `/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/5d246f29-2638-4613-b4e8-262ea51098ce/scratchpad/${out}.png` });
await b.close();
