// The Synergy engine's background work (design/59): links worked out again for the companies an event touched (synergy.refresh, queued by
// events.ts and merged while it waits), every link again at night with what came of each since it was found (synergy.nightly), and the
// supply map moved by receipts (synergy.learnSupply). Links are kept one row each (synergy_links); reads are plain indexed queries. Only a
// strong new link sends an alert, three at most a company a run; the rest wait in the Links list (Checklist 95.6).
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx, type Db, type Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import { factsOf, taxonomyOf, weightsOf } from "./facts";
import { buildLinks, pairOnly, type Built, type Memory } from "./compute";
import { audienceOf, KIND_WORDS, ROLE_WORDS } from "./factors";

type Q = Db | Tx;
const ALERTS_A_RUN = 3;

/** What came of links before, and how members marked each kind: the engine's memory between runs (95.5). */
export async function memoryOf(q: Q): Promise<Memory> {
  const [led, marks, useful] = await Promise.all([
    q.selectFrom("synergy_links").select(["key", "led_to"]).where(sql<boolean>`cardinality(led_to) > 0`).execute(),
    q.selectFrom("synergy_feedback").select(["kind", "verdict", sql<number>`count(*)::int`.as("n")]).groupBy(["kind", "verdict"]).execute(),
    q.selectFrom("synergy_feedback").select("link_key").where("verdict", "=", "useful").distinct().execute(),
  ]);
  const m = new Map<string, { useful: number; notUseful: number }>();
  for (const r of marks) { const x = m.get(r.kind) ?? { useful: 0, notUseful: 0 }; if (r.verdict === "useful") x.useful += Number(r.n); else x.notUseful += Number(r.n); m.set(r.kind, x); }
  return { ledTo: new Map(led.map((r) => [r.key, r.led_to])), marks: m, useful: new Set(useful.map((r) => r.link_key)) };
}

/** Marks what each link led to since it was first found: a job between the two confirmed or paid, an introduction accepted between them,
 *  or a raise the investor backed. What an act already marked (an introduction made from the link) stays. */
export async function markResults(q: Q): Promise<void> {
  await sql`update synergy_links l set led_to = (select coalesce(array_agg(distinct x), '{}') from unnest(l.led_to || array_remove(array[
      case when exists (select 1 from jobs j where j.state in ('confirmed', 'paid') and coalesce(j.paid_at, j.confirmed_at) > l.first_seen_at
        and ((j.company_id = l.from_company_id and j.holder_company_id = l.to_company_id) or (j.company_id = l.to_company_id and j.holder_company_id = l.from_company_id))) then 'paid_job' end,
      case when exists (select 1 from requests r where r.kind = 'introduction' and r.state = 'accepted' and r.decided_at > l.first_seen_at
        and r.from_company_id in (l.from_company_id, l.to_company_id, coalesce(l.for_company_id, l.from_company_id)) and r.subject_id in (l.from_company_id, l.to_company_id)) then 'intro' end,
      case when l.kind = 'money' and exists (select 1 from raise_pipeline p join jobs rj on rj.id = p.job_id where p.stage = 'backed' and p.updated_at > l.first_seen_at
        and p.company_id = l.from_company_id and rj.company_id = l.to_company_id) then 'deal' end
    ]::text[], null)) as x)`.execute(q);
}

/** Keeps a run's links: each upserted on its key (first found, alerted and revealed stay as they were), and those the run no longer finds
 *  for its subjects removed. `subjects` null: every link. */
export async function writeLinks(t: Tx, built: Built[], subjects: Set<string> | null, started: Date): Promise<void> {
  const demo = new Map((built.length ? await t.selectFrom("companies").select(["id", "demo"]).where("id", "in", [...new Set(built.map((b) => b.from))]).execute() : []).map((c) => [c.id, c.demo]));
  for (const b of built) {
    const row = {
      kind: b.kind, role: b.role, from_company_id: b.from, to_company_id: b.to, from_person_id: b.fromPerson, to_person_id: b.toPerson, via_company_id: b.via, for_company_id: b.forCo,
      mutual: b.mutual, strength: b.strength, reasons: JSON.stringify(b.top.map((r) => ({ factor: r.factor, says: r.says.slice(0, 200) }))), known: b.known,
      field_id: b.fieldId, industry_id: b.industryId, source_type: b.sourceType, source_id: b.sourceId, private_to_company_id: b.privateTo, computed_at: new Date(), demo: demo.get(b.from) ?? false,
    };
    await t.insertInto("synergy_links").values({ id: uuidv7(), key: b.key, ...row }).onConflict((oc) => oc.column("key").doUpdateSet(row)).execute();
  }
  const ids = subjects ? [...subjects] : null;
  await t.deleteFrom("synergy_links").where("computed_at", "<", started)
    .$if(!!ids, (q) => q.where((eb) => eb.or([
      eb.and([eb("kind", "<>", "intro"), eb.or([eb("from_company_id", "in", ids!), eb("to_company_id", "in", ids!)])]),
      eb.and([eb("kind", "=", "intro"), eb("for_company_id", "in", ids!)]),
    ]))).execute();
}

