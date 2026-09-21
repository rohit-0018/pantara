/* ─── ROUND 12 · §② · `npm run geo` — THE LAWS THIS MODULE IS BUILT ON ───────

   ⛔ `BRIEF-12` §② IS FIVE RULES AND EVERY ONE OF THEM IS THE KIND THAT DIES
   QUIETLY. "Immutable." "A failure is never a zero." "API and consumer surfaces
   are never merged." Written in a comment, each of those is true on the day it
   is written and true-ish six weeks later, and nothing anywhere would notice
   the difference.

   # ROUND FIFTEEN, ELEVEN TIMES: A RULE IN THE RECORD THAT NOTHING READS IS NOT
   # A RULE.

   So the five are a gate. It reads the record directly — no browser, like
   `npm run seed` — and every law is driven to fail before it is believed.

   ── THE LAWS ───────────────────────────────────────────────────────────────

     G2a  THE ATOM IS WHOLE — every observation carries all fourteen fields the
          brief names. Checked against data, not against a type: a type is
          erased at runtime and cannot be asked anything.
     G2b  THE ATOM IS IMMUTABLE — the row is frozen and the table is frozen.
          Driven by actually trying to write to one.
     G3   EVERY DATAPOINT SAYS HOW IT IS KNOWN — one of seven measurement
          types, a sample, and a sentence. A `measured` figure must have a
          numerator AND a denominator; a `not_tested` one must have no value.
     G3b  AND AN ESTIMATE NEVER WEARS A MEASUREMENT'S CLOTHES. Seven types,
          three registers, one table — `REGISTER` in `geo/model.ts`, which
          `GeoFig` reads to choose a styling and this reads to check the rule.
          An `absent` figure carries no value at all, so a surface cannot print
          a digit for it even by accident, and no other file in the view layer
          is allowed a second opinion about any of it.
     G4a  A FAILURE IS NEVER A ZERO — the denominator is exactly the answers
          that came back, the failures are counted beside it, and no failed row
          ever contributed a mention.
     G4b  AND ITS SHARPEST CASE — a surface that exposes no citations has no
          citation rate. Absent. Driven by handing the law a market where no
          surface exposes any.
     G5   CONSUMER AND API ARE NEVER MERGED — no API row is inside a consumer
          figure, and every API surface reports `not_tested` with its reason.
     G9   THE CRITERION IS THE ACT — nothing signed or narrowed binds payment
          to something nobody controls, and all three verdicts have data behind
          them. A verdict with no data is a verdict nothing has ever tested.
     G11  EVERY REFUSAL IS READABLE and says what would make it pass. A refusal
          nobody can act on is a badge, which is the `ROUND-15` fault.
     G18  THE HELD-OUT SET IS NEVER READ — a control prompt that appears in a
          scan is a control set that has been disclosed.
     G6   NOTHING CALLS OUT — no `fetch`, no http client, nowhere under
          `src/lib/geo`. The whole chain runs on seeded observations, and the
          scan and the retest stay dark until he says otherwise.

     npm run geo                 every law
     npm run geo -- --selftest   ⛔ break each one and watch it fire
   ──────────────────────────────────────────────────────────────────────────── */
import "./_ts.mjs";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "src", "lib");
const GEO = path.join(LIB, "geo");
const argv = process.argv.slice(2);
const P = (s = "") => console.log(s);

const M = {
  model: await import(pathToFileURL(path.join(GEO, "model.ts")).href),
  observe: await import(pathToFileURL(path.join(GEO, "observe.ts")).href),
  analyst: await import(pathToFileURL(path.join(GEO, "analyst.ts")).href),
  clerk: await import(pathToFileURL(path.join(GEO, "clerk.ts")).href),
  house: await import(pathToFileURL(path.join(LIB, "house.ts")).href),
};

const BRAND = M.house.BUSINESS.name;
const MARKETS = M.house.markets().map((m) => ({ id: m.id, name: m.name }));
const RUNS = ["prior", "now"];

