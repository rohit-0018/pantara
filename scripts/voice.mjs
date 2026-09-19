/* ─── RULE 20 · THE VOICE, GATED ON CONSTRUCTION AND NOT ON WORDS ─────────────

   ⛔ WHY THIS FILE EXISTS, AND IT IS A MEASURED FAILURE OF THE ONE BESIDE IT.

   `scripts/jargon.mjs` is a phrase blacklist. It greps "seamless" and
   "leverage" and it holds ZERO patterns for negation, zero for the definitional
   "X is not a Y, it is a Z", and zero for a declarative sentence whose subject
   is a row in the database. So it reports a CLEAN SHEET on the founder's own
   counter-specimen —

       "Every job carries a price, a deadline and a name, and it closes only
        when both sides tick it."

   — the sentence he named, in the largest type in the product, on the first
   surface a stranger sees. A gate that passes the one line the founder pointed
   at is not a gate. `jargon.mjs` stands: it was never wrong, it was answering a
   different question.

   THIS file asks the question `jargon.mjs` cannot: not WHICH WORDS, but WHAT
   SHAPE. `VOICE.md` §⑤ names four shapes and every one of them survives a word
   blacklist intact, because every one of them can be built entirely out of
   ordinary English.

   ⛔ AND IT WAS DRIVEN TO FAIL BEFORE ITS PASS WAS BELIEVED. `node
   scripts/voice.mjs --selftest` runs the four shapes against the founder's
   counter-specimen and against a written specimen of each of the other three,
   and exits non-zero unless all four FIRE. A gate that has never failed is a
   gate nobody has tested.

   `node scripts/voice.mjs`, and it is run by `npm run walk`.
   ──────────────────────────────────────────────────────────────────────────── */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/* ── THE PRODUCT'S OWN OBJECTS ───────────────────────────────────────────────
   A sentence whose grammatical subject is one of these is a sentence ABOUT the
   system rather than TO a person — `VOICE.md` §④(b). The list is deliberately
   the product's nouns and not English's: "party", "criterion" and "service" are
   absent because the Clerk writes a CONTRACT, and a contract is supposed to
   sound like a contract. */
const OBJECT = String.raw`(?:job|jobs|brick|bricks|block|blocks|room|rooms|society|societies|venture|ventures|call|calls|market|marketplace|platform|record|records|ledger|wall|feed|wire|consensus|network|race|standing|escrow|settlement|settlements|profile|profiles|dashboard|surface|surfaces|tab|tabs|page|pages|product|system|Pantara)`;

/* verbs that describe a STRUCTURE rather than report an act. "settles",
   "filled", "moved" and "ticked" are absent on purpose: those are things that
   happened, and a sentence reporting what happened is the product being
   specific, which is the opposite fault. */
/* ⛔ `offers` AND `supports` WERE IN THIS LIST AND CAME OUT ON THE FIRST RUN.
   "a standing offer to hand something on" is a NOUN PHRASE and the gate called
   it a recital. A gate whose false positives have to be suppressed one by one
   teaches people to delete the gate. */
const SCHEMA_VERB = String.raw`(?:carries|carry|contains|contain|comprises|comprise|consists of|consist of|includes|include|is made up of|are made up of|is composed of|represents|represent|provides|provide|enables|enable|allows|allow|is a |is an |is the |are a |are an |are the )`;

