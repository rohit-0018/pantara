// One query produces the pair view from real jobs, open and finished (SPEC §Two companies together · 1–5, U1, U2, U4).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

export async function pair(meId: string, otherHandle: string, viewer: Actor | null) {
  const other = await db().selectFrom("companies").select(["id", "handle", "name", "state"]).where("handle", "=", otherHandle).executeTakeFirst();
  if (!other || other.id === meId) return null;
  const me = await db().selectFrom("companies").select(["id", "handle", "name"]).where("id", "=", meId).executeTakeFirstOrThrow();
  const [a, b] = [meId, other.id].sort();
  const access = await db().selectFrom("pair_access").select("opened_to").where("company_a", "=", a!).where("company_b", "=", b!).executeTakeFirst();
  const party = !!viewer?.companyId && (viewer.companyId === meId || viewer.companyId === other.id);
  const readable = party || viewer?.operator || access?.opened_to === "public" || (access?.opened_to === "members" && !!viewer);
  if (!readable) return null;
  const jobs = (await db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id")
    .leftJoin(db().selectFrom("confirmations").select(["job_id", sql<string[]>`array_agg(by_company_id::text)`.as("confirmed_by")]).groupBy("job_id").as("cf"), (jn) => jn.onRef("cf.job_id", "=", "j.id"))
    .select(["j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.company_id", "j.holder_company_id", "j.posted_at", "j.accepted_at", "j.delivered_at", "j.confirmed_at", "j.paid_at", "j.withdrawn_reason", "f.name as field_name", "f.hue_room", "f.hue_deep", "cf.confirmed_by"])
    .where((eb) => eb.or([eb.and([eb("j.company_id", "=", meId), eb("j.holder_company_id", "=", other.id)]), eb.and([eb("j.company_id", "=", other.id), eb("j.holder_company_id", "=", meId)])]))
    .orderBy(sql`coalesce(j.confirmed_at, j.accepted_at, j.posted_at) desc`).execute()).map((j) => ({ ...j, price: BigInt(j.price), posterIsMe: j.company_id === meId }));
  const done = jobs.filter((j) => j.state === "confirmed" || j.state === "paid");
  const dates = jobs.flatMap((j) => [j.accepted_at, j.confirmed_at].filter((d): d is Date => !!d)).sort((x, y) => x.getTime() - y.getTime());
  const largest = jobs.reduce<typeof jobs[number] | null>((m, j) => (!m || j.price > m.price ? j : m), null);
  const handedBack = jobs.filter((j) => j.state === "handed_back").length;
  const waiting = jobs.filter((j) => ["open", "accepted", "delivered", "disputed"].includes(j.state)).map((j) => {
    const onHolder = j.state === "accepted";
    const onPoster = j.state === "open";
    const onBoth = j.state === "delivered";
    const confirmedBy = j.confirmed_by ?? [];
    const waitsOn = onBoth ? [j.company_id, j.holder_company_id].filter((c): c is string => !!c && !confirmedBy.includes(c)) : onHolder ? [j.holder_company_id!] : onPoster ? [j.company_id] : [];
    return { code: j.code, title: j.title, state: j.state, waitsOnMe: waitsOn.includes(meId), waitsOnThem: waitsOn.includes(other.id) };
  });
  // concentration: the share of each side's confirmed volume that is with the other (SPEC · 5, U2)
  const volumeWith = async (companyId: string, withId: string) => {
    const all = await db().selectFrom("jobs").select(sql<string>`coalesce(sum(price), 0)::text`.as("v")).where("state", "in", ["confirmed", "paid"]).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)])).executeTakeFirst();
    const pairV = await db().selectFrom("jobs").select(sql<string>`coalesce(sum(price), 0)::text`.as("v")).where("state", "in", ["confirmed", "paid"]).where((eb) => eb.or([eb.and([eb("company_id", "=", companyId), eb("holder_company_id", "=", withId)]), eb.and([eb("company_id", "=", withId), eb("holder_company_id", "=", companyId)])])).executeTakeFirst();
    const total = BigInt(all?.v ?? "0"); const p = BigInt(pairV?.v ?? "0");
    return total > 0n ? Number((p * 1000n) / total) / 1000 : 0;
  };
  const vouch = await db().selectFrom("vouches").select(["from_company_id", "state"]).where("state", "in", ["confirmed", "superseded"]).where((eb) => eb.or([eb.and([eb("from_company_id", "=", meId), eb("to_company_id", "=", other.id)]), eb.and([eb("from_company_id", "=", other.id), eb("to_company_id", "=", meId)])])).execute();
  const totals: Record<string, bigint> = {};
  for (const j of done) totals[j.currency] = (totals[j.currency] ?? 0n) + j.price;
  return {
    me, other, access: access?.opened_to ?? "parties", party, jobs, waiting,
    counts: { all: jobs.length, done: done.length, handedBack, first: dates[0] ?? null, last: dates.at(-1) ?? null, largest: largest ? { code: largest.code, price: largest.price, currency: largest.currency } : null, totals },
    concentration: { mine: await volumeWith(meId, other.id), theirs: await volumeWith(other.id, meId) },
    vouch: vouch.length ? (vouch.some((v) => v.state === "superseded") || done.length ? "solid" : "dotted") : null,
  };
}
