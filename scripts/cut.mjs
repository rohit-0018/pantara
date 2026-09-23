/* ─── ROUND 24 · H1 · THE SENTENCE REACHES THE CUTTER ───────────────────────

   ⛔ **THE ROW'S CHECKER, WORD FOR WORD: "Type two different sentences and
   assert what was typed comes back: the single-brick cut's title and the
   block's own `objective` field equal the member's words, for both, AFTER A
   RELOAD. Plus the banner: while the split is a worked example the surface
   says so, and a gate asserts that sentence is present."**

   > # ⛔ **AND WHAT IT DOES NOT ASSERT IS THE POINT OF WRITING IT DOWN.**
   > *"Two sentences, two different cuts" is `H2`'s checker and the brief says
   > so twice.* **All three cuts derive from one `base()` that takes no
   > argument, and the one-brick code is `rows[0]?.typeCode ?? "PROTO.SOL.CORE"`
   > — so no `H1`-legal change can vary a type code.** *A gate demanding it here
   > would have forced `H2`'s work into `H1` and destroyed the two things `H1`
   > exists to protect: the honest worked-example row, and the template-first
   > boundary.*

   ⛔ **THE RELOAD IS THE ROW.** *The old cut lived in a `useState` inside a
   client component: a refresh, a back button or a pasted link lost it, and a
   member who types a paragraph and refreshes has not agreed to lose it.* **So
   every assertion here is made on a freshly-loaded page, never on the one the
   press left behind.**

   Run with the dev server up:  npm run cut                                   */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn, CANNOT_MEASURE } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 240, label: "cut", every: 20 });
const browser = await chromium.launch();
const findings = [];

/* ⛔ TWO SENTENCES THE LIBRARY CAN ACTUALLY CUT, AND `H2` IS WHY THEY CHANGED.
   *This gate was written against a bakery in Lisbon and a carbon registry in
   Kenya — which is what `H1` could carry, because the cut ignored the sentence
   and any two strings proved the wiring.* **`H2` made the cut real, and the
   44-code registry is entirely protocol work: a bakery has no types to be cut
   into and the honest answer is a refusal.** *`npm run cutter` asserts that
   refusal; this row's claim is narrower and survives — what a member types is
   what gets decomposed, and it is still there after a reload.* */
const SENTENCES = [
  "I want to launch a settlement layer for perps clearing on mainnet.",
  "I want a token launch with an emission schedule and a tokenomics review.",
];
/* what `shapes()` does to a sentence before it becomes the one job's title —
   stated here because the gate must assert the WORDS, and this is the only
   transformation between them. */
const titleOf = (s) => s.replace(/^I want to /i, "").replace(/\.$/, "");

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(400);
};

const read = (p) => p.evaluate(() => {
  const desk = document.querySelector("[data-objective]");
  /* ⛔ THE TITLE IS AN `<input value>`, AND `innerText` CANNOT SEE ONE. *The
     first version of this gate read `.mk-row` text and reported that the cut
     did not carry the member's words, on a build where it did — round 23's
     lesson one level along: ask the element what it HOLDS, never the page what
     it looks like.* Every job title on this desk is editable in place, which
     is why it is a field and not a span. */
  const rows = [...document.querySelectorAll('.mk-row input[aria-label^="Job"]')].map((e) => e.value.trim());
  const ex = document.querySelector(".mk-example");
  return {
    objective: desk?.getAttribute("data-objective") ?? null,
    field: document.querySelector("#mk-ask")?.value ?? null,
    rows,
    example: ex ? ex.innerText.replace(/\s+/g, " ").trim() : null,
    body: (document.querySelector("main") ?? document.body).innerText,
  };
});

const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctx.addCookies(await signIn(browser, "ines"));
const page = await ctx.newPage();

B.spend("open the Workshop");
await page.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(page);
if (!(await page.locator("#mk-ask").count())) {
  console.log("\n  ⛔ COULD NOT MEASURE — the Workshop has no prompt field.\n");
  await browser.close(); process.exit(CANNOT_MEASURE);
}

