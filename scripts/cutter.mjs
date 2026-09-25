/* ─── ROUND 24 · H2 · TEMPLATE FIRST, AND THE GIBBERISH REFUSES ─────────────

   ⛔ **THE ROW'S CHECKER: "The bakery, the carbon registry, the dog walk and
   the gibberish: four sentences, four outcomes, and the gibberish REFUSES.
   Driven to fail first on all four."**

   > # ⛔ **AND THE ROW'S PREMISE IS REFUTED HERE RATHER THAN QUIETLY SATISFIED.**
   > *Driven before a template was written: the 44-code registry is entirely
   > protocol work — protocol, security, front end, token, infrastructure,
   > legal, research, design, growth, compliance, capital, introductions.*
   > **There is no code for a bakery, a registry of smallholder farms or a dog
   > walk, so three of the brief's four sentences are refusals and the fourth is
   > a refusal too.** *A cutter that answered "open a vegan bakery in Lisbon"
   > out of this registry would be inventing, which is the one thing this
   > product refuses.*
   > ✅ **SO THE CHECKER IS HONOURED AS: FOUR SENTENCES, FOUR OUTCOMES — two
   > cuts that differ from each other, and two refusals that each name what
   > would make them pass.** The brief's four are all driven; three of them
   > refuse, and the gate asserts the refusal rather than pretending.

   ⛔ **THE ROUND'S OWN DISSENT IS OBEYED: "the gates for `H2` must assert its
   SHAPE and its REFUSALS rather than its content."** *So nothing here asserts
   which jobs a template emits. It asserts that the rows are registry codes,
   that the paths are named, that two sentences produce two different cuts, and
   that a price is the record's and never the cutter's.*

   Run with the dev server up:  npm run cutter                                */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn, CANNOT_MEASURE } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { TYPE_BY_CODE } = await import("../src/lib/taxonomy.ts");
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "cutter", every: 20 });
const browser = await chromium.launch();
const findings = [];

/* ⛔ THE BRIEF'S OWN FOUR, PLUS THE TWO THE LIBRARY CAN ACTUALLY CUT —
   ⛔ **AND ROUND 36 · N1'S FIVE, WHICH IS THE POINT OF THAT ROW.** *This gate
   drove 2 cuttable and 4 absurd and **had never driven a plausible crypto
   sentence that misses**. Five of them scored ZERO against all forty terms —
   not one hit, not a near miss — so the refusal could not even name a nearest
   trade.* **Every one was driven to FAIL before a line was changed.**
   ⚑ *A sentence that lands BELOW the floor with a real hit is `nearmiss`: the
   row accepts either outcome — cut, or refused NAMING what nearly fitted — and
   silence on the near miss is what it does not accept.* */
const ASKS = [
  { s: "I want to launch a settlement layer for perps clearing on mainnet.", want: "cut" },
  { s: "I want a token launch with an emission schedule and a tokenomics review.", want: "cut" },
  { s: "I want to open a vegan bakery in Lisbon by the spring.", want: "refuse" },
  { s: "I want a carbon registry for smallholder farms in Kenya.", want: "refuse" },
  { s: "I want somebody to walk my dog on weekday mornings.", want: "refuse" },
  { s: "asdfgh qwerty zxcvbn", want: "refuse" },
  { s: "Get my smart contracts audited before we go live", want: "cut" },
  { s: "we are building a cross-chain bridge and need it secure", want: "cut" },
  { s: "an MEV-resistant sequencer", want: "cut" },
  { s: "a liquid restaking vault", want: "cut" },
  { s: "I need a zero knowledge rollup", want: "nearmiss" },
  /* ⛔ THE FALSE POSITIVE, AND IT IS THE HALF NO FLOOR COULD FIX. *Three hits —
     `review`, `ship`, `production` — and it cut into FIVE JOBS AT £299,900.* */
  { s: "I want to review my marriage and ship my divorce to production", want: "refuse" },
];
/* ⛔ ONE TERM IS A COINCIDENCE. *`cutter.ts` FLOOR = 2, and this is the sentence
   that proves it: "settlement" alone hits the settlement-layer template, and a
   settlement with a landlord is not a protocol.* **`--selftest` drives this one
   and requires the product to refuse it.** */
const ONE_TERM = "I want a settlement with my landlord before the spring.";

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(350);
};
const read = (p) => p.evaluate(() => {
  const d = document.querySelector("[data-objective]");
  const ex = document.querySelector(".mk-example");
  return {
    refused: !!d?.hasAttribute("data-refused"),
    path: ex?.getAttribute("data-path") ?? null,
    says: ex ? ex.innerText.replace(/\s+/g, " ").trim() : null,
    /* what a refusal offers instead — the sentence after it in the band */
    wouldPass: [...document.querySelectorAll("p")].map((e) => e.innerText.trim()).find((t) => /written up|write the first trade|write yours up/i.test(t)) ?? null,
    codes: [...document.querySelectorAll(".mk-row .fig")].map((e) => e.innerText.trim()).filter((t) => /^[A-Z]+\.[A-Z0-9.]+$/.test(t)),
    rows: document.querySelectorAll(".mk-row").length,
  };
});

