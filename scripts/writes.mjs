/* ⛔ ROUND ELEVEN · B1 · WRITES PER SECOND AT REST.
   The brief's own instruction: drive it to fail BEFORE the fix, then after.
   A number that does not move means the cause was something else.
   usage: node scripts/writes.mjs /market [seconds] */
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const route = process.argv[2] ?? "/market";
const secs = Number(process.argv[3] ?? 10);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(BASE + route, { waitUntil: "networkidle" }).catch(() => {});
await p.waitForTimeout(1200);
const r = await p.evaluate(async (secs) => {
  const hits = new Map();
  const obs = new MutationObserver((ms) => {
    for (const m of ms) {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      const tag = el ? `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className ?? "").trim().split(" ")[0]}` : "?";
      const k = `${m.type}${m.attributeName ? ":" + m.attributeName : ""}  ${tag}`;
      hits.set(k, (hits.get(k) ?? 0) + 1);
    }
  });
  obs.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  const anims = document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations === Infinity).length;
  await new Promise((r) => setTimeout(r, secs * 1000));
  obs.disconnect();
  const total = [...hits.values()].reduce((a, x) => a + x, 0);
  return { total, perSec: +(total / secs).toFixed(1), anims, top: [...hits].sort((a, z) => z[1] - a[1]).slice(0, 6) };
}, secs);
console.log(`\n  ${route} — ${r.total} DOM mutations in ${secs}s at rest = ${r.perSec}/s`);
console.log(`  never-ending animations: ${r.anims}\n`);
for (const [k, n] of r.top) console.log(`    ${String(n).padStart(5)}  ${k}`);
console.log();
await b.close();
