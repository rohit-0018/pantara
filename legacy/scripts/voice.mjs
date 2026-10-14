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
    id: "inverted negation",
    why: "VOICE.md §⑤② in its INVERTED form — \"X, not Y\", where both halves name the same thing. Rule 20 only knew \"X is not a Y, it is a Z\"; this is the same move with the clauses swapped and it survived a whole round.",
    /* ⛔ THE TWO HALVES MUST NAME THE SAME THING, AND THAT IS THE WHOLE
       DIFFERENCE BETWEEN THIS AND AN HONEST CONTRAST.
       "This is a record built across a market, not inside one client" and "Find
       a person, not a job" both DEFINE their subject by saying what it is not —
       the move `VOICE.md` §⑤② bans, because it corrects a misconception nobody
       had so the product can name itself twice.
       "Money buys capacity, never position" does NOT: capacity and position are
       two DIFFERENT things and the sentence is a specific refusal, which is this
       product's signature. "Handover is source, not exports" is a member being
       blunt about two different artefacts.
       A regex cannot read intent, so it reads GRAMMAR instead, and the grammar
       of the banned form is narrow: a COPULA with an ARTICLE, or a bare
       imperative naming one thing and refusing another of the same kind. No
       article after the copula, or a verb that is not a copula, and it does not
       fire — which is exactly where the honest contrasts live. */
    re: new RegExp(
      String.raw`\b(?:is|are|'s|was|were)\s+(?:a|an|the)\s+[\w-]+[^,.!?]{0,64}[,—–]\s*(?:not|never)\s+(?:a|an|the|inside|within|from|about|by|just)\b`
      + String.raw`|(?:^|[.!?]\s+)(?:Find|Build|Make|Take|Pick|Choose|Want|Need|Get|Hire|Back)\s+(?:a|an|the)\s+[\w-]+\s*[,—–]\s*(?:not|never)\s+(?:a|an|the)\s`,
      "i"),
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
  /* ⛔ A TEMPLATE LITERAL WITH AN INTERPOLATION WAS INVISIBLE, AND MOST OF THIS
     PRODUCT'S SENTENCES ARE ONE. The pattern excluded `$`, so
     `${n} of ${m} cannot open until something else is delivered. The order is
     the constraint, not a preference.` was never read — an inverted negation
     sitting in `working.ts` through the whole of S6's sweep, because the
     sentence has a number in it. Every `${…}` is replaced by a neutral token
     and what is left is the prose, which is the half a voice gate is for. */
  for (const m of line.matchAll(/`((?:[^`\\]|\\.){16,400}?)`/g)) {
    /* ⛔ THE TOKEN IS A LETTER, NOT A DIGIT, AND THAT IS NOT A DETAIL.
       Replacing `${n}` with "0" made "0 of 0 cannot open until…" — and
       `isProse` requires a string to START with a letter, so every sentence
       that opens with an interpolated count was still thrown away. The fix
       for the fix, found by driving one known-bad line through it. */
    const lit = m[1].replace(/\$\{[^}]*\}/g, "N");
    if (!/\$\{/.test(lit)) out.push(lit);
  }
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
      const whole = /^\s*\/\*.*\*\/\s*$/.test(line);
      if (wasIn || whole || /^\s*(\/\/|\*)/.test(line)) return;
      /* eslint-style opt-out, one line above, naming the reason */
      for (const s of strings(cut > -1 ? line.slice(0, cut) : line)) {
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
        /* ⛔ ONLY A WRITTEN SENTENCE, AND THE FIRST RUN IS WHY. Four of the six
           "duplicates" were DATA: "allowed values: 7 · 14 · 30" appears against
           `payment_days` and `cure_days` because those two fields genuinely
           allow the same three values, and "Draft replies, never send one" is
           one OAuth scope granted to three services. Identical data is correct
           and identical prose is the fault. A sentence starts with a capital,
           ends with a stop, and runs to six words. */
        if (!/^[A-Z£]/.test(s) || !/[.!?]$/.test(s) || (s.match(/\S+/g) || []).length < 6) continue;
        const key = s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ");
        if (seen.has(key)) out.push({ f, i: i + 1, first: seen.get(key), line: s.slice(0, 120) });
        else seen.set(key, i + 1);
      }
    });
  }
  return out;
}


/* ── §V3 · THE SWEEP INSTRUMENT · `node scripts/voice.mjs --sweep [n]` ───────
   The four shapes of §⑤ are a GATE: they either fire or they do not, and the
   product had eleven. The sweep is a different instrument and it answers a
   different question — of 1,782 reader-facing strings in this product, WHICH
   ONES sound most like the machine? It cannot be a gate, because "would a
   person say this out loud" is not decidable. It can be a RANKING, and a
   ranking turns an unreadable 1,782 into a top hundred somebody can actually
   read.

   Every signal below is one half of a test in `VOICE.md` §④ made countable:
   §④(b) — is the subject a product object, is the reader in the sentence at
   all, is the verb passive; §④(c) — how many words, and how many of them are
   nominalisations, which is the single most reliable tell of a sentence that
   was never spoken. */
const NOMINAL = /\b\w{4,}(?:tion|ment|ness|ity|ance|ence|ation|ising|izing)\b/gi;
const IMPERATIVE = /^(?:Ask|Say|Take|Name|Pay|Read|Tell|Show|Open|Start|Pick|Put|Send|Go|Find|Bring|Try|Keep|Use|Make|Set|Check|Write|Add|Post|Cut|Watch|Choose|Give|Hold|Sign|Claim|Offer|Bundle|Price|Learn|Look|Stop|Leave|Drop|Click|Type|Search|Sort|Filter|Skip|Do not|Never|Always)\b/;

export function score(s) {
  const t = s.trim();
  const words = (t.match(/\S+/g) || []).length;
  const why = [];
  let n = 0;
  if (new RegExp(String.raw`^(?:Every |Each |A |An |The |Any |All |This )?${OBJECT}\b`, "i").test(t)) { n += 3; why.push("subject is a product object"); }
  if (!/\byou(r|rs)?\b/i.test(t)) { n += 2; why.push("the reader is not in it"); }
  if (/\b(?:is|are|was|were|be|been|being)\s+\w+(?:ed|en)\b/i.test(t)) { n += 2; why.push("passive"); }
  const nom = (t.match(NOMINAL) || []).length;
  if (nom) { n += Math.min(nom, 3); why.push(`${nom} nominalisation${nom > 1 ? "s" : ""}`); }
  if (words > 26) { n += 3; why.push(`${words} words`); }
  else if (words > 19) { n += 2; why.push(`${words} words`); }
  else if (words > 14) { n += 1; why.push(`${words} words`); }
  if (/\bwhich\b/i.test(t)) { n += 1; why.push('"which"'); }
  if (/\b(?:in order to|as well as|such as|with regard to|a number of|the ability to)\b/i.test(t)) { n += 2; why.push("a phrase doing a word's job"); }
  if (IMPERATIVE.test(t)) { n -= 3; why.push("imperative — it addresses somebody"); }
  if (/\byou(r|rs)?\b/i.test(t)) { n -= 1; }
  if (/[?]/.test(t)) { n -= 2; why.push("it asks something"); }
  return { n, why, words };
}

/* ── THE SELF-TEST · THE GATE IS DRIVEN TO FAIL BEFORE ITS PASS IS BELIEVED ── */
const SPECIMENS = [
  ["schema recital", "Every job carries a price, a deadline and a name, and it closes only when both sides tick it."],
  ["definitional negation", "This is not a marketplace, it is a record of work that happened."],
  ["because-negation", "It settles in a day, because nobody is waiting on an invoice."],
  ["not-x-but-y", "You will find it, not because it is clever, but because it is honest."],
  /* ⛔ THE TWO `BRIEF-14.md` S6 NAMES BY HAND. Both were found by READING during
     round thirteen, which is the definition of a hole in a gate. */
  ["inverted negation", "This is a record built across a market, not inside one client."],
  ["inverted negation", "Find a person, not a job."],
];

/* ⛔ AND THE OTHER HALF OF THE SELF-TEST, WHICH MATTERS MORE THAN THE FIRST.
   A shape gate that fires on every contrast in English would delete this
   product's best lines — its refusals ARE contrasts. These must stay silent,
   and the run fails if any of them fires. */
const MUST_PASS = [
  "Pay extra to make extra. Logical, no?",
  "Money buys capacity, never position.",
  "Handover is source, not exports. Questions in the room, decisions on the brick.",
  "Ranked on completion and verification rows, not on what anybody wrote about themselves.",
  "Read the criteria before the title. It changed what I take.",
  "Solid fills, deep writes.",
  "It settles in a day. No invoice to chase.",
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
    for (const line of [...new Set([CLEAN, ...MUST_PASS])]) {
      const hit = testLine(line);
      if (hit.length) { bad++; console.log(`  WRONGLY FIRES [${hit.map((h) => h.id).join(",")}]  ${line}`); }
      else console.log(`  silent            ${line}`);
    }
    console.log(bad ? `\n  SELFTEST FAILED — ${bad}\n` : "\n  SELFTEST PASSED — all five shapes fire; his specimen and six honest contrasts stay silent.\n");
    process.exit(bad ? 1 : 0);
  }
  if (process.argv.includes("--sweep")) {
    const top = Number(process.argv[process.argv.indexOf("--sweep") + 1]) || 120;
    const rows = [];
    for (const f of files("src")) {
      const text = readFileSync(f, "utf8");
      let inC = false;
      text.split("\n").forEach((line, i) => {
        const wasIn = inC;
        const o = line.lastIndexOf("/*"), c = line.lastIndexOf("*/");
        if (o > -1 && o > c) inC = true; else if (c > -1 && c > o) inC = false;
        if (wasIn || /^\s*\/\*.*\*\/\s*$/.test(line) || /^\s*(\/\/|\*)/.test(line)) return;
        for (const s of strings(cut > -1 ? line.slice(0, cut) : line)) {
          if (!isProse(s) || (s.match(/\S+/g) || []).length < 5) continue;
          const sc = score(s);
          rows.push({ f: relative(process.cwd(), f), i: i + 1, ...sc, s: s.trim() });
        }
      });
    }
    const seen = new Set();
    const uniq = rows.filter((r) => { const k = r.s.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    uniq.sort((a, z) => z.n - a.n);
    console.log(`  SWEEP — ${uniq.length} reader-facing strings, ranked. Top ${top}:\n`);
    for (const r of uniq.slice(0, top)) console.log(`  ${String(r.n).padStart(3)}  ${r.f}:${r.i}\n       ${r.s.slice(0, 150)}\n       (${r.why.join(", ")})`);
    process.exit(0);
  }
  const hits = voiceFindings();
  const dupes = duplicateFindings();
  console.log("VOICE", hits.length, "· DUPES", dupes.length);
  for (const h of hits) console.log(`${h.f}:${h.i}  [${h.shape}]  ${h.line}`);
  for (const d of dupes) console.log(`${d.f}:${d.i}  [duplicate of line ${d.first}]  ${d.line}`);
  process.exit(hits.length + dupes.length ? 1 : 0);
}
