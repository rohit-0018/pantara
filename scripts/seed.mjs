/* ─── ROUND 12 · §①b · G0 · `npm run seed` — THE RECORD DOES NOT MOVE BY ACCIDENT ──

   ⛔ THIS IS A LANDMINE GATE, NOT AN INCIDENT REPORT. `ROUND-17` §⑥ found it by
   accident: retracting `consentToRecord` deleted its two `chance()` draws, every
   later draw on that stream shifted by two, and the product re-rolled. A named
   call changed subject. A door's figure went 11 → 17. Two `SCREENS.md` rows
   silently stopped being true. **Build green. Types green. `walk` green.** One
   instrument saw it, one round old, and only because somebody ran it.

   # ADDING DRAWS DOES EXACTLY WHAT DELETING THEM DID.

   And round twelve adds a whole data model — observations, engine surfaces,
   prompt versions. So this is built BEFORE the first GEO field exists, and it
   is built to fail first.

   ── WHAT IT ACTUALLY DOES ──────────────────────────────────────────────────

   It imports the record's own modules and digests every row: every member,
   venture, society, brick, block, approval, settlement, standing event, call,
   thread, contract, meter — and every FIGURE a surface computes off a stream of
   its own: the markets, the gaps, the flows and their run ledgers, the lenses,
   the offers, the attachments, the matches. Two files come out:

     notes/seed.lock.json   ⛔ THE ONE A HUMAN READS. One line per chapter, a
                            count and a hash. Its diff IS the commit saying the
                            record was meant to move.
     notes/seed.rows.json   the forensic index — one digest per row, so the gate
                            can NAME what moved instead of announcing that
                            something did. Nobody reads this; the gate does.

   ⛔ A HASH THAT ONLY SAYS "SOMETHING MOVED" IS A GATE PEOPLE LEARN TO BLESS
   WITHOUT LOOKING. That is the whole reason for the second file: when the trunk
   stream shifts, this prints the first rows that changed, with their keys, so
   the failure reads as *`PR-0416` changed subject* rather than *the hash moved*.

   ── THE STREAM CENSUS, AND IT IS THE HALF THAT KEEPS THIS ALIVE ────────────

   A chapter list goes stale the moment somebody adds a module. So the gate also
   greps the source for `mulberry(` and fails when a file that draws is not
   covered by a chapter. **A new generator cannot slip past this gate by being
   new.**

   ── AND `G0b` · THE GEO MODULE'S OWN STREAM ────────────────────────────────

   Two rules, both checked here, because the round that adds observations,
   engine surfaces and prompt versions is the round most likely to rebuild the
   landmine one directory along:

     ① nothing under `src/lib/geo/` calls `mulberry` — every GEO draw goes
        through `geoStream(kind, key)`, which is KEYED, so adding a row cannot
        move a row;
     ② nothing outside `src/lib/geo/` calls `geoStream` — that stream is the
        module's own, not a way around the record's.

     npm run seed                  check the record against the lock
     npm run seed -- --accept      bless it; the lock's diff is the commit saying so
     npm run seed -- --chapter X   print one chapter's rows
     npm run seed -- --streams     the census only — who draws, and is it covered
     npm run seed -- --selftest    ⛔ six injuries, and the gate has to name all six
   ──────────────────────────────────────────────────────────────────────────── */
import "./_ts.mjs";
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "src", "lib");
const LOCK = path.join(ROOT, "notes", "seed.lock.json");
const ROWS = path.join(ROOT, "notes", "seed.rows.json");
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const arg = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : null; };

/* ── THE CHAPTERS ──────────────────────────────────────────────────────────

   ⛔ A CHAPTER IS A MODULE, NOT A COLLECTION, because the fault this catches is
   a module-level stream and a stream belongs to a file. Every data export in a
   chapter is digested without being named here — so a collection added next
   round is covered the day it lands, with nobody remembering to add it. */
const CHAPTERS = [
  ["taxonomy", "the domains, the registry of types, the jurisdictions"],
  ["names",    "the people and the organisations the record is drawn from"],
  ["credits",  "what every metered act costs"],
  ["seed",     "the members, ventures, societies, memberships, applications, bricks, blocks, approvals, settlements and the standing log"],
  ["content",  "the wire, the threads, the requests, the calls, trust's rows, the forms, the contracts and the meters"],
  ["house",    "the markets, the gaps, the flows and their run ledgers"],
  ["places",   "how many fields a tier's brick is listed in"],
  ["attach",   "the attachments on members, bricks and blocks"],
  ["offers",   "the offers on a job and the engagements against an issuer"],
  ["market",   "the lenses and what is visible in them"],
  ["social",   "who follows whom"],
  ["outside",  "the messages from outside and the daily brief"],
  ["life",     "the life profiles and what they match on"],
  ["company",  "the companies, their seats and their trees"],
  /* ⛔ ROUND 12 · the GEO module, locked the day it landed rather than the round
     after somebody notices it moved. `geo/stream.ts` is not here on purpose: it
     declares a generator and draws from none. */
  ["geo/model",   "the presence weighting — a policy number, arguable out loud"],
  ["geo/observe", "the engine surfaces, the footprints, the governed prompts, and every observation the figures are counted from"],
  ["consensus",   "the demand, the price reference and the settled medians every draft is priced from"],
  ["geo/analyst", "what the Analyst proposes against a footprint, and what it prices it at"],
  ["geo/clerk",   "the four checks, the things nobody controls, and the verdict on every line"],
  ["geo/retest",  "the second reading, the held-out control, and the four marks"],
];

