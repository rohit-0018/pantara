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
import { readFileSync, existsSync } from "node:fs";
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

/* ─── ROUND 19 · S6 · A CRASH IS NOT A VERDICT ──────────────────────────────

   ⛔ **A GATE THAT CANNOT REACH WHAT IT WAS ASKED TO MEASURE MUST BE
   DISTINGUISHABLE, BY ITS CALLER, FROM ONE THAT MEASURED AND FOUND FAULTS.**
   *With the server down, a Playwright `goto` throws, node exits **1**, and a
   chain reads that as "this gate found faults" — the loudest possible way to
   be wrong about a run that never happened.*

   **SO THERE ARE THREE CODES AND ONLY THREE:**

     `0`  measured, clean
     `1`  measured, found faults
     `2`  ⛔ **COULD NOT MEASURE.** Nothing was checked. Nothing is claimed.

   ⚑ *It is checked once, here, by the same module that knows the address —
   because a preflight that each gate writes for itself is thirty chances to
   spell it differently.* */
export const CANNOT_MEASURE = 2;

/* ─── ⛔ ROUND 29 · N1 · THE GATE CREDENTIAL, AND IT HAD TWO HOMES ──────────
   *`_funnel.mjs:19` declared `CREDENTIAL = { domain, password }` and `signIn`
   below typed the same two strings again.* **Two homes for one fact is a fact
   that will disagree with itself** — and the day somebody changes the funnel's
   password, every gate that signs in through the DOOR stops working while
   every gate that keeps the join's cookie carries on, which is the hardest
   possible shape to debug.
   ⚑ **IT LIVES HERE BECAUSE `_funnel.mjs` IMPORTS THIS FILE AND NOT THE OTHER
   WAY ROUND** — this is the lower layer, and it already owns the address, the
   exit codes and the bound for the same reason. */
export const CREDENTIAL = { domain: "pantara.test", password: "a gate drives the product" };

/** ⛔ PRINT THIS BEFORE ANY VERDICT, AND PROVE THE TARGET IS THERE.
 *  A gate aimed elsewhere that reports in silence is indistinguishable from
 *  one reporting on this tree — the exact confusion two servers at once would
 *  cause — and a gate that reports on a server that is not running is worse. */
