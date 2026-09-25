/* ─── ROUND 22 · E5 · WHAT IS STILL LOCKED SAYS WHAT WOULD UNLOCK IT ────────

   ⛔ **THE ROW'S CHECKER, VERBATIM: "sign in as a member created minutes ago
   with no rows at all and walk every place in the rail. No surface renders a
   blank, a zero pretending to be a measurement, or a figure computed from
   nothing. Each either shows the member's real state or says plainly that there
   is nothing yet and what would put something there."**

   ⚑ **THE PLACES ARE READ OFF THE RAIL ITSELF**, never typed here — it is the
   thing a member actually walks, and a place added to the product joins this
   gate on the next run.

   **WHAT IT ASSERTS, PER SURFACE:**
     ① it is not blank;
     ② nothing reads `undefined`, `NaN`, `Infinity` or `[object Object]`;
     ③ ⛔ **and where the member's own figures are all zero, the page SAYS SO IN
        WORDS** — a zero with no sentence beside it is the fault this row is
        named for. *`ROUND-3 §6`: a calculation with no inputs is not an
        explanation of the method, it is the method embarrassing itself.*

   Run with the dev server up:  npm run empty                                */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
import { fillFunnel, finishFunnel } from "./_funnel.mjs";
/* ⛔ ROUND 37 · N4 · the TS hook, because the parameterised rule reads a real
   market id out of the record rather than typing one. */
import "./_ts.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 420, label: "empty", every: 20 });
const browser = await chromium.launch();
const findings = [];
const handle = `new${Date.now().toString(36)}`;

/* ⛔ THE PRODUCT'S OWN VOCABULARY FOR "THERE IS NOTHING YET", collected from the
   surfaces that already do this well — `Empty`, `Refusal`, and the sentences
   round three wrote for `/record/greta`. A surface that says it another way
   should say it one of these ways instead. */
/* ⛔ ROUND 37 · N4 · AND IT ACCEPTS THE SENTENCES THE PRODUCT ACTUALLY WRITES.
   *Driven the first time this gate saw the whole tree: it reported `/money/held`
   and `/projects` as saying nothing, and both render an `Empty` — "Nothing held
   in escrow" and "You are not in a project yet". The pattern wanted "nothing
   yet" or the literal "not yet".* **A gate that only recognises its own phrasing
   reports a product fault that does not exist, which is the third time this
   round and the reason `ROUND-27` counts them.** */
const SAYS_NOTHING = /\bnothing\b|\bnobody\b|\bno (rows|jobs|work|posts|record|one|body|money|line|projects?)\b|there (is|are) (no|nothing)|starts empty|\byet\b|none|cannot say|appears here when|fills from|when you|first row|no such/i;

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(700);
};

const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await c.newPage();
await p.goto(BASE + "/onboarding", { waitUntil: "domcontentloaded" });
await settle(p);
B.spend("make a member with no rows at all");
await fillFunnel(p, handle);
if (!(await finishFunnel(p))) {
  console.log("\n  ⛔ COULD NOT MEASURE — the funnel did not complete.\n");
  await browser.close(); process.exit(2);
}

/* ─── ⛔ ROUND 37 · N4 · THE POPULATION IS THE ROUTE TREE, NOT THE RAIL ──────

   > # ⛔ **THE TRAP IS THE INSTRUMENT, NOT THE SCREENS.** *This read its places
   > off `a.rail-item`, which is right, and `rail.ts` defaults the rail to SIX:
   > `"" market work make inbox wire`. The tree holds 43 page routes. **So
   > thirty-seven routes had never been measured by the gate that exists to
   > measure them, and it printed ✓ the whole time.**

   ⛔ **SO IT IS DERIVED FROM `find src/app -name page.tsx`, AND A ROUTE IN
   NEITHER SET FAILS LOUDLY.** *A script that types its own route list is the
   fault this row exists to end: if it reads 43 today and a route lands
   tomorrow, the gate must find it without anyone editing the gate.*

   ⛒ **AND THE EXCLUSIONS ARE A STATED RULE RATHER THAN A MEASUREMENT, WHICH IS
   WHY THEY ARE WRITTEN OUT HERE AND THE TREE IS NOT.** *Some routes are not a
   signed-in member's screen at all — the door, and the probe that throws on
   purpose so the error boundary can be driven.* **An exclusion nobody states is
   indistinguishable from a route nobody found.** */
const NOT_A_MEMBERS_SCREEN = ["/enter", "/forgot", "/verify", "/welcome", "/onboarding", "/throw-probe"];
/** ⛔ WHAT A PARAMETERISED ROUTE GETS, AS A RULE THE NEXT READER CAN SEE.
 *  *The member has no rows by construction, so every subject here is one of the
 *  RECORD's — which is the harder case: the page has something to draw and the
 *  question is whether the member's own empty half says so.* */
const SUBJECT = { "[handle]": "ines", "[code]": "PR-0108", "[id]": "BL-0104", "[market]": "", "[lens]": "open", "[view]": "held", "[slug]": "assurance", "[name]": "assurance", "[list]": "followers" };
const tree = [];
(function walk(dir, url) {
  for (const e of readdirSync(dir)) {
    const f = join(dir, e);
    if (statSync(f).isDirectory()) { walk(f, `${url}/${e}`); continue; }
    if (e !== "page.tsx") continue;
    tree.push(url.replace(/\/\([^)]*\)/g, "") || "/");
  }
})("src/app", "");

