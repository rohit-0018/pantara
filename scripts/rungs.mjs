/* ⛔ WHICH RUNGS ACTUALLY RENDER, PER PAGE — the oracle counts them but does
   not say WHICH, and "six rungs" is not actionable until you know which six. */
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const ROUTES = ["/", "/market", "/wire", "/work", "/inbox", "/record", "/money", "/make",
  "/race", "/societies", "/trust", "/premium", "/workroom", "/consensus", "/network", "/life"];
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const tally = new Map();
for (const r of ROUTES) {
  await p.goto(BASE + r, { waitUntil: "networkidle" }).catch(() => {});
  const sizes = await p.evaluate(() => {
    const seen = new Map();
    for (const el of document.querySelectorAll("*")) {
      const t = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!t) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const px = Math.round(parseFloat(cs.fontSize) * 10) / 10;
      seen.set(px, (seen.get(px) ?? 0) + 1);
    }
    return [...seen].sort((a, z) => a[0] - z[0]);
  });
  console.log(`${r.padEnd(12)} ${sizes.length} rungs  ` + sizes.map(([s, n]) => `${s}×${n}`).join(" "));
  for (const [s, n] of sizes) tally.set(s, (tally.get(s) ?? 0) + n);
}
console.log("\n  product-wide:", [...tally].sort((a, z) => a[0] - z[0]).map(([s, n]) => `${s}×${n}`).join("  "));
await b.close();
