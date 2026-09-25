import { BRICKS, MEMBER_BY_HANDLE, VENTURES, MEMBERSHIPS, ACTIVE, SOCIETIES } from "./seed";
import { declared } from "./registrations";
import { blockRoll, isClosed, unlocks, readiness } from "./blocks";
import { standingOf } from "./standing";
import { DOMAIN_BY_ID, NOW, DAY } from "./taxonomy";
import type { DomainId } from "./types";

/* ── The map ──────────────────────────────────────────────────────────────
   A line exists only where a job between two parties was finished and BOTH OF
   THEM ticked it — the holder handing it over and the issuer accepting it. That
   is what a confirmed working relationship now means, and it is stronger than
   the old third-party rule because the two people who have to live with the work
   are the two who signed it off. Every edge opens onto the work behind it.
   Nothing here reads message frequency or profile activity.                    */

export interface Edge {
  a: string; b: string;
  bricks: { code: string; at: number; gbp: number; domain: DomainId; state: string; mutual: boolean }[];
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
    /* both ticks, or there is no line */
    if (!b.holder || !b.approvals.issuer || !b.approvals.holder) continue;
    if (b.state !== "verified" && b.state !== "settled" && b.state !== "disputed") continue;
    const k = key(b.issuer, b.holder);
    const [x, y] = k.split("|");
    const e = map.get(k) ?? {
      a: x, b: y, bricks: [], volume: 0, lastAt: 0, domains: [], disputes: 0,
      render: "named" as const, weight: 0,
    };
    e.bricks.push({
      code: b.code, at: b.verifiedAt ?? b.deadline, gbp: gbpOf(b),
      domain: b.domain, state: b.state, mutual: true,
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
    /* ⛔ ROUND 39 · N2 · THIS IS A MAP OF WHAT MEMBERS CLAIM, NOT OF WHAT ANYBODY
       CHECKED. *It groups records by the registration printed on them, which is
       a reading of the record and not a permission the platform granted.*
       ⛑ **So it reads `declared` deliberately — and nothing drawing it may call
       the result a licence.** */
    for (const c of declared(m)) (permissions.get(c.number) ?? permissions.set(c.number, []).get(c.number)!).push(h);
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

/** ⛔ §M8 · THE FOUR THINGS THE DETECTOR ACTUALLY USES, NAMED AS A TYPE.
    A pair is raised because of a FIELD, a PERSON's accepted deliveries, one of
    YOUR OWN open jobs, and whether the two of you share anybody. Those four are
    the whole of its reasoning — so they are also the only grounds a refusal can
    be expressed in and still be applied. `lib/tuning.ts` reads exactly them. */
export interface Vertical {
  who: string; domain: DomainId; evidence: string[]; bridging: boolean;
  sharedCounterparties: string[]; theirBricks: string[]; myBrick: string | null;
}

/** Structural hole ranking: prioritise fits that bridge clusters with no existing path. */
export function verticals(handle: string): Vertical[] {
  const me = MEMBER_BY_HANDLE[handle];
  const myOpen = BRICKS.filter((b) => b.issuer === handle && b.state === "open");
  const known = new Set([handle, ...neighbours(handle).map((e) => other(e, handle))]);
  const out: Vertical[] = [];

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
          `${fit.length} accepted ${DOMAIN_BY_ID[b.domain].name} deliveries`,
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
  /* ⛔ §M8 · MEASURED, AND §8 OF THE RECORD WAS WRONG ABOUT ITSELF.
     The manifest called `Structural hole ranking` BUILT — *"fits bridging
     clusters with no existing path are ranked first and marked"* — and across
     all 63 members and all 552 fits this detector has ever produced, `bridging`
     is true ZERO times. The chip has never rendered on anybody's account. Nor
     could it: every fit sits at route length one or two, and the fewest shared
     counterparties any pair has is THREE. There are no structural holes in this
     record to rank.

     The second sort key was dead too — `evidence` is built three entries long
     for every fit, so `z.evidence.length - a.evidence.length` is always 0 and
     the twelve you saw were whichever twelve `ACTIVE` happened to list first.

     So the order is now the nearest true thing the record holds: FEWEST SHARED
     COUNTERPARTIES FIRST. That is the same question — who is furthest from the
     people you already work with — asked of a graph that has an answer. The
     bridging key stays ahead of it and stays correct; the day a fit with no
     shared counterparty exists, it goes to the front and is marked. */
  return out
    .sort((a, z) =>
      Number(z.bridging) - Number(a.bridging) ||
      a.sharedCounterparties.length - z.sharedCounterparties.length)
    .slice(0, 12);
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

/* ── The map, laid out ─────────────────────────────────────────────────────
   Four ways of arranging the same confirmed lines, because the founder's
   complaint was that a picture with one arrangement is not worth opening. Each
   mode answers a different question and puts the nodes somewhere different, so
   switching mode is a real move and not a re-colour.

   Positions are computed here, deterministically, in a 1000 × 620 box. The
   client springs between them. */
export type GraphMode = "reach" | "rooms" | "fields" | "growth";

export interface GraphNode {
  h: string; name: string; ring: number;
  x: number; y: number; r: number;
  jobs: number; gbp: number; since: number;
  group: string; groupName: string;
  domains: DomainId[];
}
export interface GraphLink { a: string; b: string; w: number; gbp: number; domain: DomainId; at: number }

const W = 1000, H = 620, CX = W / 2, CY = H / 2;

/* Rounded, on purpose. Math.cos and Math.sin need not agree in the last bit
   between the Node build that renders a position on the server and the V8 that
   hydrates it in the browser, and React stringifies the whole float — so an
   unrounded trig result is a hydration mismatch waiting to happen. */
const r3 = (v: number) => Number(v.toFixed(3));

/** How many edges the map will draw. Above this the browser is reconciling
    more spring-animated SVG elements per frame than it can afford, and the
    replay stops being a replay. */
export const MAX_LINKS = 180;

export function graphFor(me: string, mode: GraphMode, depth: number) {
  const E = edges();
  const adj = new Map<string, Edge[]>();
  for (const e of E) {
    (adj.get(e.a) ?? adj.set(e.a, []).get(e.a)!).push(e);
    (adj.get(e.b) ?? adj.set(e.b, []).get(e.b)!).push(e);
  }

  /* breadth-first out to `depth`, honouring introduction terms past ring 1 */
  const ring = new Map<string, number>([[me, 0]]);
  let frontier = [me];
  for (let d = 1; d <= depth; d++) {
    const next: string[] = [];
    for (const h of frontier) {
      for (const e of adj.get(h) ?? []) {
        const o = other(e, h);
        if (ring.has(o)) continue;
        if (d > 1 && MEMBER_BY_HANDLE[o]?.consent.mayIntroduce === "nobody") continue;
        ring.set(o, d); next.push(o);
      }
    }
    frontier = next;
  }

  /* ⛔ ROUND NINE · RULE 13, LIVE ON THE PAGE: `?d=3` RENDERED A BYTE-FOR-BYTE
     IDENTICAL MAP TO `?d=2`. Sixty nodes and 180 lines both times, the same
     "563 not drawn", the same transforms. The depth-2 ring already reaches
     everybody the consent rules allow — past ring one, an introduction needs
     `mayIntroduce`, and nobody at ring two grants it — so the third button was
     a control that does nothing. `walk` rule 13 misses it because it only
     tests `<button>`s with no handler, and these are `<Link>`s.

     The reach at each depth is counted here and returned, so the surface can
     say what a depth would actually add instead of offering a button that
     changes nothing. A depth that reaches nobody new is a fact about the
     consent rules, and saying so is better than hiding the control. */
  const reachAt: number[] = [];
  {
    const seen = new Map<string, number>([[me, 0]]);
    let f = [me];
    for (let d = 1; d <= 3; d++) {
      const next: string[] = [];
      for (const h of f) {
        for (const e of adj.get(h) ?? []) {
          const o = other(e, h);
          if (seen.has(o)) continue;
          if (d > 1 && MEMBER_BY_HANDLE[o]?.consent.mayIntroduce === "nobody") continue;
          seen.set(o, d); next.push(o);
        }
      }
      f = next;
      reachAt[d] = seen.size - 1;    /* people reachable at this depth, not counting you */
    }
  }

  const inSet = (h: string) => ring.has(h);
  const all: GraphLink[] = [];
  for (const e of E) {
    if (!inSet(e.a) || !inSet(e.b)) continue;
    const last = e.bricks[e.bricks.length - 1];
    all.push({ a: e.a, b: e.b, w: e.bricks.length, gbp: e.volume, domain: last.domain, at: e.lastAt });
  }

  /* ⛔ §M10 · THE MAP HAS TO BE DRAWABLE, AND IT WAS NOT.
     A MotionScore audit measured the served DOM at the DEFAULT depth: 743
     spring-animated lines and 197 circles, all reconciled every frame for the
     six seconds of the growth replay, with every pointer move recomputing which
     are lit and repainting 743 strokes. The whole map is 803 lines.

     So the graph is cut to what can be drawn, and the cut is not arbitrary —
     truncating a record misrepresents it. YOUR OWN LINES ARE NEVER DROPPED,
     because they are the map's actual claim about you. Everything else is
     ranked by weight, so what survives is the work that happened most. The
     count of what is not drawn is returned and the surface states it: a map
     that silently showed a third of itself would be lying, and a map that
     showed all of it would not render. */
  const mine = all.filter((l) => l.a === me || l.b === me);
  const rest = all.filter((l) => l.a !== me && l.b !== me).sort((a, z) => z.w - a.w || z.gbp - a.gbp);
  const links = [...mine, ...rest].slice(0, Math.max(MAX_LINKS, mine.length));
  const undrawn = all.length - links.length;

  const rooms = new Map<string, string>();
  for (const m of MEMBERSHIPS) if (!rooms.has(m.handle)) rooms.set(m.handle, m.society);

  const base = [...ring.keys()].map((h) => {
    const mine = (adj.get(h) ?? []).filter((e) => inSet(other(e, h)));
    const jobs = mine.reduce((s, e) => s + e.bricks.length, 0);
    const gbp = mine.reduce((s, e) => s + e.volume, 0);
    const since = Math.min(...mine.flatMap((e) => e.bricks.map((b) => b.at)), NOW);
    const domains = [...new Set(mine.flatMap((e) => e.domains))];
    const room = rooms.get(h);
    const top = domains[0];
    return {
      h, name: MEMBER_BY_HANDLE[h]?.name ?? h, ring: ring.get(h)!,
      jobs, gbp, since, domains,
      group: mode === "rooms" ? (room ?? "none") : mode === "fields" ? (top ?? "none") : String(ring.get(h)!),
      groupName: mode === "rooms" ? (room ? SOCIETY_NAME(room) : "No room") : mode === "fields" ? (top ? DOMAIN_BY_ID[top].name : "No field yet") : `Ring ${ring.get(h)}`,
    };
  });

  /* radius scales with confirmed jobs, floored so nothing vanishes */
  const maxJobs = Math.max(1, ...base.map((n) => n.jobs));
  const rOf = (n: { h: string; jobs: number }) => n.h === me ? 26 : 9 + Math.round((n.jobs / maxJobs) * 15);

  let nodes: GraphNode[];

  if (mode === "rooms" || mode === "fields") {
    /* one cluster per group, laid on a ring of clusters, each a small ring */
    const groups = [...new Set(base.filter((n) => n.h !== me).map((n) => n.group))].sort();
    const gAngle = new Map(groups.map((g, i) => [g, (i / Math.max(1, groups.length)) * Math.PI * 2 - Math.PI / 2]));
    const spread = Math.min(CY - 70, 210);
    nodes = base.map((n) => {
      if (n.h === me) return { ...n, x: CX, y: CY, r: rOf(n) };
      const a = gAngle.get(n.group)!;
      const peers = base.filter((p) => p.group === n.group && p.h !== me);
      const k = peers.findIndex((p) => p.h === n.h);
      const inner = 44 + (k % 3) * 34;
      const ia = a + ((k - (peers.length - 1) / 2) / Math.max(3, peers.length)) * 0.9;
      return { ...n, x: r3(CX + Math.cos(ia) * (spread + inner)), y: r3(CY + Math.sin(ia) * (spread + inner) * 0.72), r: rOf(n) };
    });
  } else {
    /* rings by distance — the default, and what growth replays into */
    const byRing = new Map<number, typeof base>();
    for (const n of base) (byRing.get(n.ring) ?? byRing.set(n.ring, []).get(n.ring)!).push(n);
    for (const list of byRing.values()) list.sort((a, z) => z.jobs - a.jobs || (a.h < z.h ? -1 : 1));
    /* Each ring clears the one inside it. Otherwise a crowded first ring pushes
       out far enough to sit on top of the second and the distance stops meaning
       anything. */
    const radii = new Map<number, number>([[0, 0]]);
    for (let d = 1; d <= depth; d++) {
      const count = (byRing.get(d) ?? []).length;
      const need = (count * 40) / (Math.PI * 2);
      radii.set(d, Math.max((radii.get(d - 1) ?? 0) + 104, need, d === 1 ? 132 : 0));
    }
    nodes = base.map((n) => {
      if (n.ring === 0) return { ...n, x: CX, y: CY, r: rOf(n) };
      const list = byRing.get(n.ring)!;
      const k = list.findIndex((p) => p.h === n.h);
      /* A ring holds as many people as it holds. Its radius is whatever keeps
         them ~40px apart, so a big first ring pushes out rather than piling up. */
      const step = (Math.PI * 2) / list.length;
      const a = k * step - Math.PI / 2 + (n.ring % 2 ? step / 2 : 0);
      const rad = radii.get(n.ring)!;
      /* two lanes on a crowded ring, so the labels have somewhere to go */
      const lane = list.length > 16 ? (k % 2 ? 30 : 0) : 0;
      return { ...n, x: r3(CX + Math.cos(a) * (rad + lane)), y: r3(CY + Math.sin(a) * (rad + lane) * 0.8), r: rOf(n) };
    });
  }

  return { nodes, links, me, undrawn, totalLinks: all.length, reachAt };
}

function SOCIETY_NAME(id: string): string {
  return SOCIETIES.find((s) => s.id === id)?.name ?? id;
}

/* §AG9 · THE NETWORK CAN REFERENCE A PROJECT.
   `blockedVentures` answers "what is stuck in work you are part of". A venture
   is the wrong unit for that question now: a venture outlives everything and
   never closes, so "stuck" inside one means very little. A BLOCK is bounded,
   it has an order, and something stuck inside it has a name and a queue behind
   it. This is the same question asked of the right object. */
export function stalledBlocks(handle: string) {
  const ids = [...new Set(BRICKS.filter((b) => (b.holder === handle || b.issuer === handle) && b.block).map((b) => b.block!))];
  return ids
    .map((id) => blockRoll(id))
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map((r) => ({
      roll: r,
      /* who is holding the queue up: every unclosed brick that something waits on */
      holdingUp: r.bricks
        .filter((b) => !isClosed(b) && unlocks(b.code).some((x) => !isClosed(x)))
        .map((b) => ({
          brick: b,
          behind: unlocks(b.code).filter((x) => !isClosed(x)).length,
          who: b.holder,
          why: b.state === "open" ? "Nobody has taken it."
            : b.state === "expired" ? "The deadline passed unclaimed."
            : b.state === "disputed" ? "A delivery dispute. Nothing releases until it ends."
            : readiness(b).state === "waiting" ? `Waiting on ${b.dependsOn.join(", ")}.`
            : "Held, and the clock is still running.",
        }))
        .sort((a, z) => z.behind - a.behind),
    }))
    .filter((x) => x.holdingUp.length > 0)
    .sort((a, z) => z.holdingUp[0].behind - a.holdingUp[0].behind);
}
