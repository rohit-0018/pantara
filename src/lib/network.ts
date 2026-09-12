import { BRICKS, MEMBER_BY_HANDLE, VENTURES, MEMBERSHIPS, ACTIVE } from "./seed";
import { standingOf } from "./standing";
import { DOMAIN_BY_ID, NOW, DAY } from "./taxonomy";
import type { DomainId } from "./types";

/* ── The map ──────────────────────────────────────────────────────────────
   A line exists only where a job between two parties was finished and confirmed
   by somebody else. Every edge opens onto the work behind it. Nothing here reads
   message frequency or profile activity.                                       */

export interface Edge {
  a: string; b: string;
  bricks: { code: string; at: number; gbp: number; domain: DomainId; state: string; verifier: string }[];
  volume: number;
  lastAt: number;
  domains: DomainId[];
  disputes: number;
  /** consent-bound: named, unnamed, or absent */
  render: "named" | "unnamed";
  weight: number;
}

const gbpOf = (b: { consideration: { gbp: number }[] }) => b.consideration.reduce((s, p) => s + p.gbp, 0);
const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

let EDGES: Edge[] | null = null;

export function edges(): Edge[] {
  if (EDGES) return EDGES;
  const map = new Map<string, Edge>();
  for (const b of BRICKS) {
    if (!b.holder || !b.verifier) continue;                     /* confirmed by a third party only */
    if (b.state !== "verified" && b.state !== "settled" && b.state !== "disputed") continue;
    const k = key(b.issuer, b.holder);
    const [x, y] = k.split("|");
    const e = map.get(k) ?? {
      a: x, b: y, bricks: [], volume: 0, lastAt: 0, domains: [], disputes: 0,
      render: "named" as const, weight: 0,
    };
    e.bricks.push({
      code: b.code, at: b.verifiedAt ?? b.deadline, gbp: gbpOf(b),
      domain: b.domain, state: b.state, verifier: b.verifier,
    });
    e.volume += gbpOf(b);
    e.lastAt = Math.max(e.lastAt, b.verifiedAt ?? 0);
    if (!e.domains.includes(b.domain)) e.domains.push(b.domain);
    if (b.state === "disputed") e.disputes++;
    map.set(k, e);
  }

  const out: Edge[] = [];
  for (const e of map.values()) {
    const ma = MEMBER_BY_HANDLE[e.a], mb = MEMBER_BY_HANDLE[e.b];
    if (!ma || !mb) continue;
    /* Consent gate: no exposure without opt-in; work without attribution renders unnamed. */
    if (!ma.consent.shownInNetwork && !mb.consent.shownInNetwork) continue;
    e.render = ma.consent.shownInNetwork && mb.consent.shownInNetwork ? "named" : "unnamed";

    /* Edge weight: verified volume, recency, category overlap, dispute history. */
    const recency = Math.max(0, 1 - (NOW - e.lastAt) / (540 * DAY));
    const overlap = e.domains.length;
    e.weight =
      Math.log10(1 + e.volume) * 3 +
      recency * 4 +
      overlap * 1.5 -
      e.disputes * 6;
    out.push(e);
  }
  EDGES = out.sort((p, q) => q.weight - p.weight);
  return EDGES;
}

export function neighbours(handle: string): Edge[] {
  return edges().filter((e) => e.a === handle || e.b === handle);
}

export const other = (e: Edge, h: string) => (e.a === h ? e.b : e.a);

/** Route rather than degree. The chain of bricks and people, with work named at each step. */
export interface RouteStep { from: string; to: string; edge: Edge }
export function route(from: string, to: string): RouteStep[] | null {
  if (from === to) return [];
  const adj = new Map<string, Edge[]>();
  for (const e of edges()) {
    (adj.get(e.a) ?? adj.set(e.a, []).get(e.a)!).push(e);
    (adj.get(e.b) ?? adj.set(e.b, []).get(e.b)!).push(e);
  }
  const prev = new Map<string, { node: string; edge: Edge }>();
  const seen = new Set([from]);
  let frontier = [from];
  for (let depth = 0; depth < 6 && frontier.length; depth++) {
    const next: string[] = [];
    for (const n of frontier) {
      for (const e of adj.get(n) ?? []) {
        const o = other(e, n);
        if (seen.has(o)) continue;
        seen.add(o);
        prev.set(o, { node: n, edge: e });
        if (o === to) {
          const steps: RouteStep[] = [];
          let cur = to;
          while (cur !== from) {
            const p = prev.get(cur)!;
            steps.unshift({ from: p.node, to: cur, edge: p.edge });
            cur = p.node;
          }
          return steps;
        }
        next.push(o);
      }
    }
    frontier = next;
  }
  return null;
}

