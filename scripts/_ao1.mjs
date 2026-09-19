import { chromium } from "playwright";
/* ⛔ AO1's OWN NUMBERS, RE-DRIVEN. His complaint was measured before this round
   as: 6.5 screens on desktop, 11.6 on a phone, 68% of text under 13px, and the
   only labelled control above the fold on mobile being "Set a picture". */
const b = await chromium.launch();
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:3300/record/ines", { waitUntil: "networkidle" });
  await p.waitForTimeout(900);
  const r = await p.evaluate((fold) => {
    const H = document.documentElement.scrollHeight;
    let small = 0, all = 0, smallCh = 0, allCh = 0;
    const tall = {};
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walk.nextNode())) {
      if (!n.textContent?.trim()) continue;
      const el = n.parentElement; if (!el) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      const len = n.textContent.trim().length;
      all++; allCh += len;
      if (fs < 13) { small++; smallCh += len; }
      const k = String(fs); tall[k] = (tall[k] || 0) + len;
    }
    const labelled = [...document.querySelectorAll("a,button")]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.top < fold && r.bottom > 0 && (e.textContent||"").trim().length > 2; })
      .map((e) => (e.textContent||"").trim().slice(0, 28));
    const life = document.body.innerText.includes("Pantara Life");
    return { screens: +(H / fold).toFixed(1), small: Math.round((small / all) * 100),
      smallCh: Math.round((smallCh / allCh) * 100),
      tall: Object.entries(tall).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k}px ${Math.round(v / allCh * 100)}%`),
      labelled: [...new Set(labelled)].slice(0, 6), life };
  }, h);
  console.log(`${w}×${h}  ${r.screens} screens · ${r.small}% of NODES under 13px · ${r.smallCh}% of CHARACTERS · "Pantara Life": ${r.life}`);
  console.log(`         by size: ${r.tall.join(" · ")}`);
  console.log(`         controls above the fold: ${r.labelled.join(" | ") || "none"}`);
  await p.close();
}
await b.close();