const SHAPES = [
  {
    id: "schema recital",
    why: "VOICE.md §⑤① — the subject is a product object and the verb describes a structure. This is the data model read aloud.",
    re: new RegExp(String.raw`(?:^|[.!?—]\s+)(?:Every |Each |A |An |The |Any |All |Your |This )?${OBJECT}\s+${SCHEMA_VERB}`, "i"),
  },
  {
    id: "definitional negation",
    why: "VOICE.md §⑤② — \"X is not a Y, it is a Z\". It corrects a misconception the reader never had so the product can name itself twice.",
    re: /\b(?:is|are|it'?s|this is)\s+not\s+(?:a|an|the)\s+[\w-]+\s*(?:,|—|–|;|-)\s*(?:it|they|this)?\s*(?:is|are|'s)?\s*(?:a|an|the)\s/i,
  },
  {
    id: "definitional negation",
    why: "VOICE.md §⑤② — the dashed form, \"Not a feed — a ledger\".",
    re: /(?:^|[.!?]\s+)Not\s+(?:a|an|the)\s+[\w -]{1,24}\s*(?:—|–|-{1,2})\s*(?:a|an|the)\s/i,
  },
  {
    id: "because-negation",
    why: "VOICE.md §⑤③ — \"<claim>, because <negation>\". The claim is made, then propped up by naming an absence.",
    re: /\bbecause\s+(?:no|nobody|nothing|never|not|none|no one|no-one|neither)\b/i,
  },
  {
    id: "not-x-but-y",
    why: "VOICE.md §⑤④ — \"not because… but because\" / \"not just X, but Y\". Two clauses where one would do.",
    re: /\bnot\s+because\b[\s\S]{0,90}\bbut\s+because\b|\bnot\s+(?:just|only|merely|simply)\b[^.!?]{0,70}\bbut\b|\bnot\s+about\b[^.!?]{0,60}\b(?:it'?s\s+)?about\b/i,
  },
];

/* ── WHAT COUNTS AS A LINE A MEMBER READS ────────────────────────────────────
   Comments are exempt, exactly as in `jargon.mjs` — they are for whoever works
   on this. So is anything that is plainly not prose: a class list, a CSS value,
   a path, an identifier. */
const NOT_PROSE = [
  /var\(--/, /\d\s*px\b/, /rgba?\(/, /#[0-9a-f]{3,8}\b/i, /^\s*[./#]/, /https?:/,
  /\{\{/, /=>/, /[;{}]/, /^[A-Z0-9 _·—-]+$/, /\bclamp\(|\bcalc\(/,
];

function isProse(s) {
  const t = s.trim();
  if (t.length < 16) return false;
  if ((t.match(/\S+/g) || []).length < 4) return false;
  if (!/^[A-Za-z£"']/.test(t)) return false;
  if (!/[a-z]/.test(t)) return false;
  for (const re of NOT_PROSE) if (re.test(t)) return false;
  return true;
}

/* double-quoted literals, single-line backticks, and JSX text nodes */
function strings(line) {
  const out = [];
  for (const m of line.matchAll(/"([^"\\]{16,300})"/g)) out.push(m[1]);
  for (const m of line.matchAll(/`([^`\\$]{16,300})`/g)) out.push(m[1]);
  for (const m of line.matchAll(/>\s*([^<>{}]{16,300}?)\s*</g)) out.push(m[1]);
  /* a JSX text node that runs to the end of its own line, which is how every
     long sentence in this product is actually written */
  const tail = line.match(/^\s{4,}([A-Z£][^<>{}"`]{20,300})$/);
  if (tail) out.push(tail[1]);
  return out;
}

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

export function testLine(s) {
  const hits = [];
  for (const sh of SHAPES) if (sh.re.test(s)) hits.push(sh);
  return hits;
}

export function voiceFindings() {
  const hits = [];
  for (const f of files("src")) {
    const text = readFileSync(f, "utf8");
    let inC = false;
    text.split("\n").forEach((line, i) => {
      const wasIn = inC;
      const o = line.lastIndexOf("/*"), c = line.lastIndexOf("*/");
      if (o > -1 && o > c) inC = true; else if (c > -1 && c > o) inC = false;
      const whole = /^\s*\/\*.*\*\/\s*$/.test(line);
      if (wasIn || whole || /^\s*(\/\/|\*)/.test(line)) return;
      /* eslint-style opt-out, one line above, naming the reason */
      for (const s of strings(line)) {
        if (!isProse(s)) continue;
        for (const sh of testLine(s))
          hits.push({ f: relative(process.cwd(), f), i: i + 1, shape: sh.id, why: sh.why, line: s.trim().slice(0, 140) });
      }
    });
  }
  return hits;
}

/* ── §⑥ · NO TWO MEMBERS SHARE A SENTENCE ────────────────────────────────────
   Seventeen members on the Wire write in one cadence and two of them posted the
   SAME sentence four days apart. A pool that is DEALT rather than picked cannot
   repeat inside itself — but nothing stopped the same line living in two pools,
   and nothing stopped one line being written twice in the same pool. This
   fails on a literal duplicate inside any authored-copy pool. */
const POOL_FILES = ["src/lib/content.ts", "src/lib/life.ts", "src/lib/social.ts", "src/lib/outside.ts"];

export function duplicateFindings() {
  const out = [];
  for (const f of POOL_FILES) {
    let text;
    try { text = readFileSync(f, "utf8"); } catch { continue; }
    const seen = new Map();
    text.split("\n").forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      for (const m of line.matchAll(/"([^"\\]{20,400})"/g)) {
        const s = m[1].trim();
        if (!isProse(s)) continue;
        const key = s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ");
        if (seen.has(key)) out.push({ f, i: i + 1, first: seen.get(key), line: s.slice(0, 120) });
        else seen.set(key, i + 1);
      }
    });
  }
  return out;
}

/* ── THE SELF-TEST · THE GATE IS DRIVEN TO FAIL BEFORE ITS PASS IS BELIEVED ── */
const SPECIMENS = [
  ["schema recital", "Every job carries a price, a deadline and a name, and it closes only when both sides tick it."],
  ["definitional negation", "This is not a marketplace, it is a record of work that happened."],
  ["because-negation", "It settles in a day, because nobody is waiting on an invoice."],
  ["not-x-but-y", "You will find it, not because it is clever, but because it is honest."],
];
/* and the one that must NOT fire — the founder's own specimen */
const CLEAN = "Pay extra to make extra. Logical, no?";

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.includes("--selftest")) {
    let bad = 0;
    for (const [want, s] of SPECIMENS) {
      const got = testLine(s).map((h) => h.id);
      const ok = got.includes(want);
      console.log(`${ok ? "  FIRES " : "  MISSED"}  [${want}]  ${s}`);
      if (!ok) bad++;
    }
    const clean = testLine(CLEAN);
    console.log(`${clean.length ? "  WRONGLY FIRES" : "  clean  "}  [his specimen]  ${CLEAN}`);
    if (clean.length) bad++;
    console.log(bad ? `\n  SELFTEST FAILED — ${bad}\n` : "\n  SELFTEST PASSED — all four shapes fire, his specimen does not.\n");
    process.exit(bad ? 1 : 0);
  }
  const hits = voiceFindings();
  const dupes = duplicateFindings();
  console.log("VOICE", hits.length, "· DUPES", dupes.length);
  for (const h of hits) console.log(`${h.f}:${h.i}  [${h.shape}]  ${h.line}`);
  for (const d of dupes) console.log(`${d.f}:${d.i}  [duplicate of line ${d.first}]  ${d.line}`);
  process.exit(hits.length + dupes.length ? 1 : 0);
}
