/* ─── ROUND 19 · S8 · EVERY SCREEN, DERIVED FROM THE TREE ───────────────────

   ⛔ **THE GATE THAT ASKS "DOES THIS SCREEN HAVE A JOB" CARRIED A TYPED LIST OF
   29 ROUTES. THE TREE SERVES 36 PATTERNS. AND `SCREENS.md` — the declaration
   file that gate checks against — ALSO HELD 29.**

   ⚑ **THEY AGREED, AND THEIR AGREEMENT HID EVERY SCREEN THEY BOTH LEFT OUT.**
   *Agreement is not evidence.* **Eight patterns had no declared job at all —
   including `/welcome`, the front door, the one page a stranger sees first.**

   ⛔ **AND IT IS A CLASS, NOT AN INSTANCE: typed route lists sit in 8 scripts,
   at 8 different lengths, against 36 derived pages.** Each gate looks at a
   different product and none of them says which.

   ⚑ **THE PRODUCT ALREADY SOLVED THIS ONCE AND THE SOLUTION WAS NOT REUSED.**
   `scripts/reach.mjs` derives its places from `src/lib/surfaces.ts` and never
   retypes them — which is why *"a surface added without a door fails the gate
   on the next run"* is true of that gate and of no other. **This is that idiom,
   spent on the rest.**

   ── THE ONE THING THAT CANNOT BE DERIVED, AND WHY IT IS NOT A LIST ─────────

   A pattern is `/brick/[code]`; a browser needs `/brick/PR-0108`. **The example
   is keyed to the PATTERN, so adding a route adds a KEY that is missing rather
   than a row nobody notices is absent** — and a pattern with no example is a
   **FAILURE**, never a silent omission.

   ⛔ **LOADING NOTHING IS A FAILURE, NEVER A PASS.**                           */