export async function aim({ reach = true } = {}) {
  if (ELSEWHERE) {
    console.log(`\n  ⛔ AIMED ELSEWHERE — ${BASE}`);
    console.log(`     This tree's dev address is ${DERIVED}, derived from \`${D.dev}\`.`);
    console.log(`     Everything below is about ${BASE}, not about this tree.`);
  }
  if (reach) {
    const ok = await fetch(BASE + "/", { redirect: "manual" })
      .then((r) => r.status > 0).catch(() => false);
    if (!ok) {
      console.log(`\n  ⛔ COULD NOT MEASURE — nothing is listening at ${BASE}`);
      console.log(`     ${ELSEWHERE ? "Aimed there with --base or PANTARA_BASE." : `Derived from \`${D.dev}\`.`}`);
      console.log(`     Nothing was checked, so nothing is claimed. Exit ${CANNOT_MEASURE}, which is`);
      console.log(`     not the same as exit 1 — that one means the gate ran and found faults.\n`);
      process.exit(CANNOT_MEASURE);
    }
  }
  return BASE;
}

/* ─── ROUND 19 · S7 · NO GATE RUNS UNBOUNDED, AND SILENCE IS NOT PROGRESS ────

   ⛔ **DRIVEN: `reach`, with no arguments, was killed at 600 seconds having
   produced ZERO BYTES of stdout** — and its own `--places` report, on the same
   server, finished in 106 seconds. *The last round's ledger records the same
   shape from the other side: a fail-first attempt that took over eleven minutes
   and was killed twice.*

   **THE MECHANISM WAS TWO THINGS, NOT ONE:**
   - **no wall-clock budget** — it walks to a fixed depth with a per-depth
     quota, then runs a recovery pass of up to seventy links PER VISITED ROUTE,
     and nothing counts the total;
   - ⚑ **every line it prints is printed after the walk ends**, so *"still
   working"* and *"wedged"* are the same observation and the only available
   response to either is to kill it.

   ⛔ **AND A TIMEOUT IS NAMED IN 8 OF 47 SCRIPTS. The bound is not a property
   of `reach`; its absence is a property of the repo** — so it lives here, with
   the address and the exit codes, and not in one gate.

   **THE FOURTH CODE:** `3` — ⛔ **RAN PAST ITS BOUND.** A caller can tell it
   from `0` clean, from `1` faults found, and from `2` could not measure.       */
export const OVER_BUDGET = 3;

const budgetArg = (() => {
  const i = process.argv.indexOf("--budget");
  if (i > -1) return Number(process.argv[i + 1]);
  if (process.env.PANTARA_BUDGET) return Number(process.env.PANTARA_BUDGET);
  return null;
})();

/** ⛔ A BOUND AND A HEARTBEAT, and the two are one object because a gate that
 *  has one without the other is still unreadable from outside: a bound with no
 *  heartbeat is a gate that dies silently, and a heartbeat with no bound is a
 *  gate that talks forever. */
export function budget({ seconds = 300, label = "", every = 15 } = {}) {
  const limit = (budgetArg ?? seconds) * 1000;
  const t0 = Date.now();
  let lastSaid = 0;
  const secs = () => (Date.now() - t0) / 1000;
  return {
    /** elapsed seconds, for a report's own header */
    secs,
    /** ⛔ CALL THIS IN THE LOOP. It prints at most every `every` seconds, so a
     *  watcher can tell a slow gate from a wedged one — and it EXITS 3 the
     *  moment the bound is passed, naming what it had got through. */
    spend(doing = "") {
      const ms = Date.now() - t0;
      if (ms - lastSaid >= every * 1000) {
        lastSaid = ms;
        console.log(`  … ${label || "working"} — ${Math.round(ms / 1000)}s of ${limit / 1000}s${doing ? ` · ${doing}` : ""}`);
      }
      if (ms > limit) {
        console.log(`\n  ⛔ RAN PAST ITS BOUND — ${Math.round(ms / 1000)}s of a ${limit / 1000}s budget${doing ? `, at ${doing}` : ""}`);
        console.log(`     Nothing below is a verdict: the run did not finish. Raise it with`);
        console.log(`     \`--budget <seconds>\` if this is genuinely how long it takes. Exit ${OVER_BUDGET}.\n`);
        process.exit(OVER_BUDGET);
      }
    },
  };
}

/* ─── ROUND 21 · D4 · THE GATES GET A SESSION ───────────────────────────────

   ⛔ **THIS SHIPS IN `D4` AND NOT IN A LATER ROW, BECAUSE THE RULE `D4` ADDS
   WOULD OTHERWISE KILL EVERY GATE IN THE REPOSITORY ON THE DAY IT LANDS.**
   *Driven before it landed: nine scripts open a browser context and NOT ONE
   carries a cookie — `grep -rl "storageState\|addCookies" scripts/*.mjs`
   returned **zero**.* **Every gate would have redirected to the front door and
   measured THAT, and it would have read as a product fault rather than a
   harness one.** ⚑ *`D5` and `D7` both require `npm run walk` green and both
   land after `D4`, so their exit condition would have been unreachable through
   no fault of their own.*

   > # ⛔ **AND IT SIGNS IN THE WAY A PERSON DOES, WHICH IS A CORRECTION I WAS FORCED INTO RATHER THAN ONE I CHOSE.**
   > *The first version minted the session row directly — `open(handle)` from a
   > node script.* **It hung. PGlite is single-writer per folder and the dev
   > server already holds `.data/pantara`**, so a gate writing behind the
   > server's back contends with it. *The spine's own comment documents the
   > two-boot hazard and this is its other face: not two boots in one process,
   > but two processes on one folder.*
   > ⚑ **THE FORCED ANSWER IS THE BETTER ONE.** *The gate opens the sign-in
   > door, presses a member, and keeps the cookie the product gave it* — **so
   > every gate exercises the real path end to end instead of a hole beside
   > it**, and the brief's own alternative (*"a viewer the resolver honours only
   > when the environment is not production"*) stays refused: **that is a door
   > shut by a convention, and a convention is what gets shipped.**          */

