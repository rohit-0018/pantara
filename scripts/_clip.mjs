import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: Number(process.argv[5]||1440), height: Number(process.argv[6]||900) } });
await p.goto(process.argv[2], { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
const box = await p.evaluate((t) => {
  const h = [...document.querySelectorAll("h1,h2,h3")].find((x) => x.textContent?.includes(t));
  const sec = h?.closest("section") ?? h?.parentElement;
  if (!sec) return null;
  const r = sec.getBoundingClientRect();
  return { x: Math.max(0, r.left - 10), y: Math.max(0, r.top + scrollY - 10), width: Math.min(1400, r.width + 20), height: Math.min(1400, r.height + 20) };
}, process.argv[4]);
if (!box) { console.log("not found"); } else {
  await p.screenshot({ path: process.argv[3], clip: box, fullPage: true });
  console.log("clipped", JSON.stringify(box));
}
await b.close();