const seen = [];
for (const sentence of SENTENCES) {
  B.spend(`"${sentence.slice(0, 32)}…"`);
  await page.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
  await settle(page);
  await page.fill("#mk-ask", sentence);
  /* ⛔ THE SELFTEST DOES NOT PRESS IT, WHICH IS TODAY'S BUILD EXACTLY: the
     sentence stays in the browser and the server cuts its own constant. */
  if (!SELFTEST) {
    const btn = page.locator("button").filter({ hasText: /^Cut it (into jobs|again)$/ }).first();
    if (!(await btn.count())) { findings.push("there is no control that cuts"); break; }
    await btn.click({ timeout: 8000 });
    await page.waitForURL(/[?&]ask=/, { timeout: 8000 }).catch(() => {});
    await settle(page);
  }
  /* ⛔ AND THEN A REAL RELOAD, because the row is about what SURVIVES. */
  await page.reload({ waitUntil: "domcontentloaded" });
  await settle(page);
  /* ⛔ AND THE ONE-BRICK CUT IS CHOSEN, because the cut CARDS carry the shape's
     figures and the member's words live on the ROW. *The desk opens on "run
     wide" — `shapes[2]` — so the job whose title is the sentence is not on
     screen until it is picked.* **The first version of this gate read the three
     cards and reported a fault in the product that was a fault in the
     reader.** */
  const oneCard = page.locator(".mk-cut, .mk-cuts > *").filter({ hasText: /One brick/ }).first();
  if (await oneCard.count()) { await oneCard.click({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(500); }
  const r = await read(page);
  seen.push({ sentence, ...r });

  if (r.objective !== sentence)
    findings.push(`the block's objective is not what was typed — wanted "${sentence}", got "${r.objective}"`);
  const want = titleOf(sentence);
  if (!r.rows.some((c) => c.includes(want)))
    findings.push(`the single-brick cut does not read what was typed — "${want}" is in none of its ${r.rows.length} row(s)`);
  if (r.field !== sentence)
    findings.push(`the field came back holding "${r.field}" rather than the sentence`);
}

/* ⛔ AND THE ROW UNDER THE FIELD SAYS WHERE THE CUT CAME FROM. *`H1` put a
   worked-example caveat here because the split ignored the sentence; `H2`
   deleted that sentence rather than rewording it and put the PATH in its
   place, which is his ruling's first consequence.* **A product still calling a
   real answer an example is the stale refusal `ROUND-15` calls the sharpest
   fault of all.** */
const last = seen[seen.length - 1];
if (!last?.example) findings.push("⛔ NO PATH ROW — the cut does not say whether it came from a written-up trade or a guess");
else if (!/^(template|model|operator)\b/i.test(last.example)) findings.push(`the row under the field does not name a path: "${last.example}"`);

await browser.close();

if (SELFTEST) {
  console.log(`\n  SELFTEST — both sentences typed and the cut NOT pressed, which is the build before this row.`);
  console.log(`  The gate must report that what was typed did not come back.\n`);
  const caught = findings.some((f) => /objective is not what was typed/.test(f));
  console.log(`  ${caught ? "✓  it did: " + findings.find((f) => /objective is not what was typed/.test(f)) : "⛔  IT PASSED WITH THE SENTENCE NEVER SENT."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  CUT — two sentences, each cut and then reloaded\n`);
for (const r of seen) {
  const ok = r.objective === r.sentence;
  console.log(`    ${ok ? "✓" : "✗"}  "${r.sentence}"`);
  console.log(`        the block was cut from: "${r.objective}"`);
}
console.log(`\n    ${last?.example ? "✓" : "✗"}  and the surface says what it is: ${last?.example ?? "nothing"}\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  What a member types is what gets decomposed, and it is still there after a reload.\n");
process.exit(0);
