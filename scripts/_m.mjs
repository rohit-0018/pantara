import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3300/", { waitUntil: "networkidle" });
const r = await p.evaluate(() => {
  const figs = [...document.querySelectorAll(".fig, .display")].filter(e => /^[£$]?[\d,.]+[kmb%]?$/i.test((e.textContent||"").trim()));
  const animated = [...document.querySelectorAll("[data-figure]")];
  return {
    href: location.href, title: document.title,
    docH: document.documentElement.scrollHeight,
    numericFigs: figs.length,
    withDataFigure: animated.length,
    sections: document.querySelectorAll("section").length,
    anims: [...new Set([...document.querySelectorAll("*")].map(e=>getComputedStyle(e).animationName).filter(n=>n&&n!=="none"))],
    heads: [...document.querySelectorAll("h1,h2")].map(e=>e.textContent.trim().slice(0,40)).slice(0,10),
  };
});
console.log(JSON.stringify(r, null, 1));
await p.close(); await b.close();