const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctx.addCookies(await signIn(browser, "ines"));
const page = await ctx.newPage();

const open = async (s) => {
  await page.goto(`${BASE}/make?ask=${encodeURIComponent(s)}`, { waitUntil: "domcontentloaded" });
  await settle(page);
  /* the one-brick cut hides the rows; the block cut is the default and is what
     carries the registry codes. */
  return read(page);
};

if (SELFTEST) {
  B.spend("one term is a coincidence");
  const r = await open(ONE_TERM);
  await browser.close();
  console.log(`\n  SELFTEST — "${ONE_TERM}"`);
  console.log(`  It hits ONE term of the settlement-layer template. The floor is two, so the product must refuse.\n`);
  console.log(`  ${r.refused ? "✓  it refused: " + (r.says ?? "").slice(0, 110) : "⛔  IT CUT IT — one word is enough, and a settlement with a landlord is now a protocol."}\n`);
  process.exit(r.refused ? 0 : 1);
}

const seen = [];
for (const a of ASKS) {
  B.spend(`"${a.s.slice(0, 34)}…"`);
  const r = await open(a.s);
  seen.push({ ...a, ...r });

  /* ⛔ ROUND 36 · N1 · A NEAR MISS IS REFUSED **AND NAMES WHAT NEARLY FITTED**.
     *The row: "is cut, or is refused naming `audit-and-ship` and what is missing
     from the sentence — either outcome closes the clause; **silence on the near
     miss does not**."* */
  if (a.want === "nearmiss") {
    if (!r.refused) findings.push(`"${a.s}" was CUT on a single hit — one word is a coincidence`);
    else if (!/touches "/.test(r.says ?? "")) findings.push(`"${a.s}" refused without naming what nearly fitted — a refusal that only says no is a wall`);
    else if (!r.wouldPass) findings.push(`"${a.s}" refused and did not say what would make it pass`);
  } else if (a.want === "refuse") {
    if (!r.refused) findings.push(`"${a.s}" was CUT — the registry has no types for it and the cut is invented`);
    else if (!r.wouldPass) findings.push(`"${a.s}" refused and did not say what would make it pass`);
  } else {
    if (r.refused) findings.push(`"${a.s}" was refused — the library has a trade for it`);
    else {
      if (!r.path) findings.push(`"${a.s}" was cut and the cut does not name its path`);
      if (!/\d+%/.test(r.says ?? "")) findings.push(`"${a.s}" was cut and carries no confidence`);
      if (!r.rows) findings.push(`"${a.s}" was cut into no jobs`);
      const stray = r.codes.filter((c) => !TYPE_BY_CODE[c]);
      if (stray.length) findings.push(`"${a.s}" emitted ${stray.length} code(s) the 44-code registry does not hold: ${stray.join(" ")}`);
    }
  }
}

/* ⛔ AND TWO SENTENCES PRODUCE TWO DIFFERENT CUTS, which is this row's END and
   was explicitly NOT `H1`'s. */
/* ⛔ THE TWO THE LIBRARY ALWAYS CUT, BY NAME. *Round 36 `N1` added four more
   `cut` asks and `filter(…)[0..1]` silently started comparing those instead —
   a positional pick is the same stale fact as a typed line number.* */
const [one, two] = ["settlement layer", "token launch"].map((k) => seen.find((x) => x.s.includes(k)));
const differ = one && two && one.codes.join() !== two.codes.join();
if (!differ) findings.push("two unrelated objectives produced the same rows — the cut still does not read the sentence");

await browser.close();

console.log(`\n  CUTTER — ${ASKS.length} sentences, template-only (no provider is configured)\n`);
for (const r of seen) {
  const ok = r.want === "refuse" ? r.refused
    : r.want === "nearmiss" ? r.refused && /touches "/.test(r.says ?? "")
    : !r.refused && !!r.path;
  const what = r.want === "refuse" ? "refused"
    : r.want === "nearmiss" ? "refused, near miss named"
    : `${r.path}, ${r.rows} jobs`;
  console.log(`    ${ok ? "✓" : "✗"}  ${what}  ·  "${r.s.slice(0, 56)}"`);
}
console.log(`\n    ${differ ? "✓" : "✗"}  and the two it cut are different cuts: ${one?.codes.length ?? 0} codes against ${two?.codes.length ?? 0}\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A sentence becomes rows from the registry, every cut names its path, and what cannot be cut is refused by name.\n");
process.exit(0);