/* ⛔ AN INDEX IS THE SAME ROWS IN A MAP. Digesting `BRICK_BY_CODE` beside
   `BRICKS` doubles the forensic file and names every move twice, which is how a
   gate teaches people to skim its output. The rows are hashed once, in the
   array that holds them. */
const ALIAS = /_BY_[A-Z]+$/;

/* ⛔ A FUNCTION THAT DRAWS IS A ROW SOURCE AND HAS TO BE CALLED. `markets()` and
   `gaps()` are the two figures this round is about to rewrite, and neither is
   stored anywhere — they are computed on every render from streams of their
   own. A gate that hashes only what is stored would have watched `house.ts:94`
   change and said nothing. */
const DERIVED = [
  ["house", "markets()",          (M) => M.house.markets()],
  ["house", "gaps()",             (M) => M.house.gaps()],
  ["house", "unseenSearches()",   (M) => M.house.unseenSearches()],
  ["house", "closes(24)",         (M) => M.house.closes(24)],
  ["house", "dayOf()",            (M) => M.house.dayOf()],
  ["house", "flowCost(:flow)",    (M) => Object.fromEntries(M.house.FLOWS.map((f) => [f.id, M.house.flowCost(f)]))],
  ["house", "traceFor(:flow)",    (M) => Object.fromEntries(M.house.FLOWS.map((f) => [f.id, M.house.traceFor(f)]))],
  ["house", "runsFor(:flow)",     (M) => Object.fromEntries(M.house.FLOWS.map((f) => [f.id, M.house.runsFor(f)]))],
  /* ⛔ ROUND 26 · K1 · THE VIEWER IS NAMED, AND IT IS THE PROTAGONIST ON PURPOSE.
     *`visibleBricks` and `lensRows` took no viewer and answered for `ME`; they
     now REQUIRE one. This lock is a census of THE RECORD — "is the record where
     it was left" — and the record's own member is its honest subject.* **Passed
     with `undefined` it would have kept reading and quietly locked a DIFFERENT
     set: eight rows moved on the first run after the change, which is what this
     gate is for.** */
  ["market", "visibleBricks()",   (M) => M.market.visibleBricks(M.seed.ME).map((b) => b.code)],
  ["market", "lensRows(:lens)",   (M) => Object.fromEntries(M.market.LENSES.map((l) => [l.id, M.market.lensRows(l.id, M.seed.ME).map((b) => b.code)]))],
  ["market", "repriceOf(:brick)", (M) => Object.fromEntries(M.seed.BRICKS.map((b) => [b.code, M.market.repriceOf(b)]).filter(([, v]) => v))],
  ["offers", "allOffersOn(:brick)", (M) => Object.fromEntries(M.seed.BRICKS.map((b) => [b.code, M.offers.allOffersOn(b.code)]).filter(([, v]) => v.length))],
  ["attach", "attachmentsOn(member)", (M) => Object.fromEntries(M.seed.MEMBERS.map((m) => [m.handle, M.attach.attachmentsOn("member", m.handle)]).filter(([, v]) => v.length))],
  ["attach", "attachmentsOn(brick)",  (M) => Object.fromEntries(M.seed.BRICKS.map((b) => [b.code, M.attach.attachmentsOn("brick", b.code)]).filter(([, v]) => v.length))],
  ["attach", "attachmentsOn(block)",  (M) => Object.fromEntries(M.seed.BLOCKS.map((b) => [b.id, M.attach.attachmentsOn("block", b.id)]).filter(([, v]) => v.length))],
  ["social", "followingOf(:member)",  (M) => Object.fromEntries(M.seed.MEMBERS.map((m) => [m.handle, M.social.followingOf(m.handle)]))],
  /* ⛔ ROUND 26 · K3 · named, and the record's own member is the subject —
     these take a handle now and answer nothing for anybody else. */
  ["outside", "outsideMessages()",    (M) => M.outside.outsideMessages(M.seed.ME)],
  ["outside", "dailyBrief()",         (M) => M.outside.dailyBrief(M.seed.ME)],
  ["life",   "lifeProfile(:member)",  (M) => Object.fromEntries(M.seed.MEMBERS.map((m) => [m.handle, M.life.lifeProfile(m.handle)]).filter(([, v]) => v))],
  ["life",   "matchesFor(me)",        (M) => M.life.matchesFor(M.seed.ME)],
  ["life",   "intentSupply()",        (M) => M.life.intentSupply()],
  ["company", "companyOf(:member)",   (M) => Object.fromEntries(M.seed.MEMBERS.map((m) => [m.handle, M.company.companyOf(m.handle)]).filter(([, v]) => v))],
  ["company", "treeOf(:company)",     (M) => Object.fromEntries(M.seed.MEMBERS.filter((m) => m.kind === "organisation").map((m) => [m.handle, M.company.treeOf(m.handle)]).filter(([, v]) => v))],

  /* ⛔ EVERY OBSERVATION IS ITS OWN ROW, all 2,560 of them, because the point of
     this table is that a figure walks back to answers a person can read — and a
     gate that reported "the India observations changed" would be the coarse
     version of exactly the problem it exists to solve. The market names come
     from `house`, which owns them; nothing in GEO holds a second copy. */
  ["geo/observe", "promptsFor(:market)", (M) => Object.fromEntries(
    M.house.markets().flatMap((m) => M["geo/observe"].promptsFor(m.id, m.name).map((p) => [p.id, p])))],
  ["geo/observe", "observationsFor(:market)", (M) => Object.fromEntries(
    M.house.markets().flatMap((m) => ["prior", "now"].flatMap((run) =>
      M["geo/observe"].observationsFor(m.id, m.name, M.house.BUSINESS.name, run).map((o) => [o.id, o]))))],
  ["geo/observe", "visibilityOf(:market)", (M) => Object.fromEntries(
    M.house.markets().map((m) => [m.id, M["geo/observe"].visibilityOf(m.id, m.name, M.house.BUSINESS.name)]))],
  ["geo/observe", "trendOf(:market)", (M) => Object.fromEntries(
    M.house.markets().map((m) => [m.id, M["geo/observe"].trendOf(m.id, m.name, M.house.BUSINESS.name)]))],
  ["geo/observe", "citationRateOf(:market)", (M) => Object.fromEntries(
    M.house.markets().map((m) => [m.id, M["geo/observe"].citationRateOf(m.id, m.name, M.house.BUSINESS.name)]))],
  ["geo/observe", "rankOf(:market)", (M) => Object.fromEntries(
    M.house.markets().map((m) => [m.id, M["geo/observe"].rankOf(m.id, m.name, M.house.BUSINESS.name)]))],
  ["geo/observe", "bySurfaceFor(:market)", (M) => Object.fromEntries(
    M.house.markets().map((m) => [m.id, M["geo/observe"].bySurfaceFor(m.id, m.name, M.house.BUSINESS.name)]))],
  ["geo/analyst", "proposalFor(:market)", (M) => Object.fromEntries(
    M.house.markets().map((m) => [m.id, M["geo/analyst"].proposalFor(m.id, m.name, M["geo/observe"].LANGUAGE[m.id], M.house.MEDIAN, M.consensus.typePrice)]).filter(([, v]) => v))],
  ["geo/clerk", "countersign(:market)", (M) => Object.fromEntries(
    M.house.gaps().map((g) => [g.id, g.sig]))],
  ["geo/retest", "retests()", (M) => Object.fromEntries(M.house.retests().map((r) => [r.brick, r]))],
  ["geo/retest", "ladderOf(retests)", (M) => M["geo/retest"].ladderOf(M.house.retests())],
  ["geo/retest", "controlObservationsFor(:market)", (M) => Object.fromEntries(
    M.house.retests().flatMap((r) => ["prior", "now"].flatMap((run) =>
      M["geo/observe"].controlObservationsFor(r.market, r.marketName, M.house.BUSINESS.name, run).map((o) => [o.id, o]))))],
];

