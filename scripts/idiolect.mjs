/* ─── ROUND 13 · VOICE.md §⑥, MEASURED ───────────────────────────────────────

   "The variance BETWEEN members must exceed the variance WITHIN one member" is
   a claim about numbers, so it is checked with numbers rather than by reading
   the feed and forming an impression. Two traits are measured on every post a
   member makes — how long they write and whether they capitalise — and the
   between/within ratio is printed for each. Under 1.0 on either trait means the
   members are still one person with seventeen names, and the gate fails.

   `node scripts/idiolect.mjs`, and it is run by `npm run walk`. */
import { createJiti } from "jiti";
const jiti = createJiti(import.meta.url, { interopDefault: true });
const { POSTS } = await jiti.import("../src/lib/content.ts");
const { registerOf, REGISTERS } = await jiti.import("../src/lib/idiolect.ts");

const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const vari = (a) => { const m = mean(a); return mean(a.map((x) => (x - m) ** 2)); };

/* only what a member wrote themselves — the house speaks for the platform and
   a machine-written body (an offer, a verification) is a template by design */
const said = POSTS.filter((p) => !p.house && p.author !== "pantara" && p.kind === "say" && p.body);

const TRAITS = {
  "words per post": (b) => (b.match(/\S+/g) || []).length,
  "capitals per 100 chars": (b) => (b.match(/[A-Z]/g) || []).length / (b.length / 100),
};

const byAuthor = {};
for (const p of said) (byAuthor[p.author] ??= []).push(p.body);
const authors = Object.entries(byAuthor).filter(([, v]) => v.length >= 2);

console.log(`\n  IDIOLECT — ${said.length} member posts, ${authors.length} members with more than one\n`);
let failed = 0;
for (const [name, f] of Object.entries(TRAITS)) {
  const means = [], withins = [];
  for (const [, bodies] of authors) {
    const vals = bodies.map(f);
    means.push(mean(vals));
    withins.push(vari(vals));
  }
  const between = vari(means), within = mean(withins);
  const ratio = within === 0 ? Infinity : between / within;
  const ok = ratio >= 1;
  if (!ok) failed++;
  console.log(`  ${ok ? "✓" : "✗"}  ${name.padEnd(24)} between ${between.toFixed(2)}  within ${within.toFixed(2)}  ratio ${ratio.toFixed(2)}`);
}

/* ⛔ §⑥'s LITERAL RULE, MEASURED ON THE FEED AND NOT ON THE POOL. Two members
   posting one sentence is the fault he named — "two post the SAME sentence four
   days apart". `voice.mjs` catches a literal duplicate in a SOURCE pool; only
   this catches the pair that two independent deals over one pool produced at
   RUNTIME, which is where it actually happened. */
const byBody = {};
for (const p of said) (byBody[p.body] ??= new Set()).add(p.author);
const shared = Object.entries(byBody).filter(([, a]) => a.size > 1);
console.log(`  ${shared.length ? "✗" : "✓"}  ${"one sentence, two members".padEnd(24)} ${shared.length}`);
if (shared.length) { failed++; for (const [b, a] of shared.slice(0, 6)) console.log(`       ${[...a].join(" + ")} — "${b.slice(0, 90)}"`); }

const spread = {};
for (const [a] of authors) (spread[registerOf(a)] ??= []).push(a);
console.log("");
for (const { id, what } of REGISTERS)
  console.log(`  ${id.padEnd(10)} ${String(spread[id]?.length ?? 0).padStart(2)} members — ${what}`);
console.log("");
process.exit(failed ? 1 : 0);
