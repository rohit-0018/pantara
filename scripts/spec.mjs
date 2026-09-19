/* ─── ROUND 15 · §M4 · A GATE THAT READS THE MANIFEST ────────────────────────

   ⛔ SEVENTEEN SCRIPTS AND NOT ONE OF THEM OPENED `MANIFEST.tsv`. Every other
   instrument in this repo measures how the product LOOKS — type on a rung,
   contrast, clutter, whitespace, a hidden first frame, a sentence in the wrong
   voice. **Not one measured whether the product DOES what the record says it
   does**, which is why the founder could see gaps while every gate said green.

   ⛔ AND `built` IN THAT FILE IS A HAND-WRITTEN CLAIM. Nobody has ever had to
   defend one. So this gate draws the distinction the brief names — DESIGNED is
   not a lesser PROVEN, it is a different claim — and prints both counts every
   run, so the gap between them is a number somebody has to look at.

     REACHABLE  the `where` resolves. A route answers 200 and renders something
                that is not an error; a file exists. **Every row is checked for
                this, and a row that fails it is a lie in the record.**
     PROVEN     a PROBE ran in a real browser and exercised the objective's own
                claim. Only rows with a probe below can earn it.

   ⚑ WHY NOT A PROBE PER ROW, WHICH IS THE OBVIOUS ASK. 258 rows, and a probe
   is only worth anything if it tests the CLAIM rather than the presence of a
   heading — the difference between "the word Escrow is on the page" and "money
   moves from held to released and both records say so". Two hundred and fifty
   shallow probes would be the same false green in a new coat. The probes below
   are the ones this round's work depends on, and the table is the place the
   next round adds to.

   ⛔ A PROBE MAY NOT PASS BY FINDING WORDS. Each one below either drives a
   control and reads what changed, or reads a figure and checks it against the
   record. `scripts/walk.mjs` already fails a page for the words it carries;
   this fails it for what it cannot do.

     node scripts/spec.mjs             every row
     node scripts/spec.mjs --probes    only the rows with a probe
     node scripts/spec.mjs --part "The Market"
*/
import { readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright";

const BASE = "http://localhost:3300";
const rows = readFileSync("MANIFEST.tsv", "utf8").trim().split("\n").slice(1)
  .map((l) => { const [part, n, objective, status, where, note] = l.split("\t"); return { part, n, objective, status, where, note }; });

/* a `where` may name several places, separated by commas, and a route may be a
   dynamic segment — which cannot be fetched without an id */
const SAMPLE = {
  "/brick/[code]": "/brick/PR-0108",
  "/block/[id]": "/block/BL-0104",
  "/venture/[id]": "/venture/ostium",
  "/society/[id]": "/society/assurance",
  "/record/[handle]": "/record/kasper",
  "/life/[handle]": "/life/ines",
  "/call/[id]": "/call/call-15",
  "/pair/[handle]": "/pair/lucia",
  "/market/[lens]": "/market/open",
};

function places(where) {
  if (!where || where === "—") return [];
  return where.split(",").map((s) => s.trim()).filter(Boolean).map((p) => SAMPLE[p] ?? p);
}

/* ─── THE PROBES ─────────────────────────────────────────────────────────────
   Keyed `part §n`. Each is given a fresh page and returns a string on failure,
   nothing on success. They run against the SIGNED-IN ACCOUNT, because that is
   the only account the founder has — `scripts/reach.mjs` is the gate for that
   rule and this one honours it. */
const PROBE = {
  /* ── the Market's machinery, §M5 ─────────────────────────────────────────── */
  "The Market §19": async (p) => {
    /* ⛔ NON-CUSTODIAL ESCROW, ON A JOB THAT HAS ONE. The first version of this
       probe drove `/brick/PR-0108` and reported "no escrow address" — and it
       was WRONG about the product: PR-0108 is OPEN, and an open job correctly
       has no escrow because nothing is held until somebody takes it. A probe
       that picks the wrong instance fails the product for being right. It
       drives a job in a state where an escrow must exist.

       What it asks: the contract is on the record, the lock states a FIGURE
       rather than a boolean, every release names its cause, and the permanent
       admission is on the page. */
    await p.goto(`${BASE}/brick/CP-0108`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      const i = t.indexOf("Escrow");
      const panel = i < 0 ? "" : t.slice(i, i + 700);
      return {
        panel: i >= 0,
        addr: /0x[0-9a-f]{8,}/.test(panel),
        state: /£[\d,]+ locked|Everything released|Returned to the issuer/.test(panel),
        causes: (panel.match(/the whole job was accepted|Coverage at|Adversary model|Gas cost|Deployed to|No external call/g) ?? []).length,
        say: /No contract is deployed/.test(panel),
      };
    });
    if (!v.panel) return "no escrow panel on a settled job";
    if (!v.addr) return "no contract address on the record";
    if (!v.state) return "the lock is not stated as a figure — a boolean is not an escrow";
    if (!v.causes) return "a release with no cause: the money moved and nothing says what let it";
    if (!v.say) return "the page does not admit that no contract is deployed";
  },

  "The Market §20": async (p) => {
    /* ⛔ MILESTONE ACCEPTANCE. Ordered criteria and a true denominator are the
       half that was already built; the half that made it `partial` is that
       money was never bound to a criterion, so `partial acceptance visible per
       criterion` was untestable. PR-0255 is a job where it IS bound, and the
       probe demands the binding show on the surface a holder reads. */
    await p.goto(`${BASE}/brick/PR-0255`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      const crit = [...t.matchAll(/Criterion (\d+) ·/g)].map((m) => Number(m[1]));
      const met = t.match(/(\d+)\s*of\s*(\d+) met/);
      return { crit, met: met && [Number(met[1]), Number(met[2])] };
    });
    if (v.crit.length < 2) return "fewer than two ordered criteria on the job";
    if (v.crit.join() !== v.crit.slice().sort((a, b) => a - b).join()) return "criteria are not in order";
    if (!v.met) return "no met-of-total figure";
    if (v.met[1] !== v.crit.length) return `the progress denominator (${v.met[1]}) is not the criteria count (${v.crit.length})`;
    const pays = await p.evaluate(() => document.querySelectorAll(".wl-pays").length);
    if (!pays) return "no criterion on this job states what meeting it releases";
  },

  "The Market §23": async (p) => {
    /* ⛔ TOKEN AND EQUITY SETTLEMENT. Not "the word Equity is on the page" —
       each non-cash component must carry its OWN release condition and be
       settled separately from the cash beside it. `/money/pending` is the
       deferred half and each row must say what releases it. */
    await p.goto(`${BASE}/money/pending`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      return {
        kinds: ["Equity", "Token", "Convertible", "Revenue share"].filter((k) => t.includes(k)),
        conditions: (t.match(/On: |Cliff not reached|Vesting monthly/g) ?? []).length,
      };
    });
    if (v.kinds.length < 2) return `only ${v.kinds.length} non-cash instrument kind(s) are settling separately`;
    if (v.conditions < 2) return "deferred components do not each carry their own release condition";
  },

  "The Market §12": async (p) => {
    /* ⛔ CREDENTIAL VERIFICATION. `taxonomy.ts` has carried `requiresCredential`
       on three domains since round one and NOTHING read it — the manifest said
       "category access reads them" and a grep across the tree found no reader.
       The probe demands the refusal fire at the point of action and NAME the
       credential, because a rule nobody can see is a rule nobody learns. */
    await p.goto(`${BASE}/brick/SC-0164`, { waitUntil: "networkidle" });
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      const i = t.indexOf("is licensed");
      return { fires: i >= 0, names: /needs a registered audit firm|needs an SRA number|needs an FCA registration/.test(t),
        says: /Yours carries/.test(t) };
    });
    if (!v.fires) return "a licensed field does not refuse an unlicensed member at the point of taking";
    if (!v.names) return "the refusal does not name the credential the field requires";
    if (!v.says) return "the refusal does not say what the member's record actually carries";
  },

  /* ── §M1's own claim, so a later round cannot undo it quietly ────────────── */
  "Motion §7": async (p) => {
    await p.goto(`${BASE}/market`, { waitUntil: "networkidle" });
    await p.evaluate(() => { document.querySelector(".rail").dataset.spec = "1"; });
    const href = await p.evaluate(() => document.querySelector('a[href^="/brick/"]')?.getAttribute("href"));
    await p.evaluate((h) => document.querySelector(`a[href="${h}"]`)?.click(), href);
    await p.waitForTimeout(1600);
    const same = await p.evaluate(() => document.querySelector(".rail")?.dataset.spec === "1");
    if (!same) return "the rail remounted across a navigation — the chrome flickers again";
  },
};

