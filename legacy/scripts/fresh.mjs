/* ─── ROUND 31 · P3 · A FRESH RECORD LOOKS FRESH ────────────────────────────

   ⛔ **THE ROW'S END:** *"On a store whose migrations have run and which holds
   nothing but the one member who just signed up, a member walking the product
   is never shown a person, job, society, settlement or money total that does
   not exist."*

   > # ⛔ **`npm run empty` CANNOT SEE THIS, AND IT LOOKS LIKE IT CAN.**
   > *It mints a new handle and then reads its places off the page's own
   > `a.rail-item` hrefs — **the rail-only reading of the row**, running as a
   > link inside the walk, green constantly.* ⛔ **And it runs against whatever
   > store the dev server holds, which on this machine is the SEEDED
   > `.data/pantara`: a new member with no rows is not an empty record.**

   ⚑ **SO THIS ONE BRINGS ITS OWN STORE AND ITS OWN SERVER.** *A temp
   `PANTARA_DB_DIR`, the migrations run into it, one real member joined through
   the real door, and every route the tree serves walked.* **43 routes, not six.**

   ⛔ **AND THE SECOND ASSERTION IS THE ONE A NAIVE EMPTYING FAILS:** *`network`,
   `atlas`, `match` and `tuning` derive whole populations from
   `MEMBER_BY_HANDLE`, which is where emptying produces `NaN` rather than a
   sentence.* **Nothing may read `undefined`, `NaN`, `Infinity` or
   `[object Object]` — the same rule `npm run empty` carries, applied to every
   route instead of six.**

     npm run fresh                                                          */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer as probe } from "node:net";

const free = () => new Promise((r) => { const s = probe(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const findings = [];
const kids = [];
const tmps = [];
const done = (c) => { for (const k of kids) { try { k.kill("SIGTERM"); } catch {} } for (const d of tmps) { try { rmSync(d, { recursive: true, force: true }); } catch {} } process.exit(c); };

if (!existsSync(".next/BUILD_ID")) {
  console.log("\n  ⛔ COULD NOT MEASURE — no production build. `npm run build` first; this gate drives the mode that ships.\n");
  done(2);
}

/* ─── THE ROUTES, DERIVED FROM THE TREE ─────────────────────────────────────
   ⛔ *Never a typed list: `BRIEF-31` `P3`'s own numbers moved while the brief was
   being written, and a list here is a stale fact wearing a gate's clothes.* */
const routes = [];
const walk = (dir, url) => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    if (f.isDirectory()) walk(join(dir, f.name), `${url}/${f.name}`);
    else if (f.name === "page.tsx") routes.push(url || "/");
  }
};
walk("src/app", "");

const DIR = mkdtempSync(join(tmpdir(), "pantara-fresh-")); tmps.push(DIR);
const PORT = await free();
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], {
  env: { ...process.env, PANTARA_DB_DIR: DIR, NODE_ENV: "production" },
  stdio: ["ignore", "pipe", "pipe"],
});
kids.push(srv);
let up = false;
for (let i = 0; i < 60 && !up; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  if (i % 10 === 9) console.log(`  … fresh — waiting for a server on an empty store (${(i + 1) * 2}s)`);
  up = await fetch(`http://127.0.0.1:${PORT}/welcome`, { signal: AbortSignal.timeout(8000) }).then(() => true).catch(() => false);
}
if (!up) { console.log("\n  ⛔ COULD NOT MEASURE — the server on the empty store never came up.\n"); done(2); }

const BASE = `http://127.0.0.1:${PORT}`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const page = await ctx.newPage();

/* ⛔ ONE REAL MEMBER, THROUGH THE REAL DOOR. *Round 25: a gate that signs in as
   a character is asserting facts about scenery.* */
const h = `fresh${Date.now().toString(36)}`;
const joined = await page.request.post(`${BASE}/api/join`, {
  headers: { "x-forwarded-for": "10.95.1.1" },
  data: { handle: h, email: `${h}@pantara.test`, password: "a gate drives the product",
          kind: "person", picked: ["SC"], capital: "none",
          consent: { record: "public", card: "private", contact: "members" } },
});
if (joined.status() !== 200) {
  console.log(`\n  ⛔ COULD NOT MEASURE — the door refused the join on an empty store: ${joined.status()}\n`);
  await browser.close(); done(2);
}

/* the invented names this store has never heard of */
const { default: ts } = await import("./_ts.mjs").then((m) => ({ default: m })).catch(() => ({ default: null }));
void ts;
/* ⛔ THESE ARE NAMES THE GENERATED RECORD MINTED. *A store that has only just
   been created has never heard of any of them, so any one of them on a screen
   is the row's fault by definition.* ⚑ **`Ostium` is kept even though `/seo`
   also uses it inside a hard-coded worked example** — *the example is fine; what
   was not is that the example was on the Shell's `sub` line, where every other
   surface puts the subject the reader is looking at.* */
const INVENTED = ["Ines", "Okonkwo", "Blackwater", "Meridian", "Saltmarsh", "Ostium", "Lucía", "Fernández"];
const JUNK = /\bundefined\b|\bNaN\b|\bInfinity\b|\[object Object\]/;
const SAYS_NOTHING = /nothing (yet|here|in this|to )|nobody (has|yet)|no (rows|jobs|work|posts|record|one|body)|there (is|are) (no|nothing)|starts empty|not yet|none yet|cannot say|appears here when|fills from|when you|first row|no such/i;

const seen = [];
for (const r of routes) {
  /* a dynamic segment needs a value; the fixture's own ids are exactly what a
     fresh store should not resolve, so they are asked for on purpose. */
  const url = r.replace("[handle]", "ines").replace("[code]", "SC-0220").replace("[id]", "ostium").replace(/\[[^\]]+\]/g, "x");
  const res = await page.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded" }).catch(() => null);
  await page.waitForTimeout(700);
  const text = await page.locator("body").innerText().catch(() => "");
  const status = res?.status() ?? 0;
  const invented = INVENTED.filter((n) => text.includes(n));
  const junk = JUNK.test(text);
  const says = SAYS_NOTHING.test(text);
  seen.push({ url, status, invented, junk, says });
  if (junk) findings.push(`⛔ \`${url}\` prints undefined/NaN/Infinity/[object Object] on an empty store`);
  if (invented.length && status < 400)
    findings.push(`⛔ \`${url}\` shows ${invented.length} invented name(s) on a store that has never heard of them: ${invented.join(", ")}`);
}

await browser.close();

const bad = seen.filter((s) => s.junk || (s.invented.length && s.status < 400));
const t = (b) => (b ? "✓" : "✗");
console.log(`\n  FRESH — ${routes.length} routes, on a store holding one real member and nothing else\n`);
console.log(`    ${t(!seen.some((s) => s.junk))}  ⛔ nothing reads undefined, NaN, Infinity or [object Object]`);
console.log(`    ${t(!bad.some((s) => s.invented.length))}  ⛔ and no surface shows a person this store has never heard of`);
console.log(`    —  ${seen.filter((s) => s.says).length} of ${seen.length} routes say, in the product's own words, that there is nothing yet\n`);
for (const s of bad.slice(0, 12)) console.log(`       ${String(s.status).padStart(3)} ${s.url.padEnd(24)} ${s.junk ? "JUNK " : ""}${s.invented.join(" ")}`);
if (bad.length > 12) console.log(`       … and ${bad.length - 12} more`);
console.log("");

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s) — first 8 above\n`); done(1); }
console.log("  A fresh record looks fresh.\n");
done(0);
