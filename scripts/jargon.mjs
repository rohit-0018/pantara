/* ─── RULE 15 · THE JARGON SWEEP, MADE RUNNABLE ──────────────────────────────

   He asked for this in five consecutive rounds, and five times it was done by
   reading. Reading does not hold: the next person to write a caption writes
   "seamlessly" and nobody notices for a round.

   Every string a member can read, tested against the phrases that could appear
   on ANY product. Comments are exempt — they are for whoever works on this, not
   for a member, and they are allowed to be plain about their own reasoning.

   ⛔ THE LIST IS NOT THE POINT AND WILL NEVER BE COMPLETE. It catches the
   classic filler and the labels that explain labels. The question it cannot ask
   is the real one — could this line appear on any product? — and that is still
   read by a person. This makes the mechanical half stay swept.

   `node scripts/jargon.mjs`, and it is run by `npm run walk`. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const BAD = [
  // the classic filler
  [/\bseamless(ly)?\b/i, "seamless"],
  [/\beffortless(ly)?\b/i, "effortless"],
  [/\bpowerful\b/i, "powerful"],
  [/\bintuitive\b/i, "intuitive"],
  [/\bcutting[- ]edge\b/i, "cutting-edge"],
  [/\bstate[- ]of[- ]the[- ]art\b/i, "state of the art"],
  [/\bleverage\b/i, "leverage"],
  [/\bunlock(s|ing)? (the|your|new) (power|potential|value)\b/i, "unlock the potential"],
  [/\bsupercharge/i, "supercharge"],
  [/\bstreamline/i, "streamline"],
  [/\brobust\b/i, "robust"],
  [/\bworld[- ]class\b/i, "world-class"],
  [/\bbest[- ]in[- ]class\b/i, "best-in-class"],
  [/\bgame[- ]chang/i, "game-changing"],
  [/\brevolutionar/i, "revolutionary"],
  [/\bempower/i, "empower"],
  [/\bdelightful\b/i, "delightful"],
  /* ⛔ ROUND 28 · THE ADJECTIVE, NEVER THE PHRASE THAT NAMES WHO MADE THE ROOM.
     *`L2` labelled Pantara's own five societies in his word — "Pantara
     curated" — and this rule went red on it.* **The rule's own question is
     "could this line appear on ANY product", and a line carrying this
     product's name is the one shape that cannot.** ⚑ *The bare adjective still
     fires, which is the half that was ever jargon: a "curated feed" is a
     claim about quality nobody made, and "Pantara curated" is a statement
     about who opened a room.* **Same narrowing as `end-to-end` below, and for
     the same reason — a rule that fires on a true sentence teaches people to
     delete the rule.** */
  [/(?<!Pantara )\bcurated\b/i, "curated"],
  [/\bbespoke\b/i, "bespoke"],
  [/\bholistic\b/i, "holistic"],
  [/\bfrictionless\b/i, "frictionless"],
  [/\bnext[- ]generation\b/i, "next-generation"],
  /* the hyphenated marketing compound only. "jobs run end to end" is a true
     sentence about a dependency chain and firing on it teaches people to
     delete the rule rather than the jargon. */
  [/\bend-to-end\b/i, "end-to-end"],
  [/\bat scale\b/i, "at scale"],
  [/\bdrive (growth|value|results|impact)\b/i, "drive growth"],
  [/\bactionable insight/i, "actionable insights"],
  [/\bsingle source of truth\b/i, "single source of truth"],
  [/\btake (your|it) .{0,18}to the next level\b/i, "to the next level"],
  [/\bdesigned to\b/i, "designed to"],
  [/\bbuilt to\b/i, "built to"],
  [/\bhelps? you\b/i, "helps you"],
  [/\ballows? you to\b/i, "allows you to"],
  [/\benables? you to\b/i, "enables you to"],
  [/\bmake it easy\b/i, "makes it easy"],
  [/\bsimply\b/i, "simply"],
  [/\bjust a few clicks\b/i, "a few clicks"],
  [/\bget started in (seconds|minutes)\b/i, "get started in seconds"],
  [/\bno more\b/i, "no more"],
  [/\bsay goodbye to\b/i, "say goodbye to"],
  [/\bwe('| a)re (here to|on a mission)\b/i, "we're on a mission"],
  [/\bcoming soon\b/i, "coming soon"],
  [/\bstay tuned\b/i, "stay tuned"],
  [/\bexplore\b/i, "explore"],
  [/\bdiscover\b/i, "discover"],
  [/\bdive in(to)?\b/i, "dive in"],
  [/\bat a glance\b/i, "at a glance"],
  [/\beverything you need\b/i, "everything you need"],
  [/\bAI[- ]powered\b/i, "AI-powered"],
  [/\bsmart(er)? (matching|search|suggestions?)\b/i, "smart matching"],
  [/\bin real[- ]time\b/i, "in real time"],
  // a label that explains a label
  [/\bclick (here|the|to)\b/i, "click here"],
  [/\bselect an option\b/i, "select an option"],
  [/\bchoose from\b/i, "choose from"],
  [/\bview all\b/i, "view all"],
  [/\bsee more\b/i, "see more"],
  [/\blearn more\b/i, "learn more"],
  [/\bfind out more\b/i, "find out more"],
  [/\bread more\b/i, "read more"],
  [/\bget started today\b/i, "get started today"],
  [/\bnothing to see here\b/i, "nothing to see here"],
  [/\boops\b/i, "oops"],
  [/\bwhoops\b/i, "whoops"],
  /* the apology form, not the literal one: "what a rate looks like from settled
     rows" is a description of a distribution and says something only this
     product can say. */
  [/\blooks like (you|we|there|something|that)\b/i, "looks like you..."],
  [/\bwe couldn't find\b/i, "we couldn't find"],
];

function files(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) { if (!/node_modules|\.next/.test(p)) out.push(...files(p)); }
    else if (/\.tsx?$/.test(n)) out.push(p);
  }
  return out;
}