/* ── A DETERMINISTIC SHAPE FOR ANY VALUE ─────────────────────────────────── */
/* ⛔ `JSON.stringify` DROPS `undefined` AND KEEPS KEY ORDER, so two records that
   differ only in whether a field is absent or explicitly undefined would hash
   the same, and two that differ only in the order a field was assigned would
   hash differently. Both are wrong for this gate: the first hides a move, the
   second invents one. Keys sort; absence is a value. */
function stable(v, seen) {
  if (v === undefined) return "~u";
  if (v === null) return "null";
  const t = typeof v;
  if (t === "number") return Number.isFinite(v) ? (Object.is(v, -0) ? "0" : String(v)) : `~n${v}`;
  if (t === "string") return JSON.stringify(v);
  if (t === "boolean") return v ? "true" : "false";
  if (t === "bigint") return `${v}n`;
  if (t === "function") return `~f${v.name}`;
  if (t === "symbol") return `~s${String(v)}`;
  if (seen.has(v)) return "~cycle";
  seen.add(v);
  let out;
  if (Array.isArray(v)) out = "[" + v.map((x) => stable(x, seen)).join(",") + "]";
  else if (v instanceof Map) out = "M{" + [...v.entries()].map(([k, x]) => stable(k, seen) + ":" + stable(x, seen)).join(",") + "}";
  else if (v instanceof Set) out = "S[" + [...v].map((x) => stable(x, seen)).join(",") + "]";
  else if (v instanceof Date) out = `D${v.getTime()}`;
  else out = "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + stable(v[k], seen)).join(",") + "}";
  seen.delete(v);
  return out;
}
const digest = (v) => createHash("sha1").update(stable(v, new Set())).digest("hex").slice(0, 12);
const hashOf = (s) => createHash("sha1").update(s).digest("hex").slice(0, 16);

