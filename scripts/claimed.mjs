/* ─── ROUND 39 · N2 · A DECLARED REGISTRATION OPENS NOTHING ────────────────

   > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "a declared number gets recorded but opens nothing until confirmed."**
   > *And on who: **"somebody else must confirm it."***

   ⛔ **THE POPULATION IS PINNED BEFORE ANYTHING IS COMPARED, AND `BRIEF-39` IS
   WHY.** *"PIN THE POPULATION FIRST, or the comparison reads green against
   different people."* **The fifteen who wear a registration are named in this
   file and a sixteenth — or a fourteenth — fails the run**, because the fixture
   deals them off a shared random stream and a re-roll would otherwise read as a
   clean pass against strangers.

   ⛒ **BOUNDED TO LEGAL AND SECURITY & AUDIT, WHICH THE BRIEF DROVE AND THIS
   GATE RE-DRIVES.** *Those are the two licensed fields with takeable work.*
   **Compliance is shut — `open: false` — so no Compliance refusal can be
   reached and naming one would be asserting about a door nobody can open.**

   ⚑ **AND IT ASKS THE PRODUCT'S OWN FUNCTION, NOT A COPY OF ITS RULE.*
   *`takeRefusals` is what the market actually calls; a gate re-implementing the
   licence test would agree with itself forever.*

     node scripts/claimed.mjs        · node scripts/claimed.mjs --selftest   */
import "./_ts.mjs";

const SELFTEST = process.argv.includes("--selftest");

/* ─── ⛔ THE INJURY, AND THE FIRST ONE I WROTE WAS NOT ONE ─────────────────

   ⛑ **DRIVEN 2026-09-25: `--selftest` PASSED, WHICH IS THE ONLY REASON ANYBODY
   LOOKED.** *Its first form set `confirmedAt = 1` on every claim — which makes
   them CONFIRMED, so the product correctly offered the work and the gate
   correctly said nothing.* **An injury that makes the product RIGHT proves the
   instrument can print ✓, which it could already do.**
   ⛔ **`ROUND-29`'s lesson, four rounds running: an instrument commits, on its
   first run, the exact fault it was built to find.**

   ⛒ **SO THE INJURY IS THE REGRESSION ITSELF: `confirmed` GOES BACK TO MEANING
   `declared`.** *That is the one edit that would undo his ruling everywhere at
   once — the take gate and the public score both read it — and it is what this
   gate exists to notice.* **The file is restored in a `finally`, and the run
   refuses to start if the source is not the shape it expects.**          */
import { readFileSync, writeFileSync } from "node:fs";
const REG = "src/lib/registrations.ts";
const WAS = readFileSync(REG, "utf8");
const HEALTHY = 'm.registrations.filter((r) => r.confirmedAt !== null)';
if (SELFTEST) {
  if (!WAS.includes(HEALTHY)) { console.log(`\n  ⛔ ${REG} is not the shape this injury expects — re-point it before believing a green\n`); process.exit(2); }
  writeFileSync(REG, WAS.replace(HEALTHY, "m.registrations"));
}
process.on("exit", () => { if (SELFTEST) writeFileSync(REG, WAS); });

const { MEMBERS, MEMBER_BY_HANDLE, BRICKS } = await import("../src/lib/seed.ts");
const { takeRefusals } = await import("../src/lib/escalation.ts");
const { declared } = await import("../src/lib/registrations.ts");
/* ⛔ AND THE GATE DECIDES "UNCONFIRMED" FROM THE ROW, NEVER FROM THE FUNCTION
   UNDER TEST. *Driven 2026-09-25: the first injured run reported ONE finding
   instead of thirty, because the gate asked `confirmed()` what unconfirmed
   meant — and the injury is precisely that `confirmed()` has stopped meaning
   it.* **An instrument that reads its subject's own definition agrees with it
   under exactly the conditions it exists to catch.** ⚑ `ROUND-37`: derive it,
   or make it structural. */
