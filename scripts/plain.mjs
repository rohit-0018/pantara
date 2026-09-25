/* ─── ROUND 38 · N5 · A MEMBER NEVER READS THE MACHINE'S OWN WORDS ─────────

   > # ⛔ **THE ROW'S END, AND IT IS TWO SENTENCES, NOT ONE.**
   > *"Nothing a member can see carries a Postgres message, a filesystem path, a
   > column name, a SQL fragment, a stack trace, or the name of an environment
   > variable.* ***The person who can actually fix it still gets every one of
   > those, somewhere a member is not."***
   > **A gate that only checked the first sentence would pass on a product that
   > had deleted the detail — which is the same failure wearing the other sign,
   > and `ROUND-23`'s lesson word for word: a swallowed error is not a quiet
   > error.** *So §④ and §⑤ below assert the KEEPING.*

   ⛔ **THE BANNED SET IS DERIVED, NOT TYPED, AND THAT IS THE WHOLE POINT.**
   *Round 36, 37 and 38 each found the instrument wrong before the product: a
   typed subject, a typed route, a typed phrase, a typed filename.* **A list of
   variable names typed here would be a list that goes stale the day somebody
   adds a ninth** — so the names come from `grep` over `src`, and the column
   names come from the migrations that created them.

   ⚑ **AND THE COLUMN TEST IS NARROWED ON PURPOSE, WHICH IS A BOUND AND NOT A
   HOLE.** *This product's tables hold columns called `note`, `cap`, `used`,
   `state` and `at` — ordinary English that appears in prose on half the
   surfaces.* **So only column names carrying an underscore count** —
   `member_id`, `proved_at`, `depends_on` — *which no sentence a person writes
   ever contains, and which is exactly the shape a leaked message carries.*

   ⛒ **IT DRIVES AS AN ORDINARY MEMBER, NEVER AS HOUSE.** *`/faults` carries
   every variable name deliberately and that is the second sentence of the END;
   read with a House session this gate would fail on the fix.* **The population
   is every route pattern the tree serves, derived — plus the error screen,
   which is the one surface built to render a failure.**

     npm run plain              · npm run plain -- --selftest                */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
import { requireEveryScreen } from "./_screens.mjs";

const SELFTEST = process.argv.includes("--selftest");
await aim();

/* ─── ① THE BANNED SET, DERIVED ─────────────────────────────────────────── */

/** every environment variable name this tree mentions anywhere. */
const VARS = [...new Set(
  execSync(`grep -rho 'PANTARA_[A-Z_]*' src scripts instrumentation.ts 2>/dev/null || true`, { encoding: "utf8" })
    .split("\n").map((s) => s.trim()).filter(Boolean),
/* ⛔ AND THE BARE PREFIX IS DROPPED, BECAUSE THIS GATE'S OWN SOURCE IS IN THE
   SWEEP. *`grep` over `scripts` reads the pattern `PANTARA_[A-Z_]*` written two
   screens above and yields `PANTARA_` — a name nothing sets, which would then
   match every real one and report the prefix rather than the variable.*
   **The instrument describing itself is `ROUND-19` §③, and it is caught here
   by requiring a name to have something after the underscore.** */
)].filter((v) => /^PANTARA_[A-Z][A-Z_]*$/.test(v)).sort();

/** every column name the migrations declare that carries an underscore. */
const MIG = join(process.cwd(), "db/migrations");
const COLUMNS = [...new Set(
  readdirSync(MIG).filter((f) => f.endsWith(".sql"))
    .flatMap((f) => readFileSync(join(MIG, f), "utf8").match(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g) ?? []),
)].filter((c) => !/^(if_not_exists|not_null|schema_migrations)$/.test(c)).sort();

