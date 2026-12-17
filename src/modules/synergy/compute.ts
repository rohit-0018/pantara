// One run of the Synergy engine over loaded facts (design/59): every link that touches the companies being refreshed (or every company, at
// night), each pair weighed once, introductions per member, what came of links before applied, and the weakest dropped. Pure over its
// inputs, so the same facts give the same links whoever pays for what: no plan, payment or premium is an input (Checklist 95.4).
import { candidatesFor, indexOf } from "./facts";
import { pairLinks, introLinks, strengthOf, topReasons, keyOf, learnOf, type Draft, type Facts, type Taxonomy, type Weights, type LinkKind, type Reason } from "./factors";

export type Memory = {
  /** per link key: what it led to since it was first found */ ledTo: Map<string, string[]>;
  /** per kind: how members marked links of it */ marks: Map<string, { useful: number; notUseful: number }>;
  /** link keys someone marked useful */ useful: Set<string>;
};
export type Built = Draft & { key: string; strength: number; top: Reason[] };

const KEEP_PER_COMPANY = 40, KEEP_INTROS = 8, FLOOR = 12;

/** The links for `subjects` (null: everyone), strongest first, each with its key, strength and top three reasons. */
export function buildLinks(all: Map<string, Facts>, t: Taxonomy, w: Weights, mem: Memory, subjects: Set<string> | null): Built[] {
  const idx = indexOf(all, t);
  const seen = new Set<string>();
  const drafts: Draft[] = [];
  const pairMemo = new Map<string, Draft[]>();
  const pairOf = (a: Facts, b: Facts) => {
    const k = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
    let v = pairMemo.get(k);
    if (!v) { v = a.id < b.id ? pairLinks(a, b, t, w) : pairLinks(b, a, t, w); pairMemo.set(k, v); }
    return v;
  };
  const who = subjects ? [...subjects].map((id) => all.get(id)).filter((x): x is Facts => !!x) : [...all.values()];
  for (const s of who) {
    for (const cid of candidatesFor(s, idx)) {
      const c = all.get(cid);
      if (!c) continue;
      const k = s.id < c.id ? `${s.id}:${c.id}` : `${c.id}:${s.id}`;
      if (seen.has(k)) continue;
      seen.add(k);
      drafts.push(...pairOf(s, c));
    }
  }
  // introductions read links between two companies a member knows: the strongest open (not private, not money) link between them
  const between = (x: string, y: string) => {
    const a = all.get(x), b = all.get(y);
    if (!a || !b) return null;
    const best = pairOf(a, b).filter((d) => !d.privateTo && d.kind !== "money" && d.kind !== "shared").map((d) => ({ d, s: strengthOf(d.reasons) })).sort((p, q) => q.s - p.s)[0];
    return best ? { strength: best.s, says: topReasons(best.d.reasons)[0]!.says } : null;
  };
  for (const m of who) drafts.push(...introLinks(m, all, between, t, w, KEEP_INTROS));

  const built = drafts.map((d): Built => {
    const key = keyOf(d);
    const led = mem.ledTo.get(key) ?? [];
    const reasons = mem.useful.has(key) ? [...d.reasons, { factor: "useful_bonus" as const, says: "Marked useful", points: w.useful_bonus }] : d.reasons;
    if (led.length) reasons.push({ factor: "result_bonus", says: `Led to ${led.map((x) => (x === "paid_job" ? "a paid job" : x === "deal" ? "a deal" : "an introduction")).join(" and ")}`, points: w.result_bonus });
    const strength = strengthOf(reasons, learnOf(led.length, mem.marks.get(d.kind) ?? { useful: 0, notUseful: 0 }, w));
    return { ...d, reasons, key, strength, top: topReasons(reasons) };
  }).filter((b) => b.strength >= FLOOR && b.top.length > 0);

  // the strongest few a company and kind: a quiet list, not every weak match
  const count = new Map<string, number>();
  const kept: Built[] = [];
  for (const b of [...built].sort((p, q) => q.strength - p.strength)) {
    const owners = b.kind === "intro" ? [b.forCo!] : [b.from, b.to];
    if (owners.some((o) => (count.get(`${o}:${b.kind}`) ?? 0) >= KEEP_PER_COMPANY)) continue;
    for (const o of owners) count.set(`${o}:${b.kind}`, (count.get(`${o}:${b.kind}`) ?? 0) + 1);
    kept.push(b);
  }
  return kept;
}

/** The links between two businesses only, for the moment one adds the other (93.1): both directions at once, before the background run. */
export function pairOnly(a: Facts, b: Facts, t: Taxonomy, w: Weights): Built[] {
  return pairLinks(a, b, t, w).map((d) => ({ ...d, key: keyOf(d), strength: strengthOf(d.reasons), top: topReasons(d.reasons) })).filter((x) => x.strength >= FLOOR);
}

export type { LinkKind };
