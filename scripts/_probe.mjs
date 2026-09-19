import { chromium } from "playwright";
const b = await chromium.launch();
for (const W of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: W, height: 900 } });
  await p.goto("http://localhost:3300/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1800);
  const o = await p.evaluate(() => {
    const n = (s) => (s||"").replace(/\s+/g," ").trim();
    const h1 = document.querySelector("h1");
    return { it: n(h1.innerText), same: n(h1.innerText) === n(h1.textContent) };
  });
  console.log(W, o.same ? "MATCH" : "DIFFER", "·", o.it);
  await p.close();
}
await b.close();