/* ── THE CONTEXT EVERY LAW READS ───────────────────────────────────────────
   ⛔ A LAW IS A PURE FUNCTION OF THIS OBJECT, which is what makes `--selftest`
   honest: the injury is a corrupted context handed to the same function, not a
   second code path that only runs during a test. */
function context() {
  return {
    markets: MARKETS,
    obs: (market, run) => M.observe.observationsFor(market.id, market.name, BRAND, run),
    visibility: (market, run) => M.observe.visibilityOf(market.id, market.name, BRAND, run),
    citation: (market) => M.observe.citationRateOf(market.id, market.name, BRAND),
    rank: (market) => M.observe.rankOf(market.id, market.name, BRAND),
    trend: (market) => M.observe.trendOf(market.id, market.name, BRAND),
    bySurface: (market) => M.observe.bySurfaceFor(market.id, market.name, BRAND),
    prompts: (market) => M.observe.promptsFor(market.id, market.name),
    surfaceById: M.observe.SURFACE_BY_ID,
    fields: M.model.OBSERVATION_FIELDS,
    register: M.model.REGISTER,
    word: M.model.REGISTER_WORD,
    /* the Analyst's proposal and the Clerk's countersignature, per market,
       computed the way `house.ts` computes them so the gate and the surface
       cannot be reading two different things */
    countersigned: (market) => {
      const p = M.analyst.proposalFor(market.id, market.name, M.observe.LANGUAGE[market.id], M.house.MEDIAN);
      if (!p) return null;
      const obs = M.observe.observationsFor(market.id, market.name, BRAND).filter((o) => o.status === "ok");
      return {
        proposal: p,
        sig: M.clerk.countersign(p, {
          shortfall: M.house.shortfall(M.house.markets().find((x) => x.id === market.id)),
          distinctPrompts: new Set(obs.map((o) => o.promptVersionId)).size,
          ceiling: M.house.WORTH_PER_SEARCH,
        }),
      };
    },
    notYours: M.clerk.notYours,
    frozen: true,
  };
}

const TYPES = ["measured", "derived", "estimated", "inferred", "unknown", "not_tested", "failed"];

