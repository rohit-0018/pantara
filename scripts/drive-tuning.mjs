/* ─── drive-tuning.mjs — §M8's REFUSAL AND TUNING, DRIVEN AS A PERSON ────────

   The claim is three-part and no one of them is provable by reading the file:

     ① the ground says what it will take BEFORE it is pressed, counted against
        the cards on screen;
     ② pressing it takes exactly that many, in front of you;
     ③ and it is still in force on the NEXT DETECTION PASS — a fresh load, a
        fresh `verticals()`, and the cards do not come back.

   ③ is the one the manifest said was missing, and the only way to see it is to
   reload. So this reloads.

   Run with the dev server up:  node scripts/drive-tuning.mjs
*/
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();

const B = `${BASE}/network`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await ctx.newPage();

/* the shelf's cards, as a person sees them */
const read = () => p.evaluate(() => {
  const shelf = [...document.querySelectorAll("section")].find((s) =>
    s.querySelector("h2")?.textContent?.startsWith("Pairs neither"));
  if (!shelf) return null;
  const cards = [...shelf.querySelectorAll("[data-pair]")];
  return {
    sub: shelf.querySelector("h2")?.parentElement?.innerText?.split("\n").slice(1).join(" ") ?? "",
    n: cards.length,
    who: cards.map((c) => c.getAttribute("data-pair")),
    gone: cards.filter((c) => c.hasAttribute("data-gone")).length,
  };
});

await p.goto(B, { waitUntil: "networkidle" });
await p.waitForTimeout(900);

const before = await read();
console.log(`\n  AT REST — ${before.n} pairs on the shelf: ${before.who.join(", ")}`);

/* ⛔ A GROUND IS ONLY OFFERED WHERE IT CAN BITE. Driven across every card,
   because the first version offered all four everywhere and `Too far out` on a
   pair you share somebody with turned the card over and then handed it back on
   the next load. */
const pairs = await p.$$eval("[data-pair]", (cs) => cs.map((c) => c.getAttribute("data-pair")));
const offered = [];
for (const pair of pairs) {
  /* ⛔ ONE CARD AT A TIME, WITH A TICK BETWEEN THE PRESS AND THE READ. The
     first version clicked all twelve inside one `evaluate` and read back twelve
     empty ground lists: React had not re-rendered any of them yet. A driver
     that reads before the frame it asked for is a driver that reports a clean
     sheet for a surface it never saw. */
  await p.evaluate((k) => [...document.querySelector(`[data-pair="${k}"]`).querySelectorAll("button")]
    .find((x) => x.textContent.trim() === "Not relevant")?.click(), pair);
  await p.waitForTimeout(260);
  offered.push(await p.evaluate((k) => {
    const c = document.querySelector(`[data-pair="${k}"]`);
    return { pair: k, bridges: /Bridges two clusters/.test(c.innerText),
      grounds: [...c.querySelectorAll(".tn-ground b")].map((b) => b.textContent) };
  }, pair));
}
const wrong = offered.filter((o) => o.grounds.includes("Too far out") !== o.bridges);
console.log(`\n  GROUNDS OFFERED, PER CARD`);
for (const o of offered) console.log(`    ${o.pair.padEnd(18)} ${o.bridges ? "bridges" : "shares  "}  ${o.grounds.join(" | ")}`);
console.log(`    ${wrong.length === 0 ? "✓" : "✗"} "Too far out" is offered on exactly the pairs it can take`);

await p.reload({ waitUntil: "networkidle" });
await p.waitForTimeout(900);

/* ① open the first card's refusal and read what each ground SAYS it takes */
await p.evaluate(() => {
  const shelf = [...document.querySelectorAll("section")].find((s) =>
    s.querySelector("h2")?.textContent?.startsWith("Pairs neither"));
  [...shelf.querySelectorAll("button")].find((x) => x.textContent.trim() === "Not relevant")?.click();
});
await p.waitForTimeout(600);

const grounds = await p.evaluate(() =>
  [...document.querySelectorAll(".tn-ground")].map((g) => ({
    label: g.querySelector("b").textContent,
    says: g.querySelector("span").textContent,
  })));
console.log(`\n  THE FOUR GROUNDS, AND WHAT EACH SAYS BEFORE THE PRESS`);
for (const g of grounds) console.log(`    · ${g.label.padEnd(22)} ${g.says}`);

/* ② press the field ground and count what actually went */
const claim = grounds.find((g) => g.label === "Wrong field").says;
const promised = Number((claim.match(/and (\d+) more/) ?? [, claim.includes("and one more") ? 1 : 0])[1]);
await p.evaluate(() => [...document.querySelectorAll(".tn-ground")]
  .find((g) => g.querySelector("b").textContent === "Wrong field").click());
await p.waitForTimeout(900);

const after = await read();
console.log(`\n  PRESSED "Wrong field" — it promised this one and ${promised} more`);
console.log(`    turned over on screen: ${after.gone}   ·   shelf bar: ${after.sub}`);
console.log(`    ${after.gone === promised + 1 ? "✓" : "✗"} the count it promised is the count that went`);

/* ③ a fresh load. The detector runs again; the ground has to still bite. */
await p.goto(B, { waitUntil: "networkidle" });
await p.waitForTimeout(900);
const next = await read();
console.log(`\n  RELOADED — a fresh detection pass`);
console.log(`    ${next.n} pairs, was ${before.n}. Gone: ${before.who.filter((w) => !next.who.includes(w)).join(", ") || "none"}`);
console.log(`    bar reads: ${next.sub}`);
console.log(`    ${next.n === before.n - (promised + 1) ? "✓" : "✗"} the refusal survived the reload and shaped the new list`);

/* and the lift puts them back */
await p.evaluate(() => {
  const shelf = [...document.querySelectorAll("section")].find((s) =>
    s.querySelector("h2")?.textContent?.startsWith("Pairs neither"));
  [...shelf.querySelectorAll("h2")][0].parentElement.querySelector("button")?.click();
});
await p.waitForTimeout(800);
const lifted = await read();
console.log(`\n  LIFTED the ground — ${lifted.n} pairs back, was ${before.n}`);
console.log(`    ${lifted.n === before.n ? "✓" : "✗"} everything the ground took came back\n`);

await b.close();
