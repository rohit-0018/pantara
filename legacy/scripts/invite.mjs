/* ─── ROUND 32 · P6 · THE INVITATION IS REACHABLE ───────────────────────────

   ⛔ **THE ROW'S CHECKER: "driven as a House account and as an ordinary member,
   and the ordinary member still gets the `HouseGate`."**

   > # ⛔ **`/invites` HAD NO INBOUND LINK IN THE WHOLE TREE.**
   > *Three hits outside its own folder and not one is a link — two `did()`
   > hrefs and an import. It is not in `SURFACES`, so it is in no rail tile, no
   > switcher row, no `findIndex()` and no mobile sheet.* **A page reachable
   > only by knowing it is there — and it is the page his ruling rests on.**

   ⛔ **AND THE WAY IN IS NOT A TWENTY-SECOND PLACE.** *`G15`: House is one extra
   FIELD on an account, never a route.* **So this asserts the control appears
   for House and NOT for anybody else, which is the same assertion from both
   sides.**

   ⛔ **WHAT IS DRIVEN AND WHAT IS READ, SAID PLAINLY.** *PGlite is single-writer
   per folder, so nothing can set a tier in the founder's record while his server
   is up — `scripts/house.mjs` says "the server must be stopped" for that exact
   reason, and a gate in the walk may not stop it (rule 6).*
   · **DRIVEN against the live product:** an ordinary member is not offered the
     roster and is still refused at the page.
   · **DRIVEN in-process on its own `PANTARA_DB_DIR`:** `isHouse` — the predicate
     the rail's new control hangs off — against a real `tier = 'house'` row.
   · **READ from source:** the rail's JSX and the roster's link component.
     *A render for a tier this process cannot grant is the one thing here that
     cannot be driven, and saying so is better than a green that implies it was.*

     npm run invite                                                         */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const B = budget({ seconds: 240, label: "invite", every: 20 });
const findings = [];
const browser = await chromium.launch();

/* ─── ① AN ORDINARY MEMBER IS NOT OFFERED IT, AND IS REFUSED AT THE PAGE ──── */
B.spend("an ordinary member");
const who = await signIn(browser);
const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await c.addCookies(who.cookies ?? who);
const p = await c.newPage();
await p.goto(`${BASE}/market`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2400);
const ordinaryOffered = await p.locator('aside.rail a[href="/invites"]').count();
await p.goto(`${BASE}/invites`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2400);
const ordinaryText = await p.locator("main").innerText().catch(() => "");
const gated = /House|not yours|only/i.test(ordinaryText) && !/Make an invitation|Withdraw it/i.test(ordinaryText);
if (ordinaryOffered) findings.push("⛔ an ordinary member is offered the invitation roster in the rail");
if (!gated) findings.push(`⛔ an ordinary member reaching /invites is not stopped — the page says “${ordinaryText.slice(0, 120)}”`);

/* ─── ② ⛔ THE PAGE HANDS OVER SOMETHING FORWARDABLE ─────────────────────────
   *Asserted on the COMPONENT, because a roster row needs a House account to
   render and the tier spanner cannot run while the server holds the folder.* */
B.spend("something forwardable");
const { readFileSync } = await import("node:fs");
const pageSrc = readFileSync("src/app/invites/page.tsx", "utf8");
const linkSrc = readFileSync("src/components/InviteLink.tsx", "utf8");
const stillText = /The link is <span className="fig">/.test(pageSrc);
const rendersLink = /<InviteLink code=\{r\.code\}/.test(pageSrc);
const absolute = /window\.location\.origin/.test(linkSrc) && /<a href=\{path\}/.test(linkSrc);
const copies = /navigator\.clipboard\.writeText/.test(linkSrc);
if (stillText) findings.push("⛔ the token is still printed as a sentence with a relative path in it");
if (!rendersLink) findings.push("⛔ the roster does not render a link component");
if (!absolute) findings.push("⛔ the link is not an absolute URL a person could paste into a message");
if (!copies) findings.push("⛔ there is nothing to press to copy it");

