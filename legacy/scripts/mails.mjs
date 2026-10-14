/* ─── ROUND 30 · M3 · THE MAIL PROVIDER, PRESENT ────────────────────────────

   ⛔ **THE ROW'S CHECKER SAYS "DRIVEN END TO END WITH THE MAIL PROVIDER ABSENT
   AND PRESENT". `npm run inert` DRIVES ABSENT, THROUGH THE REAL DOOR IN A REAL
   BROWSER. THIS DRIVES PRESENT.**

   > # ⛔ **AND IT READS NO KEY OF HIS.**
   > *`lib/db/mail.ts` names two variables — `PANTARA_MAIL_URL` and
   > `PANTARA_MAIL_KEY` — and posts to whatever is there. **He places the
   > values.** This gate places a worthless one pointing at a listener it starts
   > itself, which proves the BRANCH and proves nothing about a vendor.*
   > ⚑ **THAT IS THE POINT OF THE ENVIRONMENT VARIABLE:** *the product's
   > behaviour is a function of what answers, so all three answers can be driven
   > — accepted, refused, unreachable — with no account anywhere.*

   ⛔ **IT RUNS THE ACT, NOT A SERVER, AND THE REASON IS A DRIVEN FACT: NEXT 16
   REFUSES A SECOND `next dev` IN THE SAME DIRECTORY.** *Driven — "⨯ Another
   next dev server is already running. PID: 95489". So a gate needing different
   environment variables cannot have its own dev server while the founder's is
   up, and his keeps its port (rule 6).* **`scripts/expiry.mjs` set the shape
   this round: `PANTARA_DB_DIR` to a temp folder and import the real modules.**
   ⚑ *What is asserted is `joinPantara` — the act every join runs — against the
   real spine. The HTTP layer above it is `inert`'s.*

     npm run mails                                                          */
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { createServer as probe } from "node:net";

const freePort = () => new Promise((res) => {
  const s = probe(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); });
});

const DIR = mkdtempSync(path(tmpdir(), "pantara-mails-"));
const MAIL = await freePort();

/* ─── THE STAND-IN PROVIDER. *One listener, whose answer this gate chooses.* ── */
let answer = 202;
let posted = null;
const provider = createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c));
  req.on("end", () => { posted = { auth: req.headers.authorization ?? null, body }; res.writeHead(answer); res.end("{}"); });
});
await new Promise((r) => provider.listen(MAIL, r));

process.env.PANTARA_DB_DIR = DIR;
process.env.PANTARA_MAIL_URL = `http://127.0.0.1:${MAIL}/send`;
/* ⛔ A STAND-IN, NOT A SECRET. *It authorises nothing anywhere; it exists so
   `mailConfigured()` is true and the header can be asserted.* */
process.env.PANTARA_MAIL_KEY = "a-stand-in-this-gate-invented-worth-nothing";

import "./_ts.mjs";
const { sql, ready } = await import("../src/lib/db/pg.ts");
const { joinPantara } = await import("../src/server/acts/joinPantara.ts");
const { mailConfigured } = await import("../src/lib/db/mail.ts");

const findings = [];
let n = 0;
const outcome = { accepted: null, refused: null, unreachable: null };
const done = (code) => { try { provider.close(); } catch {} try { rmSync(DIR, { recursive: true, force: true }); } catch {} process.exit(code); };