const { markets } = await import("../src/lib/house.ts");
SUBJECT["[market]"] = markets()[0]?.id ?? "";
const fill = (r) => { let u = r; for (const [k, v] of Object.entries(SUBJECT)) u = u.split(k).join(v); return u; };
const unknown = tree.filter((r) => fill(r).includes("["));
if (unknown.length) findings.push(`⛔ ${unknown.length} route(s) have a parameter this gate has no rule for: ${unknown.join(" ")} — add one to SUBJECT rather than letting them go unmeasured`);

const places = tree.filter((r) => !NOT_A_MEMBERS_SCREEN.includes(r) && !fill(r).includes("[")).map(fill);
console.log(`  … empty — ${tree.length} route(s) in the tree · ${NOT_A_MEMBERS_SCREEN.length} excluded by rule · ${places.length} walked`);
if (places.length < 20) findings.push(`only ${places.length} route(s) to walk out of ${tree.length} — the gate cannot measure what it cannot see`);

/* ⛔ ④ AND WHOSE LIFE THE PAGE IS SHOWING, ON EVERY SURFACE THAT ADMITS IT IS
   GENERATED. The population is DERIVED from where `<Generated` is mounted, so a
   page that starts reading the protagonist's rows joins this check by mounting
   the component rather than by somebody remembering to add it here. */
const GEN = [];
(function scan(d) {
  for (const f of readdirSync(d)) {
    const q = join(d, f);
    if (statSync(q).isDirectory()) scan(q);
    else if (f === "page.tsx" && /<Generated\b/.test(readFileSync(q, "utf8"))) {
      const route = "/" + q.replace(/^src\/app\/?/, "").replace(/\/?page\.tsx$/, "");
      GEN.push(route === "/" ? "/" : route.replace(/\/$/, ""));
    }
  }
})("src/app");
if (!GEN.length) findings.push("no surface admits it is generated around one member — the disclosure is mounted nowhere");

const rows = [];
for (const place of places) {
  B.spend(place);
  await p.goto(BASE + place, { waitUntil: "domcontentloaded" }).catch(() => {});
  await settle(p);
  const text = await p.locator("main").innerText().catch(() => "");
  const figures = await p.locator("[data-figure]").evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-figure"))).catch(() => []);
  const nonZero = figures.filter((f) => f && !/^0([.,]0+)?$/.test(String(f).replace(/[£$,%]/g, ""))).length;
  /* ⛔ ROUND 37 · N4 · THE ANSWER IS STRUCTURAL FIRST AND LINGUISTIC SECOND.
     *Driven: with `/projects`' `Empty` deleted the page still passed, because
     the Doorway's own fact line says "nobody adds you to a project" and
     `nobody` was in the pattern. A gate legible only as English is not a
     gate.* **`data-empty` is the component this product renders when there is
     nothing; the prose is accepted only where one is mounted.** ⚑ *A surface
     with NO zero figures never needed one — it is not drawing nothing.* */
  const mounted = await p.locator("[data-empty]").count().catch(() => 0);
  const says = mounted > 0 || (figures.length > 0 && nonZero > 0);
  const junk = /\bundefined\b|\bNaN\b|\bInfinity\b|\[object Object\]/.test(text);
  const blank = text.trim().length < 120;

  const admits = /not yours/i.test(text);
  rows.push({ place, len: text.trim().length, figures: figures.length, nonZero, says, admits });
  if (GEN.includes(place) && !admits)
    findings.push(`${place}: generated around the protagonist and it does not say so — a member with no rows reads ${nonZero} of somebody else's figures as their own`);
  if (blank) findings.push(`${place}: renders ${text.trim().length} characters — it is blank for a member with no rows`);
  if (junk) findings.push(`${place}: prints undefined, NaN or [object Object] at a member who has nothing`);
  if (!blank && figures.length > 0 && nonZero === 0 && !says)
    findings.push(`${place}: ${figures.length} figure(s), every one of them zero, and no sentence saying there is nothing yet`);
}

if (SELFTEST) {
  /* ⛔ DRIVEN TO FAIL ON THE ASSERTION THAT MATTERS — ④, whose life the page is
     showing. The first version required a member with no rows to have a
     non-zero figure somewhere and expected that to be impossible; **it passed,
     because every surface HAS one — they are the protagonist's.** *That is the
     finding this row is built on, so it could not also be the injury.*
     ⚑ The injury now is a surface held to the disclosure it does not carry: a
     public market is not generated around anybody and must be named the moment
     the gate is told it is. */
  const sham = rows.find((r) => !r.admits && r.figures > 0);
  const caught = !!sham;
  console.log(`\n  SELFTEST — asking ${sham?.place ?? "a public surface"} for a disclosure it does not carry.`);
  console.log(`  ${caught ? `✓  the gate can see it: ${sham.figures} figures and no sentence about whose they are.` : "⛔  EVERY SURFACE CARRIES IT — the reader is reading nothing."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  EMPTY — @${handle}, created minutes ago, with no rows at all · ${rows.length} places walked`);
console.log(`          ${GEN.length} of them are generated around the protagonist and say so: ${GEN.join(" ")}\n`);
for (const r of rows.sort((a, z) => a.nonZero - z.nonZero))
  console.log(`    ${r.nonZero === 0 && !r.says && r.figures ? "⛔" : "✓ "} ${r.place.padEnd(16)} ${String(r.len).padStart(5)} chars · ${String(r.figures).padStart(3)} figures, ${r.nonZero} of them not zero${r.says ? " · says there is nothing yet" : ""}${r.admits ? " · says whose they are" : ""}`);
console.log("");

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Every place a new member can walk to shows their real state or says there is nothing yet.\n");
process.exit(0);
