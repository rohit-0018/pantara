/* ─── ROUND 19 · S5 · A GATE IS AIMED, NEVER TYPED ──────────────────────────

   ⛔ **DRIVEN: the development address was a statement literal in 30 of 45
   scripts.** *Not a constant, not a default — thirty separate typings of the
   same number, which means no gate in this repo could be pointed at anything.*

   ⛔ **AND THE ROW FORBIDS THE OBVIOUS FIX IN ADVANCE:** *"replacing a typed
   number with a different typed number, or with a constant imported from one
   file, closes the grep and leaves the fault."* **So this file does not HOLD
   the address. It DERIVES it, from the one place a human already maintains it
   — `package.json`'s own dev script, which is the command `CLAUDE.md`'s header
   tells every session to derive the port from.**

   ⚑ **AND IT REFUSES TO GUESS.** *A gate that falls back to a default when it
   cannot find the address is a gate that reports on whatever happens to be
   listening, which is the fault one layer deeper.* **No `-p` in the dev script
   and this throws, naming what it read.**

   ── AIMING IT ──────────────────────────────────────────────────────────────

     node scripts/<gate>.mjs                    the address this tree serves
     node scripts/<gate>.mjs --base http://…    somewhere else, and it SAYS SO
     PANTARA_BASE=http://… node scripts/…       the same, for a caller

   ⛔ **AIMED ELSEWHERE, A GATE NAMES THE MISMATCH RATHER THAN QUIETLY
   REPORTING ON THE WRONG SERVER** — which is the whole acceptance for `S5`,
   and the reason two trees can be served at once.                           */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const manifest = join(here, "..", "package.json");

function derive() {
  const pkg = JSON.parse(readFileSync(manifest, "utf8"));
  const dev = pkg.scripts?.dev ?? "";
  const m = dev.match(/-p\s+(\d{2,5})/);
  if (!m) {
    throw new Error(
      `⛔ cannot derive this tree's dev address: "${manifest}" has scripts.dev = ${JSON.stringify(dev)} `
      + `and no \`-p <port>\` in it. A gate that guesses reports on whatever happens to be listening.`);
  }
  return { port: Number(m[1]), base: `http://localhost:${m[1]}`, dev };
}

const D = derive();

const argv = process.argv;
const flag = argv.indexOf("--base");
const aimedAt = flag > -1 ? argv[flag + 1] : (process.env.PANTARA_BASE || null);

/** what this tree serves, derived — never typed */
export const DERIVED = D.base;
export const PORT = D.port;
/** where this run is pointed */
export const BASE = (aimedAt || D.base).replace(/\/$/, "");
/** true when this run was aimed somewhere other than this tree */
export const ELSEWHERE = BASE !== D.base;

/** ⛔ PRINT THIS BEFORE ANY VERDICT. A gate aimed elsewhere that reports in
 *  silence is indistinguishable from one reporting on this tree, which is the
 *  exact confusion two servers at once would cause. */
export function aim() {
  if (ELSEWHERE) {
    console.log(`\n  ⛔ AIMED ELSEWHERE — ${BASE}`);
    console.log(`     This tree's dev address is ${DERIVED}, derived from \`${D.dev}\`.`);
    console.log(`     Everything below is about ${BASE}, not about this tree.`);
  }
  return BASE;
}