import { readdirSync, statSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** ⛔ pages whose whole body is a redirect — derived, never typed. */
export const REDIRECTS = [];

function walk(dir, base = "") {
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      /* route groups `(x)` and private folders `_x` are not URL segments */
      const seg = e.startsWith("(") || e.startsWith("_") ? "" : "/" + e;
      out.push(...walk(p, base + seg));
    } else if (e === "page.tsx" || e === "page.ts") {
      /* ⛔ A REDIRECT IS NOT A SCREEN. `src/app/record/page.tsx` is six lines:
         `redirect(`/record/${ME}`)`. It serves no surface, has no job to
         declare, and a gate asking whether it has a primary action above the
         fold is asking about the page it lands on — which has its own row.
         **Derived by reading the file, never listed here**, so a page that
         stops being a redirect rejoins the population on the next run. */
      const src = readFileSync(p, "utf8");
      /* ⛔ ROUND 21 · D4 · WHAT THE PAGE DOES, NOT HOW LONG IT IS. The first
         version was `redirect(` AND no `export default async` AND under 900
         characters — and `D4` made `/record` an async, force-dynamic,
         commented file that still only redirects, so the heuristic stopped
         seeing it and the gate demanded an example for a screen that does not
         exist. **A detector keyed to a file's SHAPE breaks when the shape
         changes for an unrelated reason.** It reads the body now: a page that
         calls `redirect(` and returns no markup serves no screen. */
      const redirects = /\bredirect\s*\(/.test(src) && !/return\s*\(?\s*</.test(src);
      (redirects ? REDIRECTS : out).push(base || "/");
    }
  }
  return out;
}

/** every route pattern the tree serves, derived on every run */
export const PATTERNS = [...new Set(walk(join(root, "src", "app")))].sort();
/* the redirects are reported, never silently dropped */
export const REDIRECTED = [...new Set(REDIRECTS)].sort();

/** ⛔ ONE CONCRETE EXAMPLE PER PATTERN. Keyed to the pattern, so a new route is
 *  a MISSING KEY and not a row nobody notices is absent. */
export const EXAMPLE = {
  "/": "/",
  "/analyst": "/analyst",
  "/block/[id]": "/block/BL-0104",
  "/brick/[code]": "/brick/PR-0108",
  "/call/[id]": "/call/call-15",
  "/clerk": "/clerk",
  "/consensus": "/consensus",
  "/consensus/[view]": "/consensus/limits",
  "/enter": "/enter",
  "/evidence/[market]": "/evidence/in",
  "/flows": "/flows?preview=1",
  "/inbox": "/inbox",
  "/life": "/life?preview=1",
  "/life/[handle]": "/life/ines",
  "/make": "/make",
  /* ⛔ ROUND 25 · J3 · it renders for a member with nothing to prove too,
     which is why it is loadable at all — that page’s own comment carries why. */
  "/verify": "/verify",
  /* ⛔ ROUND 30 · M2/M6 · THE PROBE IS A REAL ROUTE AND THE TREE SERVES IT.
     *`app/throw-probe/page.tsx` exists so `error.tsx` and `not-found.tsx` can be
     driven; with no query it renders an ordinary page and throws nothing, which
     is the frame every at-rest rule applies to.* ⚑ **`npm run walk` was right to
     stop on it: a route pattern no gate can load is a route pattern nobody has
     checked, and it was added in this round without one.** */
  "/throw-probe": "/throw-probe",
  "/market": "/market",
  "/market/[lens]": "/market/returned",
  "/money": "/money",
  "/money/[view]": "/money/held",
  "/network": "/network",
  "/onboarding": "/onboarding",
  "/pair/[handle]": "/pair/lucia",
  "/premium": "/premium",
  "/projects": "/projects",
  "/race": "/race",
  "/record/[handle]": "/record/ines",
  "/record/[handle]/[list]": "/record/bea/followers",
  "/seo": "/seo?preview=1",
  "/societies": "/societies",
  "/society/[id]": "/society/assurance",
  "/trust": "/trust",
  "/venture/[id]": "/venture/ostium",
  "/welcome": "/welcome",
  "/wire": "/wire",
  "/work": "/work",
  "/workroom": "/workroom",
  /* ⛔ ROUND 27 · K1 · the reset's SECOND step is the one worth loading — an
     empty `/forgot` is one field, and the screen that holds the code, the new
     password and the answer panel is what a gate should be reading. */
  "/forgot": "/forgot?at=nobody%40pantara.test&sent=1",
  /* ⛔ ROUND 27 · K4 · the second document is the one with more holes in it, so
     it is the one a gate should load. */
  "/promises": "/promises?d=held",
  "/help": "/help",
  /* ⛔ ROUND 27 · K5 · house-gated; a gate account sees the gate, which IS the
     screen for everybody but him. */
  "/invites": "/invites",
  /* ⛔ ROUND 38 · N5 · AND `N3`'s OWN ROUTE, WHICH SHIPPED WITHOUT A KEY HERE.
     *Driven 2026-09-25: `screens()` reported `missing: ["/faults"]`, so every
     gate calling `requireEveryScreen` — `job` among them — was exiting 1 on the
     commit that created the page rather than on anything about the product.*
     **This module's own header is why that is a finding and not a chore: a new
     route is a MISSING KEY, on purpose, so nobody can add a screen nothing
     loads.** ⚑ *House-gated like `/invites`, and for the same reason the
     refusal is the screen almost everybody meets.* */
  "/faults": "/faults",
};

/** ⛔ THE POPULATION, AND WHAT IT COULD NOT RESOLVE. A caller that ignores
 *  `missing` is writing the fault this module exists to end. */
export function screens() {
  const missing = PATTERNS.filter((p) => !EXAMPLE[p]);
  const routes = PATTERNS.filter((p) => EXAMPLE[p]).map((p) => ({ pattern: p, route: EXAMPLE[p] }));
  return { routes, missing, derived: PATTERNS.length };
}

/** print the population and DIE if a pattern has no example. */
export function requireEveryScreen(who) {
  const { routes, missing, derived } = screens();
  console.log(`\n  ${who} — ${routes.length} of ${derived} derived route patterns, every one loaded`);
  if (REDIRECTED.length)
    console.log(`        ${REDIRECTED.length} more page file${REDIRECTED.length === 1 ? " is" : "s are"} a redirect and serve${REDIRECTED.length === 1 ? "s" : ""} no screen: ${REDIRECTED.join(", ")}`);
  if (missing.length) {
    console.log(`\n  ⛔ ${missing.length} ROUTE PATTERN${missing.length === 1 ? "" : "S"} THE TREE SERVES AND THIS GATE CANNOT LOAD:\n`);
    for (const m of missing) console.log(`       ${m}`);
    console.log(`\n     Add one concrete example per pattern to \`scripts/_screens.mjs\`.`);
    console.log(`     A screen nothing loads is not a screen that passed.\n`);
    process.exit(1);
  }
  return routes;
}
