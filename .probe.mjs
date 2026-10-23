import { chromium } from "playwright"; import fs from "fs";
const B = "http://localhost:3230", out = process.argv[2], paths = process.argv.slice(3);
const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1440, height: 1000 } }); const page = await ctx.newPage();
const errs = []; page.on("console", (m) => m.type() === "error" && errs.push(page.url() + " " + m.text().slice(0, 160)));
page.on("pageerror", (e) => errs.push(page.url() + " PAGEERROR " + e.message.slice(0, 160)));
await page.goto(B + "/enter", { timeout: 180000 });
await page.getByLabel(/email/i).first().fill("demo-northwind@demo.pantara.invalid");
await page.locator('input[type="password"]').first().fill("demo-password-not-for-real-use");
await page.locator('form button[type="submit"]').first().click();
await page.waitForURL((u) => !u.pathname.startsWith("/enter"), { timeout: 60000 });
for (const p of paths) {
  const name = p.replace(/[^a-z0-9]+/gi, "_") || "home";
  for (const w of [1440, 390]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 1000 });
    const r = await page.goto(B + p, { timeout: 180000 }); await page.waitForTimeout(1500);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    console.log(p, w, r.status(), "scrollW", sw);
    await page.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: true });
  }
}
console.log("ERRORS", errs.length); for (const e of errs.slice(0, 15)) console.log(e);
await br.close();