/** the shapes a machine speaks in, which no member sentence ever carries. */
const SHAPES = [
  [/\brelation "[^"]+" does not exist/i, "a Postgres relation error"],
  [/\bcolumn [a-z0-9_."]+ does not exist/i, "a Postgres column error"],
  [/syntax error at or near/i, "a Postgres syntax error"],
  [/duplicate key value violates|violates (foreign key|not-null|check) constraint/i, "a Postgres constraint error"],
  [/\bECONNREFUSED\b|\bETIMEDOUT\b|\bENOENT\b|\bEACCES\b/i, "a system errno"],
  [/\bselect .+ from \b|\binsert into \b|\bupdate .+ set \b|\bdelete from \b/i, "a SQL fragment"],
  [/\/Users\/|\/var\/folders\/|\bnode_modules\b|file:\/\/\/|\.pglite\b/, "a filesystem path"],
  [/\n\s+at [A-Za-z<$_]/, "a stack trace"],
  [/webpack-internal|\btsx?:\d+:\d+|\bwebpack:\/\//, "a build-tool frame"],
];

/* ─── ② WHAT A MEMBER CAN SEE ON ONE SCREEN ─────────────────────────────── */
function machineWords(text) {
  const hits = [];
  for (const v of VARS) if (text.includes(v)) hits.push(`the environment variable ${v}`);
  for (const c of COLUMNS) {
    const re = new RegExp(`(^|[^a-z0-9_-])${c}([^a-z0-9_-]|$)`);
    if (re.test(text)) hits.push(`the column name ${c}`);
  }
  for (const [re, what] of SHAPES) { const m = text.match(re); if (m) hits.push(`${what} — "${m[0].trim().slice(0, 70)}"`); }
  return [...new Set(hits)];
}

/* ⛔ THE SELFTEST PROVES THE MATCHER BEFORE IT PROVES THE PRODUCT. *Round 32:
   a gate that has only ever printed ✓ is not a gate.* **Every class must fire
   on a sentence built out of this tree's own derived values.** */
const FIXTURE = `We could not read it: relation "jobs" does not exist, at /Users/x/node_modules/pg/index.js
    at Object.read (webpack-internal:///./src/lib/db/pg.ts:41:9)
  select member_id from jobs — set ${VARS[0] ?? "PANTARA_DATABASE_URL"} and try again. ECONNREFUSED`;
const fired = machineWords(FIXTURE);
const classes = { variable: fired.some((f) => f.startsWith("the environment variable")), column: fired.some((f) => f.startsWith("the column name")), shape: new Set(fired.filter((f) => !/^the (environment|column)/.test(f))).size };
const matcherOk = classes.variable && classes.column && classes.shape >= 5;

/* ─── ③ THE WALK ────────────────────────────────────────────────────────── */
const routes = requireEveryScreen("PLAIN");
/* the error screen is the one surface BUILT to render a failure, and it is not
   a route pattern of its own — `/throw-probe` with no query throws nothing. */
const TARGETS = [...routes.map((r) => r.route), "/throw-probe?boom=plain"];

const B = budget({ seconds: 420, label: "plain", every: 20 });
const browser = await chromium.launch();
const ctx = await signedIn(browser, { viewport: { width: 1440, height: 1200 } });
const page = await ctx.newPage();

const findings = [];
let read = 0, unreadable = 0;
for (const target of TARGETS) {
  B.spend(target);
  try {
    await page.goto(`${BASE}${target}`, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(350);
    /* ⛔ THE INJURY GOES INTO THE REAL DOM OF A REAL PAGE, not into a string.
       *A matcher self-test proves the regexes; only this proves the WALK is
       reading the text a member reads.* */
    if (SELFTEST) await page.evaluate((s) => { const p = document.createElement("p"); p.textContent = s; document.body.appendChild(p); }, FIXTURE);
    const text = await page.evaluate(() => document.body.innerText || "");
    if (!text.trim()) { unreadable++; continue; }
    read++;
    const hits = machineWords(text);
    if (hits.length) findings.push(`⛔ ${target} — ${hits.join(" · ")}`);
  } catch { unreadable++; }
}
await browser.close();

/* ─── ④ AND THE DETAIL IS KEPT, NOT DELETED ─────────────────────────────── */
/* every variable DECLARED as a const in `src` is on the operator's list. The
   store's own two are not declared — `/api/health` answers those — so this
   rule is self-maintaining rather than a second typing of the names. */
/* ⚑ THE PAIR IS `IDENTIFIER = "PANTARA_NAME"`, AND THE OPERATOR'S LIST IMPORTS
   THE IDENTIFIER RATHER THAN RETYPING THE NAME — so this looks for the
   identifier, which is also what makes a rename a compiler error there. */
const declared = [...execSync(`grep -rhoE 'export const [A-Za-z_]+ = "PANTARA_[A-Z_]+"' src || true`, { encoding: "utf8" })
  .matchAll(/export const ([A-Za-z_]+) = "(PANTARA_[A-Z_]+)"/g)].map((m) => ({ id: m[1], name: m[2] }));
const SETTINGS = readFileSync("src/lib/settings.ts", "utf8");
const FAULTS = readFileSync("src/app/faults/page.tsx", "utf8");
const missingFromOperator = declared
  .filter((d) => !new RegExp(`\\b${d.id}\\b`).test(SETTINGS))
  .map((d) => d.name);
const operatorReads = /settings\(\)/.test(FAULTS) && /isHouse\(/.test(FAULTS);
if (missingFromOperator.length) findings.push(`⛔ ${missingFromOperator.join(", ")} is declared in src and reaches no operator surface — the END's second sentence`);
if (!operatorReads) findings.push("⛔ `/faults` no longer renders the settings list behind `isHouse` — the names were removed from members and kept nowhere");

/* ─── ⑤ AND THE STORED LEDGER KEEPS ONLY THE SENTENCES IT CHOSE ─────────── */
/* ⛔ `FellBack` renders what `reached.ts` STORED, so the redaction has to be at
   the store — not at the render, where a second mount without `Shell` (and
   `/welcome` is one) would print the raw message anyway. */
const REACHED = readFileSync("src/lib/db/reached.ts", "utf8");
const assign = REACHED.match(/L\.fell\[source\]\s*=\s*([^;]+);/)?.[1] ?? "";
const rawReachesLedger = assign.replace(/\.test\(said\)/g, "").match(/\bsaid\b|\bwhy\b|String\(/);
const operatorGetsRaw = /console\.error\([^)]*said/.test(REACHED);
if (!assign) findings.push("⛔ `reached.ts` no longer assigns the stored reason where this gate can read it — re-point the gate before believing it");
if (rawReachesLedger) findings.push("⛔ the raw message reaches the stored ledger, and `FellBack` renders the stored ledger — a truncated Postgres message is still a Postgres message");
if (!operatorGetsRaw) findings.push("⛔ the raw message reaches nobody at all — the END keeps it for the person who can fix it, it does not delete it");

/* ─── THE VERDICT ───────────────────────────────────────────────────────── */
const ok = (x) => (x ? "✓" : "✗");
console.log(`\n  PLAIN — what a member reads when the machine has something to say\n`);
console.log(`    ${ok(matcherOk)}  ⛔ the matcher fires on all three classes before it is trusted — ${VARS.length} variable names and ${COLUMNS.length} underscored column names, both derived`);
console.log(`    ${ok(read >= TARGETS.length - 1)}  ⛔ ${read} of ${TARGETS.length} surfaces read as a member, ${unreadable} could not be`);
console.log(`    ${ok(!findings.some((f) => f.includes(" — the environment") || / — the column| — a /.test(f)))}  ⛔ and none of them carries a machine's own words`);
console.log(`    ${ok(!missingFromOperator.length && operatorReads)}  ⛑ every declared variable still reaches the operator, behind \`isHouse\``);
console.log(`    ${ok(!rawReachesLedger && operatorGetsRaw)}  ⛑ the raw message is redacted at the STORE and kept on the server's own channel\n`);

if (!matcherOk) { console.log(`  ⛔ THE INSTRUMENT IS WRONG BEFORE THE PRODUCT IS — the matcher did not fire on its own fixture: ${JSON.stringify(classes)}\n`); process.exit(1); }
/* ⛔ A RATIO PASSES ON ZERO OF ZERO — `ROUND-32`. This is the floor. */
if (read < TARGETS.length - 1) { console.log(`  ⛔ COULD NOT MEASURE — only ${read} of ${TARGETS.length} surfaces rendered any text at all\n`); process.exit(2); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log(`  A member reads sentences. The machine's own words go where the person who can act on them is.\n`);
process.exit(0);
