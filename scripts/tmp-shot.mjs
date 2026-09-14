import { chromium } from "playwright";
const [route, y, out] = [process.argv[2], Number(process.argv[3] ?? 0), process.argv[4] ?? "shot"];
const b = await chromium.launch(); const p = await b.newPage();
await p.setViewportSize({ width: 1440, height: 900 });
await p.goto("http://localhost:3300" + route, { waitUntil: "networkidle" });
await p.waitForTimeout(1200);
if (y) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(700); }
await p.screenshot({ path: `/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/5d246f29-2638-4613-b4e8-262ea51098ce/scratchpad/${out}.png` });
await b.close();