/** Mutuals: people holding verified work on both walls. */
export function mutuals(a: string, b: string): string[] {
  const na = new Set(neighbours(a).map((e) => other(e, a)));
  const nb = new Set(neighbours(b).map((e) => other(e, b)));
  return [...na].filter((h) => nb.has(h));
}

/** Reach by degree: direct, versus one introduction away and who would make it. */
export function reach(handle: string) {
  const direct = new Set(neighbours(handle).map((e) => other(e, handle)));
  const second = new Map<string, string[]>();
  for (const d of direct) {
    for (const e of neighbours(d)) {
      const o = other(e, d);
      if (o === handle || direct.has(o)) continue;
      const m = MEMBER_BY_HANDLE[o];
      if (!m || m.consent.mayIntroduce === "nobody") continue;   /* honours introduction terms */
      (second.get(o) ?? second.set(o, []).get(o)!).push(d);
    }
  }
  return { direct: [...direct], second };
}

/** What a member's network can collectively do. */
export function capabilityInventory(handle: string) {
  const { direct } = reach(handle);
  const per = new Map<DomainId, { people: string[]; verified: number; jurisdictions: Set<string> }>();
  for (const h of direct) {
    const done = BRICKS.filter((b) => b.holder === h && (b.state === "verified" || b.state === "settled"));
    for (const b of done) {
      const e = per.get(b.domain) ?? { people: [], verified: 0, jurisdictions: new Set<string>() };
      if (!e.people.includes(h)) e.people.push(h);
      e.verified++;
      e.jurisdictions.add(b.jurisdiction);
      per.set(b.domain, e);
    }
  }
  const covered = [...per.entries()].map(([d, v]) => ({
    domain: d, people: v.people, verified: v.verified, jurisdictions: [...v.jurisdictions],
  })).sort((a, z) => z.verified - a.verified);
  const missing = Object.keys(DOMAIN_BY_ID).filter((d) => !per.has(d as DomainId)) as DomainId[];
  return { covered, missing };
}

/** Flags where a member's reach depends on a single counterparty. */
export function concentration(handle: string) {
  const ns = neighbours(handle);
  const total = ns.reduce((s, e) => s + e.volume, 0) || 1;
  const top = ns.map((e) => ({ who: other(e, handle), share: e.volume / total, volume: e.volume }))
    .sort((a, z) => z.share - a.share);
  return { top, concentrated: top.length > 0 && top[0].share > 0.4 };
}

/** Capital and regulatory permissions reachable through the network. */
export function reachableCapitalAndPermissions(handle: string) {
  const { direct, second } = reach(handle);
  const all = [...direct, ...second.keys()];
  const capital = new Map<string, string[]>();
  const permissions = new Map<string, string[]>();
  for (const h of all) {
    const m = MEMBER_BY_HANDLE[h];
    if (!m) continue;
    (capital.get(m.capital) ?? capital.set(m.capital, []).get(m.capital)!).push(h);
    for (const c of m.credentials) (permissions.get(c) ?? permissions.set(c, []).get(c)!).push(h);
  }
  return { capital, permissions };
}

/** Blocked venture reading: what each blocking brick is waiting on. */
export function blockedVentures(handle: string) {
  const held = BRICKS.filter((b) => b.holder === handle || b.issuer === handle);
  const ids = [...new Set(held.map((b) => b.venture).filter(Boolean))] as string[];
  return ids.map((vid) => {
    const v = VENTURES.find((x) => x.id === vid)!;
    const all = BRICKS.filter((b) => b.venture === vid);
    const blocking = all.filter((b) => {
      if (b.state === "verified" || b.state === "settled") return false;
      const deps = b.dependsOn.map((c) => BRICKS.find((x) => x.code === c)).filter(Boolean);
      const depsOpen = deps.some((d) => d!.state !== "verified" && d!.state !== "settled");
      return b.state === "open" || b.state === "expired" || b.state === "disputed" || depsOpen;
    });
    return {
      venture: v, total: all.length,
      done: all.filter((b) => b.state === "verified" || b.state === "settled").length,
      blocking: blocking.map((b) => ({
        brick: b,
        waitingOn:
          b.state === "open" ? "No holder. Nobody has taken it."
          : b.state === "expired" ? "Deadline passed unclaimed. It returned to the market."
          : b.state === "disputed" ? "A delivery dispute. Settlement does not release until it ends."
          : b.dependsOn.length ? `Blocked by ${b.dependsOn.join(", ")}`
          : "Held, and the delivery clock is still running.",
      })),
    };
  }).filter((x) => x.blocking.length > 0);
}