/* a row's key is the name the product calls it by, never its index — an
   inserted row must read as one insertion and not as every row after it moving */
function keyOf(item, i) {
  if (item && typeof item === "object") {
    for (const k of ["code", "id", "handle", "key", "name"]) {
      if (typeof item[k] === "string" && item[k]) return item[k];
    }
  }
  return `#${i}`;
}

function rowsOf(prefix, value) {
  const out = [];
  const seenKey = new Map();
  const put = (k, v) => {
    const n = (seenKey.get(k) ?? 0) + 1;
    seenKey.set(k, n);
    out.push([`${prefix}/${n > 1 ? `${k}~${n}` : k}`, digest(v)]);
  };
  /* ⛔ ONLY AN ARRAY OF NAMED THINGS IS SPLIT INTO ROWS. A list of codes or of
     tuples has no name to key on, so splitting it keys every element by its
     POSITION — and then inserting one element reports every element after it as
     moved, which is the exact noise this gate exists to avoid. A projection is
     one row; the objects it projects are already named in their own chapter. */
  const named = Array.isArray(value) && value.length > 0
    && value.every((x) => x && typeof x === "object" && !Array.isArray(x));
  if (named) value.forEach((x, i) => put(keyOf(x, i), x));
  else if (Array.isArray(value)) out.push([prefix, digest(value)]);
  else if (value && typeof value === "object") for (const k of Object.keys(value).sort()) put(k, value[k]);
  else out.push([prefix, digest(value)]);
  return out;
}

/* ── THE CENSUS · WHO DRAWS, AND IS IT COVERED ───────────────────────────── */
function sources(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.tsx?$/.test(e)) out.push(p);
  }
  return out;
}

const GEO_DIR = path.join(LIB, "geo");
const GEO_STREAM = path.join(GEO_DIR, "stream.ts");
/* the two generators themselves. Declaring a stream is not drawing from one, and
   the files that declare them are the two this census cannot ask to be covered. */
const GENERATORS = new Set([path.join(LIB, "rng.ts"), GEO_STREAM]);