const noneChecked = (m) => m.registrations.every((r) => r.confirmedAt === null);
const { trustOf } = await import("../src/lib/trust.ts");
const { DOMAIN_BY_ID } = await import("../src/lib/taxonomy.ts");

const findings = [];

/* ─── ① THE POPULATION, PINNED ──────────────────────────────────────────── */
const PINNED = "ines priya chidinma mateo pieter anand meera finn esther rania kasper arjun thameside blackwater meridian".split(" ");
const wearing = MEMBERS.filter((m) => declared(m).length > 0).map((m) => m.handle);
const extra = wearing.filter((h) => !PINNED.includes(h));
const gone = PINNED.filter((h) => !wearing.includes(h));
if (extra.length || gone.length)
  findings.push(`⛔ the population moved — ${wearing.length} wear a registration, not ${PINNED.length}${extra.length ? ` · new: ${extra.join(" ")}` : ""}${gone.length ? ` · gone: ${gone.join(" ")}` : ""}. A comparison against different people is not a comparison`);

/* ─── ② THE LICENSED FIELDS, DERIVED ────────────────────────────────────── */
const LICENSED = Object.values(DOMAIN_BY_ID).filter((d) => d.requiresCredential);
const takeable = (d) => BRICKS.filter((b) => b.domain === d.id && b.state === "open").length;
const DRIVEN = LICENSED.filter((d) => d.open && takeable(d) > 0);
const SHUT = LICENSED.filter((d) => !d.open || takeable(d) === 0);

/* ─── ③ IS THE TAKE OFFERED TO ANYBODY NOBODY CONFIRMED ─────────────────── */
let asked = 0, offered = 0;
for (const h of wearing) {
  const m = MEMBER_BY_HANDLE[h];
  for (const d of DRIVEN) {
    for (const b of BRICKS.filter((x) => x.domain === d.id && x.state === "open")) {
      asked++;
      const refusals = takeRefusals(h, b);
      const licence = refusals.some((r) => r.rule === `${d.name} is licensed`);
      if (!licence && noneChecked(m)) {
        offered++;
        findings.push(`⛔ @${h} is offered ${b.code ?? b.id} in ${d.name} on a registration nobody confirmed`);
      }
    }
  }
}

/* ─── ④ AND THE PUBLIC SCORE STOPS COUNTING IT ──────────────────────────── */
let counted = 0;
const REACHABLE = [];
for (const h of wearing) {
  const m = MEMBER_BY_HANDLE[h];
  const t = trustOf(h);
  const profile = t.parts.find((p) => p.key === "profile");
  const ground = profile?.grounds.find((g) => /credential/i.test(g.says));
  if (!ground) findings.push(`⛔ @${h} — the registration ground is GONE from the profile half. His standing ruling is that it REMAINS, simply unheld: deleting it caps this half at 25 of a stated 30 and drops his figure to 45`);
  else if (ground.held && noneChecked(m)) {
    counted++;
    findings.push(`⛔ @${h} — the public score still counts a registration nobody confirmed as a filled ground`);
  }
  REACHABLE.push({ h, of: profile?.of ?? 0, grounds: profile?.grounds.length ?? 0 });
}

/* ⛔ AND HIS STANDING RULING ON THE FIGURE ITSELF: 20 + 30 = 50. */
const ines = MEMBER_BY_HANDLE["ines"];
const tIn = trustOf("ines");
const checks = tIn.parts.find((p) => p.key === "identity");
const prof = tIn.parts.find((p) => p.key === "profile");
const reach = (checks?.of ?? 0) + (prof?.of ?? 0);
const sixGrounds = (prof?.grounds.length ?? 0) === 6;
if (reach !== 50) findings.push(`⛔ the checks-plus-profile figure a member can reach is ${reach}, not 50 — his standing ruling`);
if (!sixGrounds) findings.push(`⛔ the profile half has ${prof?.grounds.length} grounds, not six — his standing ruling`);
const inesGround = prof?.grounds.find((g) => /credential/i.test(g.says));
if (inesGround?.held) findings.push("⛔ @ines's trust card still counts her unconfirmed registration toward the public figure");

