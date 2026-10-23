// The base templates (db/seed/system/cuts-base.ts, client call 2026-10-19 item 34), checked as a set with the prototype's five: every row
// a real job type in an open field, every choice leaving rows, each template found from its own title, and the sentences the journeys and
// the Studio's own tests depend on still cut, or refused, exactly as before.
import { describe, it, expect } from "vitest";
import type { CutTemplate, Registry } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { tailor, questionsOf } from "@/core/engine/tailor";
import { PHASES } from "@/core/engine/cut";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { CUT_QUESTIONS } from "../../../../db/seed/system/cut-questions";
import { BASE_TEMPLATES } from "../../../../db/seed/system/cuts-base";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const open = new Set<string>(FIELDS.filter((f) => f.open).map((f) => f.id));
// only open fields' types are offered to a cut, as registryAndTemplates does
const registry: Registry = JOB_TYPES.filter((j) => open.has(j.field)).map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
const typeField = new Map<string, string>(JOB_TYPES.filter((j) => !j.gap).map((j) => [j.code, j.field]));
const all: CutTemplate[] = [...CUT_TEMPLATES.map((t) => ({ ...t, source: "platform", questions: CUT_QUESTIONS[t.label] ?? [] })), ...BASE_TEMPLATES.map((t) => ({ ...t, source: "platform" }))];
const cut = (objective: string) => rulesEngine.decompose({ objective, registry, templates: all });

describe("the base templates", () => {
  it("are well formed: real types in open fields, dense order by phase, earlier dependencies only, questions that keep rows", () => {
    expect(new Set(all.map((t) => t.label)).size).toBe(all.length);
    for (const t of BASE_TEMPLATES) {
      expect(open.has(t.field), t.label).toBe(true);
      expect(t.rows.length, t.label).toBeGreaterThanOrEqual(4);
      expect(t.rows.map((r) => r.seq), t.label).toEqual(t.rows.map((_, i) => i + 1));
      const phase = t.rows.map((r) => PHASES.indexOf(r.phase!));
      expect(phase, `${t.label} phases in order`).toEqual([...phase].sort((a, b) => a - b));
      for (const r of [...t.rows, ...t.questions.flatMap((q) => q.options.flatMap((o) => o.add ?? []))]) {
        expect(typeField.get(r.typeCode), `${t.label} ${r.typeCode}`).toBe(r.field);
        expect(open.has(r.field), `${t.label} ${r.typeCode} in an open field`).toBe(true);
        expect(r.dependsOn.every((d) => d < r.seq || (r.seq >= 101 && d < 101)), `${t.label} #${r.seq} waits only on earlier rows`).toBe(true);
        expect(r.criteria!.length, `${t.label} #${r.seq} criteria`).toBeGreaterThanOrEqual(2);
        expect(`${r.title} ${r.scope} ${r.criteria!.join(" ")}`, `${t.label} #${r.seq}: no price, no dash`).not.toMatch(/£|\$\d|—/);
      }
      expect(questionsOf(t.questions)).toHaveLength(t.questions.length);
      for (const q of t.questions) {
        expect(q.options[0]!.drop ?? [], `${t.label}.${q.id}: the first choice is the template as written`).toEqual([]);
        expect(q.options[0]!.add ?? []).toEqual([]);
        for (const o of q.options) {
          for (const d of o.drop ?? []) expect(t.rows.some((r) => r.seq === d), `${t.label}.${q.id}.${o.value} drops ${d}`).toBe(true);
          expect(tailor(t.rows, t.questions, { [q.id]: o.value }, registry).length, `${t.label}.${q.id}.${o.value} leaves rows`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("each is found from its own title, in words, and no word belongs to two of them", async () => {
    for (const t of BASE_TEMPLATES) {
      const out = await cut(t.title);
      expect(out.outcome === "answered" && out.label, t.title).toBe(t.label);
    }
    const owners = new Map<string, string[]>();
    for (const t of all) for (const m of t.matches) owners.set(m, [...(owners.get(m) ?? []), t.label]);
    // a bridge and a stablecoin are what those two businesses are, and the prototype's settlement layer names them too: the more of a
    // sentence's words a template holds, the more of it it wins, so each still wins its own (above)
    const SHARED = new Set(["bridge", "stablecoin"]);
    expect([...owners].filter(([w, ls]) => ls.length > 1 && !SHARED.has(w))).toEqual([]);
  });

  it("the sentences the journeys and the Studio's tests rely on cut and refuse exactly as before", async () => {
    const audit = await cut("Get my smart contracts audited and shipped to production");
    expect(audit.outcome === "answered" && [audit.label, audit.rows.length]).toEqual(["audit-and-ship", 5]);
    const settlement = await cut("cut: a settlement layer taken to mainnet with an orderbook and a sequencer");
    expect(settlement.outcome === "answered" && settlement.label).toBe("settlement-layer");
    for (const s of ["open a vegan bakery in Lisbon", "I want to review my marriage and ship my divorce to production", "open a restaurant with a kitchen and two chefs"]) {
      expect((await cut(s)).outcome, s).toBe("refused");
    }
    // and sentences of the new kinds land on them
    const asks: [string, string][] = [["we want to build a dex with liquidity pools and swaps", "dex-launch"], ["we were hacked last night and the pool was drained", "incident-recovery"],
      ["tokenise a property so investors can hold fractional shares", "rwa-tokenisation"], ["set up our dao with governance and a treasury multisig", "dao-setup"],
      ["accept crypto payments at checkout for our merchants", "payments-product"], ["run validators and offer staking to delegators", "validator-business"]];
    for (const [s, label] of asks) { const out = await cut(s); expect(out.outcome === "answered" && out.label, s).toBe(label); }
  });

  it("a pool in Miami is the first trade outside crypto: six rows from the permit to the first fill, each waiting on the one before", async () => {
    for (const s of ["Build a swimming pool in my back garden in Miami", "I want a swimming pool in Miami"]) {
      const out = await cut(s);
      expect(out.outcome === "answered" && out.label, s).toBe("swimming-pool");
      if (out.outcome !== "answered") continue;
      expect(out.rows.map((r) => r.typeCode)).toEqual(["CT.PERMIT", "CT.GROUND", "CT.SHELL", "CT.PLUMB", "CT.FINISH", "CT.HANDOVER"]);
      expect(out.rows.slice(1).every((r, i) => r.dependsOn.includes(out.rows[i]!.seq))).toBe(true);
    }
    // a liquidity pool is still the exchange's, and a drained pool still the incident's
    expect(((await cut("we want to build a dex with liquidity pools and swaps")) as { label?: string }).label).toBe("dex-launch");
  });
});
