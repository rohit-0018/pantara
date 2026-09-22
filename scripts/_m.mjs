import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(`${BASE}/market`, { waitUntil: "networkidle" });
await p.waitForTimeout(600);
const r = await p.evaluate(() => {
  const main = document.querySelector("main") || document.body;
  const all = [...main.querySelectorAll(".fig, .display")].filter(e => !e.querySelector(".fig,.display"));
  const numeric = all.filter(e => /^[£−-]?[\d,.]+[kmb%]?$/i.test((e.textContent||"").trim()));
  const isAnim = (e) => !!(e.closest("[data-figure]") || e.hasAttribute("data-figure"));
  const still = numeric.filter(e=>!isAnim(e));
  return { href: location.href, title: document.title,
    total: numeric.length, animated: numeric.length - still.length,
    still: still.map(e => [e.textContent.trim().slice(0,9), (e.parentElement?.innerText||"").replace(/\n/g," ").slice(0,34)]).slice(0,14),
    anims: [...new Set([...main.querySelectorAll("*")].map(e=>getComputedStyle(e).animationName).filter(n=>n&&n!=="none"))],
    heads: [...main.querySelectorAll("h1,h2")].map(e=>e.textContent.trim().slice(0,34)).slice(0,8),
  };
});
console.log(JSON.stringify(r, null, 1));
await p.close(); await b.close();