/* ─── ⑤ AND NO JOB A MEMBER COULD READ HAS BECOME UNREADABLE ────────────── */
/* *The refusal is on the TAKE and never on the read — `escalation.ts`'s own
   words: "an unlicensed member may see regulated work and understand why it is
   not theirs, which is the difference between a market and a members' club."* */
const readable = BRICKS.filter((b) => b.visibility !== "private" && !b.society).length;

/* ─── ⑥ AND A REAL ACCOUNT DECLARES ONE, END TO END ─────────────────────── */
/* ⛔ THE SUBJECT IS DERIVED FROM THE PRODUCT, NEVER TYPED. *`BRIEF-39` named
   `LE-0129` as open and the live product reads it "Taken" — the overlay moves
   the record and a typed code is a stale fact by construction.* **So the job is
   taken off the market's own open lens and the first one that actually shows a
   licence refusal is the subject.** ⚑ `ROUND-36`'s lesson, and it cost this
   gate one wrong run before it was written down. */
let live = null;
if (!process.argv.includes("--fixture-only")) {
  const { chromium } = await import("playwright");
  const { BASE, aim, signIn } = await import("./_base.mjs");
  await aim();
  const browser = await chromium.launch();
  try {
    const c = await signIn(browser);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1400 } });
    await ctx.addCookies([...c]);
    const p = await ctx.newPage();
    const read = async (u) => { await p.goto(`${BASE}${u}`, { waitUntil: "domcontentloaded", timeout: 25000 });
      await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(900); return p.locator("main").innerText(); };
    const figure = (t) => (t.match(/(\d{1,3})\s*\nof 100/) ?? [])[1];

    await read("/market/open?d=LE");
    const hrefs = [...new Set(await p.evaluate(() => [...document.querySelectorAll('a[href^="/brick/LE-"]')].map((a) => a.getAttribute("href"))))];
    let subject = null;
    for (const href of hrefs.slice(0, 8)) {
      if (/Legal is licensed/i.test(await read(href))) { subject = href; break; }
    }
    if (!subject) findings.push("⛔ no open Legal job on the market shows the licence refusal, so the take half could not be driven at all");

    const before = { score: figure(await read(`/record/${c.handle}`)), refused: subject ? /Legal is licensed/i.test(await read(subject)) : null };

    await read(`/record/${c.handle}`);
    const btn = p.locator('button:has-text("Declare a registration")').first();
    if (!(await btn.count())) findings.push("⛔ an account that walked in has no way to declare a registration on its own record — which is the instruction the licence refusal gives them");
    else {
      await btn.click(); await p.waitForTimeout(700);
      await p.locator('textarea[aria-label="Declare a registration"]').fill("SRA 774120");
      await p.waitForTimeout(300);
      await p.locator('button:has-text("Send it")').first().click();
      await p.waitForTimeout(3200);
    }

    const rec = await read(`/record/${c.handle}`);
    const job = subject ? await read(subject) : "";
    const marks = await (async () => { await read(`/record/${c.handle}`); return p.evaluate(() => [...document.querySelectorAll("[data-registration]")].map((e) => e.getAttribute("data-registration"))); })();
    live = {
      kept: rec.includes("SRA 774120"),
      marked: /Their own claim/i.test(rec) && /You put this here/i.test(rec),
      criteria: /check it against the register/i.test(rec),
      score: [before.score, figure(rec)],
      stillRefuses: subject ? /Legal is licensed/i.test(job) : null,
      namesTheClaim: /confirmed by nobody|put there by you/i.test(job),
      readable: job.length > 400,
      marks, subject,
    };
    if (!live.kept) findings.push("⛔ the registration was not kept — it is gone from the member's own record on the next read");
    if (!live.marked) findings.push("⛔ the member's own record does not say the registration is their own unchecked claim");
    if (!live.criteria) findings.push("⛔ what would confirm it is not legible on the record — the opened reference keeps the criteria, it does not hide them");
    if (live.score[0] !== live.score[1]) findings.push(`⛔ the public score moved ${live.score[0]} → ${live.score[1]} on a registration nobody confirmed`);
    if (live.stillRefuses === false) findings.push("⛔ declaring a registration OPENED the licensed work — his ruling is that it opens nothing until confirmed");
    if (live.stillRefuses && !live.namesTheClaim) findings.push("⛔ the refusal does not say the record carries a claim nobody confirmed, so it reads as an empty record to a member looking at one that is not");
    if (!live.readable) findings.push("⛔ a job that was readable before is not readable now");
    if (!live.marks.includes("claimed")) findings.push("⛔ nothing on the record is structurally marked as a claim — `ROUND-37`: a check legible only as English is not a check");
  } catch (e) {
    findings.push(`⛔ the live half could not be driven: ${String(e).split("\n")[0].slice(0, 110)}`);
  } finally { await browser.close(); }
}

