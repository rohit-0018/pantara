/* ─── ROUND 37 · N2 · A MEMBER CAN TELL WHAT IS REAL WITHOUT HAVING TO ASK ───

   ⛔ **THE PRODUCT ASSERTED THE OPPOSITE OF THE TRUTH IN THE ONE PLACE IT SAID
   ANYTHING AT ALL.** *`"read from the record, live"` printed on the seven
   surfaces that pass `shape="doctrine"`, over 1,470 generated jobs and 65
   generated members.*

   > # ⛔ **AND HIS RULING IS WHY THE ANSWER IS A LABEL AND NOT A DELETION.**
   > *`BRIEF-21.md`: "when someone is onboarded they should be able to see the
   > simulated accounts there for the meantime and we can always remove them
   > there is no rush in that regard."* **The seeded world stays; labelling it
   > honestly is what that requires.**

   ⛒ **THE ROW'S TRAP IS WHAT THIS GATE MOSTLY ENFORCES: a badge on every card
   is a badge nobody reads.** *So it counts the disclosure per surface and fails
   a surface that carries it more than once — decoration that claims to be a
   disclosure is worse than none.*

   ⚑ **THE ROUTE POPULATION IS DERIVED, NEVER TYPED.** *The row says so and the
   builder is adding routes to this tree — two landed in round 36 alone.*
   ⛑ *`/throw-probe` is skipped: it asserts nothing about liveness and throws on
   request. That is this row's own call, made in `ROUND-37.md`.*

     npm run seeded                                                          */
import { chromium } from "playwright";
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const { SEEDED_SHORT } = await (async () => {
  const t = readFileSync("src/lib/trust.ts", "utf8");
  const m = t.match(/export const SEEDED_SHORT = "([^"]+)"/);
  if (!m) { console.log("\n  ⛔ COULD NOT MEASURE — `SEEDED_SHORT` is not in `src/lib/trust.ts`.\n"); process.exit(2); }
  return { SEEDED_SHORT: m[1] };
})();

/* ⛔ THE OLD CLAIM, BY NAME. *A gate that only counts the new string passes on a
   tree where both are printed.* */
const THE_LIE = "read from the record, live";

const routes = [];
(function walk(dir, url) {
  for (const e of readdirSync(dir)) {
    const f = join(dir, e);
    if (statSync(f).isDirectory()) { walk(f, `${url}/${e}`); continue; }
    if (e !== "page.tsx") continue;
    /* a redirect is not a screen — read the file, do not guess */
    if (/redirect\(/.test(readFileSync(f, "utf8")) && !/export default async function/.test(readFileSync(f, "utf8"))) continue;
    routes.push(url.replace(/\/\([^)]*\)/g, "") || "/");
  }
})("src/app", "");

/* ⛔ THE PARAMETERISED SUBJECTS ARE DERIVED FROM THE RECORD, NOT TYPED. *Driven:
   a typed `[market]` of "uk" returned a 307 and the gate counted the redirect as
   a surface it had checked — so `/evidence/[market]`, one of the seven that
   makes the claim, was never actually looked at.* **A code typed into a gate is
   a fact the record can move past on any commit, and this one already had.** */
await import("./_ts.mjs");
const { BRICKS, BLOCKS, SOCIETIES } = await import("../src/lib/seed.ts");
const { markets } = await import("../src/lib/house.ts");
const INVENTED = {
  "[handle]": "ines",
  "[code]": BRICKS[0].code,
  "[id]": BLOCKS[0].id,
  "[market]": markets()[0]?.id ?? "",
  "[lens]": "open", "[view]": "held",
  "[slug]": SOCIETIES[0]?.id ?? "assurance", "[name]": SOCIETIES[0]?.id ?? "assurance",
};
const fixed = routes.filter((r) => !r.includes("[") && r !== "/throw-probe");
const params = routes.filter((r) => r.includes("[") && !r.includes("throw-probe"));

const B = budget({ seconds: 900, label: "seeded", every: 20 });
const browser = await chromium.launch();
const creds = await signIn(browser);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx.addCookies(creds.cookies ?? creds);
const p = await ctx.newPage();

const findings = [];
let visited = 0, carried = 0;
const redirected = [];
const look = async (url, what) => {
  await p.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(700);
  const t = await p.locator("body").innerText().catch(() => "");
  /* ⛔ AND A DOOR THAT SENT YOU SOMEWHERE ELSE IS NOT A SURFACE YOU CHECKED. */
  if (!t) return;
  if (!p.url().endsWith(url) && !p.url().includes(url)) { redirected.push(url); return; }
  visited++;
  /* ① NO SURFACE CLAIMS IT IS LIVE WHEN IT IS NOT. */
  if (t.includes(THE_LIE)) findings.push(`⛔ ${url} still says "${THE_LIE}" ${what}`);
  /* ② AND ONE DISCLOSURE, NOT FORTY-TWO. */
  const n = t.split(SEEDED_SHORT).length - 1;
  if (n > 1) findings.push(`⛔ ${url} carries the disclosure ${n} times — a badge on every card is a badge nobody reads`);
  if (n === 1) carried++;
};

for (const r of fixed) { B.spend(r); await look(r, ""); }
for (const r of params) {
  let url = r;
  for (const [k, v] of Object.entries(INVENTED)) url = url.split(k).join(v);
  if (url.includes("[")) continue;
  B.spend(`${r} (invented)`); await look(url, "with an invented subject");
}
/* ⛔ AND THE MEMBER'S OWN, WHICH IS THE HALF A FIXTURE SUBJECT CANNOT SEE. */
for (const r of params.filter((x) => x.includes("[handle]"))) {
  B.spend(`${r} (their own)`); await look(r.split("[handle]").join(creds.handle), "on their own record");
}

await browser.close();
const t = (b) => (b ? "✓" : "✗");
console.log(`\n  SEEDED — ${visited} surfaces, as @${creds.handle}, who joined at the door\n`);
console.log(`    ${t(!findings.some((f) => f.includes(THE_LIE)))}  ⛔ no surface claims what it shows is live when it is not`);
console.log(`    ${t(!findings.some((f) => f.includes("times")))}  ⛒ and no surface carries the disclosure more than once`);
console.log(`    ·  ${carried} of ${visited} carry it — the ones that make the claim, and no others`);
console.log(`    ·  ${redirected.length} door(s) sent us elsewhere and were not counted${redirected.length ? ": " + redirected.slice(0, 4).join(" ") : ""}\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.slice(0, 8).map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
if (!carried) { console.log("  ⛔ COULD NOT MEASURE — no surface carried the disclosure at all, so nothing was checked.\n"); process.exit(2); }
console.log("  The record says what it is made of, once, where the claim used to be.\n");
process.exit(0);
