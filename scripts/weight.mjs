/* ─── ROUND 38 · N2(c) · WHAT THE HEAVIEST LIST COSTS A SIGNED-IN MEMBER ────

   ⛔ **THE ROW ASKS FOR A MEASUREMENT, NOT A CODE REVIEW: "the heaviest list's
   byte weight, for a SIGNED-IN member, written down before and after."**

   ⚑ **MEASURED IN DEV, AND THAT IS A STATED CHOICE.** *The row names the trap:
   `signIn` cannot complete against a production build, because `shipping()` is
   true under `NODE_ENV=production`, nothing is sent, `.data/last-code.json` is
   never written and the code cannot be read back.* **So the honest options were
   dev, or a build with a cookie carried in by hand — and a cookie carried in by
   hand measures a session this product did not issue.** *Dev it is, and the
   figures are dev figures: they carry the unminified bundle and are useless as
   an absolute. **The comparison is the measurement.***

     npm run weight                                                          */
import { chromium } from "playwright";
import { BASE, aim, signIn } from "./_base.mjs";
await aim();

/* ⛔ AND THE OPENED RUNG IS MEASURED BESIDE THE CLOSED ONE. *A way past that
   costs nothing at rest and everything on a press is still a cost, and the
   control's label — "Show 180" — is a promise about it.* */
const ROUTES = ["/market", "/market?more=180", "/market/open", "/wire", "/work"];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx.addCookies(await signIn(browser));
const p = await ctx.newPage();

const rows = [];
for (const r of ROUTES) {
  let bytes = 0, docBytes = 0, n = 0;
  const on = async (res) => {
    try {
      const b = (await res.body()).length;
      bytes += b; n++;
      if (res.url().endsWith(r) || res.request().resourceType() === "document") docBytes += b;
    } catch { /* a redirect or a cached response has no body */ }
  };
  p.on("response", on);
  await p.goto(`${BASE}${r}`, { waitUntil: "networkidle", timeout: 40000 }).catch(() => {});
  await p.waitForTimeout(800);
  p.off("response", on);
  const nodes = await p.evaluate(() => document.querySelectorAll("*").length);
  rows.push({ r, kb: Math.round(bytes / 1024), docKb: Math.round(docBytes / 1024), n, nodes });
}
await browser.close();

console.log(`\n  WEIGHT — signed in, in dev. The comparison is the measurement, never the absolute.\n`);
for (const x of rows)
  console.log(`    ${x.r.padEnd(16)} ${String(x.kb).padStart(6)} kB over ${String(x.n).padStart(3)} responses · document ${String(x.docKb).padStart(5)} kB · ${String(x.nodes).padStart(5)} nodes`);
console.log("");
process.exit(0);
