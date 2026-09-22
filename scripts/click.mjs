/* ⛔ ROUND ELEVEN · B1 · WHAT A FILTER CLICK COSTS, AT 4x CPU.
   usage: node scripts/click.mjs /market "Open now" [cpu] */
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const [route = "/market", label = "Open now", cpu = "4"] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(cpu) });
await p.goto(BASE + route, { waitUntil: "networkidle" }).catch(() => {});
await p.waitForTimeout(1500);
const r = await p.evaluate(async (label) => {
  const el = [...document.querySelectorAll("a,button")].find((n) => n.textContent.trim().startsWith(label));
  if (!el) return { err: "no control named " + label };
  let longest = 0, blocked = 0;
  const po = new PerformanceObserver((l) => {
    for (const e of l.getEntries()) { longest = Math.max(longest, e.duration); blocked += Math.max(0, e.duration - 50); }
  });
  po.observe({ entryTypes: ["longtask"] });
  let last = performance.now(), muts = 0;
  const mo = new MutationObserver((ms) => { muts += ms.length; last = performance.now(); });
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  const t0 = performance.now();
  el.click();
  await new Promise((r) => setTimeout(r, 12000));
  po.disconnect(); mo.disconnect();
  return { longest: Math.round(longest), blocked: Math.round(blocked), muts, settled: Math.round(last - t0) };
}, label);
console.log(`\n  ${route} · "${label}" at ${cpu}x CPU`);
if (r.err) console.log("  " + r.err);
else console.log(`    longest single task   ${r.longest}ms\n    main thread blocked   ${r.blocked}ms\n    still mutating until  ${r.settled}ms\n    mutations             ${r.muts}\n`);
await b.close();