export function jargonFindings() {
const hits = [];
for (const f of files("src")) {
  const text = readFileSync(f, "utf8");
  let inC = false;
  text.split("\n").forEach((line, i) => {
    /* ⛔ THE LINE THAT OPENS A COMMENT WAS SCANNED, AND IT FOUND MY OWN
       COMMENTARY. `{/* ⛔ ROUND 13 · "Find a person, not a job" IS THE
       DEFINITIONAL NEGATION …` is a JSX comment explaining a line that was
       DELETED — and the scanner set `inC` for the NEXT line while still
       reading this one, so the explanation of a fixed fault was reported as
       the fault. Six rounds of this file and the hole was invisible because
       nothing had ever quoted banned copy inside a comment before. Anything
       from the comment marker rightwards is cut before the line is read. */
    const cut = line.indexOf("/*");
    const wasIn = inC;
    const o = line.lastIndexOf("/*"), c = line.lastIndexOf("*/");
    if (o > -1 && o > c) inC = true; else if (c > -1 && c > o) inC = false;
    /* a whole-line block comment opens and closes on the same line, so neither
       the running flag nor a leading-marker test catches it */
    const wholeLineComment = /^\s*\/\*.*\*\/\s*$/.test(line);
    if (wasIn || wholeLineComment || /^\s*(\/\/|\*)/.test(line)) return;
    const body = cut > -1 ? line.slice(0, cut) : line;
    for (const [re, name] of BAD) {
      const m = body.match(re);
      if (m) hits.push({ f: relative(process.cwd(), f), i: i + 1, name, line: line.trim().slice(0, 130) });
    }
  });
}
  return hits;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const hits = jargonFindings();
  console.log("TOTAL", hits.length);
  for (const h of hits) console.log(`${h.f}:${h.i}  [${h.name}]  ${h.line}`);
}
