import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const r of ["/", "/welcome"]) {
  await p.goto("http://localhost:3300" + r, { waitUntil: "networkidle" });
  await p.waitForTimeout(1600);
  const o = await p.evaluate(() => {
    const h1 = document.querySelector("h1");
    return {
      innerText: h1?.innerText,
      textContent: h1?.textContent,
      height: document.documentElement.scrollHeight,
      words: (document.body.innerText.match(/\S+/g) || []).length,
    };
  });
  console.log(r, JSON.stringify(o, null, 1));
}
await b.close();
