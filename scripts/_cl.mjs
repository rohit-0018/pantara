import { chromium } from "playwright";
const route = process.argv[2];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3300" + route, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
const r = await p.evaluate(() => {
  const out = {};
  for (const el of document.querySelectorAll("body *")) {
    if (!el.checkVisibility?.()) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    const cs = getComputedStyle(el);
    const small = r.width <= 340 && r.height <= 220;
    const hasBorder = ["Top","Right","Bottom","Left"].some((s)=>parseFloat(cs["border"+s+"Width"])>0 && cs["border"+s+"Style"]!=="none");
    const pcs = el.parentElement ? getComputedStyle(el.parentElement) : null;
    const hasGround = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== pcs?.backgroundColor;
    const hasText = /\S/.test(el.textContent||"");
    const short = Math.min(r.width, r.height);
    if (small && (hasBorder||hasGround) && hasText && short >= 24) {
      const k = `${el.tagName} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent||"").trim().slice(0,30)}"`;
      out[k] = (out[k]||0)+1;
    }
  }
  return out;
});
const e = Object.entries(r);
console.log(e.reduce((t,[,n])=>t+n,0), "clutter objects");
console.log(e.map(([k,n])=>`${String(n).padStart(3)} × ${k}`).join("\n"));
await b.close();
