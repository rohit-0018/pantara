// One query produces the pair view from real jobs, open and finished (SPEC §Two companies together · 1–5, U1, U2, U4).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { faceSql } from "@/core/faces";
import { fmt } from "@/core/money";
import type { Actor } from "@/core/session";
import { visibleTo } from "@/modules/jobs/queries";

const RANK = { parties: 0, members: 1, public: 2 } as const;
export type Audience = keyof typeof RANK;
/** The narrower of two doors: the shared page is readable only as far as both parties opened it (SPEC §Two companies · U4). */
export const stricter = (x: string, y: string): Audience => ((RANK[x as Audience] ?? 0) <= (RANK[y as Audience] ?? 0) ? x : y) as Audience;

export async function pair(meId: string, otherHandle: string, viewer: Actor | null) {
  const other = await db().selectFrom("companies as c").select(["c.id", "c.handle", "c.name", "c.state", faceSql("c.id").as("face")]).where("c.handle", "=", otherHandle).executeTakeFirst();
  if (!other || other.id === meId) return null;
  const me = await db().selectFrom("companies as c").select(["c.id", "c.handle", "c.name", faceSql("c.id").as("face")]).where("c.id", "=", meId).executeTakeFirstOrThrow();
  const [a, b] = [meId, other.id].sort();
  const row = await db().selectFrom("pair_access").select(["a_opens", "b_opens"]).where("company_a", "=", a!).where("company_b", "=", b!).executeTakeFirst();
  const mine = (meId === a ? row?.a_opens : row?.b_opens) ?? "parties";
  const theirs = (meId === a ? row?.b_opens : row?.a_opens) ?? "parties";
  const access = stricter(mine, theirs);
  const party = !!viewer?.companyId && (viewer.companyId === meId || viewer.companyId === other.id);
  const readable = party || viewer?.operator || access === "public" || (access === "members" && !!viewer);
  if (!readable) return null;
  const insider = party || !!viewer?.operator;
  const jobs = (await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id")
    .leftJoin(db().selectFrom("confirmations").select(["job_id", sql<string[]>`array_agg(by_company_id::text)`.as("confirmed_by")]).groupBy("job_id").as("cf"), (jn) => jn.onRef("cf.job_id", "=", "jobs.id"))
    .leftJoin(db().selectFrom("holds").select(["job_id", "amount as hold_amount", "payer_sent_at as hold_sent_at"]).where("state", "=", "pending").as("hp"), (jn) => jn.onRef("hp.job_id", "=", "jobs.id"))
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.company_id", "jobs.holder_company_id", "jobs.posted_at", "jobs.accepted_at", "jobs.delivered_at", "jobs.confirmed_at", "jobs.paid_at", "jobs.withdrawn_reason", "hp.hold_amount", "hp.hold_sent_at", "f.name as field_name", "f.hue_room", "f.hue_deep", "cf.confirmed_by"])
    .where((eb) => eb.or([eb.and([eb("jobs.company_id", "=", meId), eb("jobs.holder_company_id", "=", other.id)]), eb.and([eb("jobs.company_id", "=", other.id), eb("jobs.holder_company_id", "=", meId)])]))
    // a third party reads only the jobs it could open anywhere else: never a room-only job outside the room, never a direct offer (P3-3, §Societies · U5)
    .$if(!insider, (qb) => qb.where(visibleTo(viewer)))
    .orderBy(sql`coalesce(jobs.confirmed_at, jobs.accepted_at, jobs.posted_at) desc`).execute()).map((j) => ({ ...j, hold_amount: insider ? j.hold_amount : null, price: BigInt(j.price), posterIsMe: j.company_id === meId }));
  const done = jobs.filter((j) => j.state === "confirmed" || j.state === "paid");
  const dates = jobs.flatMap((j) => [j.accepted_at, j.confirmed_at].filter((d): d is Date => !!d)).sort((x, y) => x.getTime() - y.getTime());
  const currencies = [...new Set(jobs.map((j) => j.currency))];
  // the largest job in each currency: amounts in different currencies are never compared
  const largestBy = currencies.map((c) => jobs.filter((j) => j.currency === c).reduce<typeof jobs[number] | null>((m, j) => (!m || j.price > m.price ? j : m), null)).filter((j): j is typeof jobs[number] => !!j);
  const largest = largestBy[0] ?? null;
  const handedBack = jobs.filter((j) => j.state === "handed_back").length;
  const waiting = jobs.filter((j) => ["open", "accepted", "delivered", "disputed"].includes(j.state)).map((j) => {
    const unfunded = j.state === "accepted" && j.hold_amount !== null && j.hold_amount !== undefined; // the poster pays before the holder owes delivery
    // funding is the two sides' business (DEVIATIONS 2026-10-17): a third party sees an accepted job as under way, waiting on nobody named (P3-3)
    if (!insider && j.state === "accepted") return { code: j.code, title: j.title, state: j.state, waitsOnMe: false, waitsOnThem: false, what: "under way" };
    const sent = unfunded && !!j.hold_sent_at; // the poster said it is sent (0055): it waits on an operator, not on either side
    const onHolder = j.state === "accepted" && !unfunded;
    const onPoster = j.state === "open" || (unfunded && !sent);
    const onBoth = j.state === "delivered";
    const confirmedBy = j.confirmed_by ?? [];
    const waitsOn = onBoth ? [j.company_id, j.holder_company_id].filter((c): c is string => !!c && !confirmedBy.includes(c)) : onHolder ? [j.holder_company_id!] : onPoster ? [j.company_id] : [];
    const what = sent ? "an operator to see the transfer arrive" : unfunded ? `to fund ${fmt(BigInt(j.hold_amount!), j.currency)}` : onHolder ? "to deliver" : onPoster ? "to accept somebody" : onBoth ? "to confirm" : j.state === "disputed" ? "an operator decides" : "";
    return { code: j.code, title: j.title, state: j.state, waitsOnMe: waitsOn.includes(meId), waitsOnThem: waitsOn.includes(other.id), what };
  });
  // concentration: the share of each side's confirmed volume that is with the other (SPEC · 5, U2)
  // in the currency of most of the company's confirmed jobs, so amounts are never compared across currencies (QA 44)
  const volumeWith = async (companyId: string, withId: string) => {
    const byCurrency = await db().selectFrom("jobs")
      .select(["currency", sql<number>`count(*)`.as("n"), sql<string>`sum(price)::text`.as("total"),
        sql<string>`coalesce(sum(price) filter (where (company_id = ${companyId} and holder_company_id = ${withId}) or (company_id = ${withId} and holder_company_id = ${companyId})), 0)::text`.as("pair")])
      .where("state", "in", ["confirmed", "paid"]).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)]))
      .$if(!insider, (qb) => qb.where(visibleTo(viewer))) // a third party's share counts only the jobs it may see, as the volume line does (W3 pair08)
      .groupBy("currency").execute();
    const top = byCurrency.map((r) => ({ currency: r.currency, n: Number(r.n), total: BigInt(r.total), pair: BigInt(r.pair) }))
      .sort((a, b) => b.n - a.n || (a.currency < b.currency ? -1 : a.currency > b.currency ? 1 : 0))[0];
    return top && top.total > 0n ? Number((top.pair * 1000n) / top.total) / 1000 : 0;
  };
  const vouch = await db().selectFrom("vouches").select(["from_company_id", "state"]).where("state", "in", ["confirmed", "superseded"]).where((eb) => eb.or([eb.and([eb("from_company_id", "=", meId), eb("to_company_id", "=", other.id)]), eb.and([eb("from_company_id", "=", other.id), eb("to_company_id", "=", meId)])])).execute();
  const totals: Record<string, bigint> = {};
  for (const j of done) totals[j.currency] = (totals[j.currency] ?? 0n) + j.price;
  return {
    me, other, access, mine, theirs, party, jobs, waiting,
    counts: { all: jobs.length, done: done.length, handedBack, first: dates[0] ?? null, last: dates.at(-1) ?? null, largest: largest ? { code: largest.code, price: largest.price, currency: largest.currency } : null, largestBy: largestBy.map((j) => ({ code: j.code, price: j.price, currency: j.currency })), totals },
    concentration: { mine: await volumeWith(meId, other.id), theirs: await volumeWith(other.id, meId) },
    vouch: vouch.length ? (vouch.some((v) => v.state === "superseded") || done.length ? "solid" : "dotted") : null,
  };
}

/** The concentration warning, true for the side it names (SPEC L415 "where the two trade mostly with each other"; 26 C-19: "the two trade
 *  mostly with each other" was printed when only the newcomer's one job made its share 100%, while it was 17% of the other's). Both sides
 *  at 60% or more: the two trade mostly with each other. One side: that side, by name, and that the other works widely. Neither: nothing. */
export function concentrationWords(c: { mine: number; theirs: number }, me: string, other: string, you: boolean): string | null {
  const HIGH = 0.6; const of = (n: string) => (n.endsWith("s") ? `${n}'` : `${n}'s`);
  if (c.mine >= HIGH && c.theirs >= HIGH) return "The two trade mostly with each other and little else.";
  if (c.mine >= HIGH) return `Most of ${you ? "your" : of(me)} confirmed work is with ${other}; ${other} works with others too.`;
  if (c.theirs >= HIGH) return `Most of ${of(other)} confirmed work is with ${you ? "you" : me}; ${you ? "you work" : `${me} works`} with others too.`;
  return null;
}