/** Alerts for the strong links found since `started` that nobody was told of: to each side the link is for, three a company a run. */
export async function alertStrong(t: Tx, started: Date): Promise<number> {
  const at = Number((await t.selectFrom("synergy_factors").select("weight").where("key", "=", "strong_at").executeTakeFirst())?.weight ?? 60);
  const rows = await t.selectFrom("synergy_links as l").innerJoin("companies as f", "f.id", "l.from_company_id").innerJoin("companies as o", "o.id", "l.to_company_id")
    .select(["l.id", "l.kind", "l.role", "l.from_company_id", "l.to_company_id", "l.for_company_id", "l.private_to_company_id", "l.reasons", "l.strength", "f.name as from_name", "o.name as to_name"])
    .where("l.computed_at", ">=", started).where("l.notified_at", "is", null).where("l.strength", ">=", at).where("l.demo", "=", false).orderBy("l.strength", "desc").limit(500).execute();
  const told = new Map<string, number>();
  let sent = 0;
  for (const r of rows) {
    const reasons = (Array.isArray(r.reasons) ? r.reasons : []) as { says: string }[];
    for (const co of audienceOf({ kind: r.kind as Built["kind"], from: r.from_company_id, to: r.to_company_id, forCo: r.for_company_id, privateTo: r.private_to_company_id })) {
      if ((told.get(co) ?? 0) >= ALERTS_A_RUN) continue;
      told.set(co, (told.get(co) ?? 0) + 1);
      const other = r.kind === "intro" ? `${r.from_name} and ${r.to_name}` : co === r.from_company_id ? r.to_name : r.from_name;
      const what = r.kind === "people" && r.role ? ROLE_WORDS[r.role as keyof typeof ROLE_WORDS] : KIND_WORDS[r.kind as keyof typeof KIND_WORDS].title;
      await notifyCompany(t, co, { category: "links", kind: "synergy.link", title: `${what}: ${other}`, body: reasons[0]?.says ?? KIND_WORDS[r.kind as keyof typeof KIND_WORDS].one, href: r.kind === "money" ? "/capital#matched" : `/network/links#l-${r.id}`, names: [other] });
      sent++;
    }
    await t.updateTable("synergy_links").set({ notified_at: new Date() }).where("id", "=", r.id).execute();
  }
  return sent;
}

/** Works out the links again for these companies (null: all of them), keeps them and sends the alerts. What the add-someone act, the
 *  refresh job and the night run all call. */
export async function refreshLinks(subjects: string[] | null): Promise<{ links: number; alerts: number }> {
  const started = new Date(Date.now() - 1);
  const q = db();
  const [facts, tax, w, mem] = await Promise.all([factsOf(q), taxonomyOf(q), weightsOf(q), memoryOf(q)]);
  const set = subjects ? new Set(subjects.filter((s) => facts.has(s))) : null;
  if (set && !set.size) return { links: 0, alerts: 0 };
  const built = buildLinks(facts, tax, w, mem, set);
  return tx(async (t) => {
    await writeLinks(t, built, set, started);
    return { links: built.length, alerts: await alertStrong(t, started) };
  });
}