const ok = (x) => (x ? "✓" : "✗");
console.log(`\n  CLAIMED — what a declared registration opens, which is nothing\n`);
console.log(`    ${ok(!extra.length && !gone.length)}  ⛔ ${wearing.length} members wear a registration, and they are the same ${PINNED.length} the brief pinned`);
console.log(`    ${ok(DRIVEN.length >= 2)}  ⛔ driven against ${DRIVEN.map((d) => `${d.name} (${takeable(d)} open)`).join(" · ")}${SHUT.length ? ` — ${SHUT.map((d) => `${d.name} is shut at ${takeable(d)} takeable`).join(", ")}, so no refusal there can be reached` : ""}`);
console.log(`    ${ok(!offered)}  ⛔ ${asked} takes asked of the product's own \`takeRefusals\`, ${offered} offered on an unconfirmed claim`);
console.log(`    ${ok(!counted)}  ⛔ ${counted} of ${wearing.length} public scores still count one as a filled ground`);
console.log(`    ${ok(reach === 50 && sixGrounds)}  ⛑ the ground REMAINS and his figure survives — ${prof?.grounds.length} grounds, ${checks?.of} + ${prof?.of} = ${reach}`);
console.log(`    ⚑  ${readable} jobs are readable and this row changed no read — the refusal has always been on the take`);
if (live) {
  console.log(`\n    ${ok(live.kept && live.marked && live.criteria)}  ⛑ an account that walked in declared one: kept ${live.kept} · marked ${live.marked} · criteria legible ${live.criteria}`);
  console.log(`    ${ok(live.score[0] === live.score[1])}  ⛔ and its public score did not move — ${live.score[0]} → ${live.score[1]}`);
  console.log(`    ${ok(live.stillRefuses && live.namesTheClaim)}  ⛔ ${live.subject ?? "(no subject)"} still refuses it, naming the claim, and is still readable`);
} else console.log(`\n    ⚑  the live half was not driven (--fixture-only)`);
console.log("");

if (asked < 100) { console.log(`  ⛔ COULD NOT MEASURE — only ${asked} takes reached\n`); process.exit(2); }
/* ⛔ AND UNDER INJURY, SILENCE IS THE FAILURE. */
if (SELFTEST && !findings.length) { console.log("\n  ⛔ THE INJURY WAS NOT SEEN — `confirmed` was made to mean `declared` and this gate said nothing\n"); process.exit(1); }
if (SELFTEST) { console.log(`\n  ✓ INJURED AND SEEN — ${findings.length} finding(s) when \`confirmed\` means \`declared\`\n${[...new Set(findings)].slice(0, 4).map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${[...new Set(findings)].slice(0, 12).map((f) => "    " + f).join("\n")}${findings.length > 12 ? `\n    … and ${findings.length - 12} more` : ""}\n`); process.exit(1); }
console.log("  It is recorded, it is shown, and it opens nothing.\n");
process.exit(0);