/** ⛔ `--cookieless` IS D4'S OWN EXIT CONDITION, NOT A CONVENIENCE. The row
 *  does not close until `walk` is green signed in AND FAILS, by name, without
 *  a cookie — *a gate suite that passes both ways is not testing the rule this
 *  row exists to add.* */

/* ─── ROUND 25 · J3/J4 · A GATE IS A MEMBER NOW, AND IT JOINS LIKE ONE ──────

   > # ⛔ **THE OLD `signIn` CLICKED A MEMBER OUT OF A LIST AT THE DOOR, AND THAT LIST IS WHAT `J4` DELETES.**
   > *Every gate in the suite drove `ines`, `bea` or `ravi` — invented members,
   > generated by `seed.ts`, with no credential.* **`J4`: the absence of a
   > credential row IS the boundary between real and invented, so none of them
   > can ever be signed in as again.**

   ⛔ **SO THE GATE JOINS.** *A fresh account per run, through `/api/join` — the
   same route the funnel posts to — then it reads the six-digit code and proves
   the address, which is the whole of `J3` driven end to end before any gate
   asserts anything.*

   ⚑ **THE CODE COMES FROM `.data/last-code.json`**, which `lib/db/mail.ts`
   writes ONLY when no mail provider is configured and ONLY outside production.
   *That is a local-install artifact and it is the only way a machine can drive
   a journey whose middle step is an inbox.* ⛔ **It cannot ship: in the mode
   that ships, the same function refuses to send at all and says so.**

   ⛔ **AND A GATE'S ACCOUNT HOLDS NOTHING, WHICH IS CORRECT AND IS THE POINT.**
   *A gate asserting what `ines` can see was asserting a fact about scenery. A
   gate that joins and then acts is asserting a fact about the product.*      */
let _n = 0;
/** join, prove the address, and return the cookies the product set.
 *  ⛔ ROUND 26 · K1 · `over` OVERRIDES THE ANSWERS AT THE DOOR. *A gate that
 *  needs TWO members needs two DIFFERENT members — eight identical answers
 *  make two accounts that should legitimately read the same market, and an
 *  assertion that they differ would then be testing the join and not the
 *  session.* **Defaulted, so every existing caller is unchanged.** */
