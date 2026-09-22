/* ─── ROUND 21 · D5 · THE THIRD PROOF, AND THE ONLY ONE THAT PROVES A DATABASE

   ⛔ **A RELOAD AND A SECOND BROWSER BOTH PASS AGAINST A MODULE-LEVEL ARRAY** —
   one process, one memory, two readers. **Stopping and starting the server is
   the only one of the three that distinguishes a table from a variable.**

   ⚑ **IT IS NOT IN `walk`, AND THAT IS STATED RATHER THAN SILENT: a gate that
   kills its own server cannot report.** *It is `npm run writes:restart`, run by
   a person, and its result is written into the round's ledger.*         */
import { chromium } from "playwright";
import { spawn, execSync } from "node:child_process";
import { BASE, aim, signIn } from "./_base.mjs";
await aim();

const mark = `restart-${Date.now().toString(36)}`;
const browser = await chromium.launch();

const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctx.addCookies(await signIn(browser, "ines"));
const p = await ctx.newPage();
await p.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
await p.locator('button:has-text("Say something, ask for something")').first().click({ timeout: 8000 });
await p.waitForTimeout(400);
await p.locator("textarea").first().fill(`Written before a restart · ${mark}`);
await p.waitForTimeout(200);
await p.locator("button").filter({ hasText: /^(Say|Posting…)$/ }).last().click({ timeout: 8000 });
await p.waitForTimeout(1500);
console.log(`\n  posted ${mark}`);

/* ─── STOP, START ───────────────────────────────────────────────────────── */
console.log("  stopping the server…");
try { execSync("pkill -f 'next dev' ; pkill -f next-server", { stdio: "ignore" }); } catch {}
await new Promise((r) => setTimeout(r, 3000));
const dev = spawn("npm", ["run", "dev"], { detached: true, stdio: "ignore" });
dev.unref();
console.log("  starting it again…");
let up = false;
for (let i = 0; i < 60 && !up; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  up = await fetch(BASE + "/welcome").then((r) => r.ok).catch(() => false);
}
if (!up) { console.log("\n  ⛔ the server did not come back.\n"); process.exit(1); }

/* ─── AND ASK AGAIN ─────────────────────────────────────────────────────── */
const p2 = await ctx.newPage();
await p2.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await p2.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
await p2.waitForTimeout(1000);
const survived = (await p2.locator("main").innerText()).includes(mark);
await browser.close();

console.log(`\n  ${survived ? "✓" : "✗"}  the post survived the server being stopped and started\n`);
if (!survived) { console.log("  ⛔ IT WAS NEVER IN A DATABASE.\n"); process.exit(1); }
console.log("  A reload and a second browser both pass against an array. This does not.\n");
process.exit(0);
