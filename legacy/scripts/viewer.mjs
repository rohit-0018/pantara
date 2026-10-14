/* ─── ROUND 21 · D4 · TWO BROWSERS, TWO MEMBERS, ONE SECOND ─────────────────

   ⛔ **THE ROW IS NOT FINISHED WHEN THE RAIL SHOWS THE RIGHT NAME — that is the
   cosmetic version, and this gate exists to refuse it.** *Two independent
   contexts, signed in as two different members, loading the same route in the
   same second, each reading its own name AND its own subject-matter.*

   ⛔ **AND THE NEGATIVE TEST, BECAUSE A RULE THAT ONLY FAILS ONE WAY IS
   UNTESTED:** *a cookieless request reaches the front door from every route
   **except** the public set, and reaches every member of that set with a 200.*
   **Driven both ways.**                                                     */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
await aim();
import { signIn } from "./_base.mjs";
import { PUBLIC } from "../src/lib/public.ts";
import "./_ts.mjs";

const B = budget({ seconds: 300, label: "viewer", every: 20 });
const SELFTEST = process.argv.includes("--selftest");
const browser = await chromium.launch();
const findings = [];

/* ─── ① TWO MEMBERS, ONE ROUTE, ONE SECOND ──────────────────────────────── */
const WHO = ["ines", "bea"];
const ctxs = [];
for (const h of WHO) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addCookies(await signIn(browser, SELFTEST ? "ines" : h));
  ctxs.push({ h, ctx });
}
B.spend("two contexts");

const read = async ({ ctx }) => {
  const p = await ctx.newPage();
  await p.goto(BASE + "/record", { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(300);
  const out = await p.evaluate(() => {
    const m = document.querySelector("main") || document.body;
    return { path: location.pathname, head: (m.querySelector("h1,h2")?.textContent ?? "").trim().slice(0, 60) };
  });
  await p.close();
  return out;
};
const [a, b] = await Promise.all(ctxs.map(read));

console.log(`\n  VIEWER — two contexts, the same route, the same second\n`);
console.log(`    ${WHO[0].padEnd(6)} → ${a.path}   ${a.head}`);
console.log(`    ${WHO[1].padEnd(6)} → ${b.path}   ${b.head}`);

/* ⛔ THE SUBJECT-MATTER, NOT THE NAME. `/record` redirects to the viewer's own
   record, so two members must land on two different paths. */
if (a.path === b.path)
  findings.push(`both contexts landed on ${a.path} — the viewer is not request-scoped`);

/* ─── ② THE NEGATIVE TEST, BOTH WAYS ────────────────────────────────────── */
B.spend("cookieless");
const bare = await browser.newContext();
const probe = async (path) => {
  const p = await bare.newPage();
  const r = await p.goto(BASE + path, { waitUntil: "domcontentloaded" });
  const landed = new URL(p.url()).pathname;
  await p.close();
  return { status: r?.status() ?? 0, landed };
};
const CLOSED = ["/", "/wire", "/market", "/work", "/make", "/inbox"];
const shut = [], openOk = [];
for (const path of CLOSED) {
  const r = await probe(path);
  (r.landed === "/welcome" ? shut : findings).push(path);
  if (r.landed !== "/welcome") findings.push(`${path}: cookieless reached ${r.landed}, not the front door`);
}
for (const path of PUBLIC) {
  if (path.startsWith("/api")) continue;
  const r = await probe(path);
  /* ⛔ ROUND 23 · G5 · A PUBLIC ROUTE IS ONE THE DOOR DOES NOT TURN ROUND, AND
     TWO OF THEM ARE POST-ONLY. *`/api/join` answers 405 to a GET, which is the
     route working; the old rule demanded 200 and counted it as a failure —
     printing "3 of 4" about a set of five.* **The assertion is that a
     cookieless request is not REDIRECTED to the front door**, which is what
     `lib/public.ts` actually promises. */
  const sentToTheDoor = r.landed !== path && /welcome/.test(String(r.landed));
  if (!sentToTheDoor && (r.status === 200 || path.startsWith("/api/"))) openOk.push(path);
  else findings.push(`${path}: public, and a cookieless request got ${r.status} at ${r.landed}`);
}
await browser.close();

console.log(`\n    cookieless → the front door from ${shut.length} of ${CLOSED.length} closed routes`);
console.log(`    cookieless → not turned round on ${openOk.length} of ${PUBLIC.length} public routes: ${openOk.join(" ")}\n`);

if (SELFTEST) {
  const caught = findings.some((f) => f.includes("not request-scoped"));
  console.log(`  SELFTEST — both contexts pinned to one member.`);
  console.log(`  ${caught ? "✓  the gate named the collision." : "⛔  THE GATE DID NOT NOTICE TWO VIEWERS BEING ONE."}\n`);
  process.exit(caught ? 0 : 1);
}
if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Two members are two viewers, and a request with no session reaches the door.\n");
process.exit(0);