/** The links between two companies, kept at once (the add-someone panel shows them before the background run reaches them). */
export async function refreshPair(t: Tx, a: string, b: string): Promise<void> {
  const [facts, tax, w] = await Promise.all([factsOf(t), taxonomyOf(t), weightsOf(t)]);
  const x = facts.get(a), y = facts.get(b);
  if (!x || !y) return;
  const built = pairOnly(x, y, tax, w);
  const demo = x.demo;
  for (const l of built) {
    const row = {
      kind: l.kind, role: l.role, from_company_id: l.from, to_company_id: l.to, from_person_id: l.fromPerson, to_person_id: l.toPerson, via_company_id: null, for_company_id: null, mutual: l.mutual,
      strength: l.strength, reasons: JSON.stringify(l.top.map((r) => ({ factor: r.factor, says: r.says.slice(0, 200) }))), known: l.known, field_id: l.fieldId, industry_id: l.industryId,
      source_type: l.sourceType, source_id: l.sourceId, private_to_company_id: l.privateTo, computed_at: new Date(), demo,
    };
    await t.insertInto("synergy_links").values({ id: uuidv7(), key: l.key, ...row }).onConflict((oc) => oc.column("key").doUpdateSet(row)).execute();
  }
}

/** Receipts move the supply map (Checklist 90): every job both sides confirmed is the holder's industry selling to the poster's. A pair's
 *  weight moves toward what its receipts say by `receipts_learn` percent each time their count changes; a pair the map lacked is added.
 *  The fields each industry buys move the same way. Idempotent: a count that did not change moves nothing. */
export async function learnSupply(q: Q): Promise<{ moved: number }> {
  const learn = Number((await q.selectFrom("synergy_factors").select("weight").where("key", "=", "receipts_learn").executeTakeFirst())?.weight ?? 20) / 100;
  const pairs = await sql<{ seller: string; buyer: string; n: number }>`
    select si.industry_id as seller, bi.industry_id as buyer, count(distinct j.id)::int as n from jobs j
    join company_industries si on si.company_id = j.holder_company_id and si.main
    join company_industries bi on bi.company_id = j.company_id and bi.main
    join companies hc on hc.id = j.holder_company_id join companies pc on pc.id = j.company_id
    where j.state in ('confirmed', 'paid') and not j.decided_by_operator and not hc.demo and not pc.demo and si.industry_id <> bi.industry_id
    group by 1, 2`.execute(q);
  const needs = await sql<{ industry: string; field_id: string; n: number }>`
    select bi.industry_id as industry, j.field_id, count(*)::int as n from jobs j
    join company_industries bi on bi.company_id = j.company_id and bi.main join companies pc on pc.id = j.company_id
    where j.state in ('confirmed', 'paid') and not j.decided_by_operator and not pc.demo and j.field_id not in ('CP', 'IT')
    group by 1, 2`.execute(q);
  const target = (n: number) => Math.min(3, 1 + Math.log2(1 + n));
  const step = (from: number, n: number) => Math.round((from + learn * (target(n) - from)) * 100) / 100;
  let moved = 0;
  for (const p of pairs.rows) {
    const was = await q.selectFrom("supply_map").select(["hand_weight", "receipts", "source"]).where("seller", "=", p.seller).where("buyer", "=", p.buyer).executeTakeFirst();
    if (was && (was.receipts === p.n || was.source === "operator")) continue;
    if (was) await q.updateTable("supply_map").set({ weight: String(step(Number(was.hand_weight ?? 0), p.n)), receipts: p.n, updated_at: new Date() }).where("seller", "=", p.seller).where("buyer", "=", p.buyer).execute();
    else await q.insertInto("supply_map").values({ seller: p.seller, buyer: p.buyer, weight: String(step(0, p.n)), receipts: p.n, source: "receipts", why: "paid on Pantara" }).execute();
    moved++;
  }
  for (const r of needs.rows) {
    const was = await q.selectFrom("industry_field_needs").select(["hand_weight", "receipts", "source"]).where("industry", "=", r.industry).where("field_id", "=", r.field_id).executeTakeFirst();
    if (was && (was.receipts === r.n || was.source === "operator")) continue;
    const to = String(step(Number(was?.hand_weight ?? 0), r.n));
    await q.insertInto("industry_field_needs").values({ industry: r.industry, field_id: r.field_id, weight: to, receipts: r.n, source: "receipts", why: "bought on Pantara" })
      .onConflict((oc) => oc.columns(["industry", "field_id"]).doUpdateSet({ weight: to, receipts: r.n, updated_at: new Date() })).execute();
    moved++;
  }
  return { moved };
}

registerJob("synergy.refresh", async (payload) => {
  const ids = Array.isArray(payload.companyIds) ? (payload.companyIds as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 500) : [];
  if (ids.length) await refreshLinks(ids);
});
registerJob("synergy.nightly", async () => {
  await markResults(db());
  await refreshLinks(null);
});
registerJob("synergy.learnSupply", async () => { await learnSupply(db()); });
