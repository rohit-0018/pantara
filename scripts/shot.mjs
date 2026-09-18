/* ─── shot.mjs — one rendered screen, to a file ───────────────────────────────
   Standing rule 2 says look at the rendered screen before calling anything
   done, and the MCP browser's screenshot waits for the page to be STABLE —
   which this product never is, because the Wire's tape, the Market's ticker and
   now the Wire's second hand all run forever. Every screenshot of an animated
   surface timed out. This takes the shot with `animations: "disabled"`, which
   is Playwright's own answer: it fast-forwards each animation to its end state
   rather than waiting for one that will not come.

     node scripts/shot.mjs http://localhost:3300/wire out.png [w] [h] [selector]
*/
import { chromium } from "playwright";
const [url, out, w = "1440", h = "900", sel] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto(url, { waitUntil: "networkidle" }).catch(() => {});
await p.waitForTimeout(1400);
if (sel) {
  const el = await p.$(sel);
  if (el) await el.screenshot({ path: out, animations: "disabled" });
  else console.log(`no element matched ${sel}`);
} else {
  await p.screenshot({ path: out, animations: "disabled", fullPage: process.env.FULL === "1" });
}
await b.close();
