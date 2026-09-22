import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const route = process.argv[2], W = Number(process.argv[3]||1440);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: 900 } });
const errs=[]; p.on("pageerror",e=>errs.push(String(e).slice(0,180)));
await p.goto(BASE +route, { waitUntil:"networkidle" });
await p.waitForTimeout(2200);
const H = await p.evaluate(()=>document.documentElement.scrollHeight);
let i=0;
for (let y=0;y<Math.min(H,9000);y+=880){
  await p.evaluate(yy=>scrollTo({top:yy,behavior:"instant"}),y); await p.waitForTimeout(420);
  await p.screenshot({path:`/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/cd64b3c7-a3f9-49cb-99f1-7b65e91e28a2/scratchpad/r${String(i).padStart(2,"0")}.png`}); i++;
}
console.log(route,"H",H,"shots",i,"errs",errs.join("|")||"none");
await b.close();