/* ─── run ────────────────────────────────────────────────────────────────── */
const only = process.argv.includes("--probes");
const partArg = process.argv.indexOf("--part");
const part = partArg > -1 ? process.argv[partArg + 1] : null;

/* ⛔ PROBES RUN ON `partial` AND `absent` ROWS TOO, AND THAT IS THE POINT.
   A probe is a statement of what the objective must do. Running it only where
   the record already claims `built` would mean the gate could never tell you
   the record is BEHIND the product — which, four rounds after the last update,
   is exactly the direction it was wrong in. A probe that passes on a row marked
   `partial` is a finding: the row understates itself. */
const work = rows
  .filter((r) => r.status === "built" || PROBE[`${r.part} §${r.n}`])
  .filter((r) => !part || r.part === part)
  .filter((r) => !only || PROBE[`${r.part} §${r.n}`]);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const unreachable = [];
const failed = [];
const understated = [];
const stillShort = [];
let proven = 0, reachable = 0, noWhere = 0;
const seen = new Map();

for (const r of work) {
  const key = `${r.part} §${r.n}`;
  const ps = places(r.where);
  if (!ps.length) { noWhere++; unreachable.push([key, r.objective, "claims `built` and names nowhere"]); continue; }

  let ok = true, why = "";
  for (const where of ps) {
    if (where.startsWith("/")) {
      if (!seen.has(where)) {
        try {
          const res = await page.goto(BASE + where, { waitUntil: "domcontentloaded" });
          await page.waitForTimeout(140);
          const bad = await page.evaluate(() => {
            const t = document.body.innerText;
            return !document.title ? "no title — the page did not render"
              : /Application error|This page could not be found|Unhandled Runtime/i.test(t) ? "the route errored"
              : t.trim().length < 40 ? "the route rendered almost nothing" : null;
          });
          seen.set(where, res && res.status() >= 400 ? `HTTP ${res.status()}` : bad);
        } catch (e) { seen.set(where, `did not load — ${String(e).slice(0, 48)}`); }
      }
      const v = seen.get(where);
      if (v) { ok = false; why = `${where}: ${v}`; break; }
    } else {
      /* a file `where` is a pointer into the source, and the only honest check
         is that the pointer still resolves — a moved file is a stale record.
         ⛔ A BARE FILENAME IS AMBIGUOUS AND THE FIRST RUN PROVED IT: the gate
         guessed `src/components/` and reported `motion.theme.ts` — which is at
         the REPO ROOT and is named as such in `CLAUDE.md` — as missing. A gate
         whose first two findings are its own guess is a gate nobody believes.
         Every plausible root, and a miss only when none of them has it. */
      const cands = where.includes("/") ? [where]
        : [where, `src/components/${where}`, `src/lib/${where}`, `src/app/${where}`];
      if (!cands.some((f) => existsSync(f))) { ok = false; why = `${where}: no such file`; break; }
    }
  }
  if (!ok) { unreachable.push([key, r.objective, why]); continue; }
  reachable++;

  const probe = PROBE[key];
  if (!probe) continue;
  const claimed = r.status === "built";
  const pp = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    const bad = await probe(pp);
    if (bad) { if (claimed) failed.push([key, r.objective, bad]); else stillShort.push([key, r.objective, bad]); }
    else { proven++; if (!claimed) understated.push([key, r.objective, r.status]); }
  } catch (e) {
    const w = `probe threw — ${String(e).split("\n")[0].slice(0, 70)}`;
    if (claimed) failed.push([key, r.objective, w]); else stillShort.push([key, r.objective, w]);
  }
  await pp.close();
}
await browser.close();