try {
  if (typeof ready === "function") await ready();
  await sql(`select 1`);

  if (!mailConfigured()) {
    console.log("\n  ⛔ COULD NOT MEASURE — the two variables were set and `mailConfigured()` is still false.\n");
    done(2);
  }

  const joins = async () => {
    const h = `mails${Date.now().toString(36)}${n++}`;
    posted = null;
    const out = await joinPantara({
      handle: h, email: `${h}@pantara.test`, password: "a gate drives the product",
      kind: "person", picked: ["SC"], capital: "none",
      consent: { record: "public", card: "private", contact: "members" },
    });
    const exists = (await sql(`select 1 from members where label = $1`, [h]).catch(() => [])).length > 0;
    return { out, exists, h };
  };

  /* ─── ① THE PROVIDER ACCEPTS ──────────────────────────────────────────── */
  answer = 202;
  const ok = await joins();
  outcome.accepted = ok.out.says;
  const reached = !!posted;
  if (!reached) findings.push("⛔ with a provider configured the product did not post to it at all");
  if (!/on its way/i.test(ok.out.says ?? "")) findings.push(`⛔ the provider accepted it and the door does not say the code is on its way — “${ok.out.says}”`);
  if (!(posted?.auth ?? "").startsWith("Bearer ")) findings.push("⛔ the post to the provider carries no authorization header");
  if (reached && !/\b\d{6}\b/.test(posted.body ?? "")) findings.push("⛔ the body posted to the provider carries no six-digit code");
  if (ok.out.href !== "/verify") findings.push(`⛔ a sent code does not land on the screen that proves the address — href is ${JSON.stringify(ok.out.href)}`);

  /* ─── ② ⛔ THE PROVIDER REFUSES — AND THE DOOR SAYS SO ──────────────────
     *This is the clause the row cares about: "a failed send says so rather than
     claiming delivery."* */
  answer = 500;
  const bad = await joins();
  outcome.refused = bad.out.says;
  if (/on its way/i.test(bad.out.says ?? "")) findings.push(`⛔ the provider refused it and the door still claims delivery — “${bad.out.says}”`);
  if (!/refused it|nothing was sent/i.test(bad.out.says ?? "")) findings.push(`⛔ the provider refused it and the door does not say so — “${bad.out.says}”`);
  /* ⛔ AND THE ACCOUNT SURVIVES IT. *A member whose provider blinked has a real
     account and a way to ask for another code; losing the row would be worse
     than the failed send.* */
  if (!bad.out.ok) findings.push("⛔ a failed send refused the whole join");
  if (!bad.exists) findings.push("⛔ a failed send cost the member their account — no row was written");
  /* ⛔ AND IT CARRIES THE FAILURE TO THE SCREEN IT LANDS ON. *`/verify`
     computes its own note from `mailConfigured()`, which is TRUE here — the
     provider is configured and refused — so without the flag the member lands
     on a screen that says nothing.* */
  if (bad.out.href !== "/verify?sent=0") findings.push(`⛔ after a failed send the door does not carry the failure to the screen it lands on — href is ${JSON.stringify(bad.out.href)}`);

  /* ─── ③ ⛔ THE PROVIDER IS NOT THERE AT ALL ─────────────────────────────── */
  await new Promise((r) => provider.close(r));
  const gone = await joins();
  outcome.unreachable = gone.out.says;
  if (/on its way/i.test(gone.out.says ?? "")) findings.push(`⛔ the provider is unreachable and the door claims delivery — “${gone.out.says}”`);
  if (!/could not be reached|nothing was sent/i.test(gone.out.says ?? "")) findings.push(`⛔ the provider is unreachable and the door does not say so — “${gone.out.says}”`);
  if (gone.out.href !== "/verify?sent=0") findings.push(`⛔ an unreachable provider does not carry the failure either — href is ${JSON.stringify(gone.out.href)}`);
} catch (e) {
  console.log(`\n  ⛔ COULD NOT MEASURE — ${e?.message ?? e}\n`);
  done(2);
}

const t = (b) => (b ? "✓" : "✗");
const sayOf = (s) => (s ?? "").replace(/^@\S+ exists\. /, "").slice(0, 92);
console.log(`\n  MAILS — the provider, present, answering three ways\n`);
console.log(`    ${t(/on its way/i.test(outcome.accepted ?? ""))}  accepted    · “${sayOf(outcome.accepted)}”`);
console.log(`    ${t(/refused it/i.test(outcome.refused ?? ""))}  refused     · “${sayOf(outcome.refused)}”`);
console.log(`    ${t(/could not be reached/i.test(outcome.unreachable ?? ""))}  unreachable · “${sayOf(outcome.unreachable)}”`);
console.log(`\n    ⚑ the values are his. This drove a listener it started itself, so it proves the`);
console.log(`      BRANCH and says nothing about any vendor. \`npm run inert\` drives the ABSENT half`);
console.log(`      through the real door in a real browser.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  done(1);
}
console.log("  The product tells the truth about what happened to the code.\n");
done(0);