function census() {
  const covered = new Set(CHAPTERS.map(([m]) => path.join(LIB, `${m}.ts`)));
  const draws = [];
  for (const f of sources(path.join(ROOT, "src"))) {
    if (GENERATORS.has(f)) continue;
    const text = readFileSync(f, "utf8");
    const n = (text.match(/\bmulberry\s*\(/g) ?? []).length;
    if (!n) continue;
    draws.push({ file: path.relative(ROOT, f), n, covered: covered.has(f) });
  }
  return draws.sort((a, z) => a.file.localeCompare(z.file));
}

/* ── THE SECOND FORM OF THE LANDMINE · AN APPENDABLE PICK POOL ─────────────

   ⛔ `ROUND-17` §⑥ IS ABOUT A SHIFTED DRAW SEQUENCE. THIS IS A SHIFTED POOL,
   AND IT HAS THE SAME SYMPTOM FROM A COMPLETELY DIFFERENT CAUSE.

   `pick(r, xs)` is `xs[floor(r() * xs.length)]` — the random number is scaled
   by the pool's LENGTH. Append one row to the pool and every pick that ever
   read it lands somewhere else, with no draw added or removed anywhere.

   ⚑ MEASURED, ON THE COMMIT THAT CREATED IT: placing one scan-written brick
   changed the subject of 43 seeded calls and four trust reports. The hash gate
   above caught it; this is the cheaper warning that names the cause rather than
   the damage. `content.ts` picks from `WRITTEN_BY_PEOPLE` now — byte-for-byte
   the array it used to read, and it stays that way however many scan-written
   bricks this product adds.

   ⛔ `BRICKS` IS THE ONLY POOL ON THIS LIST because it is the only exported
   array this repo appends to after its module finishes. A round that appends to
   another adds it here on the same commit. */
const POOLS = ["BRICKS"];

function appendablePools() {
  const bad = [];
  for (const f of sources(path.join(ROOT, "src"))) {
    const text = readFileSync(f, "utf8");
    for (const pool of POOLS) {
      /* the first argument is any expression, not just an identifier — a
           narrower pattern missed its own selftest, which is the cheapest
           possible way to find out a regex is too tight */
        const re = new RegExp(`\\bpick\\s*\\(\\s*[^,()]+\\s*,\\s*${pool}\\b`, "g");
      let m;
      while ((m = re.exec(text))) {
        const line = text.slice(0, m.index).split("\n").length;
        bad.push(`${path.relative(ROOT, f)}:${line} picks from ${pool}, which grows — one appended row re-rolls every pick that ever read it`);
      }
    }
  }
  return bad;
}

/* ── G0b · THE GEO MODULE DRAWS FROM ITS OWN STREAM, AND THIS IS THE PROOF ──

   ⛔ TWO RULES, AND THE SECOND MATTERS AS MUCH AS THE FIRST.
     ① Nothing under `src/lib/geo/` calls `mulberry` except `geo/stream.ts`.
        A GEO file reaching for the raw generator is a GEO file building its own
        shared trunk, which is the round-seventeen landmine rebuilt one directory
        along.
     ② Nothing outside `src/lib/geo/` calls `geoStream`. It is this module's own
        generator, not a general-purpose way around the record's streams — and a
        surface that reached for it would be drawing GEO numbers into a figure
        that has nothing to do with GEO. */
function geoRules() {
  const bad = [];
  if (!existsSync(GEO_DIR)) return bad;
  for (const f of sources(path.join(ROOT, "src"))) {
    const rel = path.relative(ROOT, f);
    const text = readFileSync(f, "utf8");
    const inGeo = f.startsWith(GEO_DIR + path.sep);
    if (inGeo && f !== GEO_STREAM && /\bmulberry\s*\(/.test(text)) {
      bad.push({ rel, why: "calls mulberry directly — every GEO draw goes through geoStream(kind, key)" });
    }
    if (!inGeo && /\bgeoStream\s*\(/.test(text)) {
      bad.push({ rel, why: "calls geoStream from outside src/lib/geo — that stream belongs to the GEO module" });
    }
  }
  return bad;
}

/* ── THE RECORD ──────────────────────────────────────────────────────────── */
async function read() {
  const M = {};
  for (const [m] of CHAPTERS) M[m] = await import(pathToFileURL(path.join(LIB, `${m}.ts`)).href);

  const chapters = [];
  const rows = {};
  for (const [m, what] of CHAPTERS) {
    const mod = M[m];
    const mine = [];
    for (const name of Object.keys(mod).sort()) {
      if (ALIAS.test(name)) continue;
      const v = mod[name];
      if (typeof v === "function") continue;               /* a function is a row source only via DERIVED */
      mine.push(...rowsOf(name, v));
    }
    for (const [mm, label, fn] of DERIVED) {
      if (mm !== m) continue;
      let v;
      try { v = fn(M); }
      catch (e) {
        console.error(`\n  ⛔ ${m} · ${label} THREW — a derived figure the gate cannot read is a figure nothing is watching.\n     ${e.message}\n`);
        process.exit(1);
      }
      mine.push(...rowsOf(label, v));
    }
    mine.sort((a, z) => (a[0] < z[0] ? -1 : a[0] > z[0] ? 1 : 0));
    rows[m] = Object.fromEntries(mine);
    chapters.push({ chapter: m, what, rows: mine.length, hash: hashOf(mine.map((x) => x[0] + "=" + x[1]).join("\n")) });
  }
  return {
    record: hashOf(chapters.map((c) => c.chapter + "=" + c.hash).join("\n")),
    chapters,
    streams: census().map((d) => ({ file: d.file, draws: d.n, covered: d.covered })),
    geo: geoRules(),
    pools: appendablePools(),
    rows,
  };
}

/* ── OUTPUT ──────────────────────────────────────────────────────────────── */
function saveLock(now) {
  mkdirSync(path.dirname(LOCK), { recursive: true });
  writeFileSync(LOCK, JSON.stringify({
    what: "The seeded record, hashed. `npm run seed` fails when any of this moves. If you MEANT it to move, this file's diff is the commit saying so.",
    record: now.record,
    chapters: now.chapters,
    streams: now.streams,
  }, null, 2) + "\n");
  writeFileSync(ROWS, JSON.stringify(now.rows) + "\n");
}

const P = (s = "") => console.log(s);

/* ── ⛔ DRIVEN TO FAIL FIRST ───────────────────────────────────────────────

   `BRIEF-12` §①b: *add one throwaway `chance()` draw and make the gate name
   what moved.* A gate nobody has watched fail is a gate nobody has any reason
   to believe, and this one's whole claim is that it catches the fault that got
   past a green build, green types and a green `walk`.

   Two injuries, because the gate has two teeth:
     ① one extra draw on `seed.ts`'s trunk stream — the `consentToRecord`
       fault, forwards. Every later draw shifts by one.
     ② a new file that draws from a stream no chapter covers — the fault a
       chapter list develops on its own, by standing still.

   ⛔ THE SOURCE IS RESTORED IN A `finally`, AND THE LAST THING THIS DOES IS
   RUN THE GATE CLEAN AGAIN. A selftest that leaves the record injured would be
   a far worse bug than the one it is testing. */
if (has("--selftest")) {
  const { spawnSync } = await import("node:child_process");
  const me = fileURLToPath(import.meta.url);
  const run = () => spawnSync(process.execPath, [me], { cwd: ROOT, encoding: "utf8" });
  const { unlinkSync } = await import("node:fs");
  const unlink = (f) => { if (existsSync(f)) unlinkSync(f); };
  const seedFile = path.join(LIB, "seed.ts");
  const streamFile = path.join(LIB, "zz-selftest-stream.ts");
  const geoRaw = path.join(LIB, "geo", "zz-selftest-raw.ts");
  const outsideUse = path.join(LIB, "zz-selftest-outside.ts");
  const poolUse = path.join(LIB, "zz-selftest-pool.ts");
  const original = readFileSync(seedFile, "utf8");
  /* ⛔ THE ANCHOR IS A TRUNK STREAM, AND FINDING ONE WAS THE FIRST THING THIS
     SELFTEST TAUGHT. The obvious candidate — `const r = mulberry(0x7a11e5)` on
     line 11, the one a reader would assume the whole seed draws from — is DEAD.
     Declared once, drawn from never. Injecting into it moved nothing and the
     gate correctly reported nothing, which read as a broken gate and was a
     broken assumption. `ar` is the real trunk: 1,180 archive bricks pick their
     holder off it in sequence, so one extra draw re-deals every one of them. */
  const ANCHOR = "const ar = mulberry(0xa2c17e);";
  let fails = 0;

  const first = run();
  P();
  P(`  SELFTEST — the record as it stands: ${first.status === 0 ? "clean" : "ALREADY MOVED"}`);
  if (first.status !== 0) {
    P("  ⛔ Bless or repair the record before driving the gate to fail — otherwise the");
    P("     failure below proves nothing, because it was already failing.");
    P();
    process.exit(1);
  }
  if (!original.includes(ANCHOR)) {
    P(`  ⛔ cannot find the trunk stream (${ANCHOR}) in src/lib/seed.ts — the selftest's anchor moved.`);
    P();
    process.exit(1);
  }

  try {
    writeFileSync(seedFile, original.replace(ANCHOR, `${ANCHOR}\n  ar();   /* SELFTEST — removed in a finally */`));
    const hurt = run();
    const named = /changed/.test(hurt.stdout) && /seed ·/.test(hurt.stdout);
    P();
    P(`  ① ONE THROWAWAY DRAW ON THE TRUNK STREAM — exit ${hurt.status}, ${named ? "rows named" : "NOTHING NAMED"}`);
    for (const line of hurt.stdout.split("\n").filter((l) => l.trim()).slice(0, 10)) P(`     ${line.trim()}`);
    if (hurt.status !== 1 || !named) { fails++; P("     ⛔ THE GATE DID NOT CATCH IT, OR CAUGHT IT WITHOUT SAYING WHAT MOVED."); }
    writeFileSync(seedFile, original);

    writeFileSync(streamFile, 'import { mulberry } from "./rng";\nexport const SELFTEST = mulberry(1)();\n');
    const blindRun = run();
    const saw = /NO CHAPTER COVERS/.test(blindRun.stdout);
    P();
    P(`  ② A NEW FILE DRAWING FROM AN UNCOVERED STREAM — exit ${blindRun.status}, ${saw ? "named" : "NOT SEEN"}`);
    for (const line of blindRun.stdout.split("\n").filter((l) => /selftest|COVERS/.test(l)).slice(0, 4)) P(`     ${line.trim()}`);
    if (blindRun.status !== 1 || !saw) { fails++; P("     ⛔ A GENERATOR THIS GATE CANNOT SEE IS A RE-ROLL THIS GATE CANNOT CATCH."); }
    unlink(streamFile);

    /* ⛔ G0b'S TWO RULES, BOTH DRIVEN. A rule written in a comment above a
       directory is the `ROUND-15` fault — a rule nothing reads is not a rule. */
    writeFileSync(geoRaw, 'import { mulberry } from "../rng";\nexport const SELFTEST = mulberry(2)();\n');
    const rawRun = run();
    const rawSeen = /GEO MODULE'S OWN STREAM/.test(rawRun.stdout);
    P();
    P(`  ③ A GEO FILE REACHING PAST geoStream FOR THE RAW GENERATOR — exit ${rawRun.status}, ${rawSeen ? "named" : "NOT SEEN"}`);
    for (const line of rawRun.stdout.split("\n").filter((l) => /zz-selftest|OWN STREAM/.test(l)).slice(0, 3)) P(`     ${line.trim()}`);
    if (rawRun.status !== 1 || !rawSeen) { fails++; P("     ⛔ A SECOND SHARED TRUNK INSIDE GEO IS THE SAME LANDMINE ONE DIRECTORY ALONG."); }
    unlink(geoRaw);

    writeFileSync(poolUse, 'import { pick } from "./rng";\nimport { BRICKS } from "./seed";\nconst r = () => 0.5;\nexport const SELFTEST = pick(r, BRICKS);\n');
    const poolRun = run();
    const poolSeen = /POOL THAT GROWS/.test(poolRun.stdout);
    P();
    P(`  ⑤ A PICK FROM A POOL THAT GROWS — exit ${poolRun.status}, ${poolSeen ? "named" : "NOT SEEN"}`);
    for (const line of poolRun.stdout.split("\n").filter((l) => /zz-selftest|POOL THAT GROWS/.test(l)).slice(0, 3)) P(`     ${line.trim()}`);
    if (poolRun.status !== 1 || !poolSeen) { fails++; P("     ⛔ ONE APPENDED ROW RE-ROLLS EVERY PICK THAT EVER READ IT."); }
    unlink(poolUse);

    writeFileSync(outsideUse, 'import { geoStream } from "./geo/stream";\nexport const SELFTEST = geoStream("observation", "x")();\n');
    const outRun = run();
    const outSeen = /GEO MODULE'S OWN STREAM/.test(outRun.stdout);
    P();
    P(`  ⑥ A SURFACE OUTSIDE GEO DRAWING FROM THE GEO STREAM — exit ${outRun.status}, ${outSeen ? "named" : "NOT SEEN"}`);
    for (const line of outRun.stdout.split("\n").filter((l) => /zz-selftest|OWN STREAM/.test(l)).slice(0, 3)) P(`     ${line.trim()}`);
    if (outRun.status !== 1 || !outSeen) { fails++; P("     ⛔ THE GEO STREAM IS THAT MODULE'S, NOT A WAY AROUND THE RECORD'S."); }
    unlink(outsideUse);
  } finally {
    writeFileSync(seedFile, original);
    for (const f of [streamFile, geoRaw, outsideUse, poolUse]) unlink(f);
  }

  const after = run();
  P();
  P(`  ⑦ RESTORED — exit ${after.status}: ${after.status === 0 ? "the record is back where it was left." : "⛔ THE SELFTEST LEFT THE RECORD INJURED."}`);
  if (after.status !== 0) fails++;
  P();
  P(fails ? `  ⛔ SELFTEST FAILED — ${fails} of 6.` : "  SELFTEST PASSED, 6 of 6 — the gate fails when the record moves, when a stream is uncovered, when a pick pool grows, and when GEO reaches outside its own.");
  P();
  process.exit(fails ? 1 : 0);
}

const now = await read();

/* ── THE CENSUS, ALWAYS, BECAUSE AN UNCOVERED STREAM IS A BLIND SPOT ─────── */
const blind = now.streams.filter((s) => !s.covered);
if (has("--streams") || blind.length || now.geo.length || now.pools.length) {
  P();
  P("  STREAMS — every file that draws, and whether a chapter covers it");
  for (const s of now.streams) P(`    ${s.covered ? "ok " : "⛔ "} ${s.file}  ${s.draws} draw${s.draws === 1 ? "" : "s"}`);
  if (now.pools.length) {
    P();
    P(`  ⛔ ${now.pools.length} PICK${now.pools.length === 1 ? "" : "S"} FROM A POOL THAT GROWS.`);
    for (const g of now.pools) P(`     ${g}`);
    P();
    P("     `pick(r, xs)` scales the draw by `xs.length`. Appending one row re-rolls every");
    P("     pick that ever read it — no draw added, no draw removed, the whole product moved.");
    P();
    process.exit(1);
  }
  if (now.geo.length) {
    P();
    P(`  ⛔ G0b — ${now.geo.length} FILE${now.geo.length === 1 ? "" : "S"} BREAK${now.geo.length === 1 ? "S" : ""} THE GEO MODULE'S OWN STREAM.`);
    for (const g of now.geo) P(`     ${g.rel}  —  ${g.why}`);
    P();
    P("     A second shared trunk inside GEO keeps every existing surface safe and rebuilds");
    P("     the landmine one directory along. A stream is keyed by what it is FOR.");
    P();
    process.exit(1);
  }
  if (blind.length) {
    P();
    P(`  ⛔ ${blind.length} FILE${blind.length === 1 ? "" : "S"} DRAW${blind.length === 1 ? "S" : ""} FROM A STREAM NO CHAPTER COVERS.`);
    P("     A generator this gate cannot see is a re-roll this gate cannot catch.");
    P("     Add it to CHAPTERS in scripts/seed.mjs, then `npm run seed -- --accept`.");
    P();
    process.exit(1);
  }
  if (has("--streams")) { P(); process.exit(0); }
}

if (has("--chapter")) {
  const c = arg("--chapter");
  const r = now.rows[c];
  if (!r) { P(`\n  no chapter ${c}. one of: ${CHAPTERS.map((x) => x[0]).join(" ")}\n`); process.exit(1); }
  P();
  for (const k of Object.keys(r)) P(`  ${r[k]}  ${k}`);
  P(`\n  ${Object.keys(r).length} rows in ${c}\n`);
  process.exit(0);
}

if (has("--accept")) {
  const before = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, "utf8")) : null;
  saveLock(now);
  P();
  P(`  RECORD BLESSED — ${now.record}`);
  if (before && before.record !== now.record) {
    for (const c of now.chapters) {
      const old = before.chapters?.find((x) => x.chapter === c.chapter);
      if (old && old.hash !== c.hash) P(`    moved · ${c.chapter} — ${old.rows} rows becomes ${c.rows}`);
      else if (!old) P(`    new   · ${c.chapter} — ${c.rows} rows`);
    }
  }
  P(`  ${now.chapters.reduce((t, c) => t + c.rows, 0)} rows across ${now.chapters.length} chapters.`);
  P("  ⛔ Commit notes/seed.lock.json WITH the change that moved it, and say in the message why.");
  P();
  process.exit(0);
}

/* ── THE CHECK ───────────────────────────────────────────────────────────── */
if (!existsSync(LOCK)) {
  P();
  P("  ⛔ NO LOCK. The record has never been blessed, so nothing can be said to have moved.");
  P("     npm run seed -- --accept");
  P();
  process.exit(1);
}

const lock = JSON.parse(readFileSync(LOCK, "utf8"));
const before = existsSync(ROWS) ? JSON.parse(readFileSync(ROWS, "utf8")) : {};

if (lock.record === now.record) {
  P();
  P(`  SEED — the record is where it was left. ${now.record}`);
  P(`  ${now.chapters.reduce((t, c) => t + c.rows, 0)} rows across ${now.chapters.length} chapters, ${now.streams.length} files drawing, all covered.`);
  P();
  process.exit(0);
}

/* ⛔ NAME WHAT MOVED. A gate that says "the hash changed" gets blessed unread —
   and the whole point of this one is that a shifted stream looks exactly like a
   deliberate edit until somebody sees WHICH rows it touched. */
P();
P("  ⛔ THE SEEDED RECORD MOVED.");
P(`     was ${lock.record}   now ${now.record}`);
P();

let totalMoved = 0;
for (const c of now.chapters) {
  const old = lock.chapters?.find((x) => x.chapter === c.chapter);
  if (old && old.hash === c.hash) continue;
  const a = before[c.chapter] ?? {};
  const b = now.rows[c.chapter];
  const gone = Object.keys(a).filter((k) => !(k in b));
  const fresh = Object.keys(b).filter((k) => !(k in a));
  const changed = Object.keys(b).filter((k) => k in a && a[k] !== b[k]);
  totalMoved += gone.length + fresh.length + changed.length;
  P(`  ── ${c.chapter} · ${c.what}`);
  if (!old) P(`     a new chapter — ${c.rows} rows, none of them ever blessed`);
  const show = (label, keys) => {
    if (!keys.length) return;
    P(`     ${String(keys.length).padStart(5)} ${label}   ${keys.slice(0, 6).join("  ")}${keys.length > 6 ? `  and ${keys.length - 6} more` : ""}`);
  };
  show("changed", changed);
  show("added  ", fresh);
  show("gone   ", gone);
  if (!Object.keys(a).length && old) P("     (no forensic index for this chapter — run --accept once to record one)");
  P();
}

P(`  ${totalMoved} rows moved.`);
P();
P("  ⛔ IF THIS WAS DELIBERATE, it is one command and it must travel with the change:");
P("       npm run seed -- --accept      then commit notes/seed.lock.json in the SAME commit");
P();
P("  ⚑ IF IT WAS NOT, you added or removed a draw on a shared stream. Every draw after");
P("     it shifted by one, and the rows above are what that cost. Consume a retired");
P("     draw; never remove it.");
P();
process.exit(1);