const LAWS = [
  {
    id: "G2a", what: "the atom is whole — all fourteen fields, on every observation",
    run(c) {
      const bad = [];
      let n = 0;
      for (const m of c.markets) for (const run of RUNS) for (const o of c.obs(m, run)) {
        n++;
        for (const f of c.fields) {
          if (!(f in o)) { bad.push(`${o.id ?? "?"} has no ${f}`); break; }
          if (o[f] === undefined) { bad.push(`${o.id ?? "?"}.${f} is undefined`); break; }
        }
      }
      return { bad, count: `${n} observations` };
    },
  },
  {
    id: "G2b", what: "the atom is immutable — the row is frozen and so is the table",
    run(c) {
      const bad = [];
      const m = c.markets[0];
      const table = c.obs(m, "now");
      if (!Object.isFrozen(table)) bad.push("the table is not frozen — a row can be pushed onto a finished scan");
      const row = table[0];
      if (!row) return { bad: ["no observations at all"], count: "0" };
      if (!Object.isFrozen(row)) bad.push(`${row.id} is not frozen`);
      const was = row.status;
      try { row.status = "ok"; } catch { /* the throw is the pass */ }
      if (row.status !== was) bad.push(`${row.id}.status was overwritten — an observation is not a draft`);
      return { bad, count: `${table.length} rows in ${m.id}, frozen` };
    },
  },
  {
    id: "G3", what: "every datapoint says how it is known",
    run(c) {
      const bad = [];
      let n = 0;
      const check = (label, d) => {
        n++;
        if (!d || typeof d !== "object") { bad.push(`${label} is not a datapoint`); return; }
        if (!TYPES.includes(d.type)) bad.push(`${label} carries measurement type "${d.type}"`);
        if (typeof d.why !== "string" || !d.why.trim()) bad.push(`${label} does not say why it is known that way`);
        if (typeof d.sample !== "number") bad.push(`${label} has no sample size`);
        if (d.type === "measured" && (d.numerator === null || d.denominator === null)) {
          bad.push(`${label} is styled as measured with no numerator or denominator`);
        }
        if (d.type === "not_tested" && d.value !== null) {
          bad.push(`${label} is not_tested and still carries the value ${d.value} — an estimate in a measurement's clothes`);
        }
      };
      for (const m of c.markets) {
        check(`visibility(${m.id})`, c.visibility(m, "now"));
        check(`citationRate(${m.id})`, c.citation(m));
        check(`rank(${m.id})`, c.rank(m));
        check(`trend(${m.id})`, c.trend(m));
        for (const row of c.bySurface(m)) check(`bySurface(${m.id}/${row.surface.id})`, row.point);
      }
      return { bad, count: `${n} datapoints` };
    },
  },
  {
    id: "G3b", what: "an estimate never wears a measurement's clothes — the type picks the styling, in one place",
    run(c) {
      const bad = [];
      const reg = c.register, word = c.word;
      for (const t of TYPES) {
        if (!reg[t]) bad.push(`${t} has no register — nothing decides how it looks`);
        if (reg[t] !== "counted" && !word[t]) bad.push(`${t} has no word to print instead of a number`);
        if (reg[t] === "counted" && word[t]) bad.push(`${t} is counted and still carries the word "${word[t]}"`);
      }
      /* ⛔ THE RUNTIME HALF, AND IT IS THE ONE THAT MATTERS: an `absent`
         datapoint must carry NO value at all. Then a surface cannot print a
         digit for it even by mistake — the number does not exist to print. */
      let absent = 0;
      const points = [];
      for (const m of c.markets) {
        points.push([`visibility(${m.id})`, c.visibility(m, "now")], [`citationRate(${m.id})`, c.citation(m)],
          [`rank(${m.id})`, c.rank(m)], [`trend(${m.id})`, c.trend(m)]);
        for (const row of c.bySurface(m)) points.push([`bySurface(${m.id}/${row.surface.id})`, row.point]);
      }
      for (const [label, d] of points) {
        if (reg[d.type] !== "absent") continue;
        absent++;
        if (d.value !== null) bad.push(`${label} is ${d.type} and still carries ${d.value}`);
      }
      /* and the view layer may not keep a second opinion about any of it */
      const own = path.join(ROOT, "src", "components", "GeoFig.tsx");
      for (const f of [...files(path.join(ROOT, "src", "app")), ...files(path.join(ROOT, "src", "components"))]) {
        if (f === own) continue;
        const text = readFileSync(f, "utf8");
        /* ⛔ THE IMPORT, NOT THE WORD. The first version grepped for `REGISTER`
           and fired on `Doorway.tsx`, where it is one word inside a prose
           comment about a door's register on a desk. A gate that cries wolf is
           worse than no gate — `reach.mjs` learned the same thing at a cost of
           two false failures. */
        if (/import[^;]*\bREGISTER(_WORD)?\b[^;]*from\s*["'][^"']*geo\/model["']/.test(text)) {
          bad.push(`${path.relative(ROOT, f)} imports the register table — only GeoFig decides how a measurement type looks`);
        }
      }
      return { bad, count: `${TYPES.length} types, 3 registers, ${absent} absent figures and not a digit among them` };
    },
  },
  {
    id: "G4a", what: "a failure is never a zero — it leaves the denominator, it does not lower it",
    run(c) {
      const bad = [];
      let failures = 0;
      for (const m of c.markets) for (const run of RUNS) {
        const rows = c.obs(m, run);
        const ok = rows.filter((o) => o.status === "ok");
        const v = c.visibility(m, run);
        failures += rows.length - ok.length;
        if (v.denominator !== ok.length) {
          bad.push(`${m.id}/${run}: denominator ${v.denominator} against ${ok.length} answers that came back`);
        }
        if (v.sample !== rows.length) bad.push(`${m.id}/${run}: sample ${v.sample} against ${rows.length} asked`);
        if ((v.denominator ?? 0) + v.failed !== v.sample) {
          bad.push(`${m.id}/${run}: ${v.denominator} + ${v.failed} failures does not make ${v.sample}`);
        }
        const ghost = rows.filter((o) => o.status !== "ok" && o.rank !== null);
        if (ghost.length) bad.push(`${m.id}/${run}: ${ghost.length} failed rows counted as mentions`);
        const counted = ok.filter((o) => o.rank !== null).length;
        if (v.numerator !== counted) bad.push(`${m.id}/${run}: numerator ${v.numerator} against ${counted} answers that named you`);
      }
      return { bad, count: `${failures} failures, none of them a zero` };
    },
  },
  {
    id: "G4b", what: "a surface that exposes no citations has no citation rate",
    run(c) {
      const bad = [];
      let checked = 0;
      for (const m of c.markets) {
        const rows = c.obs(m, "now").filter((o) => o.status === "ok");
        const readable = rows.filter((o) => c.surfaceById[o.engineSurfaceId]?.exposesCitations);
        const d = c.citation(m);
        checked++;
        if (!readable.length) {
          if (d.type !== "not_tested" || d.value !== null) {
            bad.push(`${m.id}: no surface here shows its sources and the tab still prints ${d.value}`);
          }
          continue;
        }
        if (d.denominator !== readable.length) {
          bad.push(`${m.id}: citation denominator ${d.denominator} against ${readable.length} answers that show sources`);
        }
        const blind = rows.length - readable.length;
        if (blind > 0 && !/do not show sources|does not show|shows what it cited/.test(d.why)) {
          bad.push(`${m.id}: ${blind} answers cannot be read for citations and the figure does not say so`);
        }
      }
      return { bad, count: `${checked} markets` };
    },
  },
  {
    id: "G5", what: "an API response is not ChatGPT's interface — they are never merged",
    run(c) {
      const bad = [];
      let api = 0;
      for (const m of c.markets) {
        const rows = c.obs(m, "now");
        const mixed = rows.filter((o) => c.surfaceById[o.engineSurfaceId]?.surfaceType === "api");
        if (mixed.length) bad.push(`${m.id}: ${mixed.length} API rows inside a consumer figure`);
        for (const row of c.bySurface(m)) {
          if (row.surface.surfaceType !== "api") continue;
          api++;
          if (row.point.type !== "not_tested") bad.push(`${m.id}/${row.surface.id}: an API surface reporting "${row.point.type}"`);
          if (!row.point.why?.trim()) bad.push(`${m.id}/${row.surface.id}: not tested, and it does not say why`);
        }
        for (const row of c.bySurface(m)) {
          const s = row.surface;
          for (const k of ["provider", "model", "surfaceType", "surfaceName", "collectionMethod"]) {
            if (!s[k]) bad.push(`${s.id} does not state its ${k}`);
          }
        }
      }
      return { bad, count: `${api} API surfaces held out, and each says why` };
    },
  },
  {
    id: "G9", what: "the criterion is the act — nothing signed binds payment to something nobody controls",
    run(c) {
      const bad = [];
      let signed = 0, refused = 0, narrowed = 0;
      for (const m of c.markets) {
        const cs = c.countersigned(m);
        if (!cs) continue;
        for (const row of cs.sig.rows) {
          if (row.verdict === "refused") { refused++; continue; }
          if (row.verdict === "narrowed") narrowed++; else signed++;
          /* the criterion that will actually be signed — the Clerk's, where it
             rewrote one */
          const text = row.changed ? row.changed.now : row.brick.criterion;
          const wrong = c.notYours(text);
          if (wrong) bad.push(`${row.brick.code} is ${row.verdict} and still binds ${wrong.decider}`);
          if (row.verdict === "narrowed" && !row.changed) bad.push(`${row.brick.code} is narrowed and does not say what changed`);
        }
      }
      if (!narrowed) bad.push("no line was ever narrowed — a verdict with no data is a verdict nothing has tested");
      if (!refused) bad.push("no line was ever refused — a verdict with no data is a verdict nothing has tested");
      return { bad, count: `${signed} signed, ${narrowed} narrowed, ${refused} refused` };
    },
  },
  {
    id: "G11", what: "every refusal is readable, and says what would make it pass",
    run(c) {
      const bad = [];
      let n = 0;
      for (const m of c.markets) {
        const cs = c.countersigned(m);
        if (!cs) continue;
        for (const row of cs.sig.rows) {
          for (const check of row.checks) {
            if (check.ok) continue;
            n++;
            if (!check.says?.trim()) bad.push(`${row.brick.code}/${check.id} refuses and does not say on what`);
            if (!check.toPass?.trim()) bad.push(`${row.brick.code}/${check.id} refuses and does not say what would make it pass`);
          }
          if (row.verdict !== "signed" && !row.line?.trim()) {
            bad.push(`${row.brick.code} is ${row.verdict} with no sentence under it`);
          }
        }
      }
      return { bad, count: `${n} failed checks, every one of them readable` };
    },
  },
  {
    id: "G18", what: "the held-out set is never read — a disclosed control is not a control",
    run(c) {
      const bad = [];
      let held = 0;
      for (const m of c.markets) {
        const control = new Set(c.prompts(m).filter((p) => p.heldOut).map((p) => p.id));
        held += control.size;
        if (!control.size) { bad.push(`${m.id}: no control set at all`); continue; }
        for (const run of RUNS) {
          const leaked = c.obs(m, run).filter((o) => control.has(o.promptVersionId));
          if (leaked.length) bad.push(`${m.id}/${run}: ${leaked.length} control prompts were read in the open scan`);
        }
      }
      return { bad, count: `${held} prompts held back` };
    },
  },
];

