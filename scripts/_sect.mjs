import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3300" + process.argv[2], { waitUntil: "networkidle" }); await p.waitForTimeout(900);
console.log(await p.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll("section, .lbl, [class*=panel]")) {
    const r = el.getBoundingClientRect();
    if (r.height < 120) continue;
    const h = el.querySelector("h2, .lbl")?.textContent?.trim() || (el.textContent||"").trim().slice(0, 40);
    out.push(`${String(Math.round(r.height)).padStart(5)}px  ${h.slice(0, 52)}`);
  }
  return [...new Set(out)].join("\n");
}));
await b.close();