/* ─── ③ ⛔ AND `isHouse` ITSELF, AGAINST A REAL HOUSE ROW ──────────────────
   *The rail's control hangs off this predicate; a predicate that never answers
   true would make the control unreachable and nothing would say so.* */
B.spend("isHouse, against a real row");
const { mkdtempSync, rmSync } = await import("node:fs");
const { tmpdir } = await import("node:os");
const { join: pathJoin } = await import("node:path");
const DIR = mkdtempSync(pathJoin(tmpdir(), "pantara-invite-"));
process.env.PANTARA_DB_DIR = DIR;
let housePasses = false, standardFails = false;
try {
  const { sql, ready } = await import("../src/lib/db/pg.ts");
  if (typeof ready === "function") await ready();
  await sql(`select 1`);
  await sql(`insert into members (id, label, tier) values ('00000000-0000-7000-8000-0000000000a1'::uuid, 'housep', 'house') on conflict (label) do update set tier = 'house'`);
  await sql(`insert into members (id, label, tier) values ('00000000-0000-7000-8000-0000000000a2'::uuid, 'standardp', 'standard') on conflict (label) do update set tier = 'standard'`);
  const { hydrate } = await import("../src/lib/db/members.ts");
  const { isHouse } = await import("../src/lib/house.ts");
  await hydrate();
  housePasses = isHouse("housep");
  standardFails = !isHouse("standardp");
} catch (e) {
  findings.push(`⛔ COULD NOT DRIVE \`isHouse\` — ${e?.message ?? e}`);
} finally { try { rmSync(DIR, { recursive: true, force: true }); } catch {} }
if (!housePasses) findings.push("⛔ `isHouse` answers false for a member whose tier IS house — the rail control is unreachable");
if (!standardFails) findings.push("⛔ `isHouse` answers true for a standard member — the control would be offered to everybody");

/* ─── ④ ⛔ AND THE WAY IN HANGS OFF THE FIELD, NOT THE MAP ────────────────── */
B.spend("the field, not the map");
const railSrc = readFileSync("src/components/Rail.tsx", "utf8");
const onField = /handle && isHouse\(handle\) &&/.test(railSrc) && /href="\/invites"/.test(railSrc);
const { SURFACES } = await import("../src/lib/surfaces.ts");
const inMap = SURFACES.some((s) => s.slug === "invites");
if (!onField) findings.push("⛔ the rail does not carry a House-only way into the roster");
if (inMap) findings.push("⛔ `invites` was added to SURFACES — that is a rail tile for everybody, a switcher row, a figure on the map and a line in TOTAL_OBJECTIVES. `G15`: House is a FIELD, never a route.");

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  INVITE — the roster, reachable, and a link somebody can forward\n`);
console.log(`    ${t(!ordinaryOffered)}  ⛔ an ordinary member is not offered it`);
console.log(`    ${t(gated)}  ⛔ and is still stopped at the page — the gate is correct and stays`);
console.log(`    ${t(housePasses && standardFails)}  ⛔ \`isHouse\` answers true for a house tier and false for a standard one — driven on a real row`);
console.log(`    ${t(onField && !inMap)}  ⛔ the way in hangs off \`isHouse\`, and \`invites\` is NOT a twenty-second place`);
console.log(`    ${t(!stillText && rendersLink)}  ⛔ the token is a link, not a sentence about a link`);
console.log(`    ${t(absolute && copies)}  ⛔ absolute, and there is something to press to copy it`);
console.log(`\n    ⚑ the rail's JSX and the link component are READ, not rendered: PGlite is`);
console.log(`      single-writer per folder, so no gate can grant a tier in the founder's record`);
console.log(`      while his server holds it — and a gate in the walk may not stop it (rule 6).\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The invitation is reachable, and it hands over something that can be forwarded.\n");
process.exit(0);