/* ── G6 · NOTHING CALLS OUT ────────────────────────────────────────────────
   Source, not data — so it is checked on its own rather than through the
   context. ⛔ `BRIEF-12` G6: the scan and the retest are the only parts that
   need his wallet, and they stay dark until he says otherwise. A `fetch` in
   this directory is that decision being taken by somebody other than him. */
const OUTWARD = /\bfetch\s*\(|XMLHttpRequest|require\(['"]https?['"]\)|from\s+['"]node:https?['"]|\baxios\b|new\s+WebSocket/;

function files(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.tsx?$/.test(e)) out.push(p);
  }
  return out;
}

function callsOut(dir = GEO) {
  const bad = [];
  let n = 0;
  for (const f of files(dir)) {
    n++;
    const text = readFileSync(f, "utf8");
    if (OUTWARD.test(text)) bad.push(`${path.relative(ROOT, f)} reaches outside this machine`);
  }
  return { bad, count: `${n} files, all seeded` };
}

/* ── RUN ───────────────────────────────────────────────────────────────── */
function check(c, dir) {
  const results = LAWS.map((l) => ({ ...l, ...l.run(c) }));
  results.push({ id: "G6", what: "nothing calls out — the chain runs on seeded observations", ...callsOut(dir) });
  return results;
}

if (argv.includes("--selftest")) {
  /* ⛔ EACH INJURY IS A CORRUPTED CONTEXT HANDED TO THE SAME LAW, never a second
     code path. A selftest that runs different code from the gate proves that
     the selftest works. */
  const inj = [
    ["G2a", "an atom loses a field", (c) => ({ ...c, obs: (m, r) => c.obs(m, r).map((o, i) => (i === 3 ? { ...o, classifier: undefined } : o)) })],
    ["G2b", "the table comes back thawed", (c) => ({ ...c, obs: (m, r) => [...c.obs(m, r)].map((o) => ({ ...o })) })],
    ["G3", "a figure loses its measurement type", (c) => ({ ...c, citation: (m) => ({ ...c.citation(m), type: "pretty sure" }) })],
    ["G3b", "an absent figure keeps a number anyway", (c) => ({ ...c, rank: (m) => ({ ...c.rank(m), type: "not_tested", value: 0 }) })],
    ["G4a", "a timeout is counted as a zero rather than left out", (c) => ({
      ...c,
      visibility: (m, r) => { const v = c.visibility(m, r); return { ...v, denominator: v.sample, failed: 0 }; },
    })],
    ["G4b", "a blind surface reports 0% instead of nothing", (c) => ({
      ...c,
      surfaceById: Object.fromEntries(Object.entries(c.surfaceById).map(([k, s]) => [k, { ...s, exposesCitations: false }])),
    })],
    ["G5", "an API row joins a consumer figure", (c) => ({
      ...c,
      obs: (m, r) => [...c.obs(m, r), { ...c.obs(m, r)[0], id: "ob-injected", engineSurfaceId: "es-openai-api" }],
    })],
    ["G9", "a signed line binds what an engine decides", (c) => ({
      ...c,
      countersigned: (m) => { const r = c.countersigned(m); if (!r) return r;
        return { ...r, sig: { ...r.sig, rows: r.sig.rows.map((x, i) => (i === 0 ? { ...x, brick: { ...x.brick, criterion: "Ostium is cited in at least one of these 40 prompts by 12 November." } } : x)) } }; },
    })],
    ["G11", "a refusal arrives with no way out of it", (c) => ({
      ...c,
      countersigned: (m) => { const r = c.countersigned(m); if (!r) return r;
        return { ...r, sig: { ...r.sig, rows: r.sig.rows.map((x) => ({ ...x, checks: x.checks.map((ch) => (ch.ok ? ch : { ...ch, toPass: "" })) })) } }; },
    })],
    ["G18", "a control prompt is read in the open scan", (c) => ({
      ...c,
      obs: (m, r) => [...c.obs(m, r), { ...c.obs(m, r)[0], id: "ob-leak", promptVersionId: c.prompts(m).find((p) => p.heldOut).id }],
    })],
  ];

  P();
  P("  SELFTEST — every law, broken on purpose");
  let fails = 0;
  const clean = check(context(), GEO);
  const dirty = clean.find((l) => l.bad.length);
  if (dirty) {
    P(`  ⛔ ${dirty.id} IS ALREADY FAILING. Fix the module before driving the gate.`);
    P();
    process.exit(1);
  }
  for (const [id, what, hurt] of inj) {
    const law = LAWS.find((l) => l.id === id);
    let caught = false, first = "";
    try {
      const r = law.run(hurt(context()));
      caught = r.bad.length > 0;
      first = r.bad[0] ?? "";
    } catch (e) { caught = true; first = `threw: ${e.message}`; }
    if (!caught) fails++;
    P(`    ${caught ? "caught" : "⛔ MISSED"}  ${id}  ${what}`);
    if (caught && first) P(`              ${first}`);
  }

  /* and G6, which reads source rather than data */
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const tmp = mkdtempSync(path.join(ROOT, ".geo-selftest-"));
  writeFileSync(path.join(tmp, "x.ts"), 'export const go = () => fetch("https://api.example.com/scan");\n');
  const out = callsOut(tmp);
  rmSync(tmp, { recursive: true, force: true });
  if (!out.bad.length) fails++;
  P(`    ${out.bad.length ? "caught" : "⛔ MISSED"}  G6   a file in this module reaches outside this machine`);

  P();
  P(fails ? `  ⛔ SELFTEST FAILED — ${fails} law(s) did not fire.` : `  SELFTEST PASSED, ${inj.length + 1} of ${inj.length + 1} — every law fires when it is broken.`);
  P();
  process.exit(fails ? 1 : 0);
}

const results = check(context(), GEO);
const broken = results.filter((r) => r.bad.length);

P();
for (const r of results) {
  P(`  ${r.bad.length ? "⛔" : "ok"}  ${r.id.padEnd(4)} ${r.what}`);
  P(`         ${r.count}`);
  for (const b of r.bad.slice(0, 6)) P(`      ⛔ ${b}`);
  if (r.bad.length > 6) P(`      …and ${r.bad.length - 6} more`);
}
P();
if (broken.length) {
  P(`  ⛔ GEO — ${broken.length} of ${results.length} laws broken.`);
  P();
  process.exit(1);
}
P(`  GEO — ${results.length} laws, all held. ${MARKETS.length} markets, ${RUNS.length} runs, no call leaves this machine.`);
P();
