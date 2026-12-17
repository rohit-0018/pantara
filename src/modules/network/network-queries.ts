// The Network screen's own reads (prototype legacy/src/app/network): the map's edges with the filters applied to vouches too
// (QA row 32), what the people you worked with have confirmed in each field, the platform-wide line counts for the door, and the
// map's rings laid out from real reach. queries.ts is left as it is; everything here is built on it or beside it.
import { sql } from "kysely";
import type { Actor } from "@/core/session";
import { db } from "@/core/db/client";
import { realSql } from "@/core/settled";
import { edgesFor, type EdgeFilters } from "./queries";

/** First-degree edges, as edgesFor draws them, with a vouch line kept only when the vouch itself matches the field and the dates, and never under a size bar. */
export async function networkEdges(companyId: string, f: EdgeFilters = {}, viewer: Actor | null = null) {
  const edges = await edgesFor(companyId, f, viewer);
  // a vouch has a field and a date (when it was confirmed) but no size: under a smallest-job bar it cannot clear it, so the map drops it
  // with the jobs below the bar rather than drawing it whatever the filter says (QA row 32)
  if (f.minPrice !== undefined) return edges.filter((e) => e.jobs > 0);
  let q = db().selectFrom("vouches as v")
    .select([sql<string>`case when v.from_company_id = ${companyId} then v.to_company_id else v.from_company_id end`.as("other"), "v.field_id", "v.confirmed_at"])
    .where("v.state", "=", "confirmed").where((eb) => eb.or([eb("v.from_company_id", "=", companyId), eb("v.to_company_id", "=", companyId)]));
  if (f.field) q = q.where("v.field_id", "=", f.field);
  if (f.from) q = q.where(sql<Date>`coalesce(v.confirmed_at, v.offered_at)`, ">=", f.from);
  if (f.to) q = q.where(sql<Date>`coalesce(v.confirmed_at, v.offered_at)`, "<=", f.to);
  const vouches = await q.execute();
  const fieldsOf = new Map<string, Set<string>>();
  const atOf = new Map<string, Date>();
  for (const v of vouches) {
    if (!v.field_id) continue; // a confirmation of one line has no field: the map draws recommendations
    fieldsOf.set(v.other, (fieldsOf.get(v.other) ?? new Set()).add(v.field_id));
    if (v.confirmed_at && (!atOf.get(v.other) || v.confirmed_at > atOf.get(v.other)!)) atOf.set(v.other, v.confirmed_at);
  }
  // a vouched pair with jobs is drawn dotted (edgesFor) but filtered as the job line it is
  return edges.filter((e) => e.jobs > 0 || fieldsOf.has(e.id))
    .map((e) => e.jobs > 0 ? e : { ...e, fields: [...(fieldsOf.get(e.id) ?? [])], last_at: atOf.get(e.id) ?? null });
}

/** What the companies you have a line with have confirmed, field by field: the companies and the confirmed jobs they held. */
export async function capabilityOfNetwork(companyId: string) {
  const r = await sql<{ field_id: string; name: string; hue_solid: string; hue_room: string; hue_deep: string; people: number; confirmed: number }>`
    with near as (
      select distinct case when company_id = ${companyId}::uuid then holder_company_id else company_id end as id
      from jobs where state in ('accepted', 'delivered', 'confirmed', 'paid') and holder_company_id is not null
        and (company_id = ${companyId}::uuid or holder_company_id = ${companyId}::uuid)
    )
    select f.id as field_id, f.name, f.hue_solid, f.hue_room, f.hue_deep, count(distinct j.holder_company_id)::int as people, count(*)::int as confirmed
    from jobs j join near on near.id = j.holder_company_id join fields f on f.id = j.field_id
    where j.state in ('confirmed', 'paid') and j.demo = false
    group by f.id, f.name, f.hue_solid, f.hue_room, f.hue_deep, f.position order by confirmed desc, f.position`.execute(db());
  return r.rows.map((x) => ({ ...x, people: Number(x.people), confirmed: Number(x.confirmed) }));
}

/** The door's platform facts: lines drawn on the whole platform, and active companies with no line yet. */
export async function platformLines() {
  const r = await sql<{ lines: number; alone: number }>`
    with p as (
      select distinct least(company_id, holder_company_id) as a, greatest(company_id, holder_company_id) as b
      from jobs where state in ('accepted', 'delivered', 'confirmed', 'paid') and holder_company_id is not null and ${realSql()}
    )
    select (select count(*) from p)::int as lines,
      -- a whole-platform figure counts real rows only (core/settled), on both sides: a demo company was counted as having no line
      (select count(*) from companies c where c.state = 'active' and not c.demo and not exists (select 1 from p where p.a = c.id or p.b = c.id))::int as alone`.execute(db());
  const row = r.rows[0];
  return { lines: Number(row?.lines ?? 0), alone: Number(row?.alone ?? 0) };
}