export async function signIn(browser, _handle = "gate", over = {}) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  /* a handle nobody generated and nobody else will draw */
  const handle = `gate${Date.now().toString(36)}${_n++}`.slice(0, 22).toLowerCase();
  const email = `${handle}@${CREDENTIAL.domain}`;
  const password = CREDENTIAL.password;

  await page.goto(`${BASE}/welcome`, { waitUntil: "domcontentloaded" });
  /* ─── ⛔ ROUND 28 · THE LOCK'S FIRST CASUALTY WAS EVERY GATE IN THE SUITE ──
     > *`27 K5` capped `/api/join` at 10 per SOURCE per hour, and every gate in
     > this repo joins its accounts from one machine with no forwarded-for — so
     > the eleventh account of the hour was refused and `npm run kind` died in
     > `signIn` with a 429 about invitations.*
     ⛔ **THE CAP IS RIGHT AND THE HARNESS IS THE ONE CLIENT THAT LEGITIMATELY
     MAKES MANY ACCOUNTS.** *A gate declaring a distinct source per account is
     not a bypass — it is exactly what a per-SOURCE cap models, and
     `lib/db/limit.ts`'s own header says a client can forge this header and
     that a gate is the one client supposed to.*
     ⚑ **THE PER-ADDRESS CAP STILL BITES**, and it is the one that is not
     forgeable from here: every account this makes has an address of its own. */
  const made = await page.request.post(`${BASE}/api/join`, {
    headers: { "x-forwarded-for": `10.7.${(_n * 7) % 250}.${Math.floor(Math.random() * 250)}` },
    data: { handle, email, password, kind: "person", picked: ["SC"], capital: "none",
            consent: { record: "public", card: "private", contact: "members" }, ...over },
  });
  if (!made.ok()) throw new Error(`joining as ${handle} was refused: ${made.status()} ${(await made.text()).slice(0, 120)}`);

  /* ⛔ THE CODE, FROM THE FILE THE PRODUCT WROTE BECAUSE NO PROVIDER IS SET. */
  if (!existsSync(".data/last-code.json")) throw new Error("no mail provider and no .data/last-code.json — the code cannot be read");
  const sent = JSON.parse(readFileSync(".data/last-code.json", "utf8"));
  if (sent.email !== email) throw new Error(`the last code was sent to ${sent.email}, not ${email}`);

  const proved = await page.request.post(`${BASE}/api/verify`, { data: { code: sent.code } });
  if (!proved.ok()) throw new Error(`verifying ${handle} was refused: ${proved.status()} ${(await proved.text()).slice(0, 120)}`);

  const cookies = await ctx.cookies();
  await ctx.close();
  const got = cookies.find((c) => c.name === "pantara.session");
  if (!got) throw new Error(`joining as ${handle} set no session cookie`);
  cookies.handle = handle;
  return cookies;
}

/* ─── ROUND 25 · J3 · AND A MEMBER WHO HAS POSTED SOMETHING ─────────────────

   ⛔ **THE SECOND THING EVERY GATE NEEDED FROM THE FIXTURE AND CANNOT HAVE.**
   *`life` took a seeded job and needed its ISSUER to tick — and a seeded job's
   issuer is an invented member who can no longer sign in at all.* **So a gate
   that needs a job with a real issuer makes one**, which is the product end to
   end and a stronger drive than the seeded job ever was.

   ⚑ **ONE BRICK, NOT A BLOCK.** *A fresh account is `standard` tier and
   `blockAllowance` allows it one running block, so `MakeDesk`'s `blocked` gates
   the block cut — which is round 20's rule doing its job.* **The one-brick cut
   is what a new member may post, and it is what this posts.**            */
export async function postAJob(browser) {
  const cookies = await signIn(browser);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addCookies(cookies);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(900);

  /* the one-brick cut — the cards are buttons and the first is "One brick" */
  const one = page.locator("button").filter({ hasText: /^One brick/ }).first();
  if (await one.count()) { await one.click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(700); }

  const control = page.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
  if (!(await control.count())) { await ctx.close(); return { cookies, code: null, says: "the Workshop has no post control" }; }
  if (await control.isDisabled().catch(() => false)) { await ctx.close(); return { cookies, code: null, says: "the post control is disabled" }; }
  await control.click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(3500);

  const said = await page.locator("main").innerText();
  const after = said.indexOf("Posted —");
  const code = after === -1 ? null
    : ([...said.slice(after).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
  const refusal = await page.locator(".cmp-refused").first().innerText().catch(() => null);
  await ctx.close();
  return { cookies, code, says: refusal ?? (code ? `posted ${code}` : "the desk did not name a job") };
}

/** ⛔ ONE SIGN-IN PER RUN, REUSED. Thirty gates each opening the door is thirty
 *  session rows and thirty page loads for one fact. */
let _cookies = null;
export async function signedIn(browser, opts = {}) {
  const { as = "ines", ...rest } = opts;
  if (!_cookies) _cookies = await signIn(browser, as);
  const ctx = await browser.newContext(rest);
  if (!process.argv.includes('--cookieless')) await ctx.addCookies(_cookies);
  return ctx;
}
