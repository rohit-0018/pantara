import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
await p.goto(`${BASE}/market`, { waitUntil: "networkidle" });
await p.waitForTimeout(700);
const w = () => p.evaluate(() => [...document.querySelectorAll(".fb-seg")].map(e => Math.round(e.getBoundingClientRect().width)));
console.log("by money:", JSON.stringify(await w()));
await p.locator(".fb-by button").nth(1).click();
await p.waitForTimeout(900);
console.log("by jobs :", JSON.stringify(await w()));
await p.screenshot({ path: "/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/42097f6a-8bc5-4247-9c08-9510a7bbbcc2/scratchpad/fb2.png", clip: { x: 300, y: 600, width: 900, height: 140 } });
await p.close(); await b.close();