/** Unblocking route: who could fill it, at what distance, and the route to them. */
export function unblock(handle: string, domain: DomainId) {
  const { direct, second } = reach(handle);
  const candidate = (h: string) => {
    const done = BRICKS.filter(
      (b) => b.holder === h && b.domain === domain && (b.state === "verified" || b.state === "settled"),
    );
    return done.length ? { handle: h, verified: done.length, standing: standingOf(h).score, bricks: done.slice(0, 3) } : null;
  };
  const at1 = direct.map(candidate).filter(Boolean) as NonNullable<ReturnType<typeof candidate>>[];
  const at2 = [...second.keys()].map(candidate).filter(Boolean) as NonNullable<ReturnType<typeof candidate>>[];
  return {
    direct: at1.sort((a, z) => z.verified - a.verified),
    oneIntroduction: at2.map((c) => ({ ...c, via: second.get(c.handle)! })).sort((a, z) => z.verified - a.verified),
    /* Absence naming: state where nothing can unblock, and name the category needed. */
    absent: at1.length === 0 && at2.length === 0,
    category: DOMAIN_BY_ID[domain],
  };
}

/** Structural hole ranking: prioritise fits that bridge clusters with no existing path. */
export function verticals(handle: string) {
  const me = MEMBER_BY_HANDLE[handle];
  const myOpen = BRICKS.filter((b) => b.issuer === handle && b.state === "open");
  const known = new Set([handle, ...neighbours(handle).map((e) => other(e, handle))]);
  const out: {
    who: string; domain: DomainId; evidence: string[]; bridging: boolean;
    sharedCounterparties: string[]; theirBricks: string[]; myBrick: string | null;
  }[] = [];

  for (const m of ACTIVE) {
    if (m.handle === handle || !m.consent.shownInNetwork) continue;
    const theirVerified = BRICKS.filter(
      (b) => b.holder === m.handle && (b.state === "verified" || b.state === "settled"),
    );
    if (!theirVerified.length) continue;
    for (const b of myOpen) {
      const fit = theirVerified.filter((t) => t.domain === b.domain);
      if (fit.length < 2) continue;
      const shared = mutuals(handle, m.handle);
      out.push({
        who: m.handle, domain: b.domain,
        evidence: [
          `${fit.length} verified ${DOMAIN_BY_ID[b.domain].name} deliveries`,
          `standing ${standingOf(m.handle).score} over ${standingOf(m.handle).delivered} deliveries`,
          shared.length ? `${shared.length} shared counterparties` : "no shared counterparty — this bridges two clusters",
        ],
        bridging: !known.has(m.handle) && shared.length === 0,
        sharedCounterparties: shared,
        theirBricks: fit.slice(0, 3).map((t) => t.code),
        myBrick: b.code,
      });
      break;
    }
  }
  return out.sort((a, z) => Number(z.bridging) - Number(a.bridging) || z.evidence.length - a.evidence.length).slice(0, 12);
}

/** Society overlay: which parts of the map sit inside a room the member belongs to. */
export function myRooms(handle: string): string[] {
  return MEMBERSHIPS.filter((m) => m.handle === handle).map((m) => m.society);
}
export function sharesRoom(a: string, b: string): string | null {
  const ra = new Set(myRooms(a));
  return myRooms(b).find((s) => ra.has(s)) ?? null;
}

/** Replay how a network formed. */
export function formationSeries(handle: string) {
  const ns = neighbours(handle).flatMap((e) =>
    e.bricks.map((b) => ({ at: b.at, who: other(e, handle), code: b.code, gbp: b.gbp })),
  ).sort((a, z) => a.at - z.at);
  const seen = new Set<string>();
  return ns.map((x) => { seen.add(x.who); return { ...x, size: seen.size }; });
}