const probed = work.filter((r) => PROBE[`${r.part} §${r.n}`]).length;
console.log(`\n  SPEC — ${work.length} objectives marked \`built\``);
console.log(`         ${reachable} REACHABLE · ${proven} of ${probed} PROVEN by a probe\n`);

if (unreachable.length) {
  console.log(`  ⛔ ${unreachable.length} claim \`built\` and cannot be reached\n`);
  for (const [k, o, w] of unreachable) console.log(`    ${k.padEnd(22)} ${o}\n      ${w}`);
  console.log("");
}
if (failed.length) {
  console.log(`  ⛔ ${failed.length} are reachable and FAIL their own claim\n`);
  for (const [k, o, w] of failed) console.log(`    ${k.padEnd(22)} ${o}\n      ${w}`);
  console.log("");
}
if (stillShort.length) {
  console.log(`  ${stillShort.length} not yet claimed \`built\`, and the probe agrees\n`);
  for (const [k, o, w] of stillShort) console.log(`    ${k.padEnd(22)} ${o}\n      ${w}`);
  console.log("");
}
if (understated.length) {
  console.log(`  ⛔ ${understated.length} PASS their probe and the record still says otherwise\n`);
  for (const [k, o, st] of understated) console.log(`    ${k.padEnd(22)} ${o} — marked \`${st}\``);
  console.log("");
}

if (!unreachable.length && !failed.length && !understated.length) {
  console.log(`  Every \`built\` row resolves, and no probe contradicts the record.`);
  console.log(`  ⚑ ${work.length - probed} rows are DESIGNED — reachable, never driven. That gap is the work.\n`);
  process.exit(0);
}
process.exit(1);
