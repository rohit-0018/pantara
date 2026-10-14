/* ─── drive-consent.mjs — §M7's CONSENT OVER REACH, WALKED BY HAND ───────────
   Opens the Life deck as the signed-in account and steps through it until it
   meets somebody whose own contact rule excludes her, then reads what the deck
   offers. Kept as a script because the claim is "the messaging layer reads the
   rule", and the only proof of that is the control changing.
*/
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto(`${BASE}/life?preview=1`, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
await p.evaluate(() => [...document.querySelectorAll(".fmt-opt")].find(e=>e.textContent.trim()==="Swipe")?.click());
await p.waitForTimeout(700);
for (let i = 0; i < 8; i++) {
  /* ⛔ THE TOP CARD IS NOT THE FIRST `.sw-card`. `Behind` renders BEFORE `Top`
     in the JSX so the next card is first in the DOM — and reading
     `querySelector(".pc-reach")` was reading the card UNDER the one on screen.
     Same class of mistake as reading the first money card. */
  const r = await p.evaluate(() => {
    const top = document.querySelector(".sw-card:not(.sw-behind)");
    return {
    who: top?.querySelector(".pc-who b")?.textContent,
    rule: top?.querySelector(".pc-reach")?.textContent?.trim().slice(0, 78),
    shut: !!top?.querySelector(".pc-reach[data-shut]"),
    btn: [...document.querySelectorAll(".sw-act")].map(e=>e.textContent.trim()).join(" / "),
    disabled: [...document.querySelectorAll(".sw-act")].map(e=>e.disabled).join(","),
    verdict: top?.querySelector(".sw-verdict[data-yes]")?.textContent,
  }; });
  console.log(`${r.shut ? "✗" : "✓"} ${r.who} — ${r.rule}\n    buttons: ${r.btn}  disabled=[${r.disabled}]  verdict="${r.verdict}"`);
  if (r.shut) break;
  await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(450);
}
await b.close();