export type MapNode = { id: string; handle: string; name: string; face?: string | null; ring: number; x: number; y: number; kind: "me" | "solid" | "dotted" | "reach"; hue: string; parent: string | null; jobs: number };

/** The map, laid out: you at the centre, the companies you have a line with on the first ring, and reach on the outer rings, each
 * placed near the company that connects it. Pure: built from rows the page already holds. Capped so it stays legible. */
export function layoutMap(me: { id: string; handle: string; name: string }, edges: { id: string; handle: string; name: string; face?: string | null; kind: "solid" | "dotted"; fields: string[]; jobs: number }[],
  within: { id: string; handle: string; name: string; face?: string | null; hops: number; via: string | null }[], hueOf: (field: string | undefined) => string, cap = 72) {
  const R = [0, 150, 245, 320];
  const nodes: MapNode[] = [{ ...me, ring: 0, x: 0, y: 0, kind: "me", hue: "var(--color-brand)", parent: null, jobs: 0 }];
  const first = edges.slice(0, 36);
  const angle = new Map<string, number>();
  first.forEach((e, i) => {
    const a = (i / Math.max(1, first.length)) * Math.PI * 2 - Math.PI / 2;
    angle.set(e.id, a);
    nodes.push({ id: e.id, handle: e.handle, name: e.name, face: e.face, ring: 1, x: Math.cos(a) * R[1]!, y: Math.sin(a) * R[1]!, kind: e.kind, hue: hueOf(e.fields[0]), parent: me.id, jobs: e.jobs });
  });
  for (const hop of [2, 3]) {
    // a company already on the map (a vouch at ring 1 that reach also finds two steps out over jobs) is drawn once (26 C-18)
    const ring = within.filter((w) => w.hops === hop && w.via && angle.has(w.via) && !angle.has(w.id));
    const room = Math.max(0, cap - nodes.length);
    const take = ring.slice(0, room);
    const byParent = new Map<string, typeof take>();
    for (const w of take) byParent.set(w.via!, [...(byParent.get(w.via!) ?? []), w]);
    const spread = (Math.PI * 2) / Math.max(1, nodes.filter((n) => n.ring === hop - 1).length);
    for (const [parent, kids] of byParent) {
      const base = angle.get(parent)!;
      kids.forEach((w, i) => {
        const a = base + (kids.length === 1 ? 0 : ((i / (kids.length - 1)) - 0.5) * spread * 0.8);
        angle.set(w.id, a);
        const p = nodes.find((n) => n.id === parent)!;
        nodes.push({ id: w.id, handle: w.handle, name: w.name, face: w.face, ring: hop, x: Math.cos(a) * R[hop]!, y: Math.sin(a) * R[hop]!, kind: "reach", hue: p.hue, parent, jobs: 0 });
      });
    }
  }
  const drawn = nodes.length - 1;
  const direct = new Set(edges.map((e) => e.id)); const beyond = within.filter((w) => w.hops > 1 && !direct.has(w.id)).length;
  const total = first.length + beyond;
  return { nodes, undrawn: Math.max(0, edges.length + beyond - drawn), total };
}

/** How the value of your jobs spreads over the companies you worked with, in one currency; concentrated over 40% (prototype · concentration). */
export function concentration(edges: { id: string; handle: string; name: string; face?: string | null; kind: string; totals: Record<string, bigint> }[], currency: string) {
  const rows = edges.filter((e) => (e.totals[currency] ?? 0n) > 0n).map((e) => ({ id: e.id, handle: e.handle, name: e.name, face: e.face ?? null, minor: e.totals[currency]! }))
    .sort((a, b) => (a.minor < b.minor ? 1 : a.minor > b.minor ? -1 : 0));
  const sum = rows.reduce((t, r) => t + r.minor, 0n);
  const top = rows.map((r) => ({ ...r, share: sum > 0n ? Number((r.minor * 10000n) / sum) / 10000 : 0 }));
  return { currency, sum, top, concentrated: rows.length > 1 && (top[0]?.share ?? 0) > 0.4 };
}
